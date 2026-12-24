import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Volume2,
  VolumeX,
  Settings,
  Users,
  Headphones,
  Bell,
  PhoneIncoming,
  ChevronLeft,
  Zap,
  Trash2,
  Lock,
  Check,
  Camera,
  Download,
  FolderArchive,
  Flame,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  BET_CHIPS,
  createInitialDailyTop15,
  createMonthlyTop15,
  createWeeklyTop15,
  DailyLeaderboardEntry,
  DEFAULT_DAILY_CHESTS,
  FOOD_ITEMS,
  GAME_ACHIEVEMENTS,
  ILLUSTRATED_AVATAR_GALLERY,
  INITIAL_BALANCE,
  INITIAL_HOT_DISHES_TREND,
  INITIAL_ROUND,
  LuckyWheelSlice,
  OUTCOME_META,
  pickRoundTop3Winners,
  resolvePlayerVipTier,
  VIP_TIERS,
} from './constants/gameData';
import {
  AchievementConfig,
  BettingFlairId,
  CatCosmeticId,
  DailyChest,
  DriveSaveFileMetadata,
  FoodCategory,
  FoodId,
  OnlineChatMessage,
  OnlineCoinRequest,
  OnlineFriendRequest,
  OnlineGameRound,
  OnlineNotification,
  OnlineProfile,
  OnlineSupportTicket,
  OnlineTransaction,
  OnlineWallet,
  OutcomeFoodId,
  PlatformCosmeticId,
  PlayerLoyaltyAndAchievementsState,
  PlayerSaveState,
  VipTierConfig,
} from './types/game';
import {
  formatCompactBet,
  RoundPhase,
  WheelStage,
} from './components/WheelStage';
import { FoodArt3D } from './components/FoodArt3D';
import { PlayerAvatar } from './components/PlayerAvatar';
import { GameModals, RoundResultModalData } from './components/GameModals';
import { WalletAndCoinsModal } from './components/WalletAndCoinsModal';
import { FriendsChatCallModal } from './components/FriendsChatCallModal';
import { SupportCenterModal } from './components/SupportCenterModal';
import { AdminSecretConsole } from './components/AdminSecretConsole';
import { TopWinnersTrendModal } from './components/TopWinnersTrendModal';
import { LuckyWheelModal } from './components/LuckyWheelModal';
import { ProfileQuickEditorModal } from './components/ProfileQuickEditorModal';
import { ApkDownloadModal } from './components/ApkDownloadModal';
import {
  DailyLoginStreakModal,
  DailyStreakDayReward,
} from './components/DailyLoginStreakModal';
import { VipAndAchievementsModal } from './components/VipAndAchievementsModal';
import {
  AccountAndLevelModal,
  AccountLevelShieldBadge,
  AccountLevelTierShape,
  computeAccountLevelState,
  GOLDEN_JAR_TARGET_COINS,
  GoldenJarModal,
} from './components/GoldenJarAndLevelModal';
import { soundService } from './services/soundService';
import {
  createDriveSaveFile,
  deleteDriveSaveFile,
  downloadDriveSaveFile,
  googleSignIn,
  initAuth,
  listDriveSaveFiles,
  logout,
  overwriteDriveSaveFile,
} from './services/googleDriveService';
import {
  mirrorCoinRequestToFirestore,
  mirrorSupportTicketToFirestore,
  syncLoyaltyToFirestore,
  syncProfileAndWalletToFirestore,
} from './services/firebaseOnlineService';

const LOCAL_STORAGE_KEY = 'greedy_cat_online_save_v5';
const AUTO_ACCOUNT_STORAGE_KEY = 'greedy_cat_auto_account_v1';
const LUCKY_WHEEL_STORAGE_KEY = 'greedy_cat_lucky_wheel_v1';

const EMPTY_BETS: Record<FoodId, number> = {
  chick: 0,
  tomato: 0,
  cow: 0,
  pepper: 0,
  fish: 0,
  carrot: 0,
  shrimp: 0,
  corn: 0,
  golden_fish: 0,
};

const BETTING_DURATION_SEC = 18;
const SPINNING_DURATION_SEC = 3;
const SHOWTIME_DURATION_SEC = 5;

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

// Initial realistic round history fallback (includes 3+ player winning streaks, repeats, meats, pizza, salad, veggies)
const INITIAL_FALLBACK_HISTORY: OnlineGameRound[] = (
  [
    'tomato', // idx 0 (newest): Win #4 in current streak (streak = 4 -> Glow + Scale!)
    'tomato', // idx 1: Win #3 in current streak (streak = 3 -> Glow + Scale!)
    'pizza', // idx 2: Win #2 in current streak
    'cow', // idx 3: Win #1 in current streak
    'carrot', // idx 4: Non-win (resets streak)
    'carrot', // idx 5: Win #3 in previous streak (streak = 3 -> Glow + Scale!)
    'carrot', // idx 6: Win #2 in previous streak
    'salad', // idx 7: Win #1 in previous streak
    'chick', // idx 8: Non-win (resets streak)
    'corn', // idx 9: Win #2
    'corn', // idx 10: Win #1
    'shrimp', // idx 11: Non-win
    'fish', // idx 12: Win #1
    'pepper', // idx 13: Non-win
  ] as OutcomeFoodId[]
).map((item, idx) => {
  const isWinRound = ![4, 8, 11, 13].includes(idx);
  const mult = OUTCOME_META[item]?.multiplierNum || 5;
  const staked = 50000;
  const wonAmount = isWinRound ? staked * mult : 0;
  return {
    roundId: `RND-INIT-${idx}`,
    roundNumber: INITIAL_ROUND - idx - 1,
    uid: 'sim_bot_1',
    playerId: 'GC-99283741',
    bets: { ...EMPTY_BETS },
    totalBet: staked,
    winningItem: item,
    winningPlateIndex: idx % 8,
    multiplier: mult,
    totalWin: wonAmount,
    netProfit: isWinRound ? wonAmount - staked : -staked,
    createdAt: new Date(Date.now() - idx * 28000).toISOString(),
  };
});

function getOrCreateAutoAccount(): {
  uid: string;
  displayName: string;
  avatarUrl: string;
} {
  try {
    const raw = localStorage.getItem(AUTO_ACCOUNT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.uid === 'string') {
        // Upgrade old emoji avatar to a crisp illustrated portrait automatically
        if (!parsed.avatarUrl || parsed.avatarUrl === '👑') {
          parsed.avatarUrl = ILLUSTRATED_AVATAR_GALLERY[0];
          localStorage.setItem(AUTO_ACCOUNT_STORAGE_KEY, JSON.stringify(parsed));
        }
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const randomPortrait =
    ILLUSTRATED_AVATAR_GALLERY[
      Math.floor(Math.random() * ILLUSTRATED_AVATAR_GALLERY.length)
    ];
  const autoAcc = {
    uid: `auto_player_${Date.now()}_${randomNum}`,
    displayName: `اللاعب الذهبي ${randomNum}`,
    avatarUrl: randomPortrait,
  };
  try {
    localStorage.setItem(AUTO_ACCOUNT_STORAGE_KEY, JSON.stringify(autoAcc));
  } catch {
    // ignore
  }
  return autoAcc;
}

// Reusable 3D Golden 'X' Coin Icon
const GoldenXCoinIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="xCoinGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FFF59D" />
        <stop offset="45%" stopColor="#FBBF24" />
        <stop offset="90%" stopColor="#D97706" />
        <stop offset="100%" stopColor="#92400E" />
      </radialGradient>
    </defs>
    <circle
      cx="18"
      cy="18"
      r="16"
      fill="url(#xCoinGrad)"
      stroke="#B45309"
      strokeWidth="2"
    />
    <circle
      cx="18"
      cy="18"
      r="12.5"
      fill="none"
      stroke="#FEF08A"
      strokeWidth="1.4"
    />
    <path
      d="M13 12 L23 24 M23 12 L13 24"
      stroke="#B45309"
      strokeWidth="3.8"
      strokeLinecap="round"
    />
    <path
      d="M13 12 L23 24 M23 12 L13 24"
      stroke="#FEF9C3"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

// Reusable 3D Cyan/Blue Treasure Chest SVG
const CyanChest3DIcon: React.FC<{
  className?: string;
  unlocked?: boolean;
  claimed?: boolean;
}> = ({ className = 'w-8 h-8', unlocked = false, claimed = false }) => (
  <svg viewBox="0 0 48 44" className={className} aria-hidden="true">
    <ellipse cx="24" cy="39" rx="18" ry="4" fill="rgba(0,0,0,0.28)" />
    <rect
      x="7"
      y="20"
      width="34"
      height="17"
      rx="4"
      fill={claimed ? '#475569' : '#0284C7'}
      stroke="#1E3A8A"
      strokeWidth="2"
    />
    <path
      d="M6 21 C6 10 14 7 24 7 C34 7 42 10 42 21 Z"
      fill={claimed ? '#64748B' : '#38BDF8'}
      stroke="#1E3A8A"
      strokeWidth="2"
    />
    <path
      d="M13 8 V37 M35 8 V37"
      stroke={unlocked && !claimed ? '#FDE047' : '#BAE6FD'}
      strokeWidth="3.5"
    />
    <rect
      x="5"
      y="19"
      width="38"
      height="4"
      rx="1.5"
      fill="#E0F2FE"
      stroke="#0369A1"
      strokeWidth="1.5"
    />
    <rect
      x="20"
      y="17"
      width="8"
      height="9"
      rx="2"
      fill={unlocked && !claimed ? '#FACC15' : '#7DD3FC'}
      stroke="#0369A1"
      strokeWidth="1.6"
    />
  </svg>
);

export default function App() {
  // Automatic Account Initialization for every visitor
  const [autoAcc] = useState(getOrCreateAutoAccount);
  const [activeUid, setActiveUid] = useState<string>(autoAcc.uid);

  const [profile, setProfile] = useState<OnlineProfile>({
    uid: autoAcc.uid,
    playerId: 'GC-58392017',
    displayName: autoAcc.displayName,
    email: `${autoAcc.uid}@greedycat.online`,
    avatarUrl: autoAcc.avatarUrl,
    isOnline: true,
    isSuspended: false,
    lastSeen: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  });
  const [wallet, setWallet] = useState<OnlineWallet>({
    uid: autoAcc.uid,
    playerId: 'GC-58392017',
    balance: INITIAL_BALANCE,
    totalWon: 0,
    totalLost: 0,
    roundsPlayed: 0,
    updatedAt: new Date().toISOString(),
  });
  const [testAccounts, setTestAccounts] = useState<
    { profile: OnlineProfile; wallet: OnlineWallet }[]
  >([]);

  // Online Collections State
  const [transactions, setTransactions] = useState<OnlineTransaction[]>([]);
  const [coinRequests, setCoinRequests] = useState<OnlineCoinRequest[]>([]);
  const [history, setHistory] = useState<OnlineGameRound[]>(
    INITIAL_FALLBACK_HISTORY
  );
  const [friends, setFriends] = useState<OnlineProfile[]>([]);
  const [friendRequests, setFriendRequests] = useState<OnlineFriendRequest[]>(
    []
  );
  const [chatMessages, setChatMessages] = useState<OnlineChatMessage[]>([]);
  const [notifications, setNotifications] = useState<OnlineNotification[]>([]);
  const [supportTickets, setSupportTickets] = useState<OnlineSupportTicket[]>(
    []
  );

  // ==========================================================================
  // ENERGY (1,000 Bet = 1 ⚡) & GOLDEN TICKETS (Every 10 ⚡ = 1 🎟️) & FRAMES
  // ==========================================================================
  const [tickets, setTickets] = useState<number>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(LUCKY_WHEEL_STORAGE_KEY) || '{}'
      );
      return typeof saved.tickets === 'number' ? saved.tickets : 5;
    } catch {
      return 5;
    }
  });
  const [energyRemainder, setEnergyRemainder] = useState<number>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(LUCKY_WHEEL_STORAGE_KEY) || '{}'
      );
      return typeof saved.energyRemainder === 'number'
        ? saved.energyRemainder
        : 3;
    } catch {
      return 3;
    }
  });
  const [totalEnergyEarned, setTotalEnergyEarned] = useState<number>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(LUCKY_WHEEL_STORAGE_KEY) || '{}'
      );
      return typeof saved.totalEnergyEarned === 'number'
        ? saved.totalEnergyEarned
        : 53;
    } catch {
      return 53;
    }
  });
  const [unlockedFrames, setUnlockedFrames] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(LUCKY_WHEEL_STORAGE_KEY) || '{}'
      );
      return Array.isArray(saved.unlockedFrames) && saved.unlockedFrames.length
        ? saved.unlockedFrames
        : ['frame_default'];
    } catch {
      return ['frame_default'];
    }
  });
  const [equippedFrameId, setEquippedFrameId] = useState<string>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(LUCKY_WHEEL_STORAGE_KEY) || '{}'
      );
      return saved.equippedFrameId || 'frame_default';
    } catch {
      return 'frame_default';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        LUCKY_WHEEL_STORAGE_KEY,
        JSON.stringify({
          tickets,
          energyRemainder,
          totalEnergyEarned,
          unlockedFrames,
          equippedFrameId,
        })
      );
    } catch {
      // ignore
    }
  }, [
    tickets,
    energyRemainder,
    totalEnergyEarned,
    unlockedFrames,
    equippedFrameId,
  ]);

  // ==========================================================================
  // LIVE TOP 15 DAILY TREND LEADERBOARD (420+ Simulated Accounts + Current User)
  // ==========================================================================
  const [botLeaderboard, setBotLeaderboard] = useState<DailyLeaderboardEntry[]>(
    createInitialDailyTop15
  );
  const [weeklyLeaderboard] = useState<DailyLeaderboardEntry[]>(
    createWeeklyTop15
  );
  const [monthlyLeaderboard] = useState<DailyLeaderboardEntry[]>(
    createMonthlyTop15
  );
  const [championPeriod, setChampionPeriod] = useState<
    'daily' | 'weekly' | 'monthly'
  >('daily');
  const [userBestFoodId, setUserBestFoodId] = useState<OutcomeFoodId>('chick');

  // Game Progress & Stats
  const [roundNumber, setRoundNumber] = useState<number>(INITIAL_ROUND);
  const [isFeverActive] = useState<boolean>(false);
  const [totalWins, setTotalWins] = useState<number>(0);
  const [biggestWin, setBiggestWin] = useState<number>(0);
  const [todayWon, setTodayWon] = useState<number>(0);
  const [chests, setChests] = useState<DailyChest[]>(DEFAULT_DAILY_CHESTS);
  const [lastDailyDate] = useState<string>(getTodayDateString());
  const [chestToast, setChestToast] = useState<string | null>(null);

  // Continuous Round Cycle State ('betting' -> 'spinning' -> 'showtime')
  const [roundPhase, setRoundPhase] = useState<RoundPhase>('betting');
  const [phaseSeconds, setPhaseSeconds] = useState<number>(17);

  // Active Wheel & Betting State
  const [selectedChip, setSelectedChip] = useState<number>(1000);
  const [bets, setBets] = useState<Record<FoodId, number>>({ ...EMPTY_BETS });
  const [saladBet, setSaladBet] = useState<number>(0);
  const [pizzaBet, setPizzaBet] = useState<number>(0);
  const [lastRoundBets, setLastRoundBets] = useState<Record<FoodId, number>>({
    ...EMPTY_BETS,
  });
  const [selectedPlateIndex, setSelectedPlateIndex] = useState<number | null>(
    0
  );
  const [activePlateIndex, setActivePlateIndex] = useState<number | null>(null);
  const [winningPlateIndex, setWinningPlateIndex] = useState<number | null>(
    null
  );
  const [winningOutcome, setWinningOutcome] = useState<OutcomeFoodId | null>(
    null
  );
  const [spinTargetIndex, setSpinTargetIndex] = useState<number | null>(null);
  const [spinDurationMs, setSpinDurationMs] = useState<number>(2500);
  const [bulbTick, setBulbTick] = useState<number>(0);

  // Showtime Overlay Data (Diverse 420+ accounts with illustrated portraits!)
  const [showtimeSummary, setShowtimeSummary] = useState<{
    roundNumber: number;
    winningItem: OutcomeFoodId;
    userBet: number;
    userWin: number;
    jackpotCompCoins?: number;
    jackpotCompLabel?: string;
    topWinners: {
      name: string;
      avatar: string;
      winAmount: number;
      isUser?: boolean;
    }[];
  }>({
    roundNumber: INITIAL_ROUND,
    winningItem: 'chick',
    userBet: 0,
    userWin: 0,
    jackpotCompCoins: 0,
    jackpotCompLabel: '',
    topWinners: [
      {
        name: 'محمود الملك',
        avatar: ILLUSTRATED_AVATAR_GALLERY[0],
        winAmount: 67500000,
      },
      {
        name: 'كريم السلطان',
        avatar: ILLUSTRATED_AVATAR_GALLERY[1],
        winAmount: 22500000,
      },
      {
        name: 'سارة الأسطورة',
        avatar: ILLUSTRATED_AVATAR_GALLERY[2],
        winAmount: 9000000,
      },
    ],
  });

  // Audio & Settings State
  const [isMuted, setIsMuted] = useState<boolean>(soundService.isMuted());
  const [volume, setVolume] = useState<number>(soundService.getVolume());
  const [vibrationEnabled, setVibrationEnabled] = useState<boolean>(
    soundService.isVibrationEnabled()
  );

  // Modals & Overlays State
  const [activeModal, setActiveModal] = useState<
    'none' | 'rules' | 'chests' | 'history' | 'settings' | 'result'
  >('none');
  const [trendModalOpen, setTrendModalOpen] = useState<boolean>(false);
  const [luckyWheelOpen, setLuckyWheelOpen] = useState<boolean>(false);
  const [luckyWheelInitialMode, setLuckyWheelInitialMode] = useState<
    'coin_spin' | 'ticket_wheel'
  >('coin_spin');
  // Rare Jackpot Food Item: Golden Fish (×100) appearing in one of the eight dishes
  const [jackpotPlateIndex, setJackpotPlateIndex] = useState<number | null>(4);
  const [profileEditorOpen, setProfileEditorOpen] = useState<boolean>(false);
  const [apkModalOpen, setApkModalOpen] = useState<boolean>(false);
  const [walletModalOpen, setWalletModalOpen] = useState<boolean>(false);
  const [walletModalTab, setWalletModalTab] = useState<
    'xcoins_center' | 'payment_methods' | 'wallet_log'
  >('payment_methods');
  const [friendsModalOpen, setFriendsModalOpen] = useState<boolean>(false);
  const [supportModalOpen, setSupportModalOpen] = useState<boolean>(false);
  const [adminConsoleOpen, setAdminConsoleOpen] = useState<boolean>(false);
  const [dailyStreakModalOpen, setDailyStreakModalOpen] = useState<boolean>(false);
  const [dailyStreak, setDailyStreak] = useState<{
    currentStreak: number;
    lastClaimDate: string;
    claimedToday: boolean;
  }>(() => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const saved = localStorage.getItem('GC_DAILY_STREAK_V1');
      if (saved) {
        const parsed = JSON.parse(saved);
        const isClaimed = parsed.lastClaimDate === todayStr;
        return {
          currentStreak: Number(parsed.currentStreak || 1),
          lastClaimDate: String(parsed.lastClaimDate || ''),
          claimedToday: isClaimed,
        };
      }
    } catch {
      // ignore
    }
    return {
      currentStreak: 1,
      lastClaimDate: '',
      claimedToday: false,
    };
  });
  const [topMenuExpanded, setTopMenuExpanded] = useState<boolean>(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState<boolean>(false);

  // Greedy Pro Live Jackpot Pool (21,879,478), Golden Coin Jar (Every 500K bet -> +10K, withdraw at 400K) & Account Level Modal
  const [jackpotPool, setJackpotPool] = useState<number>(21879478);
  const [jarModalOpen, setJarModalOpen] = useState<boolean>(false);
  const [jarCoins, setJarCoins] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('GC_GOLDEN_JAR_COINS_V1');
      if (saved !== null) {
        const parsed = Number(saved);
        if (!Number.isNaN(parsed) && parsed >= 0) return parsed;
      }
    } catch {
      // ignore
    }
    return 120000;
  });
  const [roundJarAdded, setRoundJarAdded] = useState<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem('GC_GOLDEN_JAR_COINS_V1', String(jarCoins));
    } catch {
      // ignore
    }
  }, [jarCoins]);

  const [accountLevelModalOpen, setAccountLevelModalOpen] =
    useState<boolean>(false);
  const [accountLevelTab, setAccountLevelTab] = useState<'level' | 'account'>(
    'level'
  );
  const [claimedLevelMinIds, setClaimedLevelMinIds] = useState<number[]>(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem('GC_CLAIMED_LEVEL_SHAPES_V1') || '[]'
      );
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  // Cumulative Betting Volume for Progressive Account Level EXP & Coins Charged into VIP
  const [totalBetVolume, setTotalBetVolume] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('GC_TOTAL_BET_VOLUME_V1');
      if (saved !== null) {
        const parsed = Number(saved);
        if (!Number.isNaN(parsed) && parsed >= 0) return parsed;
      }
    } catch {
      // ignore
    }
    return 0;
  });
  const [roundBetVolumeAdded, setRoundBetVolumeAdded] = useState<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem('GC_TOTAL_BET_VOLUME_V1', String(totalBetVolume));
    } catch {
      // ignore
    }
  }, [totalBetVolume]);

  const [vipCoinsCharged, setVipCoinsCharged] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('GC_VIP_COINS_CHARGED_V1');
      if (saved !== null) {
        const parsed = Number(saved);
        if (!Number.isNaN(parsed) && parsed >= 0) return parsed;
      }
    } catch {
      // ignore
    }
    return 0;
  });

  useEffect(() => {
    try {
      localStorage.setItem('GC_VIP_COINS_CHARGED_V1', String(vipCoinsCharged));
    } catch {
      // ignore
    }
  }, [vipCoinsCharged]);

  const notifiedAchievementsRef = useRef<Set<string>>(new Set());

  // VIP Loyalty & Achievements State
  const [vipModalOpen, setVipModalOpen] = useState<boolean>(false);
  const [vipModalTab, setVipModalTab] = useState<'vip' | 'achievements'>('vip');
  const [loyaltyState, setLoyaltyState] =
    useState<PlayerLoyaltyAndAchievementsState>(() => {
      try {
        const saved = localStorage.getItem('GC_LOYALTY_ACHIEVEMENTS_V1');
        if (saved) {
          const parsed = JSON.parse(saved);
          return {
            claimedVipTierIds: Array.isArray(parsed.claimedVipTierIds)
              ? parsed.claimedVipTierIds
              : [],
            lastDailyVipRebateDate: String(parsed.lastDailyVipRebateDate || ''),
            equippedCatCosmetic: parsed.equippedCatCosmetic || 'cat_classic',
            equippedPlatformCosmetic:
              parsed.equippedPlatformCosmetic || 'platform_wood',
            equippedBettingFlair:
              parsed.equippedBettingFlair || 'flair_bronze',
            totalPlaytimeSeconds: Number(parsed.totalPlaytimeSeconds || 120),
            claimedAchievementIds: Array.isArray(parsed.claimedAchievementIds)
              ? parsed.claimedAchievementIds
              : [],
            equippedBadgeId: parsed.equippedBadgeId || null,
            highestMultiplierHit: Number(parsed.highestMultiplierHit || 0),
            comboWinsCount: Number(parsed.comboWinsCount || 0),
            jackpotWinsCount: Number(parsed.jackpotWinsCount || 0),
            currentWinStreak: Number(parsed.currentWinStreak || 0),
            highMultBetsInARow: Number(parsed.highMultBetsInARow || 0),
            luckyTreatRounds: Number(parsed.luckyTreatRounds || 0),
            lastLandedFoodId: parsed.lastLandedFoodId || null,
            consecutiveFoodCount: Number(parsed.consecutiveFoodCount || 0),
          };
        }
      } catch {
        // ignore
      }
      return {
        claimedVipTierIds: [],
        lastDailyVipRebateDate: '',
        equippedCatCosmetic: 'cat_classic',
        equippedPlatformCosmetic: 'platform_wood',
        equippedBettingFlair: 'flair_bronze',
        totalPlaytimeSeconds: 120,
        claimedAchievementIds: [],
        equippedBadgeId: null,
        highestMultiplierHit: 0,
        comboWinsCount: 0,
        jackpotWinsCount: 0,
        currentWinStreak: 0,
        highMultBetsInARow: 0,
        luckyTreatRounds: 0,
        lastLandedFoodId: null,
        consecutiveFoodCount: 0,
      };
    });

  // Live Playtime Tracker (increments every 1 second for VIP Tier progression)
  useEffect(() => {
    const playtimeTimer = window.setInterval(() => {
      setLoyaltyState((prev) => ({
        ...prev,
        totalPlaytimeSeconds: (prev.totalPlaytimeSeconds || 0) + 1,
      }));
    }, 1000);
    return () => window.clearInterval(playtimeTimer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        'GC_LOYALTY_ACHIEVEMENTS_V1',
        JSON.stringify(loyaltyState)
      );
      if (activeUid) {
        syncLoyaltyToFirestore(
          activeUid,
          loyaltyState,
          jarCoins,
          totalBetVolume,
          vipCoinsCharged,
          claimedLevelMinIds
        ).catch(() => {});
      }
    } catch {
      // ignore
    }
  }, [loyaltyState, jarCoins, totalBetVolume, vipCoinsCharged, claimedLevelMinIds, activeUid]);

  const vipStatus = React.useMemo(
    () =>
      resolvePlayerVipTier(
        wallet.roundsPlayed + Math.floor(vipCoinsCharged / 50000),
        wallet.totalWon + vipCoinsCharged,
        (loyaltyState.totalPlaytimeSeconds || 0) +
          Math.floor(vipCoinsCharged / 1000)
      ),
    [
      wallet.roundsPlayed,
      wallet.totalWon,
      loyaltyState.totalPlaytimeSeconds,
      vipCoinsCharged,
    ]
  );

  const activeBettingFlairConfig = React.useMemo(() => {
    const flairId =
      loyaltyState.equippedBettingFlair ||
      vipStatus.currentTier.bettingFlair.id;
    const tierMatch =
      VIP_TIERS.find((t) => t.bettingFlair.id === flairId) ||
      vipStatus.currentTier;
    return tierMatch.bettingFlair;
  }, [loyaltyState.equippedBettingFlair, vipStatus.currentTier]);

  const equippedAchievementBadge = React.useMemo(
    () =>
      GAME_ACHIEVEMENTS.find((a) => a.id === loyaltyState.equippedBadgeId) ||
      null,
    [loyaltyState.equippedBadgeId]
  );

  // Auto-detect newly unlocked achievements to show visual feedback (toast + confetti)
  useEffect(() => {
    GAME_ACHIEVEMENTS.forEach((ach) => {
      if (loyaltyState.claimedAchievementIds.includes(ach.id)) return;

      let val = 0;
      if (ach.metric === 'rounds_played') val = wallet.roundsPlayed;
      else if (ach.metric === 'rounds_won') val = totalWins;
      else if (ach.metric === 'max_multiplier_hit')
        val = loyaltyState.highestMultiplierHit;
      else if (ach.metric === 'total_coins_won') val = wallet.totalWon;
      else if (ach.metric === 'combo_wins') val = loyaltyState.comboWinsCount;
      else if (ach.metric === 'jackpot_wins')
        val = loyaltyState.jackpotWinsCount;
      else if (ach.metric === 'vip_level_reached')
        val = vipStatus.currentTier.level;
      else if (ach.metric === 'win_streak')
        val = loyaltyState.currentWinStreak || 0;
      else if (ach.metric === 'high_mult_streak')
        val = loyaltyState.highMultBetsInARow || 0;

      if (val >= ach.targetValue && !notifiedAchievementsRef.current.has(ach.id)) {
        notifiedAchievementsRef.current.add(ach.id);
        soundService.playChestOpen();
        confetti({ particleCount: 60, spread: 50, origin: { y: 0.7 } });
        showTempChestToast(`🔓 إنجاز جديد: ${ach.titleAr}! افتح قائمة الإنجازات لاستلام جائزتك!`);
      }
    });
  }, [loyaltyState, wallet.roundsPlayed, wallet.totalWon, totalWins, vipStatus.currentTier.level]);

  // Check if player has unclaimed VIP bonuses or completed achievements
  const hasUnclaimedVipOrAchievements = React.useMemo(() => {
    const todayStr = getTodayDateString();
    if (loyaltyState.lastDailyVipRebateDate !== todayStr) return true;
    if (
      vipStatus.unlockedTiers.some(
        (t) => !loyaltyState.claimedVipTierIds.includes(t.id)
      )
    ) {
      return true;
    }
    return GAME_ACHIEVEMENTS.some((ach) => {
      if (loyaltyState.claimedAchievementIds.includes(ach.id)) return false;
      let val = 0;
      if (ach.metric === 'rounds_played') val = wallet.roundsPlayed;
      else if (ach.metric === 'rounds_won') val = totalWins;
      else if (ach.metric === 'max_multiplier_hit')
        val = loyaltyState.highestMultiplierHit;
      else if (ach.metric === 'total_coins_won') val = wallet.totalWon;
      else if (ach.metric === 'combo_wins') val = loyaltyState.comboWinsCount;
      else if (ach.metric === 'jackpot_wins')
        val = loyaltyState.jackpotWinsCount;
      else if (ach.metric === 'vip_level_reached')
        val = vipStatus.currentTier.level;
      else if (ach.metric === 'win_streak')
        val = loyaltyState.currentWinStreak || 0;
      else if (ach.metric === 'high_mult_streak')
        val = loyaltyState.highMultBetsInARow || 0;
      return val >= ach.targetValue;
    });
  }, [
    loyaltyState,
    vipStatus,
    wallet.roundsPlayed,
    wallet.totalWon,
    totalWins,
  ]);

  const [resultModalData] = useState<RoundResultModalData | null>(null);

  // Google Auth & Drive State
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState<boolean>(true);
  const [isDriveLoading, setIsDriveLoading] = useState<boolean>(false);
  const [driveFiles, setDriveFiles] = useState<DriveSaveFileMetadata[]>([]);
  const [driveStatusMsg, setDriveStatusMsg] = useState<string | null>(null);
  const [driveErrorMsg, setDriveErrorMsg] = useState<string | null>(null);

  // WebRTC Incoming Call State via WebSocket
  const wsRef = useRef<WebSocket | null>(null);
  const [incomingCallFrom, setIncomingCallFrom] =
    useState<OnlineProfile | null>(null);
  const [incomingOfferSdp, setIncomingOfferSdp] =
    useState<RTCSessionDescriptionInit | null>(null);

  // Refs for latest bets inside timer callbacks
  const betsRef = useRef<Record<FoodId, number>>(bets);
  const saladBetRef = useRef<number>(saladBet);
  const pizzaBetRef = useRef<number>(pizzaBet);
  const activeUidRef = useRef<string>(activeUid);
  const profileRef = useRef<OnlineProfile>(profile);
  const isResolvingRef = useRef<boolean>(false);
  const spinIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    betsRef.current = bets;
  }, [bets]);
  useEffect(() => {
    saladBetRef.current = saladBet;
  }, [saladBet]);
  useEffect(() => {
    pizzaBetRef.current = pizzaBet;
  }, [pizzaBet]);
  useEffect(() => {
    activeUidRef.current = activeUid;
  }, [activeUid]);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  // Secret Admin Trigger (5 rapid taps on "Greedy Cat" title OR #/secret-admin-portal OR Ctrl+Shift+A)
  const secretTapCountRef = useRef<number>(0);
  const secretTapTimerRef = useRef<number | null>(null);

  const showTempChestToast = (msg: string) => {
    setChestToast(msg);
    window.setTimeout(() => {
      setChestToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleDownloadAllGameFiles = () => {
    soundService.playButtonClick();
    const link = document.createElement('a');
    link.href = '/api/download/GreedyCat-All-Game-Files.zip';
    link.download = 'GreedyCat-All-Game-Files.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showTempChestToast(
      '📦 جاري تنزيل ملفات اللعبة كلها (GreedyCat-All-Game-Files.zip)!'
    );
  };

  // ==========================================================================
  // 1. FETCH & SYNC AUTOMATIC ONLINE PLAYER DATA FROM AUTHORITATIVE BACKEND
  // ==========================================================================
  const fetchAllPlayerData = useCallback(
    async (
      targetUid: string,
      customHints?: { email?: string; displayName?: string; avatarUrl?: string }
    ) => {
      try {
        let savedLocalName = customHints?.displayName || autoAcc.displayName;
        let savedLocalAvatar = customHints?.avatarUrl || autoAcc.avatarUrl;
        try {
          const rawSaved = localStorage.getItem(AUTO_ACCOUNT_STORAGE_KEY);
          if (rawSaved) {
            const parsedSaved = JSON.parse(rawSaved);
            if (parsedSaved?.displayName) savedLocalName = parsedSaved.displayName;
            if (parsedSaved?.avatarUrl) savedLocalAvatar = parsedSaved.avatarUrl;
          }
        } catch {
          // ignore
        }

        const syncRes = await fetch('/api/auth/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: targetUid,
            email: customHints?.email,
            displayName: savedLocalName,
            avatarUrl: savedLocalAvatar,
          }),
        });
        if (syncRes.ok) {
          const syncData = await syncRes.json();
          const mergedProfile: OnlineProfile = {
            ...syncData.profile,
            displayName: savedLocalName || syncData.profile.displayName,
            avatarUrl: savedLocalAvatar || syncData.profile.avatarUrl,
          };
          setProfile(mergedProfile);
          setWallet(syncData.wallet);
          syncProfileAndWalletToFirestore(
            mergedProfile,
            syncData.wallet
          ).catch(() => {});
        }

        const stateRes = await fetch(
          `/api/player/${encodeURIComponent(targetUid)}/state`
        );
        if (stateRes.ok) {
          const data = await stateRes.json();
          setProfile({
            ...data.profile,
            displayName: savedLocalName || data.profile.displayName,
            avatarUrl: savedLocalAvatar || data.profile.avatarUrl,
          });
          setWallet(data.wallet);
          setTransactions(data.transactions || []);
          setCoinRequests(data.coinRequests || []);
          if (Array.isArray(data.rounds) && data.rounds.length > 0) {
            const seen = new Set<string>();
            const uniqueRounds: OnlineGameRound[] = [];
            for (const r of data.rounds as OnlineGameRound[]) {
              if (r && r.roundId && !seen.has(r.roundId)) {
                seen.add(r.roundId);
                uniqueRounds.push(r);
              }
            }
            setHistory(uniqueRounds);
          }
          setFriends(data.friends || []);
          setFriendRequests(data.friendRequests || []);
          setChatMessages(data.messages || []);
          setNotifications(data.notifications || []);
          setSupportTickets(data.supportTickets || []);
        }

        const testRes = await fetch('/api/test-accounts');
        if (testRes.ok) {
          const testData = await testRes.json();
          setTestAccounts(testData.accounts || []);
        }

        // Fetch Loyalty Data from Firestore
        try {
          const { doc, getDoc } = await import('firebase/firestore');
          const { db } = await import('./lib/firebase');
          const loyaltyDoc = await getDoc(doc(db, 'player_loyalty', targetUid));
          if (loyaltyDoc.exists()) {
            const lData = loyaltyDoc.data();
            if (lData.loyaltyState) setLoyaltyState(lData.loyaltyState);
            if (typeof lData.jarCoins === 'number') setJarCoins(lData.jarCoins);
            if (typeof lData.totalBetVolume === 'number') setTotalBetVolume(lData.totalBetVolume);
            if (typeof lData.vipCoinsCharged === 'number') setVipCoinsCharged(lData.vipCoinsCharged);
            if (Array.isArray(lData.claimedLevelMinIds)) setClaimedLevelMinIds(lData.claimedLevelMinIds);
          }
        } catch {
          // ignore
        }
      } catch {
        // Fallback silently if offline
      }
    },
    [autoAcc.displayName, autoAcc.avatarUrl]
  );

  useEffect(() => {
    fetchAllPlayerData(activeUid);
  }, [activeUid, fetchAllPlayerData]);

  // ==========================================================================
  // 2. WEBSOCKET REAL-TIME CONNECTION (Chat, Calls, Instant Balance Updates)
  // ==========================================================================
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'register', uid: activeUid }));
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'wallet_updated' && msg.wallet) {
          setWallet(msg.wallet);
          soundService.playWin(false);
        } else if (msg.type === 'notification' && msg.notification) {
          setNotifications((prev) => [msg.notification, ...prev]);
        } else if (msg.type === 'chat_message' && msg.message) {
          setChatMessages((prev) => {
            if (prev.some((m) => m.messageId === msg.message.messageId)) {
              return prev;
            }
            return [...prev, msg.message];
          });
        } else if (
          msg.type === 'friend_request' ||
          msg.type === 'friend_updated'
        ) {
          fetchAllPlayerData(activeUid);
        } else if (msg.type === 'support_updated' && msg.ticket) {
          setSupportTickets((prev) =>
            prev.map((t) =>
              t.ticketId === msg.ticket.ticketId ? msg.ticket : t
            )
          );
        } else if (msg.type === 'webrtc_offer' && msg.fromProfile && msg.sdp) {
          setIncomingCallFrom(msg.fromProfile);
          setIncomingOfferSdp(msg.sdp);
          soundService.playChestOpen();
        }
      } catch {
        // ignore malformed packets
      }
    };

    return () => {
      ws.close();
    };
  }, [activeUid, fetchAllPlayerData]);

  // ==========================================================================
  // 3. SECRET ADMIN PORTAL TRIGGERS (OPENS DIRECTLY WITHOUT ANY CODE)
  // ==========================================================================
  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === '#/secret-admin-portal') {
        setAdminConsoleOpen(true);
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        setAdminConsoleOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('hashchange', checkHash);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Live Jackpot Ticker (increments gently like Screenshot 4's 21,879,478)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setJackpotPool((prev) => prev + Math.floor(15 + Math.random() * 95));
    }, 2200);
    return () => window.clearInterval(timer);
  }, []);

  const handleClaimDailyStreakReward = async (reward: DailyStreakDayReward) => {
    const todayStr = new Date().toISOString().split('T')[0];
    let nextStreak = dailyStreak.currentStreak;

    if (!dailyStreak.lastClaimDate) {
      nextStreak = 1;
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      if (dailyStreak.lastClaimDate === yesterdayStr) {
        nextStreak = (nextStreak % 7) + 1;
      } else if (dailyStreak.lastClaimDate !== todayStr) {
        nextStreak = 1;
      }
    }

    const updatedStreak = {
      currentStreak: nextStreak,
      lastClaimDate: todayStr,
      claimedToday: true,
    };

    setDailyStreak(updatedStreak);
    try {
      localStorage.setItem('GC_DAILY_STREAK_V1', JSON.stringify(updatedStreak));
    } catch {
      // ignore
    }

    // Award tickets, energy, and Xcoins
    setTickets((t) => t + reward.tickets);
    setTotalEnergyEarned((e) => e + reward.energy);
    setWallet((prev) => ({
      ...prev,
      balance: prev.balance + reward.coins,
      totalWon: prev.totalWon + reward.coins,
    }));

    try {
      fetch('/api/lucky-wheel/reward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: activeUid,
          coins: reward.coins,
          reason: `مكافأة تسجيل الدخول اليومي - اليوم ${reward.day}`,
        }),
      }).catch(() => {});
    } catch {
      // ignore
    }

    confetti({ particleCount: 75, spread: 80, origin: { y: 0.6 } });
    showTempChestToast(
      `🎉 تم استلام مكافأة اليوم ${reward.day}! +${reward.tickets} تذكرة • +${reward.energy} طاقة • +${reward.coins.toLocaleString()} Xcoins`
    );
  };

  const handleSecretTapTrigger = () => {
    secretTapCountRef.current += 1;
    if (secretTapTimerRef.current) {
      window.clearTimeout(secretTapTimerRef.current);
    }
    if (secretTapCountRef.current >= 5) {
      secretTapCountRef.current = 0;
      soundService.playChestOpen();
      setAdminConsoleOpen(true);
      return;
    }
    secretTapTimerRef.current = window.setTimeout(() => {
      secretTapCountRef.current = 0;
    }, 2000);
  };

  // ==========================================================================
  // 4. GOOGLE AUTH & DRIVE INITIALIZATION
  // ==========================================================================
  useEffect(() => {
    const unsubscribe = initAuth((user) => {
      setGoogleUser(user);
      if (user) {
        setNeedsAuth(false);
        setActiveUid(user.uid);
        fetchAllPlayerData(user.uid, {
          email: user.email || undefined,
          displayName: user.displayName || undefined,
          avatarUrl: user.photoURL || undefined,
        });
      } else {
        setNeedsAuth(true);
      }
    });
    return () => unsubscribe();
  }, [fetchAllPlayerData]);

  // Marquee Bulb Animation Timer
  useEffect(() => {
    const intervalMs = roundPhase === 'spinning' ? 95 : 320;
    const timer = window.setInterval(() => {
      setBulbTick((t) => (t + 1) % 24);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [roundPhase]);

  // ==========================================================================
  // 5. CONTINUOUS ROUND STATE MACHINE (Betting -> Spinning -> Showtime)
  //    + Automatic 420-Account Trend Progression even when idle!
  // ==========================================================================
  const triggerRoundSpinAndShowtime = useCallback(async () => {
    if (isResolvingRef.current) return;
    isResolvingRef.current = true;

    const currentBets = { ...betsRef.current };
    const currentSaladBet = saladBetRef.current;
    const currentPizzaBet = pizzaBetRef.current;
    const currentUid = activeUidRef.current;
    const currentProfile = profileRef.current;

    const userTotalBet = (Object.values(currentBets) as number[]).reduce(
      (sum, val) => sum + val,
      0
    );

    if (userTotalBet > 0) {
      setLastRoundBets(currentBets);
    }
    setRoundJarAdded(0);

    setRoundPhase('spinning');
    setPhaseSeconds(SPINNING_DURATION_SEC);
    setWinningPlateIndex(null);
    setWinningOutcome(null);
    setSpinTargetIndex(null);
    soundService.playWheelTick(0.1);

    let resolvedOutcome: OutcomeFoodId = 'chick';
    let resolvedWin = 0;
    let resolvedRoundNum = roundNumber;

    try {
      const res = await fetch('/api/game/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: currentUid,
          bets: currentBets,
          saladBet: currentSaladBet,
          pizzaBet: currentPizzaBet,
          isFever: false,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const serverRound: OnlineGameRound = data.round;
        resolvedOutcome = serverRound.winningItem;
        resolvedWin = userTotalBet > 0 ? serverRound.totalWin : 0;
        resolvedRoundNum = serverRound.roundNumber;

        if (userTotalBet > 0 && data.wallet) {
          setWallet(data.wallet);
          syncProfileAndWalletToFirestore(currentProfile, data.wallet).catch(
            () => {}
          );
        }
        setHistory((prev) => {
          const filtered = prev.filter((r) => r.roundId !== serverRound.roundId);
          return [serverRound, ...filtered.slice(0, 39)];
        });
        setRoundNumber(serverRound.roundNumber + 1);
      } else {
        throw new Error('Fallback local spin');
      }
    } catch {
      // Realistic local roll with rare Golden Fish Jackpot, repeats, meats, pizza, salad, and veggies
      const r = Math.random() * 100;
      if (r < 1.8) resolvedOutcome = 'golden_fish'; // 1.8% Ultra-rare 100x Jackpot!
      else if (r < 6.8) resolvedOutcome = 'salad';
      else if (r < 10.8) resolvedOutcome = 'pizza';
      else if (r < 28) resolvedOutcome = 'tomato';
      else if (r < 46) resolvedOutcome = 'pepper';
      else if (r < 64) resolvedOutcome = 'carrot';
      else if (r < 82) resolvedOutcome = 'corn';
      else if (r < 92) resolvedOutcome = 'shrimp';
      else if (r < 96.5) resolvedOutcome = 'fish';
      else if (r < 98.5) resolvedOutcome = 'cow';
      else resolvedOutcome = 'chick';

      if (userTotalBet > 0) {
        if (resolvedOutcome === 'golden_fish') {
          const directJackpotBet = currentBets.golden_fish || 0;
          const plateSubstituteBet =
            jackpotPlateIndex === 4 ? (currentBets.fish || 0) : 0;
          resolvedWin = (directJackpotBet + plateSubstituteBet) * 100;
        } else if (resolvedOutcome === 'salad') {
          resolvedWin =
            ((currentBets.tomato || 0) +
              (currentBets.pepper || 0) +
              (currentBets.carrot || 0) +
              (currentBets.corn || 0)) *
            5;
        } else if (resolvedOutcome === 'pizza') {
          resolvedWin =
            (currentBets.shrimp || 0) * 10 +
            (currentBets.fish || 0) * 15 +
            (currentBets.cow || 0) * 25 +
            (currentBets.chick || 0) * 45 +
            (currentBets.golden_fish || 0) * 100;
        } else {
          const itemMeta = FOOD_ITEMS.find((f) => f.id === resolvedOutcome);
          resolvedWin =
            (currentBets[resolvedOutcome as FoodId] || 0) *
            (itemMeta?.multiplier || 5);
        }

        setWallet((prev) => ({
          ...prev,
          balance: prev.balance - userTotalBet + resolvedWin,
          totalWon: prev.totalWon + resolvedWin,
          roundsPlayed: prev.roundsPlayed + 1,
        }));
      }

      const fallbackRound: OnlineGameRound = {
        roundId: `RND-${resolvedRoundNum}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        roundNumber: resolvedRoundNum,
        uid: currentUid,
        playerId: currentProfile.playerId,
        bets: currentBets,
        totalBet: userTotalBet,
        winningItem: resolvedOutcome,
        winningPlateIndex: 0,
        multiplier: (OUTCOME_META[resolvedOutcome]?.multiplierNum || 5) * (loyaltyState.luckyTreatRounds > 0 ? 2 : 1),
        totalWin: resolvedWin,
        netProfit: resolvedWin - userTotalBet,
        createdAt: new Date().toISOString(),
      };
      setHistory((prev) => {
        const filtered = prev.filter((r) => r.roundId !== fallbackRound.roundId);
        return [fallbackRound, ...filtered.slice(0, 39)];
      });
      setRoundNumber((r) => r + 1);
    }

    // Target index on the 8 plates
    let targetPlateIdx = FOOD_ITEMS.findIndex((f) => f.id === resolvedOutcome);
    if (targetPlateIdx < 0) {
      if (resolvedOutcome === 'golden_fish') {
        targetPlateIdx = jackpotPlateIndex !== null ? jackpotPlateIndex : 4;
      } else {
        targetPlateIdx = resolvedOutcome === 'pizza' ? 0 : 1;
      }
    }

    const totalSteps = 16 + targetPlateIdx;
    const calculatedSpinDurationMs = (totalSteps + 1) * 135;
    setSpinTargetIndex(targetPlateIdx);
    setSpinDurationMs(calculatedSpinDurationMs);
    let step = 0;

    if (spinIntervalRef.current) {
      window.clearInterval(spinIntervalRef.current);
    }

    spinIntervalRef.current = window.setInterval(() => {
      const currentIdx = step % 8;
      setActivePlateIndex(currentIdx);
      soundService.playWheelTick(step / totalSteps);
      step += 1;

      if (step > totalSteps) {
        if (spinIntervalRef.current) {
          window.clearInterval(spinIntervalRef.current);
          spinIntervalRef.current = null;
        }

        setWinningPlateIndex(targetPlateIdx);
        setWinningOutcome(resolvedOutcome);

        // Update Lucky Treat state (decrement if active)
        setLoyaltyState((prev) => {
          const wasActive = prev.luckyTreatRounds > 0;
          const nextRounds = Math.max(0, prev.luckyTreatRounds - 1);
          
          if (wasActive && nextRounds === 0) {
            showTempChestToast('✨ انتهت جولة المكافأة Lucky Treat! العب بذكاء للفوز بها مرة أخرى!');
          }
          
          return { ...prev, luckyTreatRounds: nextRounds };
        });

        // ====================================================================
        // 40% DAILY JACKPOT COMPENSATION SYSTEM (نظام تعويض الجاكبوت 40% يومياً)
        // Triggers 40% of the time when the player bets (whether winning or losing!)
        // Awards luck-based compensation ("أنا وحظي"): partial (40%-85%), full (1x-1.6x),
        // or multiples (2x up to 12x) of what the player won or lost!
        // ====================================================================
        let jackpotCompCoins = 0;
        let jackpotCompLabel = '';
        if (userTotalBet > 0) {
          const isBonusActive = loyaltyState.luckyTreatRounds > 0;
          const bonusMultiplier = isBonusActive ? 2 : 1;
          
          if (isBonusActive) {
             resolvedWin *= 2; // Doubled win!
          }

          const isJackpotCompTriggered =
            resolvedOutcome === 'golden_fish' || Math.random() < 0.4;
          if (isJackpotCompTriggered) {
            const wasWinningBeforeComp = resolvedWin > 0;
            const baseRefAmount = wasWinningBeforeComp
              ? Math.max(resolvedWin, userTotalBet)
              : Math.max(
                  userTotalBet,
                  Math.min(
                    wallet.totalLost > 0 ? wallet.totalLost : userTotalBet,
                    userTotalBet * 2.5
                  )
                );

            const luckRoll = Math.random() * 100;
            let luckFactor = 1.0;
            if (luckRoll < 25) {
              // 25% chance: Partial luck compensation (40% - 85% of win/loss)
              luckFactor = 0.4 + Math.random() * 0.45;
              const pct = Math.round(luckFactor * 100);
              jackpotCompLabel = wasWinningBeforeComp
                ? `مكافأة جاكبوت إضافية (${pct}%)`
                : `تعويض جاكبوت جزئي (${pct}%)`;
            } else if (luckRoll < 50) {
              // 25% chance: Full / Plus compensation (1.0x - 1.6x)
              luckFactor = 1.0 + Math.random() * 0.6;
              jackpotCompLabel = wasWinningBeforeComp
                ? `تعويض جاكبوت كامل (×${luckFactor.toFixed(1)})`
                : `تعويض خسارة كامل (×${luckFactor.toFixed(1)})`;
            } else if (luckRoll < 80) {
              // 30% chance: Double / Triple Multiples (2.0x - 3.5x)
              luckFactor = 2.0 + Math.random() * 1.5;
              jackpotCompLabel = `تعويض جاكبوت مضاعف (×${luckFactor.toFixed(1)})`;
            } else if (luckRoll < 95) {
              // 15% chance: Super Multiples (4.0x - 6.5x)
              luckFactor = 4.0 + Math.random() * 2.5;
              jackpotCompLabel = `سوبر تعويض جاكبوت (×${luckFactor.toFixed(1)})`;
            } else {
              // 5% chance: Mega Multiples (8.0x - 12.0x)
              luckFactor = 8.0 + Math.random() * 4.0;
              jackpotCompLabel = `انفجار تعويض الجاكبوت (×${luckFactor.toFixed(1)})`;
            }

            jackpotCompCoins = Math.max(
              500,
              Math.round(baseRefAmount * luckFactor)
            );
            resolvedWin += jackpotCompCoins;

            // Credit the Jackpot Compensation directly to the player's wallet
            setWallet((prev) => {
              // Apply Lucky Treat 2x multiplier if active
              const isBonusActive = loyaltyState.luckyTreatRounds > 0;
              const bonusMultiplier = isBonusActive ? 2 : 1;
              const compAmount = Math.round(jackpotCompCoins * bonusMultiplier);
              
              const nextWallet: OnlineWallet = {
                ...prev,
                balance: prev.balance + compAmount,
                totalWon: prev.totalWon + compAmount,
                updatedAt: new Date().toISOString(),
              };
              syncProfileAndWalletToFirestore(currentProfile, nextWallet).catch(
                () => {}
              );
              return nextWallet;
            });

            // Adjust live Jackpot pool display
            setJackpotPool((prev) =>
              Math.max(15000000, prev - Math.min(jackpotCompCoins, 2500000))
            );
          }
        }

        if (resolvedWin > 0) {
          const currentMult = OUTCOME_META[resolvedOutcome]?.multiplierNum || 5;
          const vipBonusWin =
            vipStatus.currentTier.winBonusPercent > 0
              ? Math.round(
                  resolvedWin * (vipStatus.currentTier.winBonusPercent / 100)
                )
              : 0;
          const finalTotalWin = resolvedWin + vipBonusWin;
          resolvedWin = finalTotalWin;

          if (vipBonusWin > 0) {
            setWallet((prev) => {
              // Apply Lucky Treat bonus to vip bonus as well? 
              // Actually, resolvedWin already included the Lucky Treat bonus if we apply it to base win.
              // Let's ensure the main wallet update handles it.
              const nextWallet: OnlineWallet = {
                ...prev,
                balance: prev.balance + vipBonusWin,
                totalWon: prev.totalWon + vipBonusWin,
                updatedAt: new Date().toISOString(),
              };
              syncProfileAndWalletToFirestore(currentProfile, nextWallet).catch(
                () => {}
              );
              return nextWallet;
            });
          }

          setLoyaltyState((prev) => {
            const isWin = finalTotalWin > 0;
            const newWinStreak = isWin ? (prev.currentWinStreak || 0) + 1 : 0;
            
            // Track Master Bet Selection: betting on a high multiplier 5 times in a row
            const hasHighMultBet = Object.entries(currentBets).some(([foodId, amount]) => {
              if (amount <= 0) return false;
              const itemIdx = FOOD_ITEMS.findIndex(f => f.id === foodId);
              const isJackpot = jackpotPlateIndex !== null && itemIdx === jackpotPlateIndex;
              if (isJackpot) return true;
              const meta = OUTCOME_META[foodId as OutcomeFoodId];
              return meta && meta.multiplierNum >= 10;
            });
            const newHighMultStreak = hasHighMultBet ? (prev.highMultBetsInARow || 0) + 1 : 0;

            // Lucky Treat Trigger Logic: same food 3 times in a row
            let newConsecutiveCount = prev.consecutiveFoodCount || 0;
            let newLuckyTreatRounds = prev.luckyTreatRounds || 0;
            
            if (resolvedOutcome === prev.lastLandedFoodId && resolvedOutcome !== null) {
              newConsecutiveCount += 1;
            } else {
              newConsecutiveCount = 0;
            }

            if (newConsecutiveCount >= 2) { // 3 in a row
              newLuckyTreatRounds = 5;
              newConsecutiveCount = 0;
              soundService.playLuckyTreatTrigger();
              confetti({ particleCount: 150, spread: 100, origin: { y: 0.5 } });
              showTempChestToast('✨ جولة Lucky Treat المذهلة! 5 جولات من الأرباح المضاعفة x2! 🍭');
            }

            return {
              ...prev,
              highestMultiplierHit: Math.max(
                prev.highestMultiplierHit,
                currentMult
              ),
              comboWinsCount:
                resolvedOutcome === 'salad' || resolvedOutcome === 'pizza'
                  ? prev.comboWinsCount + 1
                  : prev.comboWinsCount,
              jackpotWinsCount:
                resolvedOutcome === 'golden_fish' || jackpotCompCoins > 0
                  ? prev.jackpotWinsCount + 1
                  : prev.jackpotWinsCount,
              currentWinStreak: newWinStreak,
              highMultBetsInARow: newHighMultStreak,
              consecutiveFoodCount: newConsecutiveCount,
              luckyTreatRounds: newLuckyTreatRounds,
              lastLandedFoodId: resolvedOutcome,
            };
          });

          if (resolvedOutcome === 'golden_fish') {
            soundService.playGoldenFishJackpotWin();
            showTempChestToast(
              `👑 يا سلام! فوز أسطوري بجاكبوت السمكة الذهبية + ${jackpotCompLabel}: +${finalTotalWin.toLocaleString()} عملة! 🌟`
            );
          } else if (jackpotCompCoins > 0) {
            soundService.playGoldenFishJackpotWin();
            showTempChestToast(
              `🎰 ${jackpotCompLabel}! منحك الجاكبوت +${jackpotCompCoins.toLocaleString()} عملة ذهبية (إجمالي الفوز: ${finalTotalWin.toLocaleString()})!`
            );
          } else {
            soundService.playWin(finalTotalWin >= userTotalBet * 15);
          }
          setTotalWins((w) => w + 1);
          setBiggestWin((b) => Math.max(b, finalTotalWin));
          setTodayWon((tw) => tw + finalTotalWin);

          setUserBestFoodId((prevFood) => {
            const prevMult = OUTCOME_META[prevFood]?.multiplierNum || 5;
            return currentMult >= prevMult ? resolvedOutcome : prevFood;
          });

          if (
            finalTotalWin >= userTotalBet * 2 ||
            resolvedOutcome === 'golden_fish' ||
            jackpotCompCoins > 0
          ) {
            confetti({ particleCount: 110, spread: 85, origin: { y: 0.55 } });
          }
        } else if (userTotalBet > 0) {
          soundService.playLoss();
        }

        // Pick 3 Diverse Accounts from the 420-account pool (inserts user if user won big!)
        const { top3: diverseTop3 } = pickRoundTop3Winners(
          resolvedOutcome,
          {
            displayName: currentProfile.displayName,
            avatarUrl:
              currentProfile.avatarUrl || ILLUSTRATED_AVATAR_GALLERY[0],
          },
          resolvedWin
        );

        // Automatically advance the Daily Top 15 Trend Leaderboard even if no human is playing
        setBotLeaderboard((prevBoard) => {
          const updated = prevBoard.map((entry, idx) => {
            if ((resolvedRoundNum + idx) % 4 === 0) {
              const bonus =
                (OUTCOME_META[resolvedOutcome]?.multiplierNum || 5) *
                (idx === 0 ? 100000 : 50000);
              return {
                ...entry,
                todayTotalWon: entry.todayTotalWon + bonus,
              };
            }
            return entry;
          });
          updated.sort((a, b) => b.todayTotalWon - a.todayTotalWon);
          return updated;
        });

        setShowtimeSummary({
          roundNumber: resolvedRoundNum,
          winningItem: resolvedOutcome,
          userBet: userTotalBet,
          userWin: resolvedWin,
          jackpotCompCoins,
          jackpotCompLabel,
          topWinners: diverseTop3,
        });

        // Transition to 5-second Showtime Overlay
        setRoundPhase('showtime');
        setPhaseSeconds(SHOWTIME_DURATION_SEC);
        isResolvingRef.current = false;
      }
    }, 135);
  }, [roundNumber, vipStatus.currentTier.winBonusPercent, wallet.totalLost]);

  // Master 1-Second Phase Ticker
  useEffect(() => {
    const timer = window.setInterval(() => {
      setPhaseSeconds((prev) => {
        if (prev > 1) {
          if (roundPhase === 'betting' && prev <= 4) {
            soundService.playWheelTick(0.2);
          }
          return prev - 1;
        }

        if (roundPhase === 'betting') {
          triggerRoundSpinAndShowtime();
          return SPINNING_DURATION_SEC;
        }

        if (roundPhase === 'showtime') {
          setRoundPhase('betting');
          setActivePlateIndex(null);
          setWinningPlateIndex(null);
          setWinningOutcome(null);
          setBets({ ...EMPTY_BETS });
          setSaladBet(0);
          setPizzaBet(0);

          // 40% daily frequency for Jackpot Fish to appear in the dishes
          const hasJackpotThisRound = Math.random() < 0.4;
          if (hasJackpotThisRound) {
            setJackpotPlateIndex(4);
            soundService.playJackpotFishAppear();
          } else {
            setJackpotPlateIndex(null);
          }

          return BETTING_DURATION_SEC;
        }

        return prev;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [roundPhase, triggerRoundSpinAndShowtime]);

  // ==========================================================================
  // 6. BETTING HANDLERS + AUTOMATIC ENERGY & TICKET ACCUMULATION
  //    Every 1,000 bet = +1 Energy ⚡ | Every 10 Energy = +1 Ticket 🎟️
  // ==========================================================================
  const totalBet = (Object.values(bets) as number[]).reduce(
    (sum, val) => sum + val,
    0
  );

  // Calculate live Expected Win (الربح المتوقع) including rare 100x Golden Fish Jackpot
  const expectedWinStats = React.useMemo(() => {
    const stakedPlates: Array<{
      id: OutcomeFoodId;
      nameAr: string;
      betAmount: number;
      multiplier: number;
      expectedWin: number;
      category: FoodCategory;
    }> = [];

    FOOD_ITEMS.forEach((item, idx) => {
      const isJackpot = jackpotPlateIndex === idx;
      const bAmt = isJackpot
        ? (bets.golden_fish || bets[item.id] || 0)
        : (bets[item.id] || 0);

      if (bAmt > 0) {
        stakedPlates.push({
          id: isJackpot ? 'golden_fish' : item.id,
          nameAr: isJackpot ? 'سمكة الجاكبوت 👑' : item.nameAr,
          betAmount: bAmt,
          multiplier: isJackpot ? 100 : item.multiplier,
          expectedWin: bAmt * (isJackpot ? 100 : item.multiplier),
          category: item.category,
        });
      }
    });

    if (
      bets.golden_fish > 0 &&
      !stakedPlates.some((p) => p.id === 'golden_fish')
    ) {
      stakedPlates.push({
        id: 'golden_fish',
        nameAr: 'سمكة الجاكبوت 👑',
        betAmount: bets.golden_fish,
        multiplier: 100,
        expectedWin: bets.golden_fish * 100,
        category: 'meat',
      });
    }

    if (stakedPlates.length === 0) {
      return {
        stakedPlates: [],
        minExpectedWin: 0,
        maxSingleWin: 0,
        saladComboWin: 0,
        pizzaComboWin: 0,
        maxComboWin: 0,
      };
    }

    const singleWins = stakedPlates.map((p) => p.expectedWin);
    const minExpectedWin = Math.min(...singleWins);
    const maxSingleWin = Math.max(...singleWins);

    const saladComboWin =
      ((bets.tomato || 0) +
        (bets.pepper || 0) +
        (bets.carrot || 0) +
        (bets.corn || 0)) *
      5;
    const pizzaComboWin =
      (bets.shrimp || 0) * 10 +
      (bets.fish || 0) * 15 +
      (bets.cow || 0) * 25 +
      (bets.chick || 0) * 45 +
      (bets.golden_fish || 0) * 100;
    const maxComboWin = Math.max(maxSingleWin, saladComboWin, pizzaComboWin);

    return {
      stakedPlates,
      minExpectedWin,
      maxSingleWin,
      saladComboWin,
      pizzaComboWin,
      maxComboWin,
    };
  }, [bets, jackpotPlateIndex]);

  const awardEnergyForBet = (betAmount: number) => {
    const energyGained = Math.max(1, Math.floor(betAmount / 1000));
    setTotalEnergyEarned((prev) => prev + energyGained);
    setJackpotPool((prev) => prev + Math.max(50, Math.floor(betAmount * 0.05)));

    // Track cumulative betting volume for progressive Account Level EXP
    setTotalBetVolume((prev) => prev + betAmount);
    setRoundBetVolumeAdded((prev) => prev + betAmount);

    // Exact rule: Every 500,000 bet puts 10,000 into the Golden Coin Jar (2% ratio: 500K -> 10K)
    const jarGain = Math.floor((betAmount * 10000) / 500000);
    if (jarGain > 0) {
      setRoundJarAdded((prev) => prev + jarGain);
      setJarCoins((prev) => {
        const next = prev + jarGain;
        if (prev < GOLDEN_JAR_TARGET_COINS && next >= GOLDEN_JAR_TARGET_COINS) {
          showTempChestToast(
            '🏺 اكتمل البرطمان الذهبي (400,000 عملة)! افتح البرطمان واضغط على "مرحبا بكم في متجرنا" لسحب الـ 400 ألف فوراً!'
          );
        } else if (betAmount >= 500000) {
          showTempChestToast(
            `🏺 تمت إضافة +${jarGain.toLocaleString()} عملة إلى البرطمان الذهبي! (${next.toLocaleString()} / 400,000)`
          );
        }
        return next;
      });
    }

    setEnergyRemainder((prevRem) => {
      const combined = prevRem + energyGained;
      const newTickets = Math.floor(combined / 10);
      if (newTickets > 0) {
        setTickets((t) => t + newTickets);
      }
      return combined % 10;
    });
  };

  const handlePlateClick = (index: number) => {
    if (roundPhase !== 'betting') return;
    const food = FOOD_ITEMS[index];
    if (!food) return;

    setSelectedPlateIndex(index);

    // Unlimited betting (ما لا نهاية) — no VIP cap, only checked against available wallet balance
    if (wallet.balance - totalBet < selectedChip) {
      soundService.playLoss();
      setWalletModalTab('xcoins_center');
      setWalletModalOpen(true);
      return;
    }

    const isJackpotPlate = jackpotPlateIndex === index;
    const foodIdToBet: FoodId = isJackpotPlate ? 'golden_fish' : food.id;

    soundService.playPlateBet(index);
    if (isJackpotPlate) {
      soundService.playJackpotFishAppear();
    }

    setBets((prev) => ({
      ...prev,
      [foodIdToBet]: (prev[foodIdToBet] || 0) + selectedChip,
    }));
    awardEnergyForBet(selectedChip);
  };

  const handleComboBet = (category: FoodCategory) => {
    if (roundPhase !== 'betting') return;
    const matchingFoods = FOOD_ITEMS.filter((f) => f.category === category);
    const totalCost = selectedChip * matchingFoods.length;

    // Unlimited betting (ما لا نهاية) — no VIP cap, only checked against available wallet balance
    if (wallet.balance - totalBet < totalCost) {
      soundService.playLoss();
      setWalletModalTab('xcoins_center');
      setWalletModalOpen(true);
      return;
    }

    soundService.playChipPlace();
    setBets((prev) => {
      const next = { ...prev };
      matchingFoods.forEach((f) => {
        next[f.id] = (next[f.id] || 0) + selectedChip;
      });
      return next;
    });

    if (category === 'veg') {
      setSaladBet((s) => s + selectedChip);
    } else {
      setPizzaBet((p) => p + selectedChip);
    }
    awardEnergyForBet(totalCost);
  };

  const handleClearBets = () => {
    if (roundPhase !== 'betting' || totalBet === 0) return;
    soundService.playButtonClick();
    if (roundJarAdded > 0) {
      setJarCoins((prev) => Math.max(0, prev - roundJarAdded));
      setRoundJarAdded(0);
    }
    if (roundBetVolumeAdded > 0) {
      setTotalBetVolume((prev) => Math.max(0, prev - roundBetVolumeAdded));
      setRoundBetVolumeAdded(0);
    }
    setBets({ ...EMPTY_BETS });
    setSaladBet(0);
    setPizzaBet(0);
  };

  // ==========================================================================
  // 7. LUCKY WHEEL SPIN COMPLETION HANDLER
  // ==========================================================================
  const handleLuckyWheelSpinComplete = async (
    ticketCost: number,
    prize: LuckyWheelSlice
  ) => {
    setTickets((prev) => Math.max(0, prev - ticketCost));

    if (prize.type === 'coins' && prize.coinsAmount) {
      const coinsWon = prize.coinsAmount;
      setTodayWon((prev) => prev + coinsWon);
      setBiggestWin((prev) => Math.max(prev, coinsWon));
      try {
        const res = await fetch('/api/lucky-wheel/reward', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: activeUid,
            coins: coinsWon,
            reason: `جائزة عجلة الحظ: ${prize.labelAr}`,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setWallet(data.wallet);
        } else {
          setWallet((prev) => ({ ...prev, balance: prev.balance + coinsWon }));
        }
      } catch {
        setWallet((prev) => ({ ...prev, balance: prev.balance + coinsWon }));
      }
      showTempChestToast(
        `🎡 مبروك! ربحت +${coinsWon.toLocaleString()} Xcoins من عجلة الحظ!`
      );
    } else if (prize.type === 'tickets' && prize.ticketsAmount) {
      setTickets((prev) => prev + prize.ticketsAmount!);
      showTempChestToast(
        `🎟️ مبروك! ربحت +${prize.ticketsAmount} تذاكر حظ إضافية!`
      );
    } else if (prize.type === 'frame' && prize.frameId) {
      const fId = prize.frameId;
      setUnlockedFrames((prev) => (prev.includes(fId) ? prev : [...prev, fId]));
      setEquippedFrameId(fId);
      showTempChestToast(
        `🖼️ مبروك! تم فتح وتفعيل ${prize.labelAr} لحسابك!`
      );
    }
  };

  // ==========================================================================
  // 7B. LUCKY SPIN COIN MINI-GAME COMPLETION HANDLER
  // ==========================================================================
  const handleCoinLuckySpinComplete = async (
    coinCost: number,
    rewardCoins: number,
    prizeLabelAr: string
  ) => {
    const netDelta = rewardCoins - coinCost;

    // Optimistic balance update
    setWallet((prev) => {
      const nextWallet: OnlineWallet = {
        ...prev,
        balance: Math.max(0, prev.balance + netDelta),
        totalWon: prev.totalWon + (netDelta > 0 ? netDelta : 0),
        totalLost: prev.totalLost + (netDelta < 0 ? Math.abs(netDelta) : 0),
        updatedAt: new Date().toISOString(),
      };
      syncProfileAndWalletToFirestore(profileRef.current, nextWallet).catch(
        () => {}
      );
      return nextWallet;
    });

    if (rewardCoins > 0) {
      setTodayWon((prev) => prev + rewardCoins);
      setBiggestWin((prev) => Math.max(prev, rewardCoins));
    }

    // Record local transaction log
    const tx: OnlineTransaction = {
      transactionId: `TX-LSPIN-${Date.now()}`,
      uid: activeUid,
      playerId: profile.playerId,
      type: netDelta >= 0 ? 'win' : 'bet',
      amount: Math.abs(netDelta),
      balanceAfter: Math.max(0, wallet.balance + netDelta),
      reason: `سبين الحظ المصغر (${prizeLabelAr}) — رهان ${coinCost.toLocaleString()} وربح ${rewardCoins.toLocaleString()}`,
      executedBy: profile.displayName || 'Player',
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => [tx, ...prev]);

    // Sync net delta with backend if non-zero
    if (netDelta !== 0) {
      try {
        await fetch('/api/lucky-wheel/reward', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: activeUid,
            coins: netDelta,
            reason: `سبين الحظ المصغر: ${prizeLabelAr}`,
          }),
        });
      } catch {
        // Fallback already applied to local & Firestore state
      }
    }

    if (rewardCoins >= coinCost) {
      showTempChestToast(
        `🎰 سبين الحظ (${prizeLabelAr}): ربحت +${rewardCoins.toLocaleString()} Xcoins!`
      );
    } else {
      showTempChestToast(
        `🍀 سبين الحظ (${prizeLabelAr}): استرددت +${rewardCoins.toLocaleString()} Xcoins — جرب حظك مجدداً!`
      );
    }
  };

  // ==========================================================================
  // 8. MILESTONE CHEST HANDLER (20M, 50M, 100M, 200M, 500M based on todayWon)
  // ==========================================================================
  const handleClaimChest = async (chestId: string) => {
    const target = chests.find((c) => c.id === chestId);
    if (!target) return;

    if (target.claimedToday) {
      showTempChestToast(`✅ تم فتح واستلام ${target.titleAr} بالفعل اليوم!`);
      return;
    }

    if (todayWon < target.requiredTodayWin) {
      soundService.playLoss();
      showTempChestToast(
        `🔒 يفتح ${target.titleAr} عندما يصل (فائز اليوم) إلى ${target.requiredTodayWin.toLocaleString()} Xcoins! (حاليًا: ${todayWon.toLocaleString()})`
      );
      return;
    }

    soundService.playChestOpen();
    confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });

    setChests((prev) =>
      prev.map((c) => (c.id === chestId ? { ...c, claimedToday: true } : c))
    );

    try {
      const res = await fetch('/api/lucky-wheel/reward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: activeUid,
          coins: target.rewardCoins,
          reason: `جائزة ${target.titleAr}`,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setWallet(data.wallet);
      } else {
        setWallet((prev) => ({
          ...prev,
          balance: prev.balance + target.rewardCoins,
        }));
      }
    } catch {
      setWallet((prev) => ({
        ...prev,
        balance: prev.balance + target.rewardCoins,
      }));
    }

    showTempChestToast(
      `🎉 مبروك! تم فتح ${target.titleAr} وإضافة +${target.rewardCoins.toLocaleString()} Xcoins لرصيدك!`
    );
  };

  // ==========================================================================
  // 8B. VIP LOYALTY & ACHIEVEMENTS HANDLERS
  // ==========================================================================
  const creditRewardCoinsAndSync = async (coins: number, reason: string) => {
    if (coins <= 0) return;
    setWallet((prev) => {
      const nextWallet: OnlineWallet = {
        ...prev,
        balance: prev.balance + coins,
        totalWon: prev.totalWon + coins,
        updatedAt: new Date().toISOString(),
      };
      syncProfileAndWalletToFirestore(profileRef.current, nextWallet).catch(
        () => {}
      );
      return nextWallet;
    });
    try {
      await fetch('/api/lucky-wheel/reward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: activeUid, coins, reason }),
      });
    } catch {
      // Fallback already persisted to local state & Firestore
    }
  };

  const handleClaimVipTierBonus = (tier: VipTierConfig) => {
    if (loyaltyState.claimedVipTierIds.includes(tier.id)) return;
    soundService.playChestOpen();
    confetti({ particleCount: 80, spread: 75, origin: { y: 0.6 } });
    setLoyaltyState((prev) => ({
      ...prev,
      claimedVipTierIds: [...prev.claimedVipTierIds, tier.id],
      equippedCatCosmetic: tier.catCosmetic.id,
      equippedPlatformCosmetic: tier.platformCosmetic.id,
      equippedBettingFlair: tier.bettingFlair.id,
    }));
    setTickets((t) => t + tier.rewardTickets);
    creditRewardCoinsAndSync(
      tier.rewardCoins,
      `هدية ترقية رتبة ${tier.nameAr}`
    );
    showTempChestToast(
      `👑 مبروك ترقية ${tier.nameAr}! استلمت +${tier.rewardCoins.toLocaleString()} Xcoins وتم تفعيل مظهر القط وإطار المنصة وتوهج الرهان الحصري!`
    );
  };

  const handleClaimDailyVipRebate = (tier: VipTierConfig) => {
    const todayStr = getTodayDateString();
    if (loyaltyState.lastDailyVipRebateDate === todayStr) return;
    soundService.playChestOpen();
    confetti({ particleCount: 60, spread: 65, origin: { y: 0.6 } });
    setLoyaltyState((prev) => ({
      ...prev,
      lastDailyVipRebateDate: todayStr,
    }));
    creditRewardCoinsAndSync(
      tier.dailyRebateCoins,
      `مكافأة الـ VIP اليومية (${tier.nameAr})`
    );
    showTempChestToast(
      `🎁 تم استلام مكافأة ${tier.nameAr} اليومية: +${tier.dailyRebateCoins.toLocaleString()} Xcoins!`
    );
  };

  const handleChargeVipWithCoins = (coinsAmount: number) => {
    if (coinsAmount <= 0) return;
    if (wallet.balance < coinsAmount) {
      soundService.playLoss();
      showTempChestToast(
        '⚠️ رصيد عملاتك الحالي غير كافٍ لشحن هذه الباقة — اشحن محفظتك أولاً!'
      );
      setVipModalOpen(false);
      setWalletModalTab('xcoins_center');
      setWalletModalOpen(true);
      return;
    }
    soundService.playChestOpen();
    confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
    setWallet((prev) => {
      const nextWallet: OnlineWallet = {
        ...prev,
        balance: Math.max(0, prev.balance - coinsAmount),
        updatedAt: new Date().toISOString(),
      };
      syncProfileAndWalletToFirestore(profileRef.current, nextWallet).catch(
        () => {}
      );
      return nextWallet;
    });
    setVipCoinsCharged((prev) => prev + coinsAmount);
    showTempChestToast(
      `👑 تم شحن الـ VIP بمبلغ ${coinsAmount.toLocaleString()} عملة ذهبية وترقية نقاط أرستقراطيتك فوراً!`
    );
  };

  const handleEquipCatCosmetic = (cosmeticId: CatCosmeticId) => {
    setLoyaltyState((prev) => ({
      ...prev,
      equippedCatCosmetic: cosmeticId,
    }));
    showTempChestToast('🐱 تم تجهيز إكسسوار القط الملكي الجديد بنجاح!');
  };

  const handleEquipPlatformCosmetic = (cosmeticId: PlatformCosmeticId) => {
    setLoyaltyState((prev) => ({
      ...prev,
      equippedPlatformCosmetic: cosmeticId,
    }));
    showTempChestToast('🎡 تم تجهيز إطار ومنصة العجلة الجديدة بنجاح!');
  };

  const handleEquipBettingFlair = (flairId: BettingFlairId) => {
    setLoyaltyState((prev) => ({
      ...prev,
      equippedBettingFlair: flairId,
    }));
    showTempChestToast('✨ تم تجهيز توهج أزرار وفيشات الرهان الحصري بنجاح!');
  };

  const handleClaimAchievement = (achievement: AchievementConfig) => {
    if (loyaltyState.claimedAchievementIds.includes(achievement.id)) return;
    soundService.playChestOpen();
    confetti({ particleCount: 85, spread: 80, origin: { y: 0.58 } });
    setLoyaltyState((prev) => ({
      ...prev,
      claimedAchievementIds: [...prev.claimedAchievementIds, achievement.id],
      equippedBadgeId: prev.equippedBadgeId || achievement.id,
    }));
    setTickets((t) => t + achievement.rewardTickets);
    creditRewardCoinsAndSync(
      achievement.rewardCoins,
      `إنجاز: ${achievement.titleAr}`
    );
    showTempChestToast(
      `🏆 إنجاز جديد (${achievement.titleAr})! +${achievement.rewardCoins.toLocaleString()} Xcoins • +${achievement.rewardTickets} تذكرة • وسام ${achievement.badgeEmoji}`
    );
  };

  const handleEquipBadge = (badgeId: string | null) => {
    setLoyaltyState((prev) => ({
      ...prev,
      equippedBadgeId: badgeId,
    }));
    if (badgeId) {
      const b = GAME_ACHIEVEMENTS.find((a) => a.id === badgeId);
      if (b) {
        showTempChestToast(`🎖️ تم عرض وسام (${b.badgeTitleAr}) بجانب اسمك!`);
      }
    } else {
      showTempChestToast('تم إخفاء الوسام من الملف الشخصي.');
    }
  };

  // ==========================================================================
  // 9. WALLET, RECHARGE, FRIENDS, SUPPORT & DRIVE HANDLERS
  // ==========================================================================
  const buildSaveState = useCallback((): PlayerSaveState => {
    return {
      version: 5,
      balance: wallet.balance,
      roundNumber,
      energy: totalEnergyEarned,
      isFeverActive,
      totalWins,
      totalRoundsPlayed: wallet.roundsPlayed,
      biggestWin,
      history: history.slice(0, 30),
      claimedChestIds: chests.filter((c) => c.claimedToday).map((c) => c.id),
      lastDailyDate,
      updatedAt: new Date().toISOString(),
    };
  }, [
    wallet.balance,
    wallet.roundsPlayed,
    roundNumber,
    totalEnergyEarned,
    isFeverActive,
    totalWins,
    biggestWin,
    history,
    chests,
    lastDailyDate,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(buildSaveState()));
    } catch {
      // ignore
    }
  }, [buildSaveState]);

  const handleInstantRecharge = async (
    amount: number,
    targetPlayerId?: string
  ) => {
    try {
      const res = await fetch('/api/wallet/instant-recharge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: activeUid,
          amount,
          targetPlayerId: targetPlayerId || profile.playerId,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setWallet(data.wallet);
        if (data.transaction) {
          setTransactions((prev) => [data.transaction, ...prev]);
        }
        soundService.playChestOpen();
        confetti({ particleCount: 55, spread: 65, origin: { y: 0.6 } });
        showTempChestToast(
          `⚡ تم شحن +${amount.toLocaleString()} Xcoins في حسابك فوراً!`
        );
        return;
      }
    } catch {
      // Fallback local credit
    }
    setWallet((prev) => ({ ...prev, balance: prev.balance + amount }));
    soundService.playChestOpen();
    showTempChestToast(
      `⚡ تم شحن +${amount.toLocaleString()} Xcoins في حسابك فوراً!`
    );
  };

  const handleSubmitCoinRequest = async (
    amount: number,
    note: string,
    paymentMethod?: string,
    senderAccount?: string,
    transactionReceiptId?: string
  ) => {
    const res = await fetch('/api/coins/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid: activeUid,
        amount,
        note,
        paymentMethod,
        senderAccount,
        transactionReceiptId,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setCoinRequests((prev) => [data.request, ...prev]);
      mirrorCoinRequestToFirestore(data.request).catch(() => {});
      soundService.playWin(false);
    }
  };

  const handleUpdateProfile = async (
    displayName: string,
    avatarUrl: string
  ) => {
    // 1. Instant optimistic update across all UI, Trends, WheelStage, and Showtime Podium
    setProfile((prev) => ({ ...prev, displayName, avatarUrl }));
    setShowtimeSummary((prev) => ({
      ...prev,
      topWinners: prev.topWinners.map((w, idx) =>
        w.isUser || idx === 0
          ? { ...w, name: displayName, avatar: avatarUrl, isUser: true }
          : w
      ),
    }));
    try {
      localStorage.setItem(
        AUTO_ACCOUNT_STORAGE_KEY,
        JSON.stringify({ uid: activeUid, displayName, avatarUrl })
      );
    } catch {
      // ignore
    }

    try {
      const res = await fetch('/api/profile/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: activeUid, displayName, avatarUrl }),
      });
      if (res.ok) {
        const data = await res.json();
        const updatedProfile: OnlineProfile = {
          ...data.profile,
          displayName,
          avatarUrl,
        };
        setProfile(updatedProfile);
        syncProfileAndWalletToFirestore(updatedProfile, wallet).catch(() => {});
        soundService.playWin(false);
        showTempChestToast('✅ تم تحديث اسمك وصورتك الشخصية في كل مكان والتريندات فوراً!');
        return;
      }
    } catch {
      // fallback local update already applied
    }
    soundService.playWin(false);
    showTempChestToast('✅ تم تحديث اسمك وصورتك الشخصية في كل مكان والتريندات فوراً!');
  };

  const handleSearchPlayers = async (
    query: string
  ): Promise<OnlineProfile[]> => {
    const res = await fetch(
      `/api/friends/search?q=${encodeURIComponent(query)}`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
  };

  const handleSendFriendRequest = async (targetPlayerId: string) => {
    const res = await fetch('/api/friends/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromUid: activeUid, targetPlayerId }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'تعذر إرسال طلب الصداقة');
    }
    await fetchAllPlayerData(activeUid);
  };

  const handleRespondFriendRequest = async (
    requestId: string,
    action: 'accept' | 'reject' | 'block' | 'remove'
  ) => {
    await fetch('/api/friends/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId, uid: activeUid, action }),
    });
    await fetchAllPlayerData(activeUid);
  };

  const handleSendChatMessage = async (
    receiverUid: string,
    text: string,
    imageUrl?: string
  ) => {
    const res = await fetch('/api/chat/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderUid: activeUid,
        receiverUid,
        text,
        imageUrl,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setChatMessages((prev) => {
        if (prev.some((m) => m.messageId === data.message.messageId)) {
          return prev;
        }
        return [...prev, data.message];
      });
    }
  };

  const handleMarkChatRead = async (friendUid: string) => {
    await fetch('/api/chat/mark-read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: activeUid, friendUid }),
    });
    setChatMessages((prev) =>
      prev.map((m) =>
        m.receiverUid === activeUid && m.senderUid === friendUid
          ? { ...m, isRead: true }
          : m
      )
    );
  };

  const handleCreateSupportTicket = async (
    category: string,
    subject: string,
    details: string,
    attachmentUrl: string
  ) => {
    const res = await fetch('/api/support/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid: activeUid,
        category,
        subject,
        details,
        attachmentUrl,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSupportTickets((prev) => [data.ticket, ...prev]);
      mirrorSupportTicketToFirestore(data.ticket).catch(() => {});
    }
  };

  const handleReplySupportTicket = async (
    ticketId: string,
    messageText: string
  ) => {
    const res = await fetch('/api/support/reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticketId, uid: activeUid, messageText }),
    });
    if (res.ok) {
      const data = await res.json();
      setSupportTickets((prev) =>
        prev.map((t) => (t.ticketId === ticketId ? data.ticket : t))
      );
    }
  };

  const handleRefreshDriveFiles = useCallback(async () => {
    setIsDriveLoading(true);
    setDriveErrorMsg(null);
    try {
      const files = await listDriveSaveFiles();
      setDriveFiles(files);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'NEEDS_AUTH') {
        setNeedsAuth(true);
      } else {
        setDriveErrorMsg('تعذر جلب ملفات الحفظ من Google Drive.');
      }
    } finally {
      setIsDriveLoading(false);
    }
  }, []);

  const handleGoogleLogin = async () => {
    setIsDriveLoading(true);
    setDriveErrorMsg(null);
    setDriveStatusMsg(null);
    try {
      await googleSignIn();
      setNeedsAuth(false);
      const files = await listDriveSaveFiles();
      setDriveFiles(files);
      setDriveStatusMsg('تم ربط حساب Google وتفعيل المزامنة السحابية بنجاح!');
    } catch (err: any) {
      if (err?.message === 'POPUPS_BLOCKED') {
        setDriveErrorMsg('تعذر فتح نافذة تسجيل الدخول. يرجى التأكد من السماح بالنوافذ المنبثقة (Popups) في متصفحك.');
      } else {
        setDriveErrorMsg('لم يكتمل تسجيل الدخول عبر Google.');
      }
    } finally {
      setIsDriveLoading(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logout();
    setGoogleUser(null);
    setNeedsAuth(true);
    setDriveFiles([]);
    setActiveUid(autoAcc.uid);
  };

  const handleCreateDriveSave = async () => {
    setIsDriveLoading(true);
    setDriveErrorMsg(null);
    setDriveStatusMsg(null);
    try {
      const state = buildSaveState();
      const created = await createDriveSaveFile(state);
      setDriveFiles((prev) => [created, ...prev]);
      soundService.playWin(false);
      setDriveStatusMsg(`تم إنشاء النسخة السحابية "${created.name}" بنجاح!`);
    } catch {
      setDriveErrorMsg('حدث خطأ أثناء حفظ النسخة في Google Drive.');
    } finally {
      setIsDriveLoading(false);
    }
  };

  const handleOverwriteDriveSaveConfirmed = async (
    file: DriveSaveFileMetadata
  ) => {
    setIsDriveLoading(true);
    setDriveErrorMsg(null);
    setDriveStatusMsg(null);
    try {
      const state = buildSaveState();
      const updated = await overwriteDriveSaveFile(file.id, state);
      setDriveFiles((prev) =>
        prev.map((f) => (f.id === file.id ? updated : f))
      );
      soundService.playWin(false);
      setDriveStatusMsg(`تم تحديث النسخة السحابية "${updated.name}" بنجاح!`);
    } catch {
      setDriveErrorMsg('تعذر تحديث الملف السحابي.');
    } finally {
      setIsDriveLoading(false);
    }
  };

  const handleLoadDriveSave = async (file: DriveSaveFileMetadata) => {
    setIsDriveLoading(true);
    setDriveErrorMsg(null);
    setDriveStatusMsg(null);
    try {
      const loaded = await downloadDriveSaveFile(file.id);
      if (typeof loaded.roundNumber === 'number')
        setRoundNumber(loaded.roundNumber);
      soundService.playChestOpen();
      setDriveStatusMsg(`تمت استعادة البيانات من "${file.name}" بنجاح!`);
    } catch {
      setDriveErrorMsg('تعذر قراءة ملف الحفظ من Google Drive.');
    } finally {
      setIsDriveLoading(false);
    }
  };

  const handleDeleteDriveSaveConfirmed = async (
    file: DriveSaveFileMetadata
  ) => {
    setIsDriveLoading(true);
    setDriveErrorMsg(null);
    setDriveStatusMsg(null);
    try {
      await deleteDriveSaveFile(file.id);
      setDriveFiles((prev) => prev.filter((f) => f.id !== file.id));
      soundService.playButtonClick();
      setDriveStatusMsg(`تم حذف الملف "${file.name}" من Google Drive.`);
    } catch {
      setDriveErrorMsg('تعذر حذف الملف من Google Drive.');
    } finally {
      setIsDriveLoading(false);
    }
  };

  const unreadNotifsCount = notifications.filter((n) => !n.isRead).length;
  const unreadChatCount = chatMessages.filter(
    (m) => m.receiverUid === activeUid && !m.isRead
  ).length;
  const pendingFriendReqCount = friendRequests.filter(
    (fr) => fr.toUid === activeUid && fr.status === 'pending'
  ).length;
  const numericPlayerId = profile.playerId.replace(/[^0-9]/g, '') || '19208429';

  // Merge Current User into the Live Top 15 Daily Leaderboard (always included so new photo appears in Trends immediately!)
  const mergedLeaderboard: DailyLeaderboardEntry[] = React.useMemo(() => {
    const list = [...botLeaderboard];
    const mult = OUTCOME_META[userBestFoodId]?.multiplierNum || 5;
    const effectiveUserTodayWon = todayWon > 0 ? todayWon : 38500000;
    list.push({
      uid: profile.uid,
      playerId: profile.playerId,
      name: profile.displayName,
      avatar: profile.avatarUrl || ILLUSTRATED_AVATAR_GALLERY[0],
      frameId: equippedFrameId,
      todayTotalWon: effectiveUserTodayWon,
      bestFoodId: userBestFoodId,
      bestFoodMultiplier: mult,
      bestSingleWin: Math.max(biggestWin, effectiveUserTodayWon),
      isCurrentUser: true,
    });
    list.sort((a, b) => b.todayTotalWon - a.todayTotalWon);
    return list.slice(0, 15);
  }, [
    botLeaderboard,
    todayWon,
    userBestFoodId,
    profile.uid,
    profile.playerId,
    profile.displayName,
    profile.avatarUrl,
    equippedFrameId,
    biggestWin,
  ]);

  const currentUserRankIndex = mergedLeaderboard.findIndex(
    (item) => item.isCurrentUser
  );
  const top1DailyLeader = mergedLeaderboard[0];
  const activePeriodLeader =
    championPeriod === 'daily'
      ? top1DailyLeader
      : championPeriod === 'weekly'
      ? weeklyLeaderboard[0]
      : monthlyLeaderboard[0];

  // Calculate chest track progress percentage (0% to 100% from right 20M to left 500M)
  const chestTrackProgressPct = Math.min(
    100,
    todayWon >= 500000000
      ? 100
      : todayWon >= 200000000
      ? 75 + ((todayWon - 200000000) / 300000000) * 25
      : todayWon >= 100000000
      ? 50 + ((todayWon - 100000000) / 100000000) * 25
      : todayWon >= 50000000
      ? 25 + ((todayWon - 50000000) / 50000000) * 25
      : (todayWon / 50000000) * 25
  );

  // Compute chronological last 10 outcomes with player winning streak (>= 3 glow & scale), repeat streak badges, and 'NEW' on latest
  const recentRibbonWithStreaks = React.useMemo(() => {
    // First compute chronological player winning streak across full history (oldest -> newest)
    const winStreakByRoundId = new Map<string, number>();
    let runningWinStreak = 0;
    for (let i = history.length - 1; i >= 0; i--) {
      const r = history[i];
      if (r.totalWin > 0) {
        runningWinStreak += 1;
      } else {
        runningWinStreak = 0;
      }
      winStreakByRoundId.set(r.roundId, runningWinStreak);
    }

    const chronological = history.slice(0, 10).reverse();
    let currentDishStreak = 1;
    return chronological.map((item, idx) => {
      if (idx > 0 && chronological[idx - 1].winningItem === item.winningItem) {
        currentDishStreak += 1;
      } else {
        currentDishStreak = 1;
      }
      const playerWinStreak = winStreakByRoundId.get(item.roundId) || 0;
      const isWinStreakThreeOrMore =
        playerWinStreak >= 3 || currentDishStreak >= 3;
      return {
        round: item,
        streakCount: currentDishStreak,
        winStreak: playerWinStreak,
        isWinStreakThreeOrMore,
        isNewest: idx === chronological.length - 1,
      };
    });
  }, [history]);

  const accountLevelState = React.useMemo(
    () =>
      computeAccountLevelState(
        wallet.roundsPlayed,
        wallet.totalWon,
        totalBetVolume
      ),
    [wallet.roundsPlayed, wallet.totalWon, totalBetVolume]
  );

  const handleClaimJarCoins = () => {
    if (jarCoins < GOLDEN_JAR_TARGET_COINS) {
      const rem = GOLDEN_JAR_TARGET_COINS - jarCoins;
      showTempChestToast(
        `🏺 البرطمان يحتوي حالياً على ${jarCoins.toLocaleString()} / 400,000 عملة (يتبقى ${rem.toLocaleString()}). كل رهان بـ 500 ألف يضيف 10 آلاف للبرطمان!`
      );
      return;
    }
    const withdrawAmount = jarCoins; // Withdraw entire accumulated jar balance (even if > 400,000!)
    setJarCoins(0); // Completely empty the jar
    setRoundJarAdded(0);
    creditRewardCoinsAndSync(
      withdrawAmount,
      `سحب كامل رصيد البرطمان الذهبي (${withdrawAmount.toLocaleString()} عملة) — مرحبا بكم في متجرنا`
    );
    confetti({ particleCount: 95, spread: 80, origin: { y: 0.6 } });
    showTempChestToast(
      `🎉 مبروك! تم سحب كامل المبلغ (+${withdrawAmount.toLocaleString()} عملة ذهبية) من البرطمان الذهبي إلى حسابك وتفريغ الصندوق بالكامل!`
    );
  };

  const handleClaimAccountLevelReward = (tier: AccountLevelTierShape) => {
    if (claimedLevelMinIds.includes(tier.minLevel)) return;
    const nextClaimed = [...claimedLevelMinIds, tier.minLevel];
    setClaimedLevelMinIds(nextClaimed);
    try {
      localStorage.setItem(
        'GC_CLAIMED_LEVEL_SHAPES_V1',
        JSON.stringify(nextClaimed)
      );
    } catch {
      // ignore
    }
    soundService.playChestOpen();
    confetti({ particleCount: 80, spread: 75, origin: { y: 0.6 } });
    creditRewardCoinsAndSync(
      tier.rewardCoins,
      `مكافأة شكل اللفل: ${tier.titleAr}`
    );
    showTempChestToast(
      `🛡️ مبروك! استلمت +${tier.rewardCoins.toLocaleString()} عملة ذهبية وتفعل شكل (${tier.shapeNameAr}) لحسابك!`
    );
  };

  // Exact Cropped Casino Poker Chips from the user's screenshots (RTL strip: 100, 1K, 10K, 50K, 100K, 200K, 500K, 1M, 5M)
  const greedyProChips = [
    {
      value: 100,
      label: '100',
      cropImg: '/assets/crops/chip_100.png',
    },
    {
      value: 1000,
      label: '1K',
      cropImg: '/assets/crops/chip_1k.png',
    },
    {
      value: 10000,
      label: '10K',
      cropImg: '/assets/crops/chip_10k.png',
    },
    {
      value: 50000,
      label: '50K',
      cropImg: '/assets/crops/chip_50k.png',
    },
    {
      value: 100000,
      label: '100K',
      cropImg: '/assets/crops/chip_100k.png',
    },
    {
      value: 200000,
      label: '200K',
      cropImg: '/assets/crops/chip_200k.png',
    },
    {
      value: 500000,
      label: '500K',
      cropImg: '/assets/crops/chip_500k.png',
    },
    {
      value: 1000000,
      label: '1M',
      cropImg: '/assets/crops/chip_1m.png',
    },
    {
      value: 5000000,
      label: '5M',
      cropImg: '/assets/crops/chip_5m.png',
    },
  ];

  // Mouse drag-to-scroll state for the horizontal chip strip
  const chipStripRef = useRef<HTMLDivElement | null>(null);
  const chipDragStateRef = useRef<{
    isDown: boolean;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  }>({ isDown: false, startX: 0, scrollLeft: 0, moved: false });

  const handleChipStripMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = chipStripRef.current;
    if (!el) return;
    chipDragStateRef.current = {
      isDown: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handleChipStripMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = chipStripRef.current;
    if (!el || !chipDragStateRef.current.isDown) return;
    const x = e.pageX - el.offsetLeft;
    const walk = (x - chipDragStateRef.current.startX) * 1.4;
    if (Math.abs(walk) > 5) {
      chipDragStateRef.current.moved = true;
    }
    el.scrollLeft = chipDragStateRef.current.scrollLeft - walk;
  };

  const handleChipStripMouseUpOrLeave = () => {
    chipDragStateRef.current.isDown = false;
  };

  const isJarReady = jarCoins >= GOLDEN_JAR_TARGET_COINS;

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-[#090418] flex items-center justify-center select-none">
      {/* Incoming WebRTC Voice Call Floating Banner */}
      {incomingCallFrom && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-[400px] rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 border-2 border-emerald-400 p-3 shadow-[0_10px_30px_rgba(16,185,129,0.5)] flex items-center justify-between gap-2 animate-bounce">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-300 flex items-center justify-center text-xl">
              <PhoneIncoming className="w-5 h-5 text-emerald-300 animate-ping" />
            </div>
            <div>
              <p className="text-xs font-black text-white">
                مكالمة صوتية واردة من {incomingCallFrom.displayName}
              </p>
              <p className="text-[10px] font-num text-emerald-300">
                {incomingCallFrom.playerId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFriendsModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
          >
            فتح والرد
          </button>
        </div>
      )}

      {/* ====================================================================
          FULL-SCREEN GREEDY PRO GAME VIEWPORT (NO ROCKET ROOM HEADER)
         ==================================================================== */}
      <main className="relative w-full max-w-[440px] h-dvh sm:h-[98dvh] sm:max-h-[920px] sm:rounded-[30px] sm:border-4 sm:border-[#2E1A7A] sm:shadow-[0_24px_80px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col bg-[#140A38]">
        {/* ================================================================
            1. TOP DARK INDIGO GAME TOOLBAR (CROPPED ICONS LEFT + VIP & LEVEL RIGHT)
           ================================================================ */}
        <div
          dir="ltr"
          className="relative z-30 bg-gradient-to-b from-[#281C63] to-[#1A1142] border-b border-purple-400/35 px-2 py-1 flex items-center justify-between text-white shrink-0 shadow-md"
        >
          {/* Left 4 Cropped Icons from Screenshot 4: Grid Menu | Trophy | Golden Coin Jar | Free Slot Machine */}
          <div className="flex items-center divide-x divide-white/15">
            {/* 1. Cropped 4 Golden Squares Menu Button */}
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setTopMenuExpanded((p) => !p);
              }}
              title="القائمة السريعة والحساب والصوت"
              className="pr-1.5 pl-0.5 flex items-center justify-center hover:scale-105 active:scale-95 transition"
            >
              <img
                src="/assets/crops/top_menu_grid.png"
                alt="Menu"
                draggable={false}
                className="w-7.5 h-7.5 rounded-full object-contain shadow"
              />
            </button>

            {/* 2. Cropped Golden Trophy Leaderboard Button */}
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setTrendModalOpen(true);
              }}
              title="ترتيب الملوك والأبطال"
              className="px-1.5 flex items-center justify-center hover:scale-105 active:scale-95 transition"
            >
              <img
                src="/assets/crops/top_trophy.png"
                alt="Trophy"
                draggable={false}
                className="w-7.5 h-7.5 rounded-full object-contain shadow"
              />
            </button>

            {/* 3. Cropped Golden Coin Jar Icon (Shows live jar progress & opens Screenshot 5 Golden Jar Modal!) */}
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setJarModalOpen(true);
              }}
              title="البرطمان الذهبي (كل رهان 500K يضيف 10K - اسحب عند 400K)"
              className="px-1.5 flex items-center justify-center hover:scale-105 active:scale-95 transition"
            >
              <div
                className={`relative w-7.5 h-7.5 rounded-full flex items-center justify-center ${
                  isJarReady
                    ? 'ring-2 ring-emerald-400 animate-pulse'
                    : ''
                }`}
              >
                <img
                  src="/assets/crops/top_jar.png"
                  alt="Golden Jar"
                  draggable={false}
                  className="w-full h-full rounded-full object-contain shadow"
                />
                <span
                  className={`absolute -bottom-1 left-1/2 -translate-x-1/2 px-1 rounded-full border font-num font-black text-[7px] leading-tight whitespace-nowrap ${
                    isJarReady
                      ? 'bg-emerald-600 border-emerald-200 text-white'
                      : 'bg-slate-950 border-amber-300/60 text-amber-300'
                  }`}
                >
                  {formatCompactBet(jarCoins)}
                </span>
              </div>
            </button>

            {/* 4. Cropped Free Slot Machine Icon with Spins Badge (Opens Screenshots 1,2,3,6 "سلوت مجاني"!) */}
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setLuckyWheelOpen(true);
              }}
              title="سلوت مجاني (Free Slot)"
              className="pl-1 pr-0.5 flex items-center justify-center hover:scale-105 active:scale-95 transition"
            >
              <div className="relative w-6.5 h-6.5 rounded-full flex items-center justify-center">
                <img
                  src="/assets/crops/top_slot.png"
                  alt="Free Slot"
                  draggable={false}
                  className="w-full h-full rounded-full object-contain shadow"
                />
                <span className="absolute -bottom-0.5 -right-0.5 px-0.5 rounded-full bg-slate-950 border border-white/40 font-num font-black text-[6.5px] text-white leading-tight">
                  {tickets}
                </span>
              </div>
            </button>
          </div>

          {/* Right: Live VIP Tier & Progress Pill + Account Level Shield Badge + Account Avatar */}
          <div className="flex items-center gap-1">
            {/* Interactive Live VIP Tier Badge & Progress Bar towards Next Tier */}
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setVipModalTab('vip');
                setVipModalOpen(true);
              }}
              title={`رتبتك الحالية: ${vipStatus.currentTier.nameAr} (${vipStatus.progressPercent}% نحو الرتبة التالية)`}
              className={`relative px-1 py-0.5 rounded-lg bg-gradient-to-r ${vipStatus.currentTier.gradientClass} border ${vipStatus.currentTier.borderClass} flex flex-col items-end shadow hover:scale-105 active:scale-95 transition`}
            >
              {hasUnclaimedVipOrAchievements && (
                <span className="absolute -top-1 -left-0.5 w-1.5 h-1.5 rounded-full bg-red-500 border border-white animate-ping" />
              )}
              <div className="flex items-center gap-0.5 leading-none">
                <span className="text-[9px] leading-none">
                  {vipStatus.currentTier.badgeIcon}
                </span>
                <span className="font-num font-black text-[8px] text-amber-200 tracking-tight">
                  VIP {vipStatus.currentTier.level}
                </span>
              </div>
              <div className="w-10 h-0.5 rounded-full bg-black/50 overflow-hidden mt-0.5 border border-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-yellow-200 transition-all duration-500"
                  style={{ width: `${vipStatus.progressPercent}%` }}
                />
              </div>
            </button>

            <AccountLevelShieldBadge
              level={accountLevelState.level}
              sizeClass="w-6.5 h-6.5"
              onClick={() => {
                soundService.playButtonClick();
                setAccountLevelTab('level');
                setAccountLevelModalOpen(true);
              }}
            />

            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setAccountLevelTab('account');
                setAccountLevelModalOpen(true);
              }}
              title="حسابي / إنشاء أو تعديل الحساب"
              className="relative rounded-full border border-amber-300/60 shadow hover:scale-105 active:scale-95 transition"
            >
              <PlayerAvatar
                avatarUrl={profile.avatarUrl}
                frameId={equippedFrameId}
                sizeClass="w-6.5 h-6.5"
                showFrame={false}
              />
            </button>
          </div>
        </div>

        {/* Compact Quick Menu Drawer when 4-Squares Grid Icon is tapped */}
        {topMenuExpanded && (
          <div className="relative z-40 bg-[#1B1048] border-b border-purple-400/30 px-3 py-2 flex flex-wrap items-center justify-around gap-2 text-[11px] font-bold text-white">
            <button
              type="button"
              onClick={() => {
                setTopMenuExpanded(false);
                setAccountLevelTab('account');
                setAccountLevelModalOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-white/10 text-amber-300"
            >
              👤 إنشاء / تعديل الحساب
            </button>
            <button
              type="button"
              onClick={() => {
                setTopMenuExpanded(false);
                setAccountLevelTab('level');
                setAccountLevelModalOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-white/10 text-sky-300"
            >
              🛡️ أشكال اللفل (Lv.{accountLevelState.level})
            </button>
            <button
              type="button"
              onClick={() => {
                setTopMenuExpanded(false);
                setJarModalOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-white/10 text-orange-300"
            >
              🏺 البرطمان ({jarCoins.toLocaleString()}/400K)
            </button>
            <button
              type="button"
              onClick={() => {
                setTopMenuExpanded(false);
                setVipModalOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-white/10 text-yellow-300"
            >
              👑 الـ VIP والإنجازات
            </button>
            <button
              type="button"
              onClick={() => {
                const next = soundService.toggleMute();
                setIsMuted(next);
              }}
              className="px-2.5 py-1 rounded-lg bg-white/10 text-emerald-300"
            >
              {isMuted ? '🔇 تشغيل الصوت' : '🔊 كتم الصوت'}
            </button>
          </div>
        )}

        {/* ================================================================
            2. MAIN GREEDY PRO WHEEL STAGE + LOWER NEON PURPLE CONTROL DECK
           ================================================================ */}
        <div className="relative flex-1 flex flex-col justify-between overflow-hidden">
          {/* Toast Notification */}
          {chestToast && (
            <div className="absolute top-2 left-3 right-3 z-50 rounded-xl bg-slate-950/95 border-2 border-amber-400 px-3 py-1.5 text-center text-[11px] font-extrabold text-amber-200 shadow-xl">
              {chestToast}
            </div>
          )}

          {/* GREEDY PRO WHEEL STAGE */}
          <WheelStage
            activePlateIndex={activePlateIndex}
            winningPlateIndex={winningPlateIndex}
            winningOutcome={winningOutcome}
            selectedPlateIndex={selectedPlateIndex}
            bets={bets}
            saladBet={saladBet}
            pizzaBet={pizzaBet}
            roundPhase={roundPhase}
            phaseSeconds={phaseSeconds}
            bulbTick={bulbTick}
            onPlateClick={handlePlateClick}
            onComboBet={handleComboBet}
            onOpenRules={() => setActiveModal('rules')}
            onOpenProfile={() => {
              soundService.playButtonClick();
              setTrendModalOpen(true);
            }}
            avatarUrl={
              profile.avatarUrl ||
              top1DailyLeader?.avatar ||
              ILLUSTRATED_AVATAR_GALLERY[0]
            }
            trendFoodId={INITIAL_HOT_DISHES_TREND[0]?.foodId || 'shrimp'}
            trendAmountLabel="40M"
            spinTargetIndex={spinTargetIndex}
            spinDurationMs={spinDurationMs}
            jackpotPlateIndex={jackpotPlateIndex}
            onOpenLuckySpin={() => {
              soundService.playButtonClick();
              setLuckyWheelOpen(true);
            }}
            lastRoundResult={
              showtimeSummary.userWin > 0
                ? 'win'
                : showtimeSummary.userBet > 0
                ? 'loss'
                : 'none'
            }
            equippedCatCosmetic={loyaltyState.equippedCatCosmetic}
            equippedPlatformCosmetic={loyaltyState.equippedPlatformCosmetic}
            equippedBettingFlair={
              loyaltyState.equippedBettingFlair ||
              vipStatus.currentTier.bettingFlair.id
            }
            jackpotPool={jackpotPool}
            top3RankAvatars={[
              mergedLeaderboard[0]?.avatar || ILLUSTRATED_AVATAR_GALLERY[0],
              mergedLeaderboard[1]?.avatar || ILLUSTRATED_AVATAR_GALLERY[1],
              mergedLeaderboard[2]?.avatar || ILLUSTRATED_AVATAR_GALLERY[2],
            ]}
            luckyTreatRounds={loyaltyState.luckyTreatRounds}
          />

          {/* ==============================================================
              3. LOWER NEON PURPLE CONTROL DECK (EXACT CROPPED CHIPS & RESULTS)
             ============================================================== */}
          <section className="relative z-20 flex flex-col justify-between bg-gradient-to-b from-[#3B1D8F] via-[#2B126E] to-[#230E5B] border-t border-[#C084FC]/60 pt-0.5 space-y-0.5 shrink-0">
            {/* Top Trapezoid Instruction Banner: اختر المبلغ -> اختر الطعام */}
            <div className="mx-auto w-[90%] py-0.5 px-2.5 rounded-lg bg-gradient-to-r from-[#2E1065] via-[#1E1B4B] to-[#2E1065] border border-purple-300/40 flex items-center justify-between gap-2 shadow-inner">
              {totalBet > 0 ? (
                <div className="w-full flex items-center justify-between text-[10.5px] font-black">
                  <span className="text-amber-300 font-num">
                    رهانك: {formatCompactBet(totalBet)}
                  </span>
                  <span className="text-emerald-300 font-num">
                    الربح المتوقع: +{formatCompactBet(expectedWinStats.maxComboWin)}
                  </span>
                  {roundPhase === 'betting' && (
                    <button
                      type="button"
                      onClick={handleClearBets}
                      className="px-2 py-0.5 rounded bg-rose-600 text-white text-[9px]"
                    >
                      مسح
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Quick Scroll Button to jump to 500K / 1M / 5M */}
                  <button
                    type="button"
                    onClick={() => {
                      const el = chipStripRef.current;
                      if (el) {
                        el.scrollBy({ left: -220, behavior: 'smooth' });
                      }
                    }}
                    className="px-1.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 font-num font-black text-[9px] hover:bg-amber-400/30 transition shrink-0"
                    title="اسحب لليسار لعرض عملات 500K و 1M و 5M"
                  >
                    ◀ 1M • 5M
                  </button>
                  <span className="font-display font-black text-[11px] text-purple-100 tracking-wide">
                    اختر المبلغ -&gt; اختر الطعام
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const el = chipStripRef.current;
                      if (el) {
                        el.scrollBy({ left: 220, behavior: 'smooth' });
                      }
                    }}
                    className="px-1.5 py-0.5 rounded-full bg-purple-400/20 border border-purple-300/50 text-purple-200 font-num font-black text-[9px] hover:bg-purple-400/30 transition shrink-0"
                    title="العودة لعملات 100 و 1K"
                  >
                    100 • 1K ▶
                  </button>
                </>
              )}
            </div>

            {/* Horizontally Scrollable Cropped Casino Poker Chips Strip (RTL: 100, 1K, 10K, 50K, 100K -> swipe/scroll -> 500K, 1M, 5M!) */}
            <div
              ref={chipStripRef}
              dir="rtl"
              onMouseDown={handleChipStripMouseDown}
              onMouseMove={handleChipStripMouseMove}
              onMouseUp={handleChipStripMouseUpOrLeave}
              onMouseLeave={handleChipStripMouseUpOrLeave}
              className="px-2.5 py-0.5 flex items-center gap-2 overflow-x-auto no-scrollbar cursor-grab active:cursor-grabbing scroll-smooth"
            >
              {greedyProChips.map((chip) => {
                const isSelected = selectedChip === chip.value;
                return (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => {
                      if (chipDragStateRef.current.moved) return;
                      soundService.playChipSelect();
                      setSelectedChip(chip.value);
                    }}
                    className={`relative shrink-0 w-[44px] h-[44px] rounded-full flex items-center justify-center transition-all duration-150 ${
                      isSelected
                        ? `${activeBettingFlairConfig.selectedRingClass} z-10`
                        : `opacity-95 hover:opacity-100 hover:scale-105 ${activeBettingFlairConfig.chipAuraClass}`
                    }`}
                  >
                    {/* Exact Cropped Poker Chip Circle from User Screenshots */}
                    <img
                      src={chip.cropImg}
                      alt={chip.label}
                      draggable={false}
                      className="w-full h-full rounded-full object-contain select-none pointer-events-none drop-shadow-[0_3px_6px_rgba(0,0,0,0.65)]"
                    />

                    {/* VIP Flair Mini Badge on Selected Chip */}
                    {isSelected && (
                      <span
                        dir="ltr"
                        className="absolute -top-1 left-1/2 -translate-x-1/2 px-1 rounded-full bg-slate-950/95 border border-amber-300 font-num font-black text-[6.5px] text-amber-200 leading-tight whitespace-nowrap shadow"
                      >
                        {activeBettingFlairConfig.badgeText}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Two Dark Purple Rounded Boxes: لقد فزت اليوم (Left) | العملات المتبقية + Cropped '+' (Right) */}
            <div dir="ltr" className="px-2.5 grid grid-cols-2 gap-2">
              {/* Left Box: لقد فزت اليوم */}
              <div className="rounded-lg bg-[#271160] border border-purple-400/30 px-2 py-0.5 flex flex-col items-center justify-center shadow-inner">
                <span className="font-display font-bold text-[10px] text-purple-100 leading-tight">
                  لقد فزت اليوم
                </span>
                <span className="font-num font-black text-[13px] text-[#FDE047] mt-0.5 tabular-nums">
                  {todayWon.toLocaleString()}
                </span>
              </div>

              {/* Right Box: العملات المتبقية + Cropped Yellow '+' Recharge Button + '!' Info Badge */}
              <div className="relative rounded-lg bg-[#271160] border border-purple-400/30 px-2 py-0.5 flex items-center justify-between shadow-inner">
                {/* Top-Right '!' Info Badge */}
                <button
                  type="button"
                  onClick={() => setActiveModal('rules')}
                  className="absolute -top-1 -right-0.5 w-4 h-4 rounded-full bg-sky-500 border border-white text-white font-num font-black text-[8px] flex items-center justify-center shadow"
                  title="معلومات وقواعد اللعبة"
                >
                  !
                </button>

                {/* Left Cropped Golden '+' Recharge Button from Screenshot 4 */}
                <button
                  type="button"
                  onClick={() => {
                    soundService.playButtonClick();
                    setWalletModalTab('xcoins_center');
                    setWalletModalOpen(true);
                  }}
                  title="إضافة / شحن العملات"
                  className="w-7 h-7 rounded-full overflow-hidden flex items-center justify-center shadow hover:scale-105 active:scale-95 transition shrink-0"
                >
                  <img
                    src="/assets/crops/plus_btn.png"
                    alt="+"
                    draggable={false}
                    className="w-full h-full object-contain"
                  />
                </button>

                <div className="flex flex-col items-end min-w-0">
                  <span className="font-display font-bold text-[10px] text-purple-100 leading-tight">
                    العملات المتبقية
                  </span>
                  <span className="font-num font-black text-[13px] text-[#FDE047] mt-0.5 truncate tabular-nums">
                    {Math.max(0, wallet.balance - totalBet).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Vibrant Purple Result Strip ("النتيجة" + Exact Cropped Square Result Cards + "new") */}
            <div
              dir="ltr"
              onClick={() => {
                soundService.playButtonClick();
                setActiveModal('history');
              }}
              className="bg-gradient-to-r from-[#9333EA] via-[#7E22CE] to-[#6B21A8] px-2.5 py-1 flex items-center justify-between gap-2 cursor-pointer"
            >
              <div className="flex-1 flex items-center justify-end gap-1.5 overflow-x-auto no-scrollbar">
                {recentRibbonWithStreaks
                  .slice(-6)
                  .map(({ round: item, isNewest }, idx) => {
                    const isExactSquareCrop =
                      item.winningItem === 'tomato' ||
                      item.winningItem === 'corn' ||
                      item.winningItem === 'carrot' ||
                      item.winningItem === 'pepper' ||
                      item.winningItem === 'shrimp';
                    return (
                      <div
                        key={`${item.roundId}-${idx}`}
                        className="relative w-9.5 h-9.5 rounded-xl bg-gradient-to-b from-[#A5B4FC] to-[#818CF8] border border-white/75 flex items-center justify-center shrink-0 shadow overflow-visible"
                      >
                        <FoodArt3D
                          foodId={item.winningItem}
                          variant="result"
                          className={
                            isExactSquareCrop
                              ? 'w-full h-full rounded-xl object-cover'
                              : 'w-8 h-8 rounded-full object-contain'
                          }
                        />
                        {isNewest && (
                          <span className="absolute -bottom-1 inset-x-0.5 py-0.1 rounded-full bg-gradient-to-r from-amber-300 to-yellow-400 border border-amber-700 text-[#451A03] font-num font-black text-[7.5px] text-center leading-tight shadow">
                            new
                          </span>
                        )}
                      </div>
                    );
                  })}
              </div>

              <span className="font-display font-black text-sm text-white shrink-0 pl-1">
                النتيجة
              </span>
            </div>
          </section>

          {/* ==============================================================
              4. EXACT PURPLE 3D SHOWTIME RESULT MODAL (SCREENSHOTS 1 & 3)
                 - Screenshot 1: "YOU WIN" banner + winnings + gold star coin + winning dish + Top 3 medal rows
                 - Screenshot 3: "لم تفز في هذه الجولة" + winning dish + Top 3 medal rows
             ============================================================== */}
          {roundPhase === 'showtime' && (
            <div
              dir="ltr"
              className="absolute inset-0 z-40 bg-black/58 backdrop-blur-[1.5px] flex flex-col items-center justify-center px-3 animate-fadeIn"
            >
              {/* Top-left countdown ("1s" / "2s") matching Screenshots 1 & 3 */}
              <div className="w-full max-w-[392px] flex items-center justify-start pl-3 mb-1">
                <span className="font-num font-black text-xl text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                  {phaseSeconds}s
                </span>
              </div>

              {/* "YOU WIN" 3D Star Banner when user won */}
              {showtimeSummary.userWin > 0 && (
                <div className="relative z-20 -mb-2.5 flex items-center justify-center">
                  <img
                    src="/assets/crops/you_win_banner.png"
                    alt="YOU WIN"
                    draggable={false}
                    className="w-[330px] max-w-[92vw] h-auto object-contain drop-shadow-[0_6px_18px_rgba(250,204,21,0.55)] select-none pointer-events-none"
                  />
                </div>
              )}

              {/* Upper Wide 3D Purple Pill Frame (Winnings or "لم تفز في هذه الجولة" + Winning Food) */}
              <div className="relative z-10 w-full max-w-[392px] rounded-[26px] p-[9px] bg-gradient-to-b from-[#B197FC] via-[#9775FA] to-[#7950F2] border-2 border-[#DDD6FE]/80 shadow-[0_10px_28px_rgba(0,0,0,0.65)]">
                {/* Subtle top 3D rivets like the original frame */}
                <span className="absolute top-1.5 left-16 w-2 h-2 rounded-full bg-[#7048E8]/60 shadow-inner" />
                <span className="absolute top-1.5 right-16 w-2 h-2 rounded-full bg-[#7048E8]/60 shadow-inner" />

                <div className="rounded-[18px] bg-gradient-to-b from-[#5B189A] via-[#641EAB] to-[#6D23B6] border border-[#48127A] px-4 py-3.5 flex items-center justify-between min-h-[90px] shadow-[inset_0_3px_10px_rgba(0,0,0,0.45)]">
                  {/* Left/Center: Either Winning Amount + Star Coin OR "لم تفز في هذه الجولة" */}
                  <div className="flex-1 flex flex-col items-center justify-center pr-2">
                    {showtimeSummary.userWin > 0 ? (
                      <>
                        <div className="flex items-center justify-center gap-3">
                          <span
                            className="font-num font-black text-[32px] leading-none tracking-tight tabular-nums"
                            style={{
                              background:
                                'linear-gradient(180deg, #FFF9DB 0%, #FFE066 55%, #F59F00 100%)',
                              WebkitBackgroundClip: 'text',
                              WebkitTextFillColor: 'transparent',
                              filter:
                                'drop-shadow(0 2px 3px rgba(0,0,0,0.65))',
                            }}
                          >
                            {showtimeSummary.userWin.toLocaleString()}
                          </span>
                          <img
                            src="/assets/crops/win_star_coin.png"
                            alt="Coin"
                            draggable={false}
                            className="w-11 h-11 object-contain shrink-0 drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]"
                          />
                        </div>
                        {showtimeSummary.jackpotCompCoins &&
                        showtimeSummary.jackpotCompCoins > 0 ? (
                          <div
                            dir="rtl"
                            className="mt-1.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500/30 via-yellow-400/30 to-amber-500/30 border border-amber-300/80 text-[10px] font-display font-black text-amber-200 shadow-xs"
                          >
                            🎰 {showtimeSummary.jackpotCompLabel}: +
                            {showtimeSummary.jackpotCompCoins.toLocaleString()}
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <span
                        dir="rtl"
                        className="font-display font-black text-[22px] sm:text-[24px] text-[#FEF08A] tracking-wide text-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]"
                      >
                        لم تفز في هذه الجولة
                      </span>
                    )}
                  </div>

                  {/* Vertical Divider */}
                  <div className="w-[1.5px] h-14 bg-purple-300/25 shrink-0" />

                  {/* Right: Winning Food Item */}
                  <div className="pl-4 pr-1 flex items-center justify-center shrink-0">
                    <FoodArt3D
                      foodId={showtimeSummary.winningItem}
                      variant="food"
                      className="w-14 h-14 rounded-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
                    />
                  </div>
                </div>
              </div>

              {/* Lower Connected 3D Purple Top 3 Winners Box */}
              <div className="relative z-0 w-[90%] max-w-[352px] -mt-2 rounded-b-[26px] p-[9px] pt-3.5 bg-gradient-to-b from-[#9775FA] via-[#845EF7] to-[#7048E8] border-x-2 border-b-2 border-[#DDD6FE]/75 shadow-[0_16px_34px_rgba(0,0,0,0.75)]">
                <div className="rounded-[18px] bg-[#52168C] border border-[#3F0E6E] p-2.5 space-y-2.5 shadow-[inset_0_3px_10px_rgba(0,0,0,0.5)]">
                  {[0, 1, 2].map((rankIdx) => {
                    const winner = showtimeSummary.topWinners[rankIdx];
                    const medalImgs = [
                      '/assets/crops/medal_1.png',
                      '/assets/crops/medal_2.png',
                      '/assets/crops/medal_3.png',
                    ];
                    return (
                      <div
                        key={rankIdx}
                        dir="ltr"
                        className="rounded-[14px] bg-gradient-to-r from-[#7B2CBF] via-[#8838D1] to-[#7B2CBF] border border-purple-300/25 px-3 py-2 flex items-center justify-between gap-2 shadow-[0_3px_8px_rgba(0,0,0,0.3)]"
                      >
                        {/* Left: Star Coin + Win Amount */}
                        <div className="flex items-center gap-1.5 min-w-0">
                          <img
                            src="/assets/crops/win_star_coin.png"
                            alt="coin"
                            draggable={false}
                            className="w-6 h-6 object-contain shrink-0"
                          />
                          <span className="font-num font-black text-[15px] text-white tabular-nums truncate">
                            {(winner?.winAmount ?? 0).toLocaleString()}
                          </span>
                        </div>

                        {/* Right: Player Name + Circular Avatar + Medal 1/2/3 */}
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            dir="auto"
                            className="font-display font-bold text-sm text-white truncate max-w-[115px]"
                          >
                            {winner?.name || `لاعب ${rankIdx + 1}`}
                          </span>
                          <PlayerAvatar
                            avatarUrl={
                              winner?.avatar ||
                              ILLUSTRATED_AVATAR_GALLERY[rankIdx]
                            }
                            sizeClass="w-10 h-10"
                            showFrame={false}
                            className="border border-white/60 shrink-0"
                          />
                          <img
                            src={medalImgs[rankIdx]}
                            alt={`Rank ${rankIdx + 1}`}
                            draggable={false}
                            className="w-7 h-8 object-contain shrink-0"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ================================================================
            MODALS: PROFILE EDITOR, APK DOWNLOAD, TREND TOP 15, LUCKY WHEEL, RULES, CHESTS, HISTORY, SETTINGS, WALLET, FRIENDS, SUPPORT, ADMIN
           ================================================================ */}
        <ProfileQuickEditorModal
          isOpen={profileEditorOpen}
          onClose={() => setProfileEditorOpen(false)}
          profile={profile}
          equippedFrameId={equippedFrameId}
          unlockedFrames={unlockedFrames}
          onEquipFrame={(frameId) => setEquippedFrameId(frameId)}
          onSaveProfile={handleUpdateProfile}
        />

        <ApkDownloadModal
          isOpen={apkModalOpen}
          onClose={() => setApkModalOpen(false)}
        />

        <TopWinnersTrendModal
          isOpen={trendModalOpen}
          onClose={() => setTrendModalOpen(false)}
          leaderboard={mergedLeaderboard}
          currentUserEntry={{
            name: profile.displayName,
            playerId: profile.playerId,
            avatar: profile.avatarUrl || ILLUSTRATED_AVATAR_GALLERY[0],
            frameId: equippedFrameId,
            todayWon,
            bestFoodId: userBestFoodId,
            bestSingleWin: biggestWin,
            rank: currentUserRankIndex >= 0 ? currentUserRankIndex + 1 : null,
          }}
          onOpenProfileEditor={() => {
            setTrendModalOpen(false);
            setProfileEditorOpen(true);
          }}
        />

        <LuckyWheelModal
          isOpen={luckyWheelOpen}
          onClose={() => setLuckyWheelOpen(false)}
          tickets={tickets}
          energyRemainder={energyRemainder}
          totalEnergyEarned={totalEnergyEarned}
          unlockedFrames={unlockedFrames}
          equippedFrameId={equippedFrameId}
          onEquipFrame={(frameId) => setEquippedFrameId(frameId)}
          onSpinComplete={handleLuckyWheelSpinComplete}
          onAddBonusTickets={(amount: number) => {
            setTickets((t) => t + amount);
            showTempChestToast(
              `🎟️ تمت إضافة +${amount.toLocaleString()} تذكرة حظ فوراً!`
            );
          }}
          coinBalance={wallet.balance}
          onCoinLuckySpinComplete={handleCoinLuckySpinComplete}
          initialMode={luckyWheelInitialMode}
        />

        <GameModals
          activeModal={activeModal}
          onCloseModal={() => setActiveModal('none')}
          resultData={resultModalData}
          onPlayAgainSameBet={() => {
            setActiveModal('none');
            setBets({ ...lastRoundBets });
          }}
          profile={profile}
          wallet={wallet}
          testAccounts={testAccounts}
          onSwitchAccount={(uid) => {
            setActiveUid(uid);
            setActiveModal('none');
          }}
          onUpdateProfile={handleUpdateProfile}
          chests={chests}
          roundsPlayedToday={wallet.roundsPlayed}
          todayWon={todayWon}
          onClaimChest={handleClaimChest}
          history={history}
          totalWins={totalWins}
          biggestWin={biggestWin}
          isMuted={isMuted}
          volume={volume}
          vibrationEnabled={vibrationEnabled}
          onToggleMute={() => {
            const next = soundService.toggleMute();
            setIsMuted(next);
          }}
          onChangeVolume={(val) => {
            soundService.setVolume(val);
            setVolume(val);
            setIsMuted(soundService.isMuted());
          }}
          onToggleVibration={() => {
            const next = soundService.toggleVibration();
            setVibrationEnabled(next);
          }}
          googleUser={googleUser}
          needsAuth={needsAuth}
          isDriveLoading={isDriveLoading}
          driveFiles={driveFiles}
          driveStatusMsg={driveStatusMsg}
          driveErrorMsg={driveErrorMsg}
          onGoogleLogin={handleGoogleLogin}
          onGoogleLogout={handleGoogleLogout}
          onRefreshDriveFiles={handleRefreshDriveFiles}
          onCreateDriveSave={handleCreateDriveSave}
          onLoadDriveSave={handleLoadDriveSave}
          onOverwriteDriveSaveConfirmed={handleOverwriteDriveSaveConfirmed}
          onDeleteDriveSaveConfirmed={handleDeleteDriveSaveConfirmed}
          isLuckyTreatActive={loyaltyState.luckyTreatRounds > 0}
        />

        <WalletAndCoinsModal
          isOpen={walletModalOpen}
          initialTab={walletModalTab}
          onClose={() => setWalletModalOpen(false)}
          profile={profile}
          wallet={wallet}
          transactions={transactions}
          coinRequests={coinRequests}
          onSubmitCoinRequest={handleSubmitCoinRequest}
          onInstantRecharge={handleInstantRecharge}
        />

        <FriendsChatCallModal
          isOpen={friendsModalOpen}
          onClose={() => setFriendsModalOpen(false)}
          currentUser={profile}
          friends={friends}
          friendRequests={friendRequests}
          messages={chatMessages}
          onSearchPlayers={handleSearchPlayers}
          onSendFriendRequest={handleSendFriendRequest}
          onRespondFriendRequest={handleRespondFriendRequest}
          onSendMessage={handleSendChatMessage}
          onMarkChatRead={handleMarkChatRead}
          wsRef={wsRef}
          incomingCallFrom={incomingCallFrom}
          incomingOfferSdp={incomingOfferSdp}
          onClearIncomingCall={() => {
            setIncomingCallFrom(null);
            setIncomingOfferSdp(null);
          }}
        />

        <SupportCenterModal
          isOpen={supportModalOpen}
          onClose={() => setSupportModalOpen(false)}
          profile={profile}
          tickets={supportTickets}
          onCreateTicket={handleCreateSupportTicket}
          onReplyTicket={handleReplySupportTicket}
        />

        <AdminSecretConsole
          isOpen={adminConsoleOpen}
          onClose={() => {
            setAdminConsoleOpen(false);
            if (window.location.hash === '#/secret-admin-portal') {
              window.history.replaceState(null, '', window.location.pathname);
            }
          }}
          currentUserEmail={googleUser?.email || profile.email}
          currentPlayerId={profile.playerId}
          isGoogleLoggedIn={!needsAuth}
          onAdminActionSuccess={() => fetchAllPlayerData(activeUid)}
          onAddBonusTickets={(amount) => {
            setTickets((t) => t + amount);
            showTempChestToast(
              `🎟️ لوحة الأدمن: تمت إضافة +${amount.toLocaleString()} تذكرة حظ لحسابك!`
            );
          }}
        />

        <DailyLoginStreakModal
          isOpen={dailyStreakModalOpen}
          onClose={() => setDailyStreakModalOpen(false)}
          currentStreak={dailyStreak.currentStreak}
          claimedToday={dailyStreak.claimedToday}
          onClaimReward={handleClaimDailyStreakReward}
        />

        <VipAndAchievementsModal
          isOpen={vipModalOpen}
          initialTab={vipModalTab}
          onClose={() => setVipModalOpen(false)}
          roundsPlayed={wallet.roundsPlayed}
          totalWins={totalWins}
          totalWon={wallet.totalWon}
          playtimeSeconds={loyaltyState.totalPlaytimeSeconds || 0}
          loyaltyState={loyaltyState}
          onClaimVipTierBonus={handleClaimVipTierBonus}
          onClaimDailyVipRebate={handleClaimDailyVipRebate}
          onEquipCatCosmetic={handleEquipCatCosmetic}
          onEquipPlatformCosmetic={handleEquipPlatformCosmetic}
          onEquipBettingFlair={handleEquipBettingFlair}
          onClaimAchievement={handleClaimAchievement}
          onEquipBadge={handleEquipBadge}
          coinBalance={wallet.balance}
          vipCoinsCharged={vipCoinsCharged}
          onChargeVipWithCoins={handleChargeVipWithCoins}
        />

        <GoldenJarModal
          isOpen={jarModalOpen}
          onClose={() => setJarModalOpen(false)}
          jarCoins={jarCoins}
          playerId={profile.playerId}
          onClaimJarCoins={handleClaimJarCoins}
        />

        <AccountAndLevelModal
          isOpen={accountLevelModalOpen}
          initialTab={accountLevelTab}
          onClose={() => setAccountLevelModalOpen(false)}
          displayName={profile.displayName}
          playerId={profile.playerId}
          avatarUrl={profile.avatarUrl}
          roundsPlayed={wallet.roundsPlayed}
          totalWon={wallet.totalWon}
          totalBetVolume={totalBetVolume}
          isGoogleLoggedIn={!needsAuth}
          onSaveAccount={handleUpdateProfile}
          onGoogleLogin={handleGoogleLogin}
          onGoogleLogout={handleGoogleLogout}
          onClaimLevelReward={handleClaimAccountLevelReward}
          claimedLevelMinIds={claimedLevelMinIds}
        />
      </main>
    </div>
  );
}
