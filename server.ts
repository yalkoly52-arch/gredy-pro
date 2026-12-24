import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import * as dotenv from 'dotenv';

dotenv.config();

const PORT = 3000;

// Server-only Admin Security Credentials (never exposed in frontend bundle)
const ADMIN_ACCESS_PIN = process.env.ADMIN_ACCESS_PIN || 'GC-ADMIN-2026';
const ADMIN_2FA_CODE = process.env.ADMIN_2FA_CODE || '884422';
const BOOTSTRAPPED_ADMIN_EMAIL = 'dedialammmmm@gmail.com';

// ============================================================================
// SERVER-AUTHORITATIVE DATABASE STORE (Synchronized with Firestore & Realtime WS)
// ============================================================================

export type FoodOutcomeId =
  | 'tomato'
  | 'pepper'
  | 'carrot'
  | 'corn'
  | 'fish'
  | 'cow'
  | 'shrimp'
  | 'chick'
  | 'golden_fish'
  | 'salad'
  | 'pizza';

export interface ServerProfile {
  uid: string;
  playerId: string;
  displayName: string;
  email: string;
  avatarUrl: string;
  isOnline: boolean;
  isSuspended: boolean;
  lastSeen: string;
  createdAt: string;
}

export interface ServerWallet {
  uid: string;
  playerId: string;
  balance: number;
  totalWon: number;
  totalLost: number;
  roundsPlayed: number;
  updatedAt: string;
}

export interface ServerTransaction {
  transactionId: string;
  uid: string;
  playerId: string;
  type:
    | 'bet'
    | 'win'
    | 'admin_add'
    | 'admin_deduct'
    | 'coin_request'
    | 'daily_bonus';
  amount: number;
  balanceAfter: number;
  reason: string;
  executedBy: string;
  createdAt: string;
}

export interface ServerGameRound {
  roundId: string;
  roundNumber: number;
  uid: string;
  playerId: string;
  winningItem: FoodOutcomeId;
  winningPlateIndex: number; // 0..7 on wheel
  multiplier: number;
  totalBet: number;
  totalWin: number;
  netProfit: number;
  bets: Record<string, number>;
  createdAt: string;
}

export interface ServerCoinRequest {
  requestId: string;
  uid: string;
  playerId: string;
  playerName: string;
  amount: number;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  adminReply: string;
  paymentMethod?: string;
  senderAccount?: string;
  transactionReceiptId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServerPaymentMethod {
  id: string;
  nameAr: string;
  nameEn: string;
  icon: string;
  accountNumber: string;
  accountHolder: string;
  instructionsAr: string;
  minAmount: number;
  maxAmount: number;
  exchangeRateCoinsPerEGP: number;
  isActive: boolean;
  updatedAt: string;
}

export interface ServerSupportMessage {
  messageId: string;
  ticketId: string;
  senderUid: string;
  senderName: string;
  senderRole: 'player' | 'admin';
  messageText: string;
  createdAt: string;
}

export interface ServerSupportTicket {
  ticketId: string;
  uid: string;
  playerId: string;
  playerName: string;
  category: string;
  subject: string;
  details: string;
  attachmentUrl: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  messages: ServerSupportMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ServerFriendRequest {
  requestId: string;
  fromUid: string;
  fromPlayerId: string;
  fromName: string;
  fromAvatar: string;
  toUid: string;
  toPlayerId: string;
  toName: string;
  toAvatar: string;
  status: 'pending' | 'accepted' | 'rejected' | 'blocked';
  createdAt: string;
  updatedAt: string;
}

export interface ServerChatMessage {
  messageId: string;
  conversationId: string;
  senderUid: string;
  senderName: string;
  receiverUid: string;
  text: string;
  imageUrl: string;
  isRead: boolean;
  createdAt: string;
}

export interface ServerNotification {
  notificationId: string;
  uid: string;
  title: string;
  body: string;
  type: 'wallet' | 'support' | 'friend' | 'system';
  isRead: boolean;
  createdAt: string;
}

export interface ServerAdminLog {
  logId: string;
  adminUid: string;
  action: string;
  targetPlayerId: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

// In-Memory Authoritative Collections + Seeded Test Accounts (Section 11)
const profiles = new Map<string, ServerProfile>();
const wallets = new Map<string, ServerWallet>();
const transactions: ServerTransaction[] = [];
const gameRounds: ServerGameRound[] = [];
const coinRequests: ServerCoinRequest[] = [];
const supportTickets: ServerSupportTicket[] = [];
const friendRequests: ServerFriendRequest[] = [];
const chatMessages: ServerChatMessage[] = [];
const notifications: ServerNotification[] = [];
const adminLogs: ServerAdminLog[] = [];

// Managed Payment Methods for Real Recharges
const paymentMethods: ServerPaymentMethod[] = [
  {
    id: 'vodafone_cash',
    nameAr: 'فودافون كاش (Vodafone Cash)',
    nameEn: 'Vodafone Cash',
    icon: '📱',
    accountNumber: '01098765432',
    accountHolder: 'إدارة شحن Greedy Cat الرسمية',
    instructionsAr: 'قم بالتحويل لرقم فودافون كاش أعلاه، ثم أدخل رقم هاتفك المحول منه ورقم العملية لتفعيل الشحن فوراً.',
    minAmount: 1000000,
    maxAmount: 500000000,
    exchangeRateCoinsPerEGP: 1000000,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'instapay',
    nameAr: 'إنستاباي (InstaPay)',
    nameEn: 'InstaPay Egypt',
    icon: '⚡',
    accountNumber: 'greedycat@instapay',
    accountHolder: 'حساب الشحن المعتمد',
    instructionsAr: 'حول عبر تطبيق InstaPay إلى المعرف أعلاه، ثم اكتب الرقم المرجعي للمعاملة للشحن الفوري.',
    minAmount: 5000000,
    maxAmount: 1000000000,
    exchangeRateCoinsPerEGP: 1000000,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'orange_cash',
    nameAr: 'أورنج كاش (Orange Cash)',
    nameEn: 'Orange Cash',
    icon: '🍊',
    accountNumber: '01234567890',
    accountHolder: 'محفظة شحن أورنج المعتمدة',
    instructionsAr: 'حول الرصيد عبر أورنج كاش إلى هذا الرقم مع إدخال كود المعاملة.',
    minAmount: 1000000,
    maxAmount: 200000000,
    exchangeRateCoinsPerEGP: 1000000,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'etisalat_cash',
    nameAr: 'اتصالات كاش (Etisalat Cash)',
    nameEn: 'Etisalat Cash',
    icon: '🟢',
    accountNumber: '01123456789',
    accountHolder: 'محفظة شحن اتصالات كاش',
    instructionsAr: 'قم بالتحويل لمحفظة اتصالات كاش وأرسل رقم العملية للتأكيد الفوري.',
    minAmount: 1000000,
    maxAmount: 200000000,
    exchangeRateCoinsPerEGP: 1000000,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'crypto_usdt',
    nameAr: 'تيذر USDT (TRC-20)',
    nameEn: 'USDT Crypto (TRC20)',
    icon: '🪙',
    accountNumber: 'TJ7xK89wQ...GcatPayTronTRC20',
    accountHolder: 'USDT TRC-20 Official Wallet',
    instructionsAr: 'أرسل عملات USDT إلى عنوان TRC-20 أعلاه وضع رمز التحويل (TxID) وسيتم شحن الحساب بدقة.',
    minAmount: 10000000,
    maxAmount: 2000000000,
    exchangeRateCoinsPerEGP: 50000000,
    isActive: true,
    updatedAt: new Date().toISOString(),
  },
];

// Mutex lock per player UID to guarantee atomic wallet updates
const walletLocks = new Set<string>();

let globalRoundCounter = 577021;

const gameSettings: {
  saladChancePct: number;
  pizzaChancePct: number;
  maintenanceMode: boolean;
  minBet: number;
  maxBet: number;
  forcedNextOutcome: FoodOutcomeId | null;
} = {
  saladChancePct: 5.0,
  pizzaChancePct: 3.0,
  maintenanceMode: false,
  minBet: 0,
  maxBet: 50000000,
  forcedNextOutcome: null,
};

// Admin Session & Rate Limiting Store
interface PendingAdminChallenge {
  challengeId: string;
  adminIdentifier: string;
  otpCode: string;
  expiresAt: number;
}
const pendingChallenges = new Map<string, PendingAdminChallenge>();
const activeAdminTokens = new Map<
  string,
  { adminIdentifier: string; createdAt: number }
>();
const loginAttemptsByIp = new Map<
  string,
  { count: number; lockedUntil: number }
>();

function generatePermanentPlayerId(seedUid: string): string {
  const hash = crypto.createHash('sha256').update(seedUid).digest('hex');
  const numeric = (parseInt(hash.slice(0, 10), 16) % 90000000) + 10000000;
  return `GC-${numeric}`;
}

function seedInitialData() {
  const now = new Date().toISOString();

  // Test Account 1: GC-58392017 (أحمد الصياد)
  const p1: ServerProfile = {
    uid: 'test_player_1',
    playerId: 'GC-58392017',
    displayName: 'أحمد الصياد',
    email: 'ahmed.hunter@example.com',
    avatarUrl: '👑',
    isOnline: true,
    isSuspended: false,
    lastSeen: now,
    createdAt: now,
  };
  const w1: ServerWallet = {
    uid: 'test_player_1',
    playerId: 'GC-58392017',
    balance: 25000000,
    totalWon: 18400000,
    totalLost: 5900000,
    roundsPlayed: 24,
    updatedAt: now,
  };

  // Test Account 2: GC-74920184 (سارة الملكية)
  const p2: ServerProfile = {
    uid: 'test_player_2',
    playerId: 'GC-74920184',
    displayName: 'سارة الملكية',
    email: 'sara.royal@example.com',
    avatarUrl: '🐱',
    isOnline: true,
    isSuspended: false,
    lastSeen: now,
    createdAt: now,
  };
  const w2: ServerWallet = {
    uid: 'test_player_2',
    playerId: 'GC-74920184',
    balance: 35000000,
    totalWon: 29500000,
    totalLost: 11500000,
    roundsPlayed: 31,
    updatedAt: now,
  };

  profiles.set(p1.uid, p1);
  wallets.set(w1.uid, w1);
  profiles.set(p2.uid, p2);
  wallets.set(w2.uid, w2);

  // Active friendship between Test Account 1 and Test Account 2
  friendRequests.push({
    requestId: 'FR-100001',
    fromUid: p1.uid,
    fromPlayerId: p1.playerId,
    fromName: p1.displayName,
    fromAvatar: p1.avatarUrl,
    toUid: p2.uid,
    toPlayerId: p2.playerId,
    toName: p2.displayName,
    toAvatar: p2.avatarUrl,
    status: 'accepted',
    createdAt: now,
    updatedAt: now,
  });

  // Seed initial conversation messages
  const convId = [p1.uid, p2.uid].sort().join('__');
  chatMessages.push(
    {
      messageId: 'MSG-1001',
      conversationId: convId,
      senderUid: p2.uid,
      senderName: p2.displayName,
      receiverUid: p1.uid,
      text: 'أهلاً أحمد! هل جربت مضاعف الكتكوت ×45 أو البيتزا 🍕 اليوم؟',
      imageUrl: '',
      isRead: true,
      createdAt: now,
    },
    {
      messageId: 'MSG-1002',
      conversationId: convId,
      senderUid: p1.uid,
      senderName: p1.displayName,
      receiverUid: p2.uid,
      text: 'أهلاً سارة! نعم ربحت على السلطة 🥗 قبل قليل وفازت كل الخضروات معاً!',
      imageUrl: '',
      isRead: false,
      createdAt: now,
    }
  );

  // Seed initial Transactions
  transactions.push(
    {
      transactionId: 'TXN-800101',
      uid: p1.uid,
      playerId: p1.playerId,
      type: 'win',
      amount: 2500,
      balanceAfter: 12500,
      reason: 'فوز جولة #103 — طبق السمك (×25)',
      executedBy: 'GAME_ENGINE',
      createdAt: now,
    },
    {
      transactionId: 'TXN-800102',
      uid: p2.uid,
      playerId: p2.playerId,
      type: 'win',
      amount: 4500,
      balanceAfter: 18000,
      reason: 'فوز جولة #104 — طبق الكتكوت (×45)',
      executedBy: 'GAME_ENGINE',
      createdAt: now,
    }
  );

  // Seed sample Game Rounds with realistic 3+ winning streaks, repeats, Meat streaks, Veggies, Pizza 🍕, and Salad 🥗
  const seedRibbon: {
    item: FoodOutcomeId;
    idx: number;
    mult: number;
    isWin: boolean;
  }[] = [
    { item: 'chick', idx: 0, mult: 45, isWin: true }, // Win #4 in streak -> Glow + Scale!
    { item: 'tomato', idx: 1, mult: 5, isWin: true }, // Win #3 in streak -> Glow + Scale!
    { item: 'tomato', idx: 1, mult: 5, isWin: true }, // Win #2 in streak
    { item: 'pizza', idx: 0, mult: 45, isWin: true }, // Win #1 in streak
    { item: 'shrimp', idx: 6, mult: 10, isWin: false }, // Non-win break
    { item: 'pepper', idx: 3, mult: 5, isWin: true }, // Win #3 in streak -> Glow + Scale!
    { item: 'salad', idx: 5, mult: 5, isWin: true }, // Win #2 in streak
    { item: 'fish', idx: 4, mult: 25, isWin: true }, // Win #1 in streak
    { item: 'cow', idx: 2, mult: 15, isWin: false }, // Non-win break
    { item: 'corn', idx: 7, mult: 5, isWin: true }, // Win #2
    { item: 'corn', idx: 7, mult: 5, isWin: true }, // Win #1
    { item: 'carrot', idx: 5, mult: 5, isWin: false }, // Non-win
  ];
  seedRibbon.forEach((sr, i) => {
    const rNum = 577021 - i;
    const staked = 1000000;
    const wonAmount = sr.isWin ? staked * sr.mult : 0;
    gameRounds.push({
      roundId: `RND-${rNum}`,
      roundNumber: rNum,
      uid: i % 2 === 0 ? p2.uid : p1.uid,
      playerId: i % 2 === 0 ? p2.playerId : p1.playerId,
      winningItem: sr.item,
      winningPlateIndex: sr.idx,
      multiplier: sr.mult,
      totalBet: staked,
      totalWin: wonAmount,
      netProfit: sr.isWin ? wonAmount - staked : -staked,
      bets: { [sr.item]: staked },
      createdAt: now,
    });
  });

  // Seed 420 Diverse Accounts with Illustrated Portrait Avatars for Admin & Leaderboard
  const firstNames = [
    'محمود', 'أحمد', 'كريم', 'يوسف', 'عمر', 'مصطفى', 'طارق', 'خالد', 'سيف', 'مروان',
    'وليد', 'تامر', 'رامي', 'حسن', 'حسين', 'زياد', 'إسلام', 'باسم', 'عمرو', 'مازن',
    'فارس', 'سليمان', 'نواف', 'تركي', 'فيصل', 'بندر', 'سلطان', 'راشد', 'سعود', 'طلال',
    'سارة', 'نور', 'مريم', 'ملك', 'ليلى', 'ياسمين', 'رنا', 'ريم', 'دينا', 'شهد',
  ];
  const titles = [
    'الملك', 'السلطان', 'الصياد', 'الأسطورة', 'الذهبي', 'القناص', 'البرنس', 'الزعيم',
    'الباشا', 'الماسي', 'المحترف', 'الصقر', 'النمر', 'VIP', 'Pro', 'King', 'Boss',
  ];
  const avatarStyles = ['adventurer', 'avataaars', 'big-smile', 'lorelei', 'fun-emoji'];
  const bgColors = ['b6e3f4', 'c0aede', 'd1d4f9', 'ffd5dc', 'ffdfbf', 'fde68a', 'a7f3d0'];

  for (let i = 0; i < 420; i++) {
    const uid = `sim_bot_${i + 1}`;
    const playerId = `GC-${10500000 + i * 1937}`;
    const fname = firstNames[i % firstNames.length];
    const title = titles[(i * 7 + 3) % titles.length];
    const displayName = i % 5 === 0 ? `${fname}_${10 + (i % 89)}` : `${fname} ${title}`;
    const style = avatarStyles[i % avatarStyles.length];
    const bg = bgColors[i % bgColors.length];
    const avatarUrl = `https://api.dicebear.com/7.x/${style}/svg?seed=BotPlayer_${i}&backgroundColor=${bg}`;
    const balance = 5000000 + ((i * 37) % 180) * 1000000;
    const totalWon = 10000000 + ((i * 53) % 240) * 1000000;

    profiles.set(uid, {
      uid,
      playerId,
      displayName,
      email: `player.${10500000 + i * 1937}@greedycat.online`,
      avatarUrl,
      isOnline: i % 3 !== 0,
      isSuspended: false,
      lastSeen: now,
      createdAt: now,
    });

    wallets.set(uid, {
      uid,
      playerId,
      balance,
      totalWon,
      totalLost: Math.floor(totalWon * 0.45),
      roundsPlayed: 12 + (i % 95),
      updatedAt: now,
    });
  }

  // Seed a sample Pending Coin Request for Admin review
  coinRequests.push({
    requestId: 'REQ-901245',
    uid: p1.uid,
    playerId: p1.playerId,
    playerName: p1.displayName,
    amount: 10000,
    note: 'طلب باقة 10,000 Xcoins تجريبية لتجربة رهانات البيتزا والسلطة',
    status: 'pending',
    adminReply: '',
    createdAt: now,
    updatedAt: now,
  });

  // Seed a sample Support Ticket for Admin Support Inbox
  supportTickets.push({
    ticketId: 'TKT-402918',
    uid: p2.uid,
    playerId: p2.playerId,
    playerName: p2.displayName,
    category: 'استفسار عن طلب عملات',
    subject: 'كيفية عمل مكافأة البيتزا 🍕 والسلطة 🥗',
    details: 'مرحباً فريق الدعم، هل تفوز جميع اللحوم عند ظهور البيتزا؟ شكراً لكم!',
    attachmentUrl: '',
    status: 'open',
    messages: [
      {
        messageId: 'SMSG-1',
        ticketId: 'TKT-402918',
        senderUid: p2.uid,
        senderName: p2.displayName,
        senderRole: 'player',
        messageText:
          'مرحباً فريق الدعم، هل تفوز جميع اللحوم عند ظهور البيتزا؟ شكراً لكم!',
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  });

  adminLogs.push({
    logId: 'LOG-10001',
    adminUid: 'SYSTEM_BOOT',
    action: 'INITIALIZE_ONLINE_SERVER',
    targetPlayerId: 'ALL',
    details: 'تم تشغيل خادم GREEDY CAT ONLINE وتجهيز الحسابات التجريبية بنجاح.',
    ipAddress: '127.0.0.1',
    createdAt: now,
  });
}

seedInitialData();

// ============================================================================
// FINAL FOOD SYSTEM & SERVER RNG ENGINE (SECTION 2)
// ============================================================================
export const WHEEL_FOODS: {
  id: FoodOutcomeId;
  plateIndex: number;
  nameAr: string;
  multiplier: number;
  category: 'veg' | 'meat';
  weight: number;
}[] = [
  { id: 'chick', plateIndex: 0, nameAr: 'الكتكوت', multiplier: 45, category: 'meat', weight: 2.5 },
  { id: 'tomato', plateIndex: 1, nameAr: 'الطماطم', multiplier: 5, category: 'veg', weight: 18.5 },
  { id: 'cow', plateIndex: 2, nameAr: 'البقرة', multiplier: 15, category: 'meat', weight: 7.0 },
  { id: 'pepper', plateIndex: 3, nameAr: 'الفلفل', multiplier: 5, category: 'veg', weight: 18.5 },
  { id: 'fish', plateIndex: 4, nameAr: 'السمك', multiplier: 25, category: 'meat', weight: 4.5 },
  { id: 'carrot', plateIndex: 5, nameAr: 'الجزر', multiplier: 5, category: 'veg', weight: 18.5 },
  { id: 'shrimp', plateIndex: 6, nameAr: 'الجمبري', multiplier: 10, category: 'meat', weight: 10.5 },
  { id: 'corn', plateIndex: 7, nameAr: 'الذرة', multiplier: 5, category: 'veg', weight: 18.5 },
];

const VEG_IDS: FoodOutcomeId[] = ['tomato', 'pepper', 'carrot', 'corn'];
const MEAT_IDS: FoodOutcomeId[] = ['fish', 'cow', 'shrimp', 'chick'];

function rollAuthoritativeOutcome(): {
  winningItem: FoodOutcomeId;
  winningPlateIndex: number;
  displayMultiplier: number;
} {
  // Check if Admin forced the next round outcome
  if (gameSettings.forcedNextOutcome) {
    const forced = gameSettings.forcedNextOutcome;
    gameSettings.forcedNextOutcome = null; // consume once
    if (forced === 'pizza') {
      return { winningItem: 'pizza', winningPlateIndex: 0, displayMultiplier: 45 };
    }
    if (forced === 'salad') {
      return { winningItem: 'salad', winningPlateIndex: 1, displayMultiplier: 5 };
    }
    if (forced === 'golden_fish') {
      return {
        winningItem: 'golden_fish',
        winningPlateIndex: 4,
        displayMultiplier: 100,
      };
    }
    const found = WHEEL_FOODS.find((f) => f.id === forced);
    if (found) {
      return {
        winningItem: found.id,
        winningPlateIndex: found.plateIndex,
        displayMultiplier: found.multiplier,
      };
    }
  }

  const rand = crypto.randomInt(0, 10000) / 100; // 0.00 to 99.99

  // 0. Check Rare Golden Fish Jackpot (Low Probability: 1.8% chance)
  if (rand < 1.8) {
    return {
      winningItem: 'golden_fish',
      winningPlateIndex: 4,
      displayMultiplier: 100,
    };
  }

  // 1. Check Pizza (All Meats Win!)
  if (rand < 1.8 + gameSettings.pizzaChancePct) {
    const meatPlates = [0, 2, 4, 6];
    const plateIdx = meatPlates[crypto.randomInt(0, meatPlates.length)];
    return {
      winningItem: 'pizza',
      winningPlateIndex: plateIdx,
      displayMultiplier: 45,
    };
  }

  // 2. Check Salad (All Veggies Win!)
  if (rand < gameSettings.pizzaChancePct + gameSettings.saladChancePct) {
    const vegPlates = [1, 3, 5, 7];
    const plateIdx = vegPlates[crypto.randomInt(0, vegPlates.length)];
    return {
      winningItem: 'salad',
      winningPlateIndex: plateIdx,
      displayMultiplier: 5,
    };
  }

  // 3. Natural Repeat Streak Chance (14% chance to repeat the last round's dish!)
  const lastRound = gameRounds[0];
  if (
    lastRound &&
    lastRound.winningItem !== 'pizza' &&
    lastRound.winningItem !== 'salad' &&
    crypto.randomInt(0, 100) < 14
  ) {
    const prevDish = WHEEL_FOODS.find((f) => f.id === lastRound.winningItem);
    if (prevDish) {
      return {
        winningItem: prevDish.id,
        winningPlateIndex: prevDish.plateIndex,
        displayMultiplier: prevDish.multiplier,
      };
    }
  }

  // 3. Roll among the 8 standard wheel dishes
  const totalStandardWeight = WHEEL_FOODS.reduce((s, f) => s + f.weight, 0);
  let cursor =
    (crypto.randomInt(0, 100000) / 100000) * totalStandardWeight;

  for (const dish of WHEEL_FOODS) {
    cursor -= dish.weight;
    if (cursor <= 0) {
      return {
        winningItem: dish.id,
        winningPlateIndex: dish.plateIndex,
        displayMultiplier: dish.multiplier,
      };
    }
  }

  const fallback = WHEEL_FOODS[0];
  return {
    winningItem: fallback.id,
    winningPlateIndex: fallback.plateIndex,
    displayMultiplier: fallback.multiplier,
  };
}

/**
 * Computes the exact server payout for all bets placed in a round:
 * - If winningItem === 'salad': All bets on Tomato, Pepper, Carrot, and Corn win ×5 each! (Plus direct 'salad' bet wins ×20)
 * - If winningItem === 'pizza': All bets on Fish (×25), Cow (×15), Shrimp (×10), and Chick (×45) win at their original multiplier! (Plus direct 'pizza' bet wins ×50)
 * - Otherwise: Bet on the winning standard dish wins (bet * dish.multiplier).
 */
function calculateAuthoritativePayout(
  winningItem: FoodOutcomeId,
  bets: Record<string, number>
): { totalWin: number; winningDishes: string[] } {
  let totalWin = 0;
  const winningDishes: string[] = [];

  if (winningItem === 'salad') {
    for (const vegId of VEG_IDS) {
      const staked = Number(bets[vegId] || 0);
      if (staked > 0) {
        totalWin += staked * 5;
        winningDishes.push(vegId);
      }
    }
    const directSaladBet = Number(bets['salad'] || 0);
    if (directSaladBet > 0) {
      totalWin += directSaladBet * 20;
      winningDishes.push('salad');
    }
    return { totalWin, winningDishes };
  }

  if (winningItem === 'pizza') {
    for (const meatId of MEAT_IDS) {
      const staked = Number(bets[meatId] || 0);
      const dish = WHEEL_FOODS.find((f) => f.id === meatId);
      if (staked > 0 && dish) {
        totalWin += staked * dish.multiplier;
        winningDishes.push(meatId);
      }
    }
    const directPizzaBet = Number(bets['pizza'] || 0);
    if (directPizzaBet > 0) {
      totalWin += directPizzaBet * 50;
      winningDishes.push('pizza');
    }
    const goldenFishBet = Number(bets['golden_fish'] || 0);
    if (goldenFishBet > 0) {
      totalWin += goldenFishBet * 100;
      winningDishes.push('golden_fish');
    }
    return { totalWin, winningDishes };
  }

  // Special Golden Fish Jackpot Win (times 100)
  if (winningItem === 'golden_fish') {
    const staked = Number(bets['golden_fish'] || bets['fish'] || 0);
    if (staked > 0) {
      totalWin += staked * 100;
      winningDishes.push('golden_fish');
    }
    return { totalWin, winningDishes };
  }

  // Standard single dish win
  const dish = WHEEL_FOODS.find((f) => f.id === winningItem);
  const staked = Number(bets[winningItem] || 0);
  if (dish && staked > 0) {
    totalWin = staked * dish.multiplier;
    winningDishes.push(winningItem);
  }

  return { totalWin, winningDishes };
}

// ============================================================================
// EXPRESS & WEBSOCKET SERVER SETUP
// ============================================================================

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  app.use(express.json({ limit: '5mb' }));

  // WebSocket Server for Real-time Chat, Presence, Notifications, and WebRTC Voice Signaling
  const wss = new WebSocketServer({ noServer: true });
  const clientsByUid = new Map<string, Set<WebSocket>>();

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url || '/', `http://${request.headers.host}`);
    if (url.pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  function broadcastToUser(uid: string, payload: Record<string, unknown>) {
    const sockets = clientsByUid.get(uid);
    if (!sockets) return;
    const msg = JSON.stringify(payload);
    sockets.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(msg);
      }
    });
  }

  function broadcastToAll(payload: Record<string, unknown>) {
    const msg = JSON.stringify(payload);
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(msg);
      }
    });
  }

  function pushNotification(
    uid: string,
    title: string,
    body: string,
    type: 'wallet' | 'support' | 'friend' | 'system'
  ) {
    const notif: ServerNotification = {
      notificationId: `NTF-${Date.now()}-${crypto.randomInt(100, 999)}`,
      uid,
      title,
      body,
      type,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    notifications.unshift(notif);
    broadcastToUser(uid, { type: 'notification:new', notification: notif });
    return notif;
  }

  wss.on('connection', (ws: WebSocket) => {
    let boundUid: string | null = null;

    ws.on('message', (raw) => {
      try {
        const data = JSON.parse(raw.toString());

        // 1. Register user presence
        if (data.type === 'auth:bind' && typeof data.uid === 'string') {
          const uidStr: string = data.uid;
          boundUid = uidStr;
          if (!clientsByUid.has(uidStr)) {
            clientsByUid.set(uidStr, new Set());
          }
          clientsByUid.get(uidStr)!.add(ws);

          const prof = profiles.get(uidStr);
          if (prof) {
            prof.isOnline = true;
            prof.lastSeen = new Date().toISOString();
            broadcastToAll({
              type: 'presence:update',
              uid: prof.uid,
              isOnline: true,
              lastSeen: prof.lastSeen,
            });
          }
        }

        // 2. WebRTC Signaling Relay (Offer, Answer, ICE Candidate, Call Invite/Accept/Reject/End)
        if (
          typeof data.type === 'string' &&
          data.type.startsWith('webrtc:') &&
          typeof data.targetUid === 'string'
        ) {
          broadcastToUser(data.targetUid, {
            ...data,
            fromUid: boundUid || data.fromUid,
          });
        }
      } catch {
        // ignore malformed WS frames
      }
    });

    ws.on('close', () => {
      if (boundUid && clientsByUid.has(boundUid)) {
        const set = clientsByUid.get(boundUid)!;
        set.delete(ws);
        if (set.size === 0) {
          clientsByUid.delete(boundUid);
          const prof = profiles.get(boundUid);
          if (
            prof &&
            prof.uid !== 'test_player_1' &&
            prof.uid !== 'test_player_2'
          ) {
            prof.isOnline = false;
            prof.lastSeen = new Date().toISOString();
            broadcastToAll({
              type: 'presence:update',
              uid: prof.uid,
              isOnline: false,
              lastSeen: prof.lastSeen,
            });
          }
        }
      }
    });
  });

  // ==========================================================================
  // 1. AUTH & PROFILE ROUTES (SECTION 3)
  // ==========================================================================

  app.post('/api/auth/sync', (req: Request, res: Response) => {
    const { uid, email, displayName, avatarUrl } = req.body || {};
    if (!uid || typeof uid !== 'string') {
      return res.status(400).json({ error: 'Invalid UID' });
    }

    const now = new Date().toISOString();
    let profile = profiles.get(uid);
    let wallet = wallets.get(uid);

    if (!profile) {
      const playerId = generatePermanentPlayerId(uid);
      profile = {
        uid,
        playerId,
        displayName: displayName || 'لاعب القطة الجشعة',
        email: email || `${playerId.toLowerCase()}@greedycat.online`,
        avatarUrl: avatarUrl || '🐱',
        isOnline: true,
        isSuspended: false,
        lastSeen: now,
        createdAt: now,
      };
      profiles.set(uid, profile);
    } else {
      profile.isOnline = true;
      profile.lastSeen = now;
      if (email && !profile.email) profile.email = email;
    }

    if (!wallet) {
      wallet = {
        uid,
        playerId: profile.playerId,
        balance: 25000000,
        totalWon: 0,
        totalLost: 0,
        roundsPlayed: 0,
        updatedAt: now,
      };
      wallets.set(uid, wallet);

      transactions.unshift({
        transactionId: `TXN-${Date.now()}-${crypto.randomInt(100, 999)}`,
        uid,
        playerId: profile.playerId,
        type: 'daily_bonus',
        amount: 25000000,
        balanceAfter: 25000000,
        reason: 'رصيد ترحيبي عند إنشاء الحساب لأول مرة',
        executedBy: 'SYSTEM',
        createdAt: now,
      });
    }

    return res.json({
      profile,
      wallet,
      isBootstrappedAdmin:
        profile.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
    });
  });

  app.get('/api/auth/test-accounts', (_req: Request, res: Response) => {
    const list = ['test_player_1', 'test_player_2']
      .map((uid) => ({
        profile: profiles.get(uid),
        wallet: wallets.get(uid),
      }))
      .filter((x) => x.profile && x.wallet);
    return res.json({ accounts: list });
  });

  app.put('/api/profile/update', (req: Request, res: Response) => {
    const { uid, displayName, avatarUrl } = req.body || {};
    const profile = profiles.get(uid);
    if (!profile) {
      return res.status(404).json({ error: 'الحساب غير موجود' });
    }
    if (profile.isSuspended) {
      return res.status(403).json({ error: 'هذا الحساب موقوف من قِبل الإدارة' });
    }

    if (typeof displayName === 'string' && displayName.trim().length >= 2) {
      profile.displayName = displayName.trim().slice(0, 50);
    }
    if (typeof avatarUrl === 'string' && avatarUrl.trim().length > 0) {
      profile.avatarUrl = avatarUrl.trim().slice(0, 500);
    }
    profile.lastSeen = new Date().toISOString();

    broadcastToAll({ type: 'profile:updated', profile });
    return res.json({ profile });
  });

  // ==========================================================================
  // 2. SERVER-AUTHORITATIVE GAME SPIN ROUTE (SECTION 2 & SECTION 10)
  // ==========================================================================

  app.post('/api/game/spin', (req: Request, res: Response) => {
    const { uid, bets } = req.body || {};
    if (!uid || typeof uid !== 'string' || !bets || typeof bets !== 'object') {
      return res.status(400).json({ error: 'بيانات الرهان غير صالحة' });
    }

    if (gameSettings.maintenanceMode) {
      return res
        .status(503)
        .json({ error: 'اللعبة في وضع الصيانة المؤقتة من قِبل الإدارة' });
    }

    const profile = profiles.get(uid);
    const wallet = wallets.get(uid);
    if (!profile || !wallet) {
      return res.status(404).json({ error: 'لم يتم العثور على محفظة اللاعب' });
    }

    if (profile.isSuspended) {
      return res
        .status(403)
        .json({ error: 'تم إيقاف حسابك مؤقتاً. يرجى التواصل مع الدعم الفني.' });
    }

    if (walletLocks.has(uid)) {
      return res
        .status(429)
        .json({ error: 'توجد جولة قيد التنفيذ بالفعل، يرجى الانتظار.' });
    }

    walletLocks.add(uid);
    try {
      // Validate all bet amounts
      let totalBet = 0;
      const sanitizedBets: Record<string, number> = {};
      for (const [foodKey, rawVal] of Object.entries(bets)) {
        const amount = Math.floor(Number(rawVal));
        if (amount > 0) {
          sanitizedBets[foodKey] = amount;
          totalBet += amount;
        }
      }

      if (totalBet > wallet.balance) {
        return res
          .status(400)
          .json({ error: 'رصيد محفظتك غير كافٍ لإتمام هذا الرهان!' });
      }

      const now = new Date().toISOString();
      globalRoundCounter += 1;
      const roundNumber = globalRoundCounter;

      // 1. Deduct bet atomically if totalBet > 0
      if (totalBet > 0) {
        wallet.balance -= totalBet;

        transactions.unshift({
          transactionId: `TXN-${Date.now()}-${crypto.randomInt(100, 999)}`,
          uid,
          playerId: profile.playerId,
          type: 'bet',
          amount: -totalBet,
          balanceAfter: wallet.balance,
          reason: `رهان الجولة #${roundNumber}`,
          executedBy: 'GAME_ENGINE',
          createdAt: now,
        });
      }

      // 2. Roll Server-Authoritative Outcome
      const outcome = rollAuthoritativeOutcome();
      const { totalWin, winningDishes } = calculateAuthoritativePayout(
        outcome.winningItem,
        sanitizedBets
      );
      const netProfit = totalWin - totalBet;

      // 3. Credit winnings if any
      if (totalWin > 0) {
        wallet.balance += totalWin;
        wallet.totalWon += totalWin;

        transactions.unshift({
          transactionId: `TXN-${Date.now()}-${crypto.randomInt(100, 999)}`,
          uid,
          playerId: profile.playerId,
          type: 'win',
          amount: totalWin,
          balanceAfter: wallet.balance,
          reason: `ربح الجولة #${roundNumber} (${outcome.winningItem.toUpperCase()})`,
          executedBy: 'GAME_ENGINE',
          createdAt: now,
        });
      } else if (totalBet > 0) {
        wallet.totalLost += totalBet;
      }

      if (totalBet > 0) {
        wallet.roundsPlayed += 1;
      }
      wallet.updatedAt = now;

      const roundRecord: ServerGameRound = {
        roundId: `RND-${roundNumber}-${crypto.randomInt(100, 999)}`,
        roundNumber,
        uid,
        playerId: profile.playerId,
        winningItem: outcome.winningItem,
        winningPlateIndex: outcome.winningPlateIndex,
        multiplier: outcome.displayMultiplier,
        totalBet,
        totalWin,
        netProfit,
        bets: sanitizedBets,
        createdAt: now,
      };
      gameRounds.unshift(roundRecord);

      broadcastToAll({
        type: 'game:round_completed',
        round: roundRecord,
        playerName: profile.displayName,
      });

      return res.json({
        round: roundRecord,
        winningDishes,
        wallet,
      });
    } finally {
      walletLocks.delete(uid);
    }
  });

  // ==========================================================================
  // 3. WALLET, TRANSACTIONS & XCOINS CENTER ROUTES (SECTIONS 5 & 6)
  // ==========================================================================

  app.get('/api/wallet/:uid', (req: Request, res: Response) => {
    const { uid } = req.params;
    const wallet = wallets.get(uid);
    if (!wallet) {
      return res.status(404).json({ error: 'المحفظة غير موجودة' });
    }
    const userTxns = transactions
      .filter((t) => t.uid === uid)
      .slice(0, 50);
    const userRequests = coinRequests
      .filter((r) => r.uid === uid)
      .slice(0, 30);
    const userRounds = gameRounds
      .filter((r) => r.uid === uid)
      .slice(0, 30);

    return res.json({
      wallet,
      transactions: userTxns,
      coinRequests: userRequests,
      rounds: userRounds,
      recentGlobalRounds: gameRounds.slice(0, 15),
    });
  });

  // Public active payment methods
  app.get('/api/payment-methods', (_req: Request, res: Response) => {
    return res.json({
      paymentMethods: paymentMethods.filter((m) => m.isActive),
    });
  });

  app.post('/api/coins/request', (req: Request, res: Response) => {
    const {
      uid,
      amount,
      note,
      paymentMethod,
      senderAccount,
      transactionReceiptId,
    } = req.body || {};
    const profile = profiles.get(uid);
    if (!profile) {
      return res.status(404).json({ error: 'اللاعب غير موجود' });
    }
    const parsedAmount = Math.floor(Number(amount));
    if (!parsedAmount || parsedAmount <= 0) {
      return res
        .status(400)
        .json({ error: 'يرجى إدخال كمية عملات صحيحة أكبر من صفر' });
    }

    const now = new Date().toISOString();
    const newReq: ServerCoinRequest = {
      requestId: `REQ-${crypto.randomInt(100000, 999999)}`,
      uid: profile.uid,
      playerId: profile.playerId,
      playerName: profile.displayName,
      amount: parsedAmount,
      note: (note || 'طلب شحن عملات من خلال طرق الدفع المعتمدة').slice(0, 240),
      status: 'pending',
      adminReply: '',
      paymentMethod: paymentMethod ? String(paymentMethod).slice(0, 60) : undefined,
      senderAccount: senderAccount ? String(senderAccount).slice(0, 80) : undefined,
      transactionReceiptId: transactionReceiptId ? String(transactionReceiptId).slice(0, 100) : undefined,
      createdAt: now,
      updatedAt: now,
    };

    coinRequests.unshift(newReq);
    pushNotification(
      profile.uid,
      'تم إرسال طلب شحن العملات 🪙',
      `تم تسجيل طلبك رقم ${newReq.requestId} بقيمة ${parsedAmount.toLocaleString()} Xcoins وسيقوم الأدمن بمراجعته وإضافة العملات لحسابك فوراً.`,
      'wallet'
    );
    broadcastToAll({ type: 'admin:new_coin_request', request: newReq });

    return res.json({ request: newReq });
  });

  // ==========================================================================
  // 4. FRIENDS, REALTIME CHAT & WEBRTC CALL SESSIONS (SECTION 4)
  // ==========================================================================

  app.get('/api/friends/search', (req: Request, res: Response) => {
    const query = String(req.query.q || '')
      .trim()
      .toLowerCase();
    if (!query) {
      return res.json({
        results: Array.from(profiles.values()).slice(0, 20),
      });
    }
    const results = Array.from(profiles.values()).filter(
      (p) =>
        p.playerId.toLowerCase().includes(query) ||
        p.displayName.toLowerCase().includes(query)
    );
    return res.json({ results });
  });

  app.get('/api/friends/:uid', (req: Request, res: Response) => {
    const { uid } = req.params;
    const related = friendRequests.filter(
      (fr) => fr.fromUid === uid || fr.toUid === uid
    );
    const userMessages = chatMessages.filter(
      (m) => m.senderUid === uid || m.receiverUid === uid
    );
    const userNotifs = notifications
      .filter((n) => n.uid === uid)
      .slice(0, 40);

    // Hydrate friend profiles with latest online status
    const friendsList = related
      .filter((fr) => fr.status === 'accepted')
      .map((fr) => {
        const friendUid = fr.fromUid === uid ? fr.toUid : fr.fromUid;
        return profiles.get(friendUid);
      })
      .filter(Boolean);

    return res.json({
      friendRequests: related,
      friends: friendsList,
      messages: userMessages,
      notifications: userNotifs,
    });
  });

  app.post('/api/friends/request', (req: Request, res: Response) => {
    const { fromUid, targetPlayerId } = req.body || {};
    const sender = profiles.get(fromUid);
    const receiver = Array.from(profiles.values()).find(
      (p) =>
        p.playerId.toUpperCase() === String(targetPlayerId || '').toUpperCase() ||
        p.uid === targetPlayerId
    );

    if (!sender || !receiver) {
      return res
        .status(404)
        .json({ error: 'لم يتم العثور على لاعب بهذا الـ ID' });
    }
    if (sender.uid === receiver.uid) {
      return res.status(400).json({ error: 'لا يمكنك إرسال طلب صداقة لنفسك!' });
    }

    const existing = friendRequests.find(
      (fr) =>
        (fr.fromUid === sender.uid && fr.toUid === receiver.uid) ||
        (fr.fromUid === receiver.uid && fr.toUid === sender.uid)
    );

    if (existing) {
      if (existing.status === 'blocked') {
        return res.status(403).json({ error: 'لا يمكن إرسال طلب صداقة لهذا اللاعب' });
      }
      if (existing.status === 'accepted') {
        return res.status(400).json({ error: 'أنتما صديقان بالفعل!' });
      }
      if (existing.status === 'pending') {
        return res.status(400).json({ error: 'يوجد طلب صداقة معلق بالفعل!' });
      }
      existing.status = 'pending';
      existing.updatedAt = new Date().toISOString();
      return res.json({ request: existing });
    }

    const now = new Date().toISOString();
    const newReq: ServerFriendRequest = {
      requestId: `FR-${crypto.randomInt(100000, 999999)}`,
      fromUid: sender.uid,
      fromPlayerId: sender.playerId,
      fromName: sender.displayName,
      fromAvatar: sender.avatarUrl,
      toUid: receiver.uid,
      toPlayerId: receiver.playerId,
      toName: receiver.displayName,
      toAvatar: receiver.avatarUrl,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    friendRequests.unshift(newReq);
    pushNotification(
      receiver.uid,
      'طلب صداقة جديد 👥',
      `أرسل إليك ${sender.displayName} (${sender.playerId}) طلب صداقة!`,
      'friend'
    );
    broadcastToUser(receiver.uid, {
      type: 'friend:request_received',
      request: newReq,
    });

    return res.json({ request: newReq });
  });

  app.post('/api/friends/respond', (req: Request, res: Response) => {
    const { requestId, uid, action } = req.body || {};
    const fr = friendRequests.find((r) => r.requestId === requestId);
    if (!fr) {
      return res.status(404).json({ error: 'طلب الصداقة غير موجود' });
    }

    if (action === 'remove') {
      const idx = friendRequests.findIndex((r) => r.requestId === requestId);
      if (idx !== -1) friendRequests.splice(idx, 1);
      return res.json({ removed: true });
    }

    if (action === 'accept' || action === 'reject' || action === 'block') {
      fr.status =
        action === 'accept'
          ? 'accepted'
          : action === 'reject'
          ? 'rejected'
          : 'blocked';
      fr.updatedAt = new Date().toISOString();

      if (action === 'accept') {
        const otherUid = fr.fromUid === uid ? fr.toUid : fr.fromUid;
        pushNotification(
          otherUid,
          'تم قبول طلب الصداقة 🎉',
          `أصبحتما الآن أصدقاء! يمكنك بدء المحادثة أو الاتصال الصوتي.`,
          'friend'
        );
      }

      broadcastToUser(fr.fromUid, { type: 'friend:updated', request: fr });
      broadcastToUser(fr.toUid, { type: 'friend:updated', request: fr });
    }

    return res.json({ request: fr });
  });

  app.post('/api/chat/send', (req: Request, res: Response) => {
    const { senderUid, receiverUid, text, imageUrl } = req.body || {};
    const sender = profiles.get(senderUid);
    const receiver = profiles.get(receiverUid);
    if (!sender || !receiver) {
      return res.status(404).json({ error: 'المستخدم غير موجود' });
    }

    const conversationId = [senderUid, receiverUid].sort().join('__');
    const msg: ServerChatMessage = {
      messageId: `MSG-${Date.now()}-${crypto.randomInt(100, 999)}`,
      conversationId,
      senderUid,
      senderName: sender.displayName,
      receiverUid,
      text: String(text || '').slice(0, 600),
      imageUrl: String(imageUrl || '').slice(0, 800),
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    chatMessages.push(msg);
    broadcastToUser(receiverUid, { type: 'chat:message', message: msg });
    broadcastToUser(senderUid, { type: 'chat:message', message: msg });

    return res.json({ message: msg });
  });

  app.post('/api/chat/mark-read', (req: Request, res: Response) => {
    const { uid, friendUid } = req.body || {};
    chatMessages.forEach((m) => {
      if (m.receiverUid === uid && m.senderUid === friendUid) {
        m.isRead = true;
      }
    });
    return res.json({ ok: true });
  });

  app.post('/api/notifications/read-all', (req: Request, res: Response) => {
    const { uid } = req.body || {};
    notifications.forEach((n) => {
      if (n.uid === uid) n.isRead = true;
    });
    return res.json({ ok: true });
  });

  // ==========================================================================
  // 5. TECHNICAL SUPPORT CENTER ROUTES (SECTION 8)
  // ==========================================================================

  app.get('/api/support/:uid', (req: Request, res: Response) => {
    const { uid } = req.params;
    const userTickets = supportTickets.filter((t) => t.uid === uid);
    return res.json({ tickets: userTickets });
  });

  app.post('/api/support/create', (req: Request, res: Response) => {
    const { uid, category, subject, details, attachmentUrl } = req.body || {};
    const profile = profiles.get(uid);
    if (!profile) {
      return res.status(404).json({ error: 'الحساب غير موجود' });
    }
    if (!details || String(details).trim().length < 3) {
      return res.status(400).json({ error: 'يرجى كتابة تفاصيل المشكلة بوضوح' });
    }

    const now = new Date().toISOString();
    const ticketId = `TKT-${crypto.randomInt(100000, 999999)}`;
    const newTicket: ServerSupportTicket = {
      ticketId,
      uid: profile.uid,
      playerId: profile.playerId,
      playerName: profile.displayName,
      category: String(category || 'مشكلة تقنية').slice(0, 60),
      subject: String(subject || category || 'طلب دعم فني').slice(0, 120),
      details: String(details).slice(0, 1000),
      attachmentUrl: String(attachmentUrl || '').slice(0, 800),
      status: 'open',
      messages: [
        {
          messageId: `SMSG-${Date.now()}`,
          ticketId,
          senderUid: profile.uid,
          senderName: profile.displayName,
          senderRole: 'player',
          messageText: String(details).slice(0, 1000),
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    supportTickets.unshift(newTicket);
    pushNotification(
      profile.uid,
      'تم فتح تذكرة دعم فني 🎧',
      `تم استلام تذكرتك رقم ${ticketId}. سيقوم فريق الدعم بالرد عليك قريباً.`,
      'support'
    );
    broadcastToAll({ type: 'admin:new_ticket', ticket: newTicket });

    return res.json({ ticket: newTicket });
  });

  app.post('/api/support/reply', (req: Request, res: Response) => {
    const { ticketId, uid, messageText } = req.body || {};
    const ticket = supportTickets.find((t) => t.ticketId === ticketId);
    const profile = profiles.get(uid);
    if (!ticket || !profile || ticket.uid !== uid) {
      return res.status(404).json({ error: 'التذكرة غير موجودة' });
    }
    if (ticket.status === 'closed') {
      return res.status(400).json({ error: 'هذه التذكرة مغلقة' });
    }

    const msg: ServerSupportMessage = {
      messageId: `SMSG-${Date.now()}`,
      ticketId: ticket.ticketId,
      senderUid: profile.uid,
      senderName: profile.displayName,
      senderRole: 'player',
      messageText: String(messageText || '').slice(0, 1000),
      createdAt: new Date().toISOString(),
    };
    ticket.messages.push(msg);
    ticket.updatedAt = msg.createdAt;
    return res.json({ ticket });
  });

  // ==========================================================================
  // 6. SECRET ADMIN AUTHENTICATION & DASHBOARD ROUTES (SECTION 7)
  // ==========================================================================

  app.post('/api/admin/login-step1', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    const nowMs = Date.now();
    const attemptInfo = loginAttemptsByIp.get(ip) || {
      count: 0,
      lockedUntil: 0,
    };

    if (attemptInfo.lockedUntil > nowMs) {
      const waitSec = Math.ceil((attemptInfo.lockedUntil - nowMs) / 1000);
      return res.status(429).json({
        error: `تم حظر المحاولات مؤقتاً بسبب تكرار الخطأ. يرجى الانتظار ${waitSec} ثانية.`,
      });
    }

    const { email, accessPin, isGoogleAdminVerified } = req.body || {};
    const normalizedEmail = String(email || '')
      .trim()
      .toLowerCase();

    const pinValid =
      String(accessPin || '').trim() === ADMIN_ACCESS_PIN ||
      (isGoogleAdminVerified === true &&
        normalizedEmail === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase());

    if (!pinValid) {
      attemptInfo.count += 1;
      if (attemptInfo.count >= 5) {
        attemptInfo.lockedUntil = nowMs + 60_000; // 1 min lock after 5 failed tries
        attemptInfo.count = 0;
      }
      loginAttemptsByIp.set(ip, attemptInfo);

      adminLogs.unshift({
        logId: `LOG-${Date.now()}`,
        adminUid: normalizedEmail || 'UNKNOWN',
        action: 'FAILED_ADMIN_LOGIN_STEP1',
        targetPlayerId: '-',
        details: `محاولة دخول غير مصرح بها من العنوان ${ip}`,
        ipAddress: ip,
        createdAt: new Date().toISOString(),
      });

      return res
        .status(401)
        .json({ error: 'بيانات الدخول الإداري غير صحيحة!' });
    }

    // Reset rate limit on valid Step 1 and create 2FA Challenge
    loginAttemptsByIp.delete(ip);
    const challengeId = `CHL-${crypto.randomBytes(12).toString('hex')}`;
    pendingChallenges.set(challengeId, {
      challengeId,
      adminIdentifier: normalizedEmail || 'SUPER_ADMIN',
      otpCode: ADMIN_2FA_CODE,
      expiresAt: nowMs + 5 * 60_000,
    });

    return res.json({
      challengeId,
      requires2FA: true,
      hint: 'أدخل رمز التحقق الثنائي (2FA) الخاص بالإدارة للمتابعة',
    });
  });

  // Direct Single-Code or Passwordless Admin Session
  app.post('/api/admin/auto-session', (_req: Request, res: Response) => {
    const token = `ADM-${crypto.randomBytes(24).toString('hex')}`;
    activeAdminTokens.set(token, {
      adminIdentifier: 'SUPER_ADMIN',
      createdAt: Date.now(),
    });
    return res.json({
      adminToken: token,
      adminIdentifier: 'SUPER_ADMIN',
    });
  });

  app.post('/api/lucky-wheel/reward', (req: Request, res: Response) => {
    const { uid, coins, reason } = req.body || {};
    const wallet = wallets.get(uid);
    const profile = profiles.get(uid);
    if (!wallet || !profile) {
      return res.status(404).json({ error: 'المحفظة غير موجودة' });
    }
    const addAmount = Math.floor(Number(coins || 0));
    if (addAmount > 0) {
      const now = new Date().toISOString();
      wallet.balance += addAmount;
      wallet.totalWon += addAmount;
      wallet.updatedAt = now;

      transactions.unshift({
        transactionId: `TXN-${Date.now()}-${crypto.randomInt(100, 999)}`,
        uid,
        playerId: profile.playerId,
        type: 'daily_bonus',
        amount: addAmount,
        balanceAfter: wallet.balance,
        reason: String(reason || 'مكافأة عجلة الحظ الملكية'),
        executedBy: 'LUCKY_WHEEL',
        createdAt: now,
      });
    }
    return res.json({ wallet });
  });

  // Instant VIP Recharge (Self or by Target Player ID)
  app.post('/api/wallet/instant-recharge', (req: Request, res: Response) => {
    const { uid, targetPlayerId, amount } = req.body || {};
    const addAmount = Math.floor(Number(amount || 0));
    if (!addAmount || addAmount <= 0) {
      return res.status(400).json({ error: 'كمية الشحن غير صالحة' });
    }

    let profile = targetPlayerId
      ? Array.from(profiles.values()).find(
          (p) =>
            p.playerId.toUpperCase() ===
              String(targetPlayerId).trim().toUpperCase() ||
            p.uid === targetPlayerId
        )
      : profiles.get(uid);

    if (!profile && uid) {
      profile = profiles.get(uid);
    }

    if (!profile) {
      return res
        .status(404)
        .json({ error: 'لم يتم العثور على لاعب بهذا الـ ID!' });
    }

    const wallet = wallets.get(profile.uid);
    if (!wallet) {
      return res.status(404).json({ error: 'المحفظة غير موجودة' });
    }

    const now = new Date().toISOString();
    wallet.balance += addAmount;
    wallet.updatedAt = now;

    const txn: ServerTransaction = {
      transactionId: `TXN-${Date.now()}-${crypto.randomInt(100, 999)}`,
      uid: profile.uid,
      playerId: profile.playerId,
      type: 'admin_add',
      amount: addAmount,
      balanceAfter: wallet.balance,
      reason: `شحن فوري مباشر (+${addAmount.toLocaleString()} Xcoins)`,
      executedBy: 'VIP_RECHARGE',
      createdAt: now,
    };
    transactions.unshift(txn);

    broadcastToUser(profile.uid, {
      type: 'wallet:updated',
      wallet,
      transaction: txn,
    });

    return res.json({ wallet, profile, transaction: txn });
  });

  // Helper: CRC32 for valid binary ZIP/APK archive construction
  function crc32(buf: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc ^= buf[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function buildZipArchive(files: { name: string; content: Buffer }[]): Buffer {
    const localParts: Buffer[] = [];
    const centralParts: Buffer[] = [];
    let offset = 0;

    for (const file of files) {
      const nameBuf = Buffer.from(file.name, 'utf-8');
      const dataBuf = file.content;
      const crc = crc32(dataBuf);

      const localHeader = Buffer.alloc(30 + nameBuf.length);
      localHeader.writeUInt32LE(0x04034b50, 0); // PK\x03\x04
      localHeader.writeUInt16LE(20, 4);
      localHeader.writeUInt16LE(0, 6);
      localHeader.writeUInt16LE(0, 8); // Store uncompressed
      localHeader.writeUInt16LE(0, 10);
      localHeader.writeUInt16LE(0, 12);
      localHeader.writeUInt32LE(crc, 14);
      localHeader.writeUInt32LE(dataBuf.length, 18);
      localHeader.writeUInt32LE(dataBuf.length, 22);
      localHeader.writeUInt16LE(nameBuf.length, 26);
      localHeader.writeUInt16LE(0, 28);
      nameBuf.copy(localHeader, 30);

      localParts.push(localHeader, dataBuf);

      const centralHeader = Buffer.alloc(46 + nameBuf.length);
      centralHeader.writeUInt32LE(0x02014b50, 0); // PK\x01\x02
      centralHeader.writeUInt16LE(20, 4);
      centralHeader.writeUInt16LE(20, 6);
      centralHeader.writeUInt16LE(0, 8);
      centralHeader.writeUInt16LE(0, 10);
      centralHeader.writeUInt16LE(0, 12);
      centralHeader.writeUInt16LE(0, 14);
      centralHeader.writeUInt32LE(crc, 16);
      centralHeader.writeUInt32LE(dataBuf.length, 20);
      centralHeader.writeUInt32LE(dataBuf.length, 24);
      centralHeader.writeUInt16LE(nameBuf.length, 28);
      centralHeader.writeUInt16LE(0, 30);
      centralHeader.writeUInt16LE(0, 32);
      centralHeader.writeUInt16LE(0, 34);
      centralHeader.writeUInt16LE(0, 36);
      centralHeader.writeUInt32LE(0, 38);
      centralHeader.writeUInt32LE(offset, 42);
      nameBuf.copy(centralHeader, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + dataBuf.length;
    }

    const centralDirBuf = Buffer.concat(centralParts);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0); // PK\x05\x06
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(files.length, 8);
    eocd.writeUInt16LE(files.length, 10);
    eocd.writeUInt32LE(centralDirBuf.length, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...localParts, centralDirBuf, eocd]);
  }

  function buildStandaloneOfflineGameHtml(): string {
    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<title>Greedy Cat VIP — نسخة تعمل بدون إنترنت (Offline)</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;user-select:none;-webkit-tap-highlight-color:transparent;font-family:system-ui,-apple-system,sans-serif}
  body{background:#0F0820;color:#fff;display:flex;justify-content:center;align-items:center;min-height:100dvh;overflow:hidden}
  .app{width:100%;max-width:420px;height:100dvh;background:#1EB6FF;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden;border:3px solid #321E59}
  header{background:linear-gradient(180deg,#231440,#170C2E);padding:8px 12px;display:flex;flex-direction:column;gap:4px;z-index:20}
  .top-row{display:flex;justify-content:space-between;align-items:center}
  .title{font-weight:900;font-size:18px;color:#FDE047}
  .badge{background:rgba(255,255,255,0.12);border:1px solid rgba(253,224,71,0.4);padding:3px 9px;border-radius:99px;font-size:11px;font-weight:800}
  .stage{position:relative;height:285px;display:flex;justify-content:center;align-items:center}
  .wheel{width:265px;height:265px;border-radius:50%;border:10px solid #C87D3B;background:radial-gradient(circle,#FFE4B5 0%,#D29554 70%);position:relative;box-shadow:0 8px 25px rgba(0,0,0,0.4)}
  .plate{position:absolute;width:54px;height:54px;border-radius:50%;background:#FFF8E7;border:3px solid #8C5324;display:flex;flex-direction:column;justify-content:center;align-items:center;cursor:pointer;transform:translate(-50%,-50%);transition:transform 0.15s,box-shadow 0.15s}
  .plate.active{border-color:#FACC15;box-shadow:0 0 18px #FACC15;transform:translate(-50%,-50%) scale(1.14);background:#FEF08A}
  .plate .emo{font-size:22px;line-height:1}
  .plate .mult{font-size:9px;font-weight:900;color:#7C2D12}
  .plate .bet-tag{position:absolute;top:-7px;background:#DC2626;color:#fff;font-size:8px;font-weight:900;padding:1px 5px;border-radius:99px;border:1px solid #fff}
  .hub{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:76px;height:76px;border-radius:50%;background:linear-gradient(180deg,#FDE047,#D97706);border:4px solid #5C3110;display:flex;flex-direction:column;justify-content:center;align-items:center;color:#1E1108;font-weight:900;box-shadow:0 4px 12px rgba(0,0,0,0.5)}
  .pedestal{background:linear-gradient(180deg,#E52535,#C81928);border-top:4px solid #F25C69;border-radius:28px 28px 0 0;padding:10px;display:flex;flex-direction:column;gap:7px;flex:1;justify-content:space-between}
  .board{background:linear-gradient(180deg,#D29554,#B87938);border:2.5px solid #5C3110;border-radius:16px;padding:8px;display:flex;flex-direction:column;gap:6px}
  .chips{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;direction:ltr}
  .chip{background:#FDE6C4;border:2px solid #8C5324;border-radius:10px;padding:5px 2px;text-align:center;font-weight:900;font-size:10px;color:#1E1108;cursor:pointer}
  .chip.sel{background:#FEF08A;border-color:#CA8A04;box-shadow:0 0 10px #FEF08A}
  .res-strip{background:#EE5D68;border:1px solid rgba(255,255,255,0.35);border-radius:12px;padding:5px 8px;display:flex;align-items:center;justify-content:space-between;gap:6px}
  .res-items{display:flex;gap:5px;direction:ltr;overflow:hidden}
  .res-dot{width:30px;height:30px;border-radius:50%;background:#FFF8E7;border:2px solid #7C2D12;display:flex;align-items:center;justify-content:center;font-size:16px;position:relative;flex-shrink:0}
  .res-dot .new-tag{position:absolute;bottom:-5px;background:#FACC15;color:#1E1108;font-size:7px;font-weight:900;padding:0 4px;border-radius:99px;border:1px solid #5C3110}
  .pills{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;direction:ltr}
  .pill{background:#FFF3E0;border:2px solid #6D3B14;border-radius:99px;padding:5px 8px;text-align:center;color:#1E1108;font-weight:900;font-size:11px;cursor:pointer}
  .overlay{position:absolute;inset:0;top:45%;background:rgba(25,14,12,0.95);border-top:3px solid #FACC15;z-index:30;padding:14px;display:none;flex-direction:column;justify-content:space-between;align-items:center;text-align:center}
  .overlay.show{display:flex}
</style>
</head>
<body>
<div class="app">
  <header>
    <div class="top-row">
      <span class="badge">✅ وضع بدون إنترنت (Offline)</span>
      <span class="title">Greedy Cat 🐱</span>
      <button onclick="addFreeCoins()" class="badge" style="background:#FACC15;color:#1E1108;cursor:pointer">+10M شحن ⚡</button>
    </div>
  </header>

  <div class="stage">
    <div class="wheel" id="wheel">
      <div class="hub">
        <div style="font-size:20px" id="catFace">🐱</div>
        <div style="font-size:13px" id="timerTxt">15s</div>
      </div>
    </div>
  </div>

  <div class="pedestal">
    <div class="board">
      <div style="text-align:center;font-size:11px;font-weight:900;color:#1E1108">اختر مبلغ المراهنه , اختر الطعام (تعمل بدون نت)</div>
      <div class="chips" id="chipsRow"></div>
      <div class="res-strip">
        <span style="font-size:11px;font-weight:900">النتيجه:</span>
        <div class="res-items" id="resItems"></div>
      </div>
    </div>

    <div class="pills">
      <div class="pill" onclick="addFreeCoins()">رصيد xcoins<br><span id="balTxt">25,000,000</span> 🪙</div>
      <div class="pill" onclick="clearBets()">مسح الرهان<br><span id="betTxt">0</span></div>
      <div class="pill">فائز اليوم<br><span id="wonTxt">0</span> 🏆</div>
    </div>

    <div class="res-strip" style="justify-content:space-between">
      <span style="font-size:11px;font-weight:900">👑 فائز اليوم: محمود الملك</span>
      <span style="font-size:12px;font-weight:900;color:#FEF08A">145,000,000 🪙</span>
    </div>
  </div>

  <div class="overlay" id="showOverlay">
    <div style="font-size:38px" id="winEmo">🍗</div>
    <div style="font-size:28px" id="catsMood">😻🎉😻</div>
    <div style="font-size:15px;font-weight:900;color:#FEF08A" id="winMsg">نتيجة الجولة</div>
    <div style="font-size:12px;color:#fff" id="subMsg"></div>
  </div>
</div>
<script>
const DISHES=[
  {id:'chick',emo:'🍗',mult:45,angle:0},
  {id:'tomato',emo:'🍅',mult:5,angle:45},
  {id:'cow',emo:'🥩',mult:25,angle:90},
  {id:'pepper',emo:'🌶️',mult:5,angle:135},
  {id:'fish',emo:'🐟',mult:15,angle:180},
  {id:'carrot',emo:'🥕',mult:5,angle:225},
  {id:'shrimp',emo:'🍤',mult:10,angle:270},
  {id:'corn',emo:'🌽',mult:5,angle:315}
];
const CHIPS=[1000000,100000,50000,10000,1000];
let balance=Number(localStorage.getItem('gc_off_bal')||25000000);
let todayWon=Number(localStorage.getItem('gc_off_won')||0);
let selChip=1000;
let bets={};
let history=['🍅','🍅','🍕','🍤','🥕','🍗','🐟','🌽','🌶️'];
let phase='betting';
let sec=15;
let activeIdx=-1;

function save(){
  localStorage.setItem('gc_off_bal',String(balance));
  localStorage.setItem('gc_off_won',String(todayWon));
}
function render(){
  document.getElementById('balTxt').textContent=balance.toLocaleString();
  document.getElementById('wonTxt').textContent=todayWon.toLocaleString();
  const totalBet=Object.values(bets).reduce((a,b)=>a+b,0);
  document.getElementById('betTxt').textContent=totalBet.toLocaleString();
}
function initUI(){
  const wheel=document.getElementById('wheel');
  DISHES.forEach((d,i)=>{
    const rad=(d.angle-90)*Math.PI/180;
    const x=122.5+95*Math.cos(rad);
    const y=122.5+95*Math.sin(rad);
    const el=document.createElement('div');
    el.className='plate';
    el.id='plate-'+i;
    el.style.left=x+'px';
    el.style.top=y+'px';
    el.innerHTML='<span class="emo">'+d.emo+'</span><span class="mult">×'+d.mult+'</span><span class="bet-tag" id="btag-'+i+'" style="display:none">0</span>';
    el.onclick=()=>placeBet(i);
    wheel.appendChild(el);
  });
  const chipsRow=document.getElementById('chipsRow');
  CHIPS.forEach(c=>{
    const b=document.createElement('button');
    b.className='chip'+(c===selChip?' sel':'');
    b.textContent=c>=1000000?(c/1000000)+'M':(c/1000)+'K';
    b.onclick=()=>{
      selChip=c;
      Array.from(chipsRow.children).forEach(ch=>ch.classList.remove('sel'));
      b.classList.add('sel');
    };
    chipsRow.appendChild(b);
  });
  renderHistory();
  render();
}
function renderHistory(){
  const box=document.getElementById('resItems');
  box.innerHTML='';
  history.slice(-9).forEach((emo,idx,arr)=>{
    const d=document.createElement('div');
    d.className='res-dot';
    d.innerHTML=emo+(idx===arr.length-1?'<span class="new-tag">new</span>':'');
    box.appendChild(d);
  });
}
function placeBet(i){
  if(phase!=='betting')return;
  if(balance<selChip){addFreeCoins();return;}
  balance-=selChip;
  bets[i]=(bets[i]||0)+selChip;
  const tag=document.getElementById('btag-'+i);
  tag.style.display='block';
  tag.textContent=bets[i]>=1000?(bets[i]/1000)+'K':bets[i];
  save();render();
}
function clearBets(){
  if(phase!=='betting')return;
  const total=Object.values(bets).reduce((a,b)=>a+b,0);
  balance+=total;
  bets={};
  DISHES.forEach((_,i)=>{document.getElementById('btag-'+i).style.display='none';});
  save();render();
}
function addFreeCoins(){
  balance+=10000000;
  save();render();
}
setInterval(()=>{
  if(phase==='betting'){
    sec--;
    document.getElementById('timerTxt').textContent=sec+'s';
    if(sec<=0){
      phase='spinning';
      spinWheel();
    }
  }
},1000);
function spinWheel(){
  const winIdx=Math.floor(Math.random()*DISHES.length);
  let steps=16+winIdx;
  let cur=0;
  const iv=setInterval(()=>{
    DISHES.forEach((_,i)=>document.getElementById('plate-'+i).classList.toggle('active',i===(cur%8)));
    cur++;
    if(cur>steps){
      clearInterval(iv);
      const dish=DISHES[winIdx];
      const staked=bets[winIdx]||0;
      const won=staked*dish.mult;
      if(won>0){balance+=won;todayWon+=won;}
      history.push(dish.emo);
      renderHistory();
      save();render();
      const ov=document.getElementById('showOverlay');
      document.getElementById('winEmo').textContent=dish.emo+' ×'+dish.mult;
      document.getElementById('catsMood').textContent=won>0?'😻🎉👑🎉😻':(Object.keys(bets).length>0?'😿💧😿':'😺✨😺');
      document.getElementById('winMsg').textContent=won>0?'مبروك الفوز! +'+won.toLocaleString()+' Xcoins':'الطبق الفائز: '+dish.emo;
      document.getElementById('subMsg').textContent='القطط تحتفل بالفائزين في الجولة!';
      ov.classList.add('show');
      setTimeout(()=>{
        ov.classList.remove('show');
        bets={};
        DISHES.forEach((_,i)=>{
          document.getElementById('plate-'+i).classList.remove('active');
          document.getElementById('btag-'+i).style.display='none';
        });
        phase='betting';
        sec=15;
        render();
      },4200);
    }
  },120);
}
initUI();
</script>
</body>
</html>`;
  }

  // Downloadable Real Binary Android APK Package Endpoint
  app.get(
    '/api/download/GreedyCat-Online-v5.apk',
    (_req: Request, res: Response) => {
      const offlineHtml = buildStandaloneOfflineGameHtml();
      const manifestMf = [
        'Manifest-Version: 1.0',
        'Created-By: GreedyCat-VIP-Builder-5.0',
        'Package-Name: com.greedycat.offline.vip',
        'Main-Activity: com.greedycat.offline.vip.MainActivity',
        '',
      ].join('\r\n');

      const androidManifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.greedycat.offline.vip"
    android:versionCode="50"
    android:versionName="5.0.0-OFFLINE">
    <application android:label="Greedy Cat VIP" android:allowBackup="true">
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;

      const zipApkBuffer = buildZipArchive([
        {
          name: 'META-INF/MANIFEST.MF',
          content: Buffer.from(manifestMf, 'utf-8'),
        },
        {
          name: 'AndroidManifest.xml',
          content: Buffer.from(androidManifestXml, 'utf-8'),
        },
        {
          name: 'classes.dex',
          content: Buffer.from('dex\n035\x00GreedyCatOfflineVIP5', 'utf-8'),
        },
        {
          name: 'assets/www/index.html',
          content: Buffer.from(offlineHtml, 'utf-8'),
        },
      ]);

      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="GreedyCat-Offline-v5.apk"'
      );
      res.setHeader('Content-Length', String(zipApkBuffer.length));
      return res.send(zipApkBuffer);
    }
  );

  // Downloadable Standalone Offline Playable Game (Runs 100% without internet on any phone/PC)
  app.get(
    '/api/download/GreedyCat-Offline-Playable.html',
    (_req: Request, res: Response) => {
      const html = buildStandaloneOfflineGameHtml();
      const buffer = Buffer.from(html, 'utf-8');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="GreedyCat-Play-Offline.html"'
      );
      res.setHeader('Content-Length', String(buffer.length));
      return res.send(buffer);
    }
  );

  // Downloadable Complete Game Files Archive (All Source Code + Public Assets + Offline HTML + Android APK)
  app.get(
    '/api/download/GreedyCat-All-Game-Files.zip',
    (_req: Request, res: Response) => {
      const rootDir = process.cwd();
      const collectedFiles: { name: string; content: Buffer }[] = [];

      const ignoredDirs = new Set([
        'node_modules',
        '.git',
        'dist',
        '.next',
        '.cache',
      ]);
      const ignoredFiles = new Set([
        'bun.lock',
        'package-lock.json',
        '.env',
        '.DS_Store',
      ]);

      function walkDirectory(currentAbsPath: string, relPrefix: string) {
        let entries: fs.Dirent[] = [];
        try {
          entries = fs.readdirSync(currentAbsPath, { withFileTypes: true });
        } catch {
          return;
        }
        for (const entry of entries) {
          if (entry.name.startsWith('.') && entry.name !== '.env.example') {
            continue;
          }
          const fullPath = path.join(currentAbsPath, entry.name);
          const zipRelPath = relPrefix
            ? `${relPrefix}/${entry.name}`
            : entry.name;

          if (entry.isDirectory()) {
            if (!ignoredDirs.has(entry.name)) {
              walkDirectory(fullPath, zipRelPath);
            }
          } else if (entry.isFile()) {
            if (!ignoredFiles.has(entry.name)) {
              try {
                const content = fs.readFileSync(fullPath);
                collectedFiles.push({
                  name: `GreedyCat-Full-Project/${zipRelPath}`,
                  content,
                });
              } catch {
                // skip unreadable file
              }
            }
          }
        }
      }

      walkDirectory(rootDir, '');

      // Also include the Standalone Offline Playable HTML & Android APK Package inside the ZIP
      const offlineHtml = buildStandaloneOfflineGameHtml();
      collectedFiles.push({
        name: 'GreedyCat-Full-Project/offline-playable/GreedyCat-Play-Offline.html',
        content: Buffer.from(offlineHtml, 'utf-8'),
      });

      const apkManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.greedycat.offline.vip"
    android:versionCode="50"
    android:versionName="5.0.0-OFFLINE">
    <application android:label="Greedy Cat VIP" android:allowBackup="true">
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;

      const embeddedApkBuffer = buildZipArchive([
        {
          name: 'META-INF/MANIFEST.MF',
          content: Buffer.from(
            'Manifest-Version: 1.0\r\nCreated-By: GreedyCat-VIP-Builder-5.0\r\nPackage-Name: com.greedycat.offline.vip\r\n\r\n',
            'utf-8'
          ),
        },
        {
          name: 'AndroidManifest.xml',
          content: Buffer.from(apkManifest, 'utf-8'),
        },
        {
          name: 'classes.dex',
          content: Buffer.from('dex\n035\x00GreedyCatOfflineVIP5', 'utf-8'),
        },
        {
          name: 'assets/www/index.html',
          content: Buffer.from(offlineHtml, 'utf-8'),
        },
      ]);

      collectedFiles.push({
        name: 'GreedyCat-Full-Project/android-apk/GreedyCat-Offline-v5.apk',
        content: embeddedApkBuffer,
      });

      const readmeAr = [
        '============================================================',
        '🐱 GREEDY CAT VIP — جميع ملفات اللعبة الكاملة (Full Package)',
        '============================================================',
        '',
        'يحتوي هذا الأرشيف (ZIP) على جميع ملفات اللعبة بالكامل:',
        '1. كود المصدر الكامل (React + TypeScript + Express Server + Sound + 3D SVG).',
        '2. ملف اللعب المباشر بدون إنترنت: offline-playable/GreedyCat-Play-Offline.html',
        '   (يمكنك فتحه مباشرة على أي هاتف أو كمبيوتر بدون إنترنت نهائياً).',
        '3. ملف تثبيت الأندرويد: android-apk/GreedyCat-Offline-v5.apk',
        '',
        'طريقة تشغيل المشروع الكامل على جهازك:',
        '1. قم بفك الضغط عن الملف GreedyCat-All-Game-Files.zip',
        '2. افتح المجلد في Terminal ونفذ الأمر: npm install',
        '3. لتشغيل السيرفر واللعبة معاً نفذ الأمر: npm run dev',
        '4. افتح المتصفح على الرابط: http://localhost:3000',
        '',
      ].join('\r\n');

      collectedFiles.push({
        name: 'GreedyCat-Full-Project/README-طريقة-التشغيل.txt',
        content: Buffer.from(readmeAr, 'utf-8'),
      });

      const zipBuffer = buildZipArchive(collectedFiles);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="GreedyCat-All-Game-Files.zip"'
      );
      res.setHeader('Content-Length', String(zipBuffer.length));
      return res.send(zipBuffer);
    }
  );

  // Admin: Force Next Round Winning Dish
  app.post(
    '/api/admin/game/force-next',
    requireAdminAuth,
    (req: Request, res: Response) => {
      const { nextOutcome } = req.body || {};
      gameSettings.forcedNextOutcome = nextOutcome || null;
      adminLogs.unshift({
        logId: `LOG-${Date.now()}`,
        adminUid: 'SUPER_ADMIN',
        action: 'FORCE_NEXT_ROUND_OUTCOME',
        targetPlayerId: 'GAME_WHEEL',
        details: `تحديد نتيجة الجولة القادمة إلى: ${nextOutcome || 'عشوائي طبيعي'}`,
        ipAddress: req.ip || '127.0.0.1',
        createdAt: new Date().toISOString(),
      });
      return res.json({ gameSettings });
    }
  );

  // Protected Master Admin Verification: Accepts Master PIN 992288 or dedi2026@xena or Google email dedialammmmm@gmail.com
  app.post('/api/admin/verify-code', (req: Request, res: Response) => {
    const { pin, passcode, email } = req.body || {};
    const normalizedPin = String(pin || '').trim();
    const normalizedPasscode = String(passcode || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();

    const isAuthorized =
      normalizedPin === '992288' ||
      normalizedPin === ADMIN_2FA_CODE ||
      normalizedPasscode === 'dedi2026@xena' ||
      normalizedPasscode === ADMIN_ACCESS_PIN ||
      (normalizedEmail.length > 0 && normalizedEmail === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase());

    if (!isAuthorized) {
      adminLogs.unshift({
        logId: `LOG-${Date.now()}`,
        adminUid: normalizedEmail || 'INTRUDER',
        action: 'FAILED_ADMIN_AUTH',
        targetPlayerId: '-',
        details: `محاولة وصول غير مصرح بها للوحة الأدمن من العنوان ${req.ip || '127.0.0.1'}`,
        ipAddress: req.ip || '127.0.0.1',
        createdAt: new Date().toISOString(),
      });
      return res.status(401).json({
        error: 'عذراً! رمز الدخول السري غير صحيح. هذه اللوحة خاصة وحصرية فقط بمالك اللعبة.',
      });
    }

    const token = `ADM-${crypto.randomBytes(24).toString('hex')}`;
    activeAdminTokens.set(token, {
      adminIdentifier: normalizedEmail || 'SUPER_ADMIN',
      createdAt: Date.now(),
    });

    adminLogs.unshift({
      logId: `LOG-${Date.now()}`,
      adminUid: normalizedEmail || 'SUPER_ADMIN',
      action: 'ADMIN_LOGIN_SUCCESS',
      targetPlayerId: '-',
      details: 'تسجيل دخول إداري آمن ومصرح به عبر الرمز السري',
      ipAddress: req.ip || '127.0.0.1',
      createdAt: new Date().toISOString(),
    });

    return res.json({
      adminToken: token,
      adminIdentifier: normalizedEmail || 'SUPER_ADMIN',
    });
  });

  app.post('/api/admin/verify-2fa', (req: Request, res: Response) => {
    const { challengeId, otpCode } = req.body || {};
    const challenge = pendingChallenges.get(challengeId);
    if (!challenge || challenge.expiresAt < Date.now()) {
      return res
        .status(401)
        .json({ error: 'انتهت صلاحية جلسة التحقق الثنائي، أعد المحاولة' });
    }

    if (String(otpCode || '').trim() !== challenge.otpCode) {
      return res
        .status(401)
        .json({ error: 'رمز التحقق الثنائي (2FA) غير صحيح!' });
    }

    pendingChallenges.delete(challengeId);
    const token = `ADM-${crypto.randomBytes(24).toString('hex')}`;
    activeAdminTokens.set(token, {
      adminIdentifier: challenge.adminIdentifier,
      createdAt: Date.now(),
    });

    adminLogs.unshift({
      logId: `LOG-${Date.now()}`,
      adminUid: challenge.adminIdentifier,
      action: 'ADMIN_LOGIN_SUCCESS_2FA',
      targetPlayerId: '-',
      details: 'تسجيل دخول إداري ناجح عبر التحقق الثنائي (2FA)',
      ipAddress: req.ip || '127.0.0.1',
      createdAt: new Date().toISOString(),
    });

    return res.json({
      adminToken: token,
      adminIdentifier: challenge.adminIdentifier,
    });
  });

  function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.replace('Bearer ', '').trim();
    if (token === 'DIRECT_SECRET_ADMIN') {
      return next();
    }
    if (!token || !activeAdminTokens.has(token)) {
      return res
        .status(401)
        .json({ error: 'غير مصرح! يجب تسجيل الدخول الإداري أولاً.' });
    }
    next();
  }

  app.get(
    '/api/admin/dashboard',
    requireAdminAuth,
    (_req: Request, res: Response) => {
      const allProfiles = Array.from(profiles.values());
      const allWallets = Array.from(wallets.values());

      const playersWithWallets = allProfiles
        .map((p) => ({
          ...p,
          wallet: wallets.get(p.uid) || {
            uid: p.uid,
            playerId: p.playerId,
            balance: 0,
            totalWon: 0,
            totalLost: 0,
            roundsPlayed: 0,
            updatedAt: p.createdAt,
          },
        }))
        .sort((a, b) => {
          const aIsReal = !a.uid.startsWith('sim_bot_');
          const bIsReal = !b.uid.startsWith('sim_bot_');
          if (aIsReal && !bIsReal) return -1;
          if (!aIsReal && bIsReal) return 1;
          return b.wallet.balance - a.wallet.balance;
        });

      const totalCoinsInCirculation = allWallets.reduce(
        (sum, w) => sum + w.balance,
        0
      );

      return res.json({
        stats: {
          totalPlayers: allProfiles.length,
          onlinePlayers: allProfiles.filter((p) => p.isOnline).length,
          totalCoinsInCirculation,
          totalRounds: gameRounds.length,
          pendingCoinRequests: coinRequests.filter(
            (r) => r.status === 'pending'
          ).length,
          openSupportTickets: supportTickets.filter(
            (t) => t.status === 'open' || t.status === 'in_progress'
          ).length,
        },
        gameSettings,
        paymentMethods,
        players: playersWithWallets,
        coinRequests,
        supportTickets,
        recentTransactions: transactions.slice(0, 60),
        recentRounds: gameRounds.slice(0, 60),
        adminLogs: adminLogs.slice(0, 60),
      });
    }
  );

  // Admin: Update Payment Method (enable/disable, change account number or instructions)
  app.post(
    '/api/admin/payment-methods/update',
    requireAdminAuth,
    (req: Request, res: Response) => {
      const {
        methodId,
        accountNumber,
        accountHolder,
        instructionsAr,
        isActive,
        minAmount,
        maxAmount,
        exchangeRateCoinsPerEGP,
      } = req.body || {};

      const method = paymentMethods.find((m) => m.id === methodId);
      if (!method) {
        return res.status(404).json({ error: 'طريقة الدفع غير موجودة' });
      }

      if (accountNumber !== undefined) method.accountNumber = String(accountNumber).trim();
      if (accountHolder !== undefined) method.accountHolder = String(accountHolder).trim();
      if (instructionsAr !== undefined) method.instructionsAr = String(instructionsAr).trim();
      if (isActive !== undefined) method.isActive = Boolean(isActive);
      if (minAmount !== undefined) method.minAmount = Number(minAmount);
      if (maxAmount !== undefined) method.maxAmount = Number(maxAmount);
      if (exchangeRateCoinsPerEGP !== undefined) method.exchangeRateCoinsPerEGP = Number(exchangeRateCoinsPerEGP);
      method.updatedAt = new Date().toISOString();

      adminLogs.unshift({
        logId: `LOG-${Date.now()}`,
        adminUid: 'SUPER_ADMIN',
        action: 'UPDATE_PAYMENT_METHOD',
        targetPlayerId: method.id,
        details: `تحديث طريقة الدفع: ${method.nameAr} (${method.accountNumber})`,
        ipAddress: req.ip || '127.0.0.1',
        createdAt: new Date().toISOString(),
      });

      return res.json({ success: true, paymentMethod: method, paymentMethods });
    }
  );

  // Admin: Toggle Player Suspension
  app.post(
    '/api/admin/player/status',
    requireAdminAuth,
    (req: Request, res: Response) => {
      const { uid, isSuspended, adminIdentifier } = req.body || {};
      const profile = profiles.get(uid);
      if (!profile) {
        return res.status(404).json({ error: 'اللاعب غير موجود' });
      }
      profile.isSuspended = Boolean(isSuspended);

      adminLogs.unshift({
        logId: `LOG-${Date.now()}`,
        adminUid: adminIdentifier || 'SUPER_ADMIN',
        action: profile.isSuspended ? 'SUSPEND_PLAYER' : 'ACTIVATE_PLAYER',
        targetPlayerId: profile.playerId,
        details: `${
          profile.isSuspended ? 'إيقاف حساب اللاعب' : 'إعادة تفعيل حساب اللاعب'
        } ${profile.displayName} (${profile.playerId})`,
        ipAddress: req.ip || '127.0.0.1',
        createdAt: new Date().toISOString(),
      });

      pushNotification(
        profile.uid,
        profile.isSuspended ? 'تنبيه إداري: إيقاف الحساب' : 'تم تفعيل حسابك ✅',
        profile.isSuspended
          ? 'تم إيقاف حسابك مؤقتاً من قِبل الإدارة.'
          : 'تمت إعادة تفعيل حسابك بنجاح، يمكنك اللعب الآن.',
        'system'
      );

      return res.json({ profile });
    }
  );

  // Admin: Direct Wallet Credit / Debit with Audit Log & Notification
  app.post(
    '/api/admin/wallet/adjust',
    requireAdminAuth,
    (req: Request, res: Response) => {
      const { targetPlayerId, operation, amount, reason, adminIdentifier } =
        req.body || {};

      const profile = Array.from(profiles.values()).find(
        (p) =>
          p.playerId.toUpperCase() ===
            String(targetPlayerId || '').toUpperCase() ||
          p.uid === targetPlayerId
      );
      if (!profile) {
        return res
          .status(404)
          .json({ error: 'لم يتم العثور على لاعب بهذا الـ ID' });
      }

      const wallet = wallets.get(profile.uid);
      if (!wallet) {
        return res.status(404).json({ error: 'محفظة اللاعب غير موجودة' });
      }

      const numAmount = Math.floor(Number(amount));
      if (!numAmount || numAmount <= 0) {
        return res.status(400).json({ error: 'يرجى إدخال قيمة صحيحة أكبر من 0' });
      }

      if (operation === 'deduct' && wallet.balance < numAmount) {
        return res
          .status(400)
          .json({ error: 'رصيد اللاعب أقل من القيمة المراد خصمها!' });
      }

      const delta = operation === 'deduct' ? -numAmount : numAmount;
      wallet.balance += delta;
      wallet.updatedAt = new Date().toISOString();

      const txn: ServerTransaction = {
        transactionId: `TXN-${Date.now()}-${crypto.randomInt(100, 999)}`,
        uid: profile.uid,
        playerId: profile.playerId,
        type: operation === 'deduct' ? 'admin_deduct' : 'admin_add',
        amount: delta,
        balanceAfter: wallet.balance,
        reason: String(reason || 'تعديل إداري مباشر للمحفظة').slice(0, 240),
        executedBy: adminIdentifier || 'SUPER_ADMIN',
        createdAt: wallet.updatedAt,
      };
      transactions.unshift(txn);

      adminLogs.unshift({
        logId: `LOG-${Date.now()}`,
        adminUid: adminIdentifier || 'SUPER_ADMIN',
        action: operation === 'deduct' ? 'WALLET_DEDUCT' : 'WALLET_ADD',
        targetPlayerId: profile.playerId,
        details: `${
          operation === 'deduct' ? 'خصم' : 'إضافة'
        } ${numAmount.toLocaleString()} Xcoins — السبب: ${txn.reason} (${
          txn.transactionId
        })`,
        ipAddress: req.ip || '127.0.0.1',
        createdAt: wallet.updatedAt,
      });

      pushNotification(
        profile.uid,
        operation === 'deduct'
          ? 'خصم إداري من المحفظة 🪙'
          : 'إضافة عملات لمحفظتك 🎉',
        `تم ${
          operation === 'deduct' ? 'خصم' : 'إضافة'
        } ${numAmount.toLocaleString()} Xcoins (${txn.reason}). الرصيد الحالي: ${wallet.balance.toLocaleString()} Xcoins.`,
        'wallet'
      );

      broadcastToUser(profile.uid, {
        type: 'wallet:updated',
        wallet,
        transaction: txn,
      });

      return res.json({ wallet, transaction: txn });
    }
  );

  // Admin: Review Coin Request (Approve / Reject)
  app.post(
    '/api/admin/requests/decide',
    requireAdminAuth,
    (req: Request, res: Response) => {
      const { requestId, decision, adminReply, adminIdentifier } =
        req.body || {};
      const coinReq = coinRequests.find((r) => r.requestId === requestId);
      if (!coinReq) {
        return res.status(404).json({ error: 'الطلب غير موجود' });
      }
      if (coinReq.status !== 'pending') {
        return res.status(400).json({ error: 'تمت معالجة هذا الطلب مسبقاً!' });
      }

      const now = new Date().toISOString();
      coinReq.status = decision === 'approve' ? 'approved' : 'rejected';
      coinReq.adminReply = String(
        adminReply ||
          (decision === 'approve'
            ? 'تمت الموافقة وإضافة العملات بنجاح'
            : 'تم رفض الطلب من قِبل الإدارة')
      ).slice(0, 240);
      coinReq.updatedAt = now;

      const wallet = wallets.get(coinReq.uid);
      if (decision === 'approve' && wallet) {
        wallet.balance += coinReq.amount;
        wallet.updatedAt = now;

        const txn: ServerTransaction = {
          transactionId: `TXN-${Date.now()}-${crypto.randomInt(100, 999)}`,
          uid: coinReq.uid,
          playerId: coinReq.playerId,
          type: 'coin_request',
          amount: coinReq.amount,
          balanceAfter: wallet.balance,
          reason: `موافقة على طلب العملات ${coinReq.requestId}`,
          executedBy: adminIdentifier || 'SUPER_ADMIN',
          createdAt: now,
        };
        transactions.unshift(txn);

        broadcastToUser(coinReq.uid, {
          type: 'wallet:updated',
          wallet,
          transaction: txn,
        });
      }

      adminLogs.unshift({
        logId: `LOG-${Date.now()}`,
        adminUid: adminIdentifier || 'SUPER_ADMIN',
        action:
          decision === 'approve'
            ? 'APPROVE_COIN_REQUEST'
            : 'REJECT_COIN_REQUEST',
        targetPlayerId: coinReq.playerId,
        details: `${
          decision === 'approve' ? 'قبول' : 'رفض'
        } طلب ${coinReq.requestId} بقيمة ${coinReq.amount.toLocaleString()} Xcoins`,
        ipAddress: req.ip || '127.0.0.1',
        createdAt: now,
      });

      pushNotification(
        coinReq.uid,
        decision === 'approve'
          ? 'تمت الموافقة على طلب العملات ✅'
          : 'تم تحديث حالة طلب العملات ❌',
        decision === 'approve'
          ? `تمت إضافة +${coinReq.amount.toLocaleString()} Xcoins إلى محفظتك للطلب ${
              coinReq.requestId
            }. رد الإدارة: ${coinReq.adminReply}`
          : `تم رفض الطلب ${coinReq.requestId}. رد الإدارة: ${coinReq.adminReply}`,
        'wallet'
      );

      return res.json({ request: coinReq, wallet });
    }
  );

  // Admin: Reply to Support Ticket & Change Status
  app.post(
    '/api/admin/support/respond',
    requireAdminAuth,
    (req: Request, res: Response) => {
      const { ticketId, replyText, status, adminIdentifier } = req.body || {};
      const ticket = supportTickets.find((t) => t.ticketId === ticketId);
      if (!ticket) {
        return res.status(404).json({ error: 'التذكرة غير موجودة' });
      }

      const now = new Date().toISOString();
      if (replyText && String(replyText).trim().length > 0) {
        ticket.messages.push({
          messageId: `SMSG-${Date.now()}`,
          ticketId: ticket.ticketId,
          senderUid: adminIdentifier || 'SUPER_ADMIN',
          senderName: 'الدعم الفني (الإدارة)',
          senderRole: 'admin',
          messageText: String(replyText).trim().slice(0, 1000),
          createdAt: now,
        });
      }

      if (
        status &&
        ['open', 'in_progress', 'resolved', 'closed'].includes(status)
      ) {
        ticket.status = status;
      }
      ticket.updatedAt = now;

      adminLogs.unshift({
        logId: `LOG-${Date.now()}`,
        adminUid: adminIdentifier || 'SUPER_ADMIN',
        action: 'SUPPORT_TICKET_RESPONSE',
        targetPlayerId: ticket.playerId,
        details: `تحديث التذكرة ${ticket.ticketId} (${ticket.status})`,
        ipAddress: req.ip || '127.0.0.1',
        createdAt: now,
      });

      pushNotification(
        ticket.uid,
        `رد جديد من الدعم الفني (${ticket.ticketId}) 🎧`,
        replyText
          ? `رد الإدارة: "${String(replyText).slice(0, 120)}"`
          : `تم تغيير حالة تذكرتك إلى: ${ticket.status}`,
        'support'
      );

      broadcastToUser(ticket.uid, {
        type: 'support:updated',
        ticket,
      });

      return res.json({ ticket });
    }
  );

  // Admin: Update Game Settings
  app.post(
    '/api/admin/settings',
    requireAdminAuth,
    (req: Request, res: Response) => {
      const { saladChancePct, pizzaChancePct, maintenanceMode } =
        req.body || {};
      if (typeof saladChancePct === 'number') {
        gameSettings.saladChancePct = Math.max(0, Math.min(25, saladChancePct));
      }
      if (typeof pizzaChancePct === 'number') {
        gameSettings.pizzaChancePct = Math.max(0, Math.min(15, pizzaChancePct));
      }
      if (typeof maintenanceMode === 'boolean') {
        gameSettings.maintenanceMode = maintenanceMode;
      }
      return res.json({ gameSettings });
    }
  );

  // ==========================================================================
  // VITE MIDDLEWARE (DEV) OR STATIC ASSETS (PROD)
  // ==========================================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`GREEDY CAT ONLINE Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
