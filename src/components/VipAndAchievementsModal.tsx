import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  HelpCircle,
  Trophy,
  Gift,
  Coins,
} from 'lucide-react';
import {
  GAME_ACHIEVEMENTS,
  resolvePlayerVipTier,
  VIP_TIERS,
} from '../constants/gameData';
import {
  AchievementConfig,
  BettingFlairId,
  CatCosmeticId,
  PlatformCosmeticId,
  PlayerLoyaltyAndAchievementsState,
  VipTierConfig,
} from '../types/game';
import { soundService } from '../services/soundService';

interface VipAndAchievementsModalProps {
  isOpen: boolean;
  initialTab?: 'vip' | 'achievements';
  onClose: () => void;
  roundsPlayed: number;
  totalWins: number;
  totalWon: number;
  playtimeSeconds?: number;
  coinBalance?: number;
  vipCoinsCharged?: number;
  onChargeVipWithCoins?: (amount: number) => void;
  loyaltyState: PlayerLoyaltyAndAchievementsState;
  onClaimVipTierBonus: (tier: VipTierConfig) => void;
  onClaimDailyVipRebate: (tier: VipTierConfig) => void;
  onEquipCatCosmetic: (cosmeticId: CatCosmeticId) => void;
  onEquipPlatformCosmetic: (cosmeticId: PlatformCosmeticId) => void;
  onEquipBettingFlair?: (flairId: BettingFlairId) => void;
  onClaimAchievement: (achievement: AchievementConfig) => void;
  onEquipBadge: (badgeId: string | null) => void;
}

interface AristocracyTabConfig {
  id: 'amir' | 'nabil' | 'hakim' | 'raees';
  titleAr: string;
  vBadge: string;
  requiredChargedCoins: number;
  dailyCoinsReward: number;
  expBoostLabel: string;
  gemColor: string;
  gemDark: string;
  tierIndex: number;
}

const ARISTOCRACY_TABS: AristocracyTabConfig[] = [
  {
    id: 'amir',
    titleAr: 'أمير',
    vBadge: 'V2',
    requiredChargedCoins: 500000,
    dailyCoinsReward: 250000,
    expBoostLabel: '+25% EXP',
    gemColor: '#38BDF8',
    gemDark: '#0369A1',
    tierIndex: 1,
  },
  {
    id: 'nabil',
    titleAr: 'نبيل',
    vBadge: 'V4',
    requiredChargedCoins: 2500000,
    dailyCoinsReward: 600000,
    expBoostLabel: '+50% EXP',
    gemColor: '#34D399',
    gemDark: '#047857',
    tierIndex: 2,
  },
  {
    id: 'hakim',
    titleAr: 'حاكم',
    vBadge: 'V5',
    requiredChargedCoins: 10000000,
    dailyCoinsReward: 1200000,
    expBoostLabel: '+100% EXP',
    gemColor: '#F43F5E',
    gemDark: '#9F1239',
    tierIndex: 3,
  },
  {
    id: 'raees',
    titleAr: 'رئيس',
    vBadge: 'V6',
    requiredChargedCoins: 25000000,
    dailyCoinsReward: 2000000,
    expBoostLabel: '+200% EXP',
    gemColor: '#A855F7',
    gemDark: '#581C87',
    tierIndex: 4,
  },
];

// 3D Golden Lion Crest Shield + Black Pedestal (Exact Screenshot 5 Hero)
const GoldenLionVipShield: React.FC<{
  vBadge: string;
  gemColor: string;
  gemDark: string;
}> = ({ vBadge, gemColor, gemDark }) => (
  <div className="relative w-44 h-48 flex flex-col items-center justify-center select-none">
    {/* Subtle Starry Glow Behind Shield */}
    <div
      className="absolute w-36 h-36 rounded-full blur-2xl opacity-45 pointer-events-none"
      style={{ backgroundColor: gemColor }}
    />

    <svg
      viewBox="0 0 180 190"
      className="w-full h-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.85)]"
    >
      <defs>
        <linearGradient id="vipGoldMetallic" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="30%" stopColor="#FDE047" />
          <stop offset="65%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id="vipGemFacet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={gemColor} />
          <stop offset="100%" stopColor={gemDark} />
        </linearGradient>
      </defs>

      {/* Black Glossy Pedestal at Bottom */}
      <ellipse
        cx="90"
        cy="176"
        rx="44"
        ry="9"
        fill="#090514"
        stroke="#4C1D95"
        strokeWidth="1.5"
      />
      <path
        d="M44 152 L136 152 L124 176 L56 176 Z"
        fill="#1E1B2E"
        stroke="#A78BFA"
        strokeWidth="1.2"
      />
      <ellipse
        cx="90"
        cy="152"
        rx="46"
        ry="7"
        fill="#312E48"
        stroke="#DDD6FE"
        strokeWidth="1.2"
      />

      {/* Top Royal Golden Crown */}
      <polygon
        points="58,28 70,12 90,24 110,12 122,28"
        fill="url(#vipGoldMetallic)"
        stroke="#78350F"
        strokeWidth="1.8"
      />

      {/* Outer Winged Golden Shield Frame */}
      <polygon
        points="90,20 154,44 134,118 90,154 46,118 26,44"
        fill="url(#vipGoldMetallic)"
        stroke="#FEF08A"
        strokeWidth="2.5"
      />

      {/* Inner Faceted Amethyst/Gem Shield */}
      <polygon
        points="90,32 140,52 124,112 90,142 56,112 40,52"
        fill="url(#vipGemFacet)"
        stroke="#FDE047"
        strokeWidth="2"
      />
      {/* Crystal Facet Lines */}
      <polygon
        points="90,32 118,62 90,94 62,62"
        fill="rgba(255,255,255,0.18)"
      />

      {/* 3D Golden Lion Profile Sculpture in Center */}
      <path
        d="M72 48 C96 38 122 52 120 78 C118 98 100 116 86 124 C94 106 94 88 82 78 C72 70 66 58 72 48 Z"
        fill="url(#vipGoldMetallic)"
        stroke="#78350F"
        strokeWidth="2"
      />
      {/* Lion Mane Details & fierce eye */}
      <path
        d="M84 56 C100 54 112 64 110 80 C102 76 92 78 86 88"
        fill="none"
        stroke="#FEF9C3"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="102" cy="64" r="2.2" fill="#FFFBEB" />

      {/* Bottom Left Metallic "V6" Tag */}
      <text
        x="48"
        y="152"
        fill="#F8FAFC"
        stroke="#0F172A"
        strokeWidth="1"
        fontSize="19"
        fontWeight="900"
        fontFamily="sans-serif"
      >
        {vBadge}
      </text>
    </svg>
  </div>
);

export const VipAndAchievementsModal: React.FC<
  VipAndAchievementsModalProps
> = ({
  isOpen,
  initialTab = 'vip',
  onClose,
  roundsPlayed,
  totalWins,
  totalWon,
  playtimeSeconds = 0,
  coinBalance = 0,
  vipCoinsCharged = 0,
  onChargeVipWithCoins,
  loyaltyState,
  onClaimVipTierBonus,
  onClaimDailyVipRebate,
  onEquipCatCosmetic,
  onEquipPlatformCosmetic,
  onEquipBettingFlair,
  onClaimAchievement,
  onEquipBadge,
}) => {
  const [activeTab, setActiveTab] = useState<'vip' | 'achievements'>(
    initialTab
  );
  const [selectedAristocracyId, setSelectedAristocracyId] = useState<
    'amir' | 'nabil' | 'hakim' | 'raees'
  >('raees');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setStatusMessage(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const effectivePlaytimeSeconds =
    playtimeSeconds || loyaltyState.totalPlaytimeSeconds || 0;

  const { currentTier, unlockedTiers } = resolvePlayerVipTier(
    roundsPlayed,
    totalWon + vipCoinsCharged * 2,
    effectivePlaytimeSeconds
  );

  const selectedAristocracy =
    ARISTOCRACY_TABS.find((t) => t.id === selectedAristocracyId) ||
    ARISTOCRACY_TABS[3];

  const mappedVipTier: VipTierConfig =
    VIP_TIERS[selectedAristocracy.tierIndex] || VIP_TIERS[VIP_TIERS.length - 1];

  const isTierUnlockedByChargeOrPlay =
    vipCoinsCharged >= selectedAristocracy.requiredChargedCoins ||
    unlockedTiers.some((u) => u.id === mappedVipTier.id);

  const chargeProgressPct = Math.min(
    100,
    Math.floor(
      (vipCoinsCharged / selectedAristocracy.requiredChargedCoins) * 100
    )
  );

  const getAchievementCurrentValue = (ach: AchievementConfig): number => {
    switch (ach.metric) {
      case 'rounds_played':
        return roundsPlayed;
      case 'rounds_won':
        return totalWins;
      case 'max_multiplier_hit':
        return loyaltyState.highestMultiplierHit;
      case 'total_coins_won':
        return totalWon;
      case 'combo_wins':
        return loyaltyState.comboWinsCount;
      case 'jackpot_wins':
        return loyaltyState.jackpotWinsCount;
      case 'vip_level_reached':
        return currentTier.level;
      case 'win_streak':
        return loyaltyState.currentWinStreak || 0;
      case 'high_mult_streak':
        return loyaltyState.highMultBetsInARow || 0;
      default:
        return 0;
    }
  };

  const handleChargeCoinsClick = (amount: number) => {
    if (!onChargeVipWithCoins) return;
    if (coinBalance < amount) {
      soundService.playLoss();
      setStatusMessage(
        `⚠️ رصيدك الحالي (${coinBalance.toLocaleString()} عملة) غير كافٍ لشحن ${amount.toLocaleString()} عملة!`
      );
      return;
    }
    soundService.playChestOpen();
    onChargeVipWithCoins(amount);
    setStatusMessage(
      `👑 تم شحن +${amount.toLocaleString()} عملة ذهبية في نظام الـ VIP بنجاح!`
    );
  };

  return (
    <div
      dir="ltr"
      className="fixed inset-0 z-50 bg-[#110B22] text-white flex flex-col items-center justify-start overflow-y-auto select-none animate-fadeIn"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-[430px] min-h-dvh flex flex-col bg-gradient-to-b from-[#2E2252] via-[#181130] to-[#110B22] shadow-2xl">
        {/* ================================================================
            1. TOP NAVIGATION BAR: '?' | رئيس | حاكم | نبيل | أمير | '>'
               (Exact Screenshot 5 Header)
           ================================================================ */}
        <header className="sticky top-0 z-30 bg-[#221840]/90 backdrop-blur-md px-3.5 py-3 flex items-center justify-between border-b border-white/5">
          {/* Left '?' + Achievements Switcher */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setStatusMessage(
                  '👑 الرهان مفتوح بلا حدود (ما لا نهاية) لجميع اللاعبين! يمكنك شحن الـ VIP بالعملات الذهبية لفتح الإطارات الملكية والراتب اليومي.'
                );
              }}
              className="w-7 h-7 rounded-full border border-white/50 flex items-center justify-center text-white/90 hover:bg-white/10"
              title="معلومات VIP"
            >
              <HelpCircle className="w-4.5 h-4.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setActiveTab((prev) =>
                  prev === 'vip' ? 'achievements' : 'vip'
                );
              }}
              className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-200 font-black text-[10px] flex items-center gap-1"
            >
              <Trophy className="w-3 h-3" />
              <span>{activeTab === 'vip' ? 'الإنجازات' : 'شاشة VIP'}</span>
            </button>
          </div>

          {/* Center 4 Aristocracy Tabs (RTL order: أمير -> نبيل -> حاكم -> رئيس) */}
          {activeTab === 'vip' ? (
            <div className="flex items-center gap-4">
              {([...ARISTOCRACY_TABS].reverse() as AristocracyTabConfig[]).map(
                (tabItem) => {
                  const isActive = selectedAristocracyId === tabItem.id;
                  return (
                    <button
                      key={tabItem.id}
                      type="button"
                      onClick={() => {
                        soundService.playButtonClick();
                        setSelectedAristocracyId(tabItem.id);
                      }}
                      className={`font-display font-black text-base transition ${
                        isActive
                          ? 'text-white scale-105 drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]'
                          : 'text-purple-200/55 hover:text-purple-100'
                      }`}
                    >
                      {tabItem.titleAr}
                    </button>
                  );
                }
              )}
            </div>
          ) : (
            <span className="font-display font-black text-base text-amber-300">
              الأوسمة والإنجازات الملكية
            </span>
          )}

          {/* Right '>' Close Button */}
          <button
            type="button"
            onClick={() => {
              soundService.playButtonClick();
              onClose();
            }}
            className="w-7 h-7 rounded-full hover:bg-white/10 flex items-center justify-center text-white"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </header>

        {activeTab === 'vip' ? (
          <div className="flex-1 pb-8">
            {/* ==============================================================
                2. TOP HERO: V6 GOLDEN LION SHIELD (Left) + "رئيس / بطاقة التعريف" (Right)
                   (Exact Screenshot 5)
               ============================================================== */}
            <div className="relative px-4 pt-2 pb-3 flex items-center justify-between">
              {/* Left: 3D Golden Lion Shield on Black Pedestal */}
              <GoldenLionVipShield
                vBadge={selectedAristocracy.vBadge}
                gemColor={selectedAristocracy.gemColor}
                gemDark={selectedAristocracy.gemDark}
              />

              {/* Right: Title ("رئيس") & Subtitle ("بطاقة التعريف") */}
              <div className="flex-1 flex flex-col items-end pr-2 text-right">
                <h1
                  className="font-display font-black text-4xl tracking-wide"
                  style={{
                    background:
                      'linear-gradient(180deg, #FFFBEB 0%, #FDE68A 55%, #D97706 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.65))',
                  }}
                >
                  {selectedAristocracy.titleAr}
                </h1>
                <span className="mt-1 font-display font-bold text-xs text-purple-200/80">
                  بطاقة التعريف
                </span>

                {/* Unlimited Betting Badge */}
                <span
                  dir="rtl"
                  className="mt-2.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-black text-emerald-300"
                >
                  ♾️ الرهان مفتوح ما لا نهاية للجميع
                </span>
              </div>
            </div>

            {/* ==============================================================
                2B. VIP COIN RECHARGE BAR (وال VIP دا يتشحن بالعملات)
               ============================================================== */}
            <div
              dir="rtl"
              className="mx-3.5 mb-3.5 rounded-2xl bg-[#1E1438]/95 border border-amber-400/45 p-3 shadow-lg space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-display font-black text-amber-300 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-yellow-300" />
                  <span>شحن رتبة ({selectedAristocracy.titleAr}) بالعملات:</span>
                </span>
                <span className="font-num font-black text-white">
                  {vipCoinsCharged.toLocaleString()} /{' '}
                  {selectedAristocracy.requiredChargedCoins.toLocaleString()}
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-black/50 overflow-hidden border border-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-purple-400 transition-all duration-300"
                  style={{ width: `${chargeProgressPct}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => handleChargeCoinsClick(100000)}
                  className="py-1.5 px-2 rounded-xl bg-gradient-to-b from-purple-700 to-purple-900 border border-purple-300/40 text-white font-num font-black text-[11px] hover:brightness-110 active:scale-95"
                >
                  شحن +100K 🪙
                </button>
                <button
                  type="button"
                  onClick={() => handleChargeCoinsClick(500000)}
                  className="py-1.5 px-2 rounded-xl bg-gradient-to-b from-amber-500 to-amber-700 border border-amber-200/60 text-white font-num font-black text-[11px] hover:brightness-110 active:scale-95"
                >
                  شحن +500K 🪙
                </button>
                <button
                  type="button"
                  onClick={() => handleChargeCoinsClick(5000000)}
                  className="py-1.5 px-2 rounded-xl bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 border border-white text-slate-950 font-num font-black text-[11px] shadow hover:brightness-110 active:scale-95"
                >
                  شحن +5M 👑
                </button>
              </div>

              {statusMessage && (
                <div className="rounded-xl bg-black/45 border border-amber-300/40 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 text-center">
                  {statusMessage}
                </div>
              )}
            </div>

            {/* ==============================================================
                3. EXACT 2-COLUMN PRIVILEGE CARDS GRID (Screenshot 5)
                   Left Column (3 Cards): تأثير الدخول | امتياز اسم ملون | هدية خاصة
                   Right Column (2 Taller Cards): الإطار | بطاقة الملف الشخصي للارستقراطية
               ============================================================== */}
            <div className="px-3.5 grid grid-cols-2 gap-3 items-stretch">
              {/* LEFT COLUMN: 3 Stacked Privilege Cards */}
              <div className="flex flex-col gap-3">
                {/* Card L1: تأثير الدخول */}
                <button
                  type="button"
                  onClick={() => {
                    soundService.playButtonClick();
                    onEquipPlatformCosmetic(mappedVipTier.platformCosmetic.id);
                    setStatusMessage('✨ تم تفعيل تأثير الدخول الملكي لحسابك!');
                  }}
                  className="rounded-2xl bg-[#22193B]/95 border border-white/10 p-3 flex flex-col items-center justify-between min-h-[126px] hover:border-amber-400/50 transition shadow-md"
                >
                  <div className="w-full flex-1 flex items-center justify-center">
                    <div className="relative flex items-center">
                      {/* Mini VIP Frame + Silhouette */}
                      <div className="relative z-10 w-12 h-12 rounded-xl bg-gradient-to-b from-amber-300 via-yellow-500 to-amber-800 p-0.5 border border-yellow-100 shadow-lg flex items-center justify-center">
                        <div className="w-full h-full rounded-lg bg-slate-900 flex items-center justify-center text-sm">
                          👤
                        </div>
                        <span className="absolute -bottom-1 px-1 rounded bg-purple-900 border border-amber-300 font-num font-black text-[7px] text-amber-200">
                          VIP6
                        </span>
                      </div>
                      {/* Purple Winged Entry Ribbon: "Mili enter" */}
                      <div className="-ml-2 pl-4 pr-3 py-1 rounded-r-full bg-gradient-to-r from-purple-700 via-fuchsia-600 to-purple-900/40 border-y border-r border-purple-300/50 shadow-[0_0_12px_rgba(168,85,247,0.6)]">
                        <span className="font-num font-bold text-xs text-white">
                          Mili <span className="text-purple-200/80">enter</span>
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="mt-2 font-display font-bold text-xs text-white">
                    تأثير الدخول
                  </span>
                </button>

                {/* Card L2: امتياز اسم ملون */}
                <button
                  type="button"
                  onClick={() => {
                    soundService.playButtonClick();
                    onEquipBettingFlair?.(mappedVipTier.bettingFlair.id);
                    setStatusMessage('🎨 تم تفعيل امتياز الاسم الملون وتوهج الرهان!');
                  }}
                  className="rounded-2xl bg-[#22193B]/95 border border-white/10 p-3 flex flex-col items-center justify-between min-h-[126px] hover:border-amber-400/50 transition shadow-md"
                >
                  <div className="flex-1 flex flex-col items-center justify-center">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-b from-amber-500 via-orange-600 to-slate-900 border-2 border-amber-300/80 flex items-center justify-center shadow">
                      <span className="text-base">👤</span>
                    </div>
                    <span
                      className="mt-1.5 font-num font-black text-sm tracking-wide"
                      style={{
                        background:
                          'linear-gradient(90deg, #FBBF24 0%, #F472B6 50%, #A855F7 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      Fungo
                    </span>
                  </div>
                  <span className="mt-1 font-display font-bold text-xs text-white">
                    امتياز اسم ملون
                  </span>
                </button>

                {/* Card L3: هدية خاصة */}
                <button
                  type="button"
                  onClick={() => {
                    soundService.playChestOpen();
                    onClaimVipTierBonus(mappedVipTier);
                    setStatusMessage(
                      `🎁 تم استلام الهدية الخاصة لرتبة ${selectedAristocracy.titleAr}!`
                    );
                  }}
                  className="rounded-2xl bg-[#22193B]/95 border border-white/10 p-3 flex flex-col items-center justify-between min-h-[126px] hover:border-amber-400/50 transition shadow-md"
                >
                  <div className="flex-1 flex flex-col items-center justify-center relative">
                    <span className="text-base -mb-1">👑</span>
                    <div className="relative px-3 py-2 rounded-2xl bg-gradient-to-b from-pink-400 via-fuchsia-600 to-purple-900 border border-amber-300 shadow-[0_0_16px_rgba(236,72,153,0.6)] flex items-center justify-center">
                      <span
                        className="font-num font-black text-base tracking-wider"
                        style={{
                          background:
                            'linear-gradient(180deg, #FFFBEB 0%, #FDE047 60%, #D97706 100%)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                        }}
                      >
                        FUNGO
                      </span>
                    </div>
                  </div>
                  <span className="mt-1 font-display font-bold text-xs text-white">
                    هدية خاصة
                  </span>
                </button>
              </div>

              {/* RIGHT COLUMN: 2 Taller Privilege Cards (الإطار + بطاقة الملف الشخصي للارستقراطية) */}
              <div className="flex flex-col gap-3">
                {/* Card R1: الإطار (Large Ornate VIP6 Golden Lion Avatar Frame) */}
                <button
                  type="button"
                  onClick={() => {
                    soundService.playButtonClick();
                    onEquipCatCosmetic(mappedVipTier.catCosmetic.id);
                    setStatusMessage(
                      `🦁 تم تجهيز إطار (${selectedAristocracy.vBadge}) الملكي لحسابك!`
                    );
                  }}
                  className="flex-1 rounded-2xl bg-[#22193B]/95 border border-white/10 p-3.5 flex flex-col items-center justify-between min-h-[225px] hover:border-amber-400/50 transition shadow-md"
                >
                  <div className="flex-1 flex items-center justify-center">
                    <div className="relative w-28 h-28 flex items-center justify-center">
                      {/* Ornate Golden Lion & Amethyst Frame */}
                      <div className="absolute inset-0 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#D97706] to-[#78350F] p-1.5 shadow-[0_0_20px_rgba(245,158,11,0.5)]">
                        <div className="w-full h-full rounded-full bg-gradient-to-b from-slate-600 to-slate-900 border-2 border-purple-400 flex items-center justify-center overflow-hidden">
                          <span className="text-4xl opacity-80">👤</span>
                        </div>
                      </div>
                      {/* Top Lion Crown Emblem */}
                      <span className="absolute -top-2.5 text-lg drop-shadow">
                        🦁
                      </span>
                      {/* Bottom VIP6 Purple/Gold Ribbon */}
                      <span className="absolute -bottom-1.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-purple-900 via-fuchsia-800 to-purple-900 border-2 border-amber-300 font-num font-black text-[10px] text-white shadow">
                        VIP{selectedAristocracy.vBadge.replace('V', '')}
                      </span>
                    </div>
                  </div>
                  <span className="mt-2 font-display font-bold text-xs text-white">
                    الإطار
                  </span>
                </button>

                {/* Card R2: بطاقة الملف الشخصي للارستقراطية */}
                <button
                  type="button"
                  onClick={() => {
                    soundService.playButtonClick();
                    setStatusMessage(
                      `👑 تم تفعيل بطاقة الملف الشخصي للأرستقراطية (${selectedAristocracy.titleAr})!`
                    );
                  }}
                  className="rounded-2xl bg-[#22193B]/95 border border-white/10 p-3 flex flex-col items-center justify-between min-h-[165px] hover:border-amber-400/50 transition shadow-md"
                >
                  <div className="w-full flex-1 flex items-center justify-center">
                    <div className="relative w-32 h-22 rounded-xl bg-gradient-to-b from-[#2E1065] via-[#1E1B4B] to-[#090514] border-2 border-amber-400/80 p-2 flex flex-col items-center justify-center shadow-lg">
                      <div className=" -mt-5 w-7 h-7 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center text-xs shadow">
                        🦁
                      </div>
                      <span className="mt-1 font-num font-bold text-[9px] text-white">
                        VIP Aristocracy
                      </span>
                      <div className="mt-1 flex items-center gap-1">
                        <span className="px-1.5 py-0.2 rounded bg-emerald-500/30 text-[7px] text-emerald-200 font-num">
                          Lv.100
                        </span>
                        <span className="px-1.5 py-0.2 rounded bg-purple-500/40 text-[7px] text-amber-200 font-num">
                          {selectedAristocracy.vBadge}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="mt-2 font-display font-bold text-xs text-white text-center leading-snug">
                    بطاقة الملف الشخصي للارستقراطية
                  </span>
                </button>
              </div>
            </div>

            {/* ==============================================================
                4. BOTTOM SECTION: "الامتيازات الخاصة" + 3 CIRCULAR GOLD ICONS
                   (هدية خاصة | زيادة الخبرة | عملات / 2000000 يوم) — Screenshot 5
               ============================================================== */}
            <div className="mt-6 px-4">
              {/* Divider Header with Golden Flourishes */}
              <div className="flex items-center justify-center gap-3 mb-5">
                <div className="h-[1px] w-16 bg-gradient-to-r from-transparent to-[#D4AF37]/70" />
                <span className="font-display font-black text-sm text-[#E5C158] tracking-wide">
                  الامتيازات الخاصة
                </span>
                <div className="h-[1px] w-16 bg-gradient-to-l from-transparent to-[#D4AF37]/70" />
              </div>

              <div className="grid grid-cols-3 gap-3 text-center items-start">
                {/* Left Circle: هدية خاصة */}
                <button
                  type="button"
                  onClick={() => {
                    soundService.playChestOpen();
                    onClaimVipTierBonus(mappedVipTier);
                    setStatusMessage(
                      `🎁 استلمت هدية رتبة ${selectedAristocracy.titleAr}!`
                    );
                  }}
                  className="flex flex-col items-center group"
                >
                  <div className="w-15 h-15 rounded-full bg-[#1C1433] border border-amber-300/30 flex items-center justify-center shadow-inner group-hover:border-amber-300 transition">
                    <Gift className="w-7 h-7 text-[#E5C158]" />
                  </div>
                  <span className="mt-2 font-display font-bold text-xs text-slate-300">
                    هدية خاصة
                  </span>
                </button>

                {/* Center Circle: زيادة الخبرة (EXP) */}
                <button
                  type="button"
                  onClick={() => {
                    soundService.playButtonClick();
                    setStatusMessage(
                      `⚡ زيادة الخبرة (${selectedAristocracy.expBoostLabel}) مفعلة لرفع المستوى بسرعة!`
                    );
                  }}
                  className="flex flex-col items-center group"
                >
                  <div className="w-15 h-15 rounded-full bg-[#1C1433] border border-amber-300/30 flex items-center justify-center shadow-inner group-hover:border-amber-300 transition">
                    <span className="px-2 py-0.5 rounded border-2 border-[#E5C158] font-num font-black text-xs text-[#E5C158]">
                      EXP
                    </span>
                  </div>
                  <span className="mt-2 font-display font-bold text-xs text-slate-300">
                    زيادة الخبرة
                  </span>
                </button>

                {/* Right Circle: عملات / 2000000 يوم */}
                <button
                  type="button"
                  onClick={() => {
                    soundService.playChestOpen();
                    onClaimDailyVipRebate({
                      ...mappedVipTier,
                      dailyRebateCoins: selectedAristocracy.dailyCoinsReward,
                    });
                    setStatusMessage(
                      `🪙 تم استلام +${selectedAristocracy.dailyCoinsReward.toLocaleString()} عملة ذهبية راتب اليوم!`
                    );
                  }}
                  className="flex flex-col items-center group"
                >
                  <div className="w-15 h-15 rounded-full bg-[#1C1433] border border-amber-300/30 flex items-center justify-center shadow-inner group-hover:border-amber-300 transition">
                    <div className="w-8 h-8 rounded-full border-2 border-[#E5C158] flex items-center justify-center font-num font-black text-sm text-[#E5C158]">
                      $
                    </div>
                  </div>
                  <span
                    dir="rtl"
                    className="mt-2 font-display font-bold text-xs text-slate-300 leading-snug"
                  >
                    عملات / {selectedAristocracy.dailyCoinsReward}
                    <br />
                    يوم
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Achievements List View */
          <div dir="rtl" className="p-3.5 space-y-2.5 flex-1">
            {GAME_ACHIEVEMENTS.map((ach) => {
              const currentVal = getAchievementCurrentValue(ach);
              const isCompleted = currentVal >= ach.targetValue;
              const isClaimed = loyaltyState.claimedAchievementIds.includes(
                ach.id
              );
              const isBadgeEquipped = loyaltyState.equippedBadgeId === ach.id;
              const pct = Math.min(
                100,
                Math.floor((currentVal / ach.targetValue) * 100)
              );

              return (
                <div
                  key={ach.id}
                  className={`rounded-2xl p-3 border transition ${
                    isCompleted
                      ? 'bg-purple-900/50 border-amber-400'
                      : 'bg-[#1C1433] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-2xl bg-black/40 border border-white/20 flex items-center justify-center text-xl">
                        {ach.badgeEmoji}
                      </div>
                      <div>
                        <h3 className="font-black text-xs text-white">
                          {ach.titleAr}
                        </h3>
                        <p className="text-[10px] text-purple-200 mt-0.5">
                          {ach.descriptionAr}
                        </p>
                        <p className="text-[10px] font-num font-bold text-amber-300 mt-0.5">
                          +{ach.rewardCoins.toLocaleString()} عملة & +
                          {ach.rewardTickets} 🎟️
                        </p>
                      </div>
                    </div>

                    {isCompleted && !isClaimed ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundService.playChestOpen();
                          onClaimAchievement(ach);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-[10px] shadow"
                      >
                        استلام 🎁
                      </button>
                    ) : isCompleted && isClaimed ? (
                      <button
                        type="button"
                        onClick={() =>
                          onEquipBadge(isBadgeEquipped ? null : ach.id)
                        }
                        className="px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-200 font-black text-[10px]"
                      >
                        {isBadgeEquipped ? '✅ معروض' : 'تجهيز الوسام'}
                      </button>
                    ) : (
                      <span className="font-num font-black text-xs text-purple-300">
                        {pct}%
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
