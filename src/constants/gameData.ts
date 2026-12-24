import {
  AchievementConfig,
  DailyChest,
  FoodId,
  FoodItem,
  OutcomeFoodId,
  VipTierConfig,
} from '../types/game';

export const INITIAL_BALANCE = 25000000;
export const INITIAL_ROUND = 577022;

// Bet Chips from Screenshots (5M, 1M, 500K, 200K, 100K, 50K, 10K, 1K, 100)
export const BET_CHIPS = [
  5000000, 1000000, 500000, 200000, 100000, 50000, 10000, 1000, 100,
];

// 8 Glass Bubble Dishes arranged clockwise starting from Top-Center (0 deg) matching Screenshot 4:
// 0 (0° Top): Tomato (x5)
// 1 (45° Top-Right): Steak (x45)
// 2 (90° Right): Ham Hock (x25)
// 3 (135° Bottom-Right): Grilled Fish Skewer (x15)
// 4 (180° Bottom): Hotdog (x10)
// 5 (225° Bottom-Left): Carrot (x5)
// 6 (270° Left): Corn (x5)
// 7 (315° Top-Left): Cabbage / Lettuce (x5)
export const FOOD_ITEMS: FoodItem[] = [
  {
    id: 'tomato',
    index: 0,
    nameAr: 'طماطم',
    nameEn: 'Tomato',
    emoji: '🍅',
    multiplier: 5,
    category: 'veg',
    probability: 18.0,
    accentColor: '#EF4444',
    badgeGradient: 'from-sky-400 to-blue-600',
    angleDeg: 0,
  },
  {
    id: 'chick',
    index: 1,
    nameAr: 'ستيك لحم',
    nameEn: 'Prime Steak',
    emoji: '🥩',
    multiplier: 45,
    category: 'meat',
    probability: 2.0,
    accentColor: '#F59E0B',
    badgeGradient: 'from-amber-400 to-orange-600',
    angleDeg: 45,
  },
  {
    id: 'cow',
    index: 2,
    nameAr: 'فخذ لحم',
    nameEn: 'Roast Ham',
    emoji: '🍖',
    multiplier: 25,
    category: 'meat',
    probability: 3.5,
    accentColor: '#EC4899',
    badgeGradient: 'from-sky-400 to-blue-600',
    angleDeg: 90,
  },
  {
    id: 'fish',
    index: 3,
    nameAr: 'سمك مشوي',
    nameEn: 'Grilled Fish',
    emoji: '🐟',
    multiplier: 15,
    category: 'meat',
    probability: 5.5,
    accentColor: '#3B82F6',
    badgeGradient: 'from-sky-400 to-blue-600',
    angleDeg: 135,
  },
  {
    id: 'shrimp',
    index: 4,
    nameAr: 'هوت دوج',
    nameEn: 'Hotdog',
    emoji: '🌭',
    multiplier: 10,
    category: 'meat',
    probability: 9.5,
    accentColor: '#F97316',
    badgeGradient: 'from-sky-400 to-blue-600',
    angleDeg: 180,
  },
  {
    id: 'carrot',
    index: 5,
    nameAr: 'جزر',
    nameEn: 'Carrot',
    emoji: '🥕',
    multiplier: 5,
    category: 'veg',
    probability: 18.0,
    accentColor: '#FB923C',
    badgeGradient: 'from-sky-400 to-blue-600',
    angleDeg: 225,
  },
  {
    id: 'corn',
    index: 6,
    nameAr: 'ذرة',
    nameEn: 'Sweet Corn',
    emoji: '🌽',
    multiplier: 5,
    category: 'veg',
    probability: 18.0,
    accentColor: '#EAB308',
    badgeGradient: 'from-sky-400 to-blue-600',
    angleDeg: 270,
  },
  {
    id: 'pepper',
    index: 7,
    nameAr: 'خس',
    nameEn: 'Cabbage',
    emoji: '🥬',
    multiplier: 5,
    category: 'veg',
    probability: 18.0,
    accentColor: '#22C55E',
    badgeGradient: 'from-sky-400 to-blue-600',
    angleDeg: 315,
  },
];

// Special Ultra-Rare 'Jackpot' Golden Fish item (appears with low probability on the wheel with 100x multiplier)
export const JACKPOT_FOOD_ITEM: FoodItem = {
  id: 'golden_fish',
  index: 3,
  nameAr: 'جاكبوت الذهبي 👑',
  nameEn: 'Golden Jackpot',
  emoji: '👑🐟',
  multiplier: 100,
  category: 'meat',
  probability: 1.5,
  accentColor: '#F59E0B',
  badgeGradient: 'from-amber-400 via-yellow-300 to-amber-600',
  angleDeg: 135,
};

export const OUTCOME_META: Record<
  OutcomeFoodId,
  {
    nameAr: string;
    emoji: string;
    multiplierLabel: string;
    multiplierNum: number;
    accentColor: string;
    isMeat: boolean;
  }
> = {
  chick: {
    nameAr: 'ستيك لحم 🥩',
    emoji: '🥩',
    multiplierLabel: 'x45',
    multiplierNum: 45,
    accentColor: '#EF4444',
    isMeat: true,
  },
  tomato: {
    nameAr: 'طماطم 🍅',
    emoji: '🍅',
    multiplierLabel: 'x5',
    multiplierNum: 5,
    accentColor: '#EF4444',
    isMeat: false,
  },
  cow: {
    nameAr: 'فخذ لحم 🍖',
    emoji: '🍖',
    multiplierLabel: 'x25',
    multiplierNum: 25,
    accentColor: '#F97316',
    isMeat: true,
  },
  pepper: {
    nameAr: 'خس 🥬',
    emoji: '🥬',
    multiplierLabel: 'x5',
    multiplierNum: 5,
    accentColor: '#22C55E',
    isMeat: false,
  },
  fish: {
    nameAr: 'سمك مشوي 🐟',
    emoji: '🐟',
    multiplierLabel: 'x15',
    multiplierNum: 15,
    accentColor: '#3B82F6',
    isMeat: true,
  },
  golden_fish: {
    nameAr: 'جاكبوت الذهبي 👑',
    emoji: '👑',
    multiplierLabel: 'x100 JACKPOT',
    multiplierNum: 100,
    accentColor: '#F59E0B',
    isMeat: true,
  },
  carrot: {
    nameAr: 'جزر 🥕',
    emoji: '🥕',
    multiplierLabel: 'x5',
    multiplierNum: 5,
    accentColor: '#FB923C',
    isMeat: false,
  },
  shrimp: {
    nameAr: 'هوت دوج 🌭',
    emoji: '🌭',
    multiplierLabel: 'x10',
    multiplierNum: 10,
    accentColor: '#EC4899',
    isMeat: true,
  },
  corn: {
    nameAr: 'ذرة 🌽',
    emoji: '🌽',
    multiplierLabel: 'x5',
    multiplierNum: 5,
    accentColor: '#EAB308',
    isMeat: false,
  },
  salad: {
    nameAr: 'سلطة 🥗',
    emoji: '🥗',
    multiplierLabel: 'سلطة x5',
    multiplierNum: 20,
    accentColor: '#10B981',
    isMeat: false,
  },
  pizza: {
    nameAr: 'بيتزا 🍕',
    emoji: '🍕',
    multiplierLabel: 'بيتزا!',
    multiplierNum: 45,
    accentColor: '#F59E0B',
    isMeat: true,
  },
};

export const INITIAL_HISTORY_RIBBON: OutcomeFoodId[] = [
  'tomato',
  'tomato',
  'pizza',
  'shrimp',
  'carrot',
  'carrot',
  'chick',
  'salad',
  'fish',
  'corn',
];

// 5 Daily Treasure Chests matching the Screenshot track (Left to Right: 500M, 200M, 100M, 50M, 20M)
export const DEFAULT_DAILY_CHESTS: DailyChest[] = [
  {
    id: 'chest_500m',
    tier: 'gold',
    titleAr: 'صندوق الـ 500 مليون الأسطوري',
    labelShort: '500M',
    requiredRounds: 25,
    requiredTodayWin: 500000000,
    rewardCoins: 25000000,
    rewardEnergy: 50,
    claimedToday: false,
  },
  {
    id: 'chest_200m',
    tier: 'gold',
    titleAr: 'صندوق الـ 200 مليون الماسي',
    labelShort: '200M',
    requiredRounds: 15,
    requiredTodayWin: 200000000,
    rewardCoins: 10000000,
    rewardEnergy: 30,
    claimedToday: false,
  },
  {
    id: 'chest_100m',
    tier: 'silver',
    titleAr: 'صندوق الـ 100 مليون الملكي',
    labelShort: '100M',
    requiredRounds: 10,
    requiredTodayWin: 100000000,
    rewardCoins: 5000000,
    rewardEnergy: 20,
    claimedToday: false,
  },
  {
    id: 'chest_50m',
    tier: 'silver',
    titleAr: 'صندوق الـ 50 مليون الذهبي',
    labelShort: '50M',
    requiredRounds: 5,
    requiredTodayWin: 50000000,
    rewardCoins: 2500000,
    rewardEnergy: 15,
    claimedToday: false,
  },
  {
    id: 'chest_20m',
    tier: 'bronze',
    titleAr: 'صندوق الـ 20 مليون الأزرق',
    labelShort: '20M',
    requiredRounds: 1,
    requiredTodayWin: 20000000,
    rewardCoins: 1000000,
    rewardEnergy: 10,
    claimedToday: false,
  },
];

export const AVATAR_PRESETS: string[] = [
  '👑',
  '🦁',
  '🐯',
  '🐱',
  '🦊',
  '🐼',
  '🐨',
  '🐸',
  '🦄',
  '🐲',
  '🦅',
  '🦉',
  '💎',
  '🔥',
  '⚡',
  '🌟',
];

export const GENERATED_ASSETS = {
  treasureChest: '/assets/treasure-chest.png',
  greedyCatMascot: '/assets/greedy-cat.png',
};

export const TRIAL_COIN_PACKAGES = [
  {
    id: 'pkg_5m',
    amount: 5000000,
    labelAr: 'باقة البداية السريعة',
    badge: '5,000,000',
  },
  {
    id: 'pkg_25m',
    amount: 25000000,
    labelAr: 'باقة الملوك الذهبية',
    badge: '25,000,000',
  },
  {
    id: 'pkg_100m',
    amount: 100000000,
    labelAr: 'باقة الـ VIP الماسية',
    badge: '100,000,000',
  },
  {
    id: 'pkg_500m',
    amount: 500000000,
    labelAr: 'باقة الإمبراطور الأسطورية',
    badge: '500,000,000',
  },
];

// ============================================================================
// AVATAR FRAMES & 5-LEVEL LUCKY WHEEL SYSTEM (5, 10, 50, 1000, 10000 TICKETS)
// ============================================================================
export interface AvatarFrameItem {
  id: string;
  nameAr: string;
  ringClass: string;
  badgeEmoji: string;
  tier: number;
}

export const AVATAR_FRAMES: AvatarFrameItem[] = [
  {
    id: 'frame_default',
    nameAr: 'الإطار الكلاسيكي',
    ringClass: 'border-2 border-amber-300',
    badgeEmoji: '⭐',
    tier: 0,
  },
  {
    id: 'frame_emerald_neon',
    nameAr: 'إطار الزمرد المشع',
    ringClass:
      'border-2 border-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)] ring-2 ring-emerald-300/60',
    badgeEmoji: '💚',
    tier: 1,
  },
  {
    id: 'frame_fire_crown',
    nameAr: 'إطار التاج الناري',
    ringClass:
      'border-2 border-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.95)] ring-2 ring-amber-400',
    badgeEmoji: '🔥',
    tier: 2,
  },
  {
    id: 'frame_royal_wings',
    nameAr: 'إطار الأجنحة الملكية',
    ringClass:
      'border-2 border-fuchsia-400 shadow-[0_0_14px_rgba(232,121,249,0.95)] ring-2 ring-purple-400',
    badgeEmoji: '🪽',
    tier: 3,
  },
  {
    id: 'frame_diamond_emperor',
    nameAr: 'إطار الإمبراطور الألماسي',
    ringClass:
      'border-2 border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,1)] ring-2 ring-sky-400',
    badgeEmoji: '💎',
    tier: 4,
  },
  {
    id: 'frame_dragon_legend',
    nameAr: 'إطار التنين الذهبي الأسطوري',
    ringClass:
      'border-2 border-yellow-300 shadow-[0_0_18px_rgba(250,204,21,1)] ring-2 ring-red-500',
    badgeEmoji: '🐉',
    tier: 5,
  },
];

export interface LuckyWheelSlice {
  id: string;
  labelAr: string;
  shortLabel: string;
  type: 'coins' | 'frame' | 'tickets';
  coinsAmount?: number;
  ticketsAmount?: number;
  frameId?: string;
  icon: string;
  colorHex: string;
  secondaryHex?: string;
}

export interface LuckyWheelLevelConfig {
  level: 1 | 2 | 3 | 4 | 5;
  nameAr: string;
  subtitleAr: string;
  ticketCost: number;
  badgeColor: string;
  rimGradient: [string, string, string];
  slices: LuckyWheelSlice[];
}

export const LUCKY_WHEEL_LEVELS: LuckyWheelLevelConfig[] = [
  {
    level: 1,
    nameAr: 'المستوى 1: العجلة البرونزية',
    subtitleAr: 'لفة بـ 5 تذاكر — عملات وإطار الزمرد المشع',
    ticketCost: 5,
    badgeColor: 'from-emerald-500 to-teal-700',
    rimGradient: ['#6EE7B7', '#10B981', '#065F46'],
    slices: [
      {
        id: 'l1_s0',
        labelAr: '250,000 عملة Xcoins',
        shortLabel: '250K',
        type: 'coins',
        coinsAmount: 250000,
        icon: '🪙',
        colorHex: '#F59E0B',
      },
      {
        id: 'l1_s1',
        labelAr: '500,000 عملة Xcoins',
        shortLabel: '500K',
        type: 'coins',
        coinsAmount: 500000,
        icon: '💰',
        colorHex: '#10B981',
      },
      {
        id: 'l1_s2',
        labelAr: 'إطار الزمرد المشع 💚',
        shortLabel: 'إطار زمرد',
        type: 'frame',
        frameId: 'frame_emerald_neon',
        icon: '💚',
        colorHex: '#8B5CF6',
      },
      {
        id: 'l1_s3',
        labelAr: '1,000,000 عملة Xcoins',
        shortLabel: '1M',
        type: 'coins',
        coinsAmount: 1000000,
        icon: '💎',
        colorHex: '#3B82F6',
      },
      {
        id: 'l1_s4',
        labelAr: '8 تذاكر حظ (+8 🎟️)',
        shortLabel: '+8 🎟️',
        type: 'tickets',
        ticketsAmount: 8,
        icon: '🎟️',
        colorHex: '#EC4899',
      },
      {
        id: 'l1_s5',
        labelAr: '2,000,000 عملة Xcoins',
        shortLabel: '2M',
        type: 'coins',
        coinsAmount: 2000000,
        icon: '🏆',
        colorHex: '#F97316',
      },
      {
        id: 'l1_s6',
        labelAr: '3,500,000 عملة Xcoins',
        shortLabel: '3.5M',
        type: 'coins',
        coinsAmount: 3500000,
        icon: '⚡',
        colorHex: '#14B8A6',
      },
      {
        id: 'l1_s7',
        labelAr: '5,000,000 عملة Xcoins',
        shortLabel: '5M',
        type: 'coins',
        coinsAmount: 5000000,
        icon: '👑',
        colorHex: '#D97706',
      },
    ],
  },
  {
    level: 2,
    nameAr: 'المستوى 2: العجلة الفضية المتقدمة',
    subtitleAr: 'لفة بـ 10 تذاكر — ملايين العملات وإطار التاج الناري',
    ticketCost: 10,
    badgeColor: 'from-sky-500 to-indigo-700',
    rimGradient: ['#93C5FD', '#3B82F6', '#1E3A8A'],
    slices: [
      {
        id: 'l2_s0',
        labelAr: '1,500,000 عملة Xcoins',
        shortLabel: '1.5M',
        type: 'coins',
        coinsAmount: 1500000,
        icon: '🪙',
        colorHex: '#2563EB',
      },
      {
        id: 'l2_s1',
        labelAr: 'إطار التاج الناري 🔥',
        shortLabel: 'إطار ناري',
        type: 'frame',
        frameId: 'frame_fire_crown',
        icon: '🔥',
        colorHex: '#EA580C',
      },
      {
        id: 'l2_s2',
        labelAr: '3,000,000 عملة Xcoins',
        shortLabel: '3M',
        type: 'coins',
        coinsAmount: 3000000,
        icon: '💰',
        colorHex: '#7C3AED',
      },
      {
        id: 'l2_s3',
        labelAr: '15 تذكرة حظ (+15 🎟️)',
        shortLabel: '+15 🎟️',
        type: 'tickets',
        ticketsAmount: 15,
        icon: '🎟️',
        colorHex: '#059669',
      },
      {
        id: 'l2_s4',
        labelAr: '6,000,000 عملة Xcoins',
        shortLabel: '6M',
        type: 'coins',
        coinsAmount: 6000000,
        icon: '💎',
        colorHex: '#DB2777',
      },
      {
        id: 'l2_s5',
        labelAr: '10,000,000 عملة Xcoins',
        shortLabel: '10M',
        type: 'coins',
        coinsAmount: 10000000,
        icon: '⚡',
        colorHex: '#0D9488',
      },
      {
        id: 'l2_s6',
        labelAr: '15,000,000 عملة Xcoins',
        shortLabel: '15M',
        type: 'coins',
        coinsAmount: 15000000,
        icon: '🏆',
        colorHex: '#DC2626',
      },
      {
        id: 'l2_s7',
        labelAr: '25,000,000 عملة Xcoins',
        shortLabel: '25M',
        type: 'coins',
        coinsAmount: 25000000,
        icon: '👑',
        colorHex: '#CA8A04',
      },
    ],
  },
  {
    level: 3,
    nameAr: 'المستوى 3: عجلة الروبي الملكية',
    subtitleAr: 'لفة بـ 50 تذكرة — جوائز حتى 100 مليون وإطار الأجنحة',
    ticketCost: 50,
    badgeColor: 'from-rose-500 via-pink-600 to-purple-800',
    rimGradient: ['#FDA4AF', '#E11D48', '#881337'],
    slices: [
      {
        id: 'l3_s0',
        labelAr: '10,000,000 عملة Xcoins',
        shortLabel: '10M',
        type: 'coins',
        coinsAmount: 10000000,
        icon: '💰',
        colorHex: '#E11D48',
      },
      {
        id: 'l3_s1',
        labelAr: 'إطار الأجنحة الملكية 🪽',
        shortLabel: 'إطار أجنحة',
        type: 'frame',
        frameId: 'frame_royal_wings',
        icon: '🪽',
        colorHex: '#9333EA',
      },
      {
        id: 'l3_s2',
        labelAr: '20,000,000 عملة Xcoins',
        shortLabel: '20M',
        type: 'coins',
        coinsAmount: 20000000,
        icon: '💎',
        colorHex: '#2563EB',
      },
      {
        id: 'l3_s3',
        labelAr: '75 تذكرة حظ (+75 🎟️)',
        shortLabel: '+75 🎟️',
        type: 'tickets',
        ticketsAmount: 75,
        icon: '🎟️',
        colorHex: '#059669',
      },
      {
        id: 'l3_s4',
        labelAr: '35,000,000 عملة Xcoins',
        shortLabel: '35M',
        type: 'coins',
        coinsAmount: 35000000,
        icon: '🔥',
        colorHex: '#EA580C',
      },
      {
        id: 'l3_s5',
        labelAr: '50,000,000 عملة Xcoins',
        shortLabel: '50M',
        type: 'coins',
        coinsAmount: 50000000,
        icon: '⚡',
        colorHex: '#0891B2',
      },
      {
        id: 'l3_s6',
        labelAr: '75,000,000 عملة Xcoins',
        shortLabel: '75M',
        type: 'coins',
        coinsAmount: 75000000,
        icon: '🏆',
        colorHex: '#C026D3',
      },
      {
        id: 'l3_s7',
        labelAr: '100,000,000 عملة Xcoins',
        shortLabel: '100M',
        type: 'coins',
        coinsAmount: 100000000,
        icon: '👑',
        colorHex: '#D97706',
      },
    ],
  },
  {
    level: 4,
    nameAr: 'المستوى 4: عجلة الماس الخارقة',
    subtitleAr: 'لفة بـ 1,000 تذكرة — جوائز حتى 500 مليون وإطار الإمبراطور',
    ticketCost: 1000,
    badgeColor: 'from-cyan-400 via-blue-600 to-indigo-900',
    rimGradient: ['#67E8F9', '#0284C7', '#1E1B4B'],
    slices: [
      {
        id: 'l4_s0',
        labelAr: '50,000,000 عملة Xcoins',
        shortLabel: '50M',
        type: 'coins',
        coinsAmount: 50000000,
        icon: '💎',
        colorHex: '#0284C7',
      },
      {
        id: 'l4_s1',
        labelAr: 'إطار الإمبراطور الألماسي 💎',
        shortLabel: 'إطار ألماسي',
        type: 'frame',
        frameId: 'frame_diamond_emperor',
        icon: '💎',
        colorHex: '#4F46E5',
      },
      {
        id: 'l4_s2',
        labelAr: '100,000,000 عملة Xcoins',
        shortLabel: '100M',
        type: 'coins',
        coinsAmount: 100000000,
        icon: '💰',
        colorHex: '#7C3AED',
      },
      {
        id: 'l4_s3',
        labelAr: '1,500 تذكرة حظ (+1500 🎟️)',
        shortLabel: '+1.5K 🎟️',
        type: 'tickets',
        ticketsAmount: 1500,
        icon: '🎟️',
        colorHex: '#059669',
      },
      {
        id: 'l4_s4',
        labelAr: '175,000,000 عملة Xcoins',
        shortLabel: '175M',
        type: 'coins',
        coinsAmount: 175000000,
        icon: '⚡',
        colorHex: '#DB2777',
      },
      {
        id: 'l4_s5',
        labelAr: '250,000,000 عملة Xcoins',
        shortLabel: '250M',
        type: 'coins',
        coinsAmount: 250000000,
        icon: '🔥',
        colorHex: '#EA580C',
      },
      {
        id: 'l4_s6',
        labelAr: '350,000,000 عملة Xcoins',
        shortLabel: '350M',
        type: 'coins',
        coinsAmount: 350000000,
        icon: '🏆',
        colorHex: '#0D9488',
      },
      {
        id: 'l4_s7',
        labelAr: '500,000,000 عملة Xcoins',
        shortLabel: '500M',
        type: 'coins',
        coinsAmount: 500000000,
        icon: '👑',
        colorHex: '#CA8A04',
      },
    ],
  },
  {
    level: 5,
    nameAr: 'المستوى 5: العجلة الذهبية الأسطورية VIP',
    subtitleAr: 'لفة بـ 10,000 تذكرة — جاكبوت حتى 5 مليار وإطار التنين الذهبي!',
    ticketCost: 10000,
    badgeColor: 'from-yellow-300 via-amber-500 to-red-700',
    rimGradient: ['#FEF08A', '#F59E0B', '#7C2D12'],
    slices: [
      {
        id: 'l5_s0',
        labelAr: '500,000,000 عملة Xcoins',
        shortLabel: '500M',
        type: 'coins',
        coinsAmount: 500000000,
        icon: '🪙',
        colorHex: '#B45309',
      },
      {
        id: 'l5_s1',
        labelAr: 'إطار التنين الذهبي الأسطوري 🐉',
        shortLabel: 'إطار التنين',
        type: 'frame',
        frameId: 'frame_dragon_legend',
        icon: '🐉',
        colorHex: '#DC2626',
      },
      {
        id: 'l5_s2',
        labelAr: '1,000,000,000 عملة (مليار!)',
        shortLabel: '1B مليار',
        type: 'coins',
        coinsAmount: 1000000000,
        icon: '💰',
        colorHex: '#7C3AED',
      },
      {
        id: 'l5_s3',
        labelAr: '15,000 تذكرة ذهبية (+15K 🎟️)',
        shortLabel: '+15K 🎟️',
        type: 'tickets',
        ticketsAmount: 15000,
        icon: '🎟️',
        colorHex: '#059669',
      },
      {
        id: 'l5_s4',
        labelAr: '1,500,000,000 عملة (1.5 مليار)',
        shortLabel: '1.5B',
        type: 'coins',
        coinsAmount: 1500000000,
        icon: '💎',
        colorHex: '#2563EB',
      },
      {
        id: 'l5_s5',
        labelAr: '2,500,000,000 عملة (2.5 مليار)',
        shortLabel: '2.5B',
        type: 'coins',
        coinsAmount: 2500000000,
        icon: '🔥',
        colorHex: '#EA580C',
      },
      {
        id: 'l5_s6',
        labelAr: '3,500,000,000 عملة (3.5 مليار)',
        shortLabel: '3.5B',
        type: 'coins',
        coinsAmount: 3500000000,
        icon: '🏆',
        colorHex: '#DB2777',
      },
      {
        id: 'l5_s7',
        labelAr: 'جاكبوت 5,000,000,000 (5 مليار!)',
        shortLabel: '5B جاكبوت',
        type: 'coins',
        coinsAmount: 5000000000,
        icon: '👑',
        colorHex: '#EAB308',
      },
    ],
  },
];

// ============================================================================
// 100% OFFLINE-READY ILLUSTRATED SVG PORTRAITS FOR 420+ ACCOUNTS
// ============================================================================
const BG_PAIRS = [
  ['#FF6B6B', '#845EC2'],
  ['#4ECDC4', '#1A535C'],
  ['#F9F871', '#FF9671'],
  ['#00C9A7', '#4B4453'],
  ['#FF9671', '#D65DB1'],
  ['#38BDF8', '#1D4ED8'],
  ['#FBBF24', '#B45309'],
  ['#A855F7', '#4C1D95'],
  ['#34D399', '#065F46'],
  ['#F43F5E', '#881337'],
  ['#60A5FA', '#312E81'],
  ['#FACC15', '#9A3412'],
];

const SKIN_TONES = [
  '#FFDFC4',
  '#F0C8A0',
  '#DEB887',
  '#C68642',
  '#E0AC69',
  '#F5D0B5',
];

const HAIR_COLORS = [
  '#1E1B18',
  '#4A2C11',
  '#8D4004',
  '#D97706',
  '#111827',
  '#7F1D1D',
  '#312E81',
];

const SHIRT_COLORS = [
  '#EF4444',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
  '#14B8A6',
  '#F97316',
];

/**
 * Generates an instant, colorful, offline-compatible SVG Data-URI character portrait.
 * Works with zero internet connection and updates in 0ms!
 */
export function buildIllustratedAvatarUrl(index: number): string {
  const bg = BG_PAIRS[index % BG_PAIRS.length];
  const skin = SKIN_TONES[index % SKIN_TONES.length];
  const hair = HAIR_COLORS[(index * 3) % HAIR_COLORS.length];
  const shirt = SHIRT_COLORS[(index * 5) % SHIRT_COLORS.length];
  const hasCrown = index % 3 === 0;
  const hasGlasses = index % 4 === 1;
  const isFemaleStyle = index % 2 === 1;

  const hairPath = isFemaleStyle
    ? `<path d="M22 52 C18 24 34 14 50 14 C66 14 82 24 78 52 C82 68 78 82 72 86 C70 70 70 54 68 44 C60 36 40 36 32 44 C30 54 30 70 28 86 C22 82 18 68 22 52 Z" fill="${hair}"/>`
    : `<path d="M25 44 C24 22 36 15 50 15 C64 15 76 22 75 44 C70 33 60 29 50 29 C40 29 30 33 25 44 Z" fill="${hair}"/>`;

  const crownSvg = hasCrown
    ? `<polygon points="33,19 39,8 50,15 61,8 67,19" fill="#FACC15" stroke="#92400E" stroke-width="2"/>
       <circle cx="50" cy="13" r="2.2" fill="#EF4444"/>`
    : '';

  const glassesSvg = hasGlasses
    ? `<g stroke="#FBBF24" stroke-width="1.8" fill="#0F172A" fill-opacity="0.85">
         <rect x="33" y="42" width="13" height="8" rx="3"/>
         <rect x="54" y="42" width="13" height="8" rx="3"/>
         <line x1="46" y1="46" x2="54" y2="46"/>
       </g>`
    : `<g fill="#1E293B">
         <circle cx="40" cy="46" r="3"/>
         <circle cx="60" cy="46" r="3"/>
         <circle cx="41" cy="45" r="1" fill="#FFF"/>
         <circle cx="61" cy="45" r="1" fill="#FFF"/>
       </g>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <linearGradient id="g${index % 20}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bg[0]}"/>
        <stop offset="100%" stop-color="${bg[1]}"/>
      </linearGradient>
    </defs>
    <rect width="100" height="100" rx="50" fill="url(#g${index % 20})"/>
    <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="2"/>
    <path d="M20 96 C22 73 34 67 50 67 C66 67 78 73 80 96 Z" fill="${shirt}" stroke="#1E1B18" stroke-width="2"/>
    <path d="M42 67 L50 77 L58 67" fill="#FDE047"/>
    <rect x="44" y="58" width="12" height="13" rx="5" fill="${skin}"/>
    <circle cx="50" cy="46" r="21" fill="${skin}" stroke="#1E1B18" stroke-width="1.8"/>
    <circle cx="34" cy="51" r="3.5" fill="#F43F5E" opacity="0.35"/>
    <circle cx="66" cy="51" r="3.5" fill="#F43F5E" opacity="0.35"/>
    ${hairPath}
    ${glassesSvg}
    <path d="M43 55 Q50 62 57 55" fill="none" stroke="#991B1B" stroke-width="2.6" stroke-linecap="round"/>
    ${crownSvg}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Curated Gallery of 36 Rich Illustrated Portraits for the Player Profile Picker
export const ILLUSTRATED_AVATAR_GALLERY: string[] = Array.from(
  { length: 36 },
  (_, idx) => buildIllustratedAvatarUrl(idx)
);

export interface SimulatedAccount {
  uid: string;
  playerId: string;
  name: string;
  avatar: string;
  frameId: string;
  favoriteFood: OutcomeFoodId;
}

export interface DailyLeaderboardEntry {
  uid: string;
  playerId: string;
  name: string;
  avatar: string;
  frameId: string;
  todayTotalWon: number;
  bestFoodId: OutcomeFoodId;
  bestFoodMultiplier: number;
  bestSingleWin: number;
  isCurrentUser?: boolean;
}

export interface HotDishTrendItem {
  foodId: OutcomeFoodId;
  totalWonToday: number;
  timesLandedToday: number;
  topWinnerName: string;
  topWinnerAvatar: string;
  topSingleWin: number;
}

const FIRST_NAMES_POOL = [
  'محمود',
  'أحمد',
  'كريم',
  'يوسف',
  'عمر',
  'مصطفى',
  'سارة',
  'نور',
  'ليلى',
  'حسن',
  'علي',
  'خالد',
  'رامي',
  'تامر',
  'فارس',
  'مريم',
  'ملك',
  'ياسمين',
  'تقي',
  'زياد',
  'مازن',
  'إبراهيم',
  'سيف',
  'أنس',
  'باسم',
  'وليد',
  'شادي',
  'مروان',
  'ندى',
  'فريدة',
  'هادي',
  'سليم',
  'آدم',
  'ريان',
  'حبيبة',
  'جنى',
  'عمرو',
  'طارق',
  'شريف',
  'أسامة',
];

const TITLES_POOL = [
  'الملك',
  'الأسطورة',
  'السلطان',
  'الذهبي',
  'القناص',
  'الزعيم',
  'الباشا',
  'الإمبراطور',
  'المليونير',
  'المحترف',
  'الكبير',
  'النمر',
  'الصقر',
  'البرنس',
  'VIP',
  'المصري',
  'الخليجي',
  'العربي',
  'الساحر',
  'البطل',
];

const FRAMES_POOL = [
  'frame_dragon_legend',
  'frame_diamond_emperor',
  'frame_royal_wings',
  'frame_fire_crown',
  'frame_emerald_neon',
  'frame_default',
];

const HIGH_FOODS_POOL: OutcomeFoodId[] = [
  'chick',
  'shrimp',
  'fish',
  'cow',
  'pizza',
  'salad',
  'tomato',
  'pepper',
  'carrot',
  'corn',
];

// Generate 420 deterministic, diverse accounts with offline-ready SVG illustrated portraits
export const SIMULATED_400_ACCOUNTS: SimulatedAccount[] = Array.from(
  { length: 420 },
  (_, i) => {
    const first = FIRST_NAMES_POOL[i % FIRST_NAMES_POOL.length];
    const title = TITLES_POOL[(i * 7 + 3) % TITLES_POOL.length];
    const useNumberSuffix = i % 5 === 0;
    const displayName = useNumberSuffix
      ? `${first}_${10 + (i % 89)}`
      : `${first} ${title}`;
    const avatar = buildIllustratedAvatarUrl(i);
    const frameId = FRAMES_POOL[i % FRAMES_POOL.length];
    const favoriteFood = HIGH_FOODS_POOL[i % HIGH_FOODS_POOL.length];
    const playerId = `GC-${10500000 + i * 1937}`;

    return {
      uid: `sim_bot_${i + 1}`,
      playerId,
      name: displayName,
      avatar,
      frameId,
      favoriteFood,
    };
  }
);

/**
 * Today's Hottest Dishes Trend (`أكثر الأكلات التي تم ربحها اليوم`)
 * Shown in the Top-Right Trend Circle and inside the Trend Modal!
 */
export const INITIAL_HOT_DISHES_TREND: HotDishTrendItem[] = [
  {
    foodId: 'shrimp',
    totalWonToday: 40000000,
    timesLandedToday: 28,
    topWinnerName: SIMULATED_400_ACCOUNTS[0].name,
    topWinnerAvatar: SIMULATED_400_ACCOUNTS[0].avatar,
    topSingleWin: 40000000,
  },
  {
    foodId: 'chick',
    totalWonToday: 145000000,
    timesLandedToday: 9,
    topWinnerName: SIMULATED_400_ACCOUNTS[1].name,
    topWinnerAvatar: SIMULATED_400_ACCOUNTS[1].avatar,
    topSingleWin: 112500000,
  },
  {
    foodId: 'pizza',
    totalWonToday: 95000000,
    timesLandedToday: 12,
    topWinnerName: SIMULATED_400_ACCOUNTS[2].name,
    topWinnerAvatar: SIMULATED_400_ACCOUNTS[2].avatar,
    topSingleWin: 95000000,
  },
  {
    foodId: 'fish',
    totalWonToday: 75000000,
    timesLandedToday: 19,
    topWinnerName: SIMULATED_400_ACCOUNTS[3].name,
    topWinnerAvatar: SIMULATED_400_ACCOUNTS[3].avatar,
    topSingleWin: 75000000,
  },
];

/**
 * Initial Seeded Top 15 Daily Winners Leaderboard (`تريند اليوم — أعلى 15 فائز`)
 */
export function createInitialDailyTop15(): DailyLeaderboardEntry[] {
  const presets: Array<{
    botIdx: number;
    todayTotalWon: number;
    bestFoodId: OutcomeFoodId;
    bestSingleWin: number;
  }> = [
    { botIdx: 0, todayTotalWon: 145000000, bestFoodId: 'chick', bestSingleWin: 112500000 },
    { botIdx: 11, todayTotalWon: 118000000, bestFoodId: 'pizza', bestSingleWin: 95000000 },
    { botIdx: 24, todayTotalWon: 98500000, bestFoodId: 'shrimp', bestSingleWin: 40000000 },
    { botIdx: 37, todayTotalWon: 84000000, bestFoodId: 'fish', bestSingleWin: 75000000 },
    { botIdx: 52, todayTotalWon: 72000000, bestFoodId: 'cow', bestSingleWin: 45000000 },
    { botIdx: 68, todayTotalWon: 63500000, bestFoodId: 'fish', bestSingleWin: 50000000 },
    { botIdx: 83, todayTotalWon: 55000000, bestFoodId: 'shrimp', bestSingleWin: 40000000 },
    { botIdx: 99, todayTotalWon: 48200000, bestFoodId: 'salad', bestSingleWin: 30000000 },
    { botIdx: 115, todayTotalWon: 41000000, bestFoodId: 'cow', bestSingleWin: 30000000 },
    { botIdx: 134, todayTotalWon: 36500000, bestFoodId: 'chick', bestSingleWin: 27000000 },
    { botIdx: 158, todayTotalWon: 31000000, bestFoodId: 'fish', bestSingleWin: 25000000 },
    { botIdx: 179, todayTotalWon: 27400000, bestFoodId: 'shrimp', bestSingleWin: 20000000 },
    { botIdx: 204, todayTotalWon: 23500000, bestFoodId: 'tomato', bestSingleWin: 15000000 },
    { botIdx: 233, todayTotalWon: 19800000, bestFoodId: 'pepper', bestSingleWin: 12500000 },
    { botIdx: 267, todayTotalWon: 16500000, bestFoodId: 'corn', bestSingleWin: 10000000 },
  ];

  return presets.map((p) => {
    const bot = SIMULATED_400_ACCOUNTS[p.botIdx % SIMULATED_400_ACCOUNTS.length];
    const meta = OUTCOME_META[p.bestFoodId];
    return {
      uid: bot.uid,
      playerId: bot.playerId,
      name: bot.name,
      avatar: bot.avatar,
      frameId: bot.frameId,
      todayTotalWon: p.todayTotalWon,
      bestFoodId: p.bestFoodId,
      bestFoodMultiplier: meta.multiplierNum,
      bestSingleWin: p.bestSingleWin,
      isCurrentUser: false,
    };
  });
}

/**
 * Weekly Top 15 Winners (`ترتيب الأسبوع — فائز الأسبوع`)
 */
export function createWeeklyTop15(
  dailyList: DailyLeaderboardEntry[] = createInitialDailyTop15()
): DailyLeaderboardEntry[] {
  return dailyList.map((entry, idx) => {
    const bot =
      SIMULATED_400_ACCOUNTS[(idx * 17 + 5) % SIMULATED_400_ACCOUNTS.length];
    if (entry.isCurrentUser) {
      return {
        ...entry,
        todayTotalWon: entry.todayTotalWon * 4,
      };
    }
    return {
      ...entry,
      uid: bot.uid,
      playerId: bot.playerId,
      name: bot.name,
      avatar: bot.avatar,
      frameId: bot.frameId,
      todayTotalWon: Math.round(entry.todayTotalWon * 5.4),
      bestSingleWin: Math.round(entry.bestSingleWin * 2.5),
    };
  });
}

/**
 * Monthly Top 15 Winners (`ترتيب الشهر — فائز الشهر`)
 */
export function createMonthlyTop15(
  dailyList: DailyLeaderboardEntry[] = createInitialDailyTop15()
): DailyLeaderboardEntry[] {
  return dailyList.map((entry, idx) => {
    const bot =
      SIMULATED_400_ACCOUNTS[(idx * 29 + 13) % SIMULATED_400_ACCOUNTS.length];
    if (entry.isCurrentUser) {
      return {
        ...entry,
        todayTotalWon: entry.todayTotalWon * 12,
      };
    }
    return {
      ...entry,
      uid: bot.uid,
      playerId: bot.playerId,
      name: bot.name,
      avatar: bot.avatar,
      frameId: bot.frameId,
      todayTotalWon: Math.round(entry.todayTotalWon * 18.5),
      bestSingleWin: Math.round(entry.bestSingleWin * 6),
    };
  });
}

let roundBotCursor = 0;

/**
 * Picks 3 diverse winners for the current round's `showtime` podium from the 420-account pool,
 * and automatically inserts the real player if their round win ranks in the Top 3!
 */
export function pickRoundTop3Winners(
  winningItem: OutcomeFoodId,
  userProfile: { displayName: string; avatarUrl: string },
  userRoundWin: number
): {
  top3: Array<{ name: string; avatar: string; winAmount: number; isUser?: boolean }>;
  topSimulatedWinner: {
    bot: SimulatedAccount;
    winAmount: number;
    winningItem: OutcomeFoodId;
  };
} {
  const mult = OUTCOME_META[winningItem]?.multiplierNum || 5;

  roundBotCursor = (roundBotCursor + 7) % SIMULATED_400_ACCOUNTS.length;
  const botA = SIMULATED_400_ACCOUNTS[roundBotCursor];
  const botB = SIMULATED_400_ACCOUNTS[(roundBotCursor + 43) % SIMULATED_400_ACCOUNTS.length];
  const botC = SIMULATED_400_ACCOUNTS[(roundBotCursor + 109) % SIMULATED_400_ACCOUNTS.length];

  const stakeA = [500000, 1000000, 1500000, 2000000, 2500000][roundBotCursor % 5];
  const stakeB = [200000, 300000, 500000, 800000][roundBotCursor % 4];
  const stakeC = [50000, 100000, 150000, 200000][roundBotCursor % 4];

  const winA = stakeA * mult;
  const winB = stakeB * mult;
  const winC = stakeC * mult;

  const candidates: Array<{
    name: string;
    avatar: string;
    winAmount: number;
    isUser?: boolean;
  }> = [
    { name: botA.name, avatar: botA.avatar, winAmount: winA },
    { name: botB.name, avatar: botB.avatar, winAmount: winB },
    { name: botC.name, avatar: botC.avatar, winAmount: winC },
  ];

  if (userRoundWin > 0) {
    candidates.push({
      name: userProfile.displayName,
      avatar: userProfile.avatarUrl || ILLUSTRATED_AVATAR_GALLERY[0],
      winAmount: userRoundWin,
      isUser: true,
    });
  }

  candidates.sort((a, b) => b.winAmount - a.winAmount);

  return {
    top3: candidates.slice(0, 3),
    topSimulatedWinner: {
      bot: botA,
      winAmount: winA,
      winningItem,
    },
  };
}

// ============================================================================
// VIP & LOYALTY TIERS (BRONZE -> SILVER -> GOLD -> PLATINUM -> DIAMOND)
// ============================================================================
export const VIP_TIERS: VipTierConfig[] = [
  {
    id: 'bronze',
    level: 1,
    nameAr: 'المستوى البرونزي',
    nameEn: 'Bronze VIP',
    badgeIcon: '🥉',
    requiredLoyaltyXp: 0,
    requiredRounds: 0,
    requiredTotalWon: 0,
    requiredPlaytimeMinutes: 0,
    maxBetPerRound: 1000000000000,
    unlockedBetChip: 5000000,
    winBonusPercent: 0,
    rewardCoins: 500000,
    rewardTickets: 2,
    dailyRebateCoins: 150000,
    catCosmetic: {
      id: 'cat_classic',
      nameAr: 'القط الكلاسيكي 🐱',
      descAr: 'المظهر الأصلي للشيف والقط الجشع في وسط العجلة',
      previewEmoji: '🐱',
    },
    platformCosmetic: {
      id: 'platform_wood',
      nameAr: 'المنصة الكلاسيكية النيون 🪵',
      descAr: 'إطار نيون بنفسجي دافئ مع أذرع مضيئة كلاسيكية',
      rimStroke: '#C084FC',
      spokeOuterStroke: '#A855F7',
      spokeInnerStroke: '#F3E8FF',
      hubBgClass: 'from-[#F5D0FE] via-[#A855F7] to-[#581C87]',
    },
    bettingFlair: {
      id: 'flair_bronze',
      nameAr: 'توهج البرونز الكلاسيكي 🥉',
      descAr: 'إطار كازينو كلاسيكي متوهج لفيشات الرهان',
      previewEmoji: '🥉',
      chipAuraClass: 'border border-amber-400/40',
      selectedRingClass:
        'scale-110 ring-3 ring-[#FDE047] shadow-[0_0_18px_rgba(250,204,21,0.9)]',
      badgeText: 'VIP 1',
    },
    gradientClass: 'from-amber-700 via-orange-800 to-stone-900',
    borderClass: 'border-amber-500/70',
    textClass: 'text-amber-300',
  },
  {
    id: 'silver',
    level: 2,
    nameAr: 'المستوى الفضي',
    nameEn: 'Silver VIP',
    badgeIcon: '🥈',
    requiredLoyaltyXp: 25000,
    requiredRounds: 100,
    requiredTotalWon: 250000000,
    requiredPlaytimeMinutes: 60,
    maxBetPerRound: 1000000000000,
    unlockedBetChip: 10000000,
    winBonusPercent: 5,
    rewardCoins: 5000000,
    rewardTickets: 15,
    dailyRebateCoins: 1000000,
    catCosmetic: {
      id: 'cat_sailor',
      nameAr: 'قبعة القبطان الفضي ⚓',
      descAr: 'قبعة قبطان بحري فضية مع مرساة ذهبية ووشاح أزرق ملكي',
      previewEmoji: '⚓🐱',
    },
    platformCosmetic: {
      id: 'platform_silver',
      nameAr: 'منصة الفضة المعدنية 🌊',
      descAr: 'إطار فضي كروم لامع وأذرع فولاذية مصقولة متوهجة',
      rimStroke: '#E2E8F0',
      spokeOuterStroke: '#64748B',
      spokeInnerStroke: '#F8FAFC',
      hubBgClass: 'from-slate-200 via-slate-400 to-slate-800',
    },
    bettingFlair: {
      id: 'flair_silver',
      nameAr: 'بريق الفضة المعدني 🥈',
      descAr: 'لمعان كروم فضي متحرك حول أزرار الرهان والفيشات',
      previewEmoji: '🥈✨',
      chipAuraClass:
        'ring-2 ring-slate-200/80 shadow-[0_0_14px_rgba(226,232,240,0.65)]',
      selectedRingClass:
        'scale-112 ring-3 ring-white shadow-[0_0_24px_rgba(248,250,252,1)]',
      badgeText: 'SILVER',
    },
    gradientClass: 'from-slate-500 via-slate-700 to-slate-900',
    borderClass: 'border-slate-300',
    textClass: 'text-slate-200',
  },
  {
    id: 'gold',
    level: 3,
    nameAr: 'المستوى الذهبي',
    nameEn: 'Gold VIP',
    badgeIcon: '🥇',
    requiredLoyaltyXp: 150000,
    requiredRounds: 500,
    requiredTotalWon: 2500000000,
    requiredPlaytimeMinutes: 240,
    maxBetPerRound: 1000000000000,
    unlockedBetChip: 25000000,
    winBonusPercent: 10,
    rewardCoins: 25000000,
    rewardTickets: 50,
    dailyRebateCoins: 5000000,
    catCosmetic: {
      id: 'cat_pharaoh',
      nameAr: 'التاج الملكي الذهبي 👑',
      descAr: 'تاج ذهبي عيار 24 مرصع بالياقوت والزمرد مع قلادة ملكية',
      previewEmoji: '👑🐱',
    },
    platformCosmetic: {
      id: 'platform_gold',
      nameAr: 'المنصة الذهبية الخالصة ✨',
      descAr: 'إطار من الذهب الملكي عيار 24 مع توهج شمس ذهبية ساطعة',
      rimStroke: '#FACC15',
      spokeOuterStroke: '#D97706',
      spokeInnerStroke: '#FEF08A',
      hubBgClass: 'from-yellow-200 via-amber-400 to-amber-900',
    },
    bettingFlair: {
      id: 'flair_gold',
      nameAr: 'هالة الذهب الملكي 🥇',
      descAr: 'شرارات ذهبية متوهجة وإطار ملكي ساطع لفيشات الرهان',
      previewEmoji: '🥇🔥',
      chipAuraClass:
        'ring-2 ring-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.85)]',
      selectedRingClass:
        'scale-115 ring-4 ring-yellow-200 shadow-[0_0_28px_rgba(250,204,21,1)]',
      badgeText: 'GOLD👑',
    },
    gradientClass: 'from-amber-500 via-yellow-600 to-amber-950',
    borderClass: 'border-yellow-300',
    textClass: 'text-yellow-300',
  },
  {
    id: 'platinum',
    level: 4,
    nameAr: 'المستوى البلاتيني',
    nameEn: 'Platinum VIP',
    badgeIcon: '💠',
    requiredLoyaltyXp: 850000,
    requiredRounds: 2500,
    requiredTotalWon: 15000000000,
    requiredPlaytimeMinutes: 1440,
    maxBetPerRound: 1000000000000,
    unlockedBetChip: 100000000,
    winBonusPercent: 20,
    rewardCoins: 150000000,
    rewardTickets: 250,
    dailyRebateCoins: 25000000,
    catCosmetic: {
      id: 'cat_cyber',
      nameAr: 'نظارة وهالة السايبر البلاتينية 🕶️',
      descAr: 'نظارة ليزر سيان بلاتينية مشعة وهالة طاقة مستقبلية',
      previewEmoji: '🕶️🐱',
    },
    platformCosmetic: {
      id: 'platform_platinum',
      nameAr: 'منصة الكريستال البلاتيني 💎',
      descAr: 'إطار بلاتيني بأشعة سيان نيون ليزرية متوهجة',
      rimStroke: '#22D3EE',
      spokeOuterStroke: '#0284C7',
      spokeInnerStroke: '#A5F3FC',
      hubBgClass: 'from-cyan-200 via-cyan-500 to-sky-950',
    },
    bettingFlair: {
      id: 'flair_platinum',
      nameAr: 'نبض النيون البلاتيني 💠',
      descAr: 'توهج سيان نيون نابض عالي الطاقة حول أزرار الرهان',
      previewEmoji: '💠⚡',
      chipAuraClass:
        'ring-2 ring-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.9)]',
      selectedRingClass:
        'scale-115 ring-4 ring-cyan-200 shadow-[0_0_30px_rgba(34,211,238,1)]',
      badgeText: 'PLAT💠',
    },
    gradientClass: 'from-cyan-600 via-sky-800 to-indigo-950',
    borderClass: 'border-cyan-300',
    textClass: 'text-cyan-300',
  },
  {
    id: 'diamond',
    level: 5,
    nameAr: 'إمبراطور الألماس',
    nameEn: 'Diamond Emperor',
    badgeIcon: '💎',
    requiredLoyaltyXp: 5000000,
    requiredRounds: 10000,
    requiredTotalWon: 150000000000,
    requiredPlaytimeMinutes: 10080,
    maxBetPerRound: 1000000000000,
    unlockedBetChip: 500000000,
    winBonusPercent: 35,
    rewardCoins: 2000000000,
    rewardTickets: 1000,
    dailyRebateCoins: 250000000,
    catCosmetic: {
      id: 'cat_emperor',
      nameAr: 'تاج وعباءة إمبراطور الألماس 🐉',
      descAr: 'تاج التنين الألماسي الأرجواني وعباءة الأباطرة الذهبية',
      previewEmoji: '🐉🐱',
    },
    platformCosmetic: {
      id: 'platform_diamond',
      nameAr: 'عرش الألماس الإمبراطوري 🔮',
      descAr: 'إطار الألماس الأرجواني الملكي مع أذرع كريستال متلألئة',
      rimStroke: '#F0ABFC',
      spokeOuterStroke: '#C026D3',
      spokeInnerStroke: '#FAE8FF',
      hubBgClass: 'from-fuchsia-200 via-fuchsia-500 to-purple-950',
    },
    bettingFlair: {
      id: 'flair_diamond',
      nameAr: 'لهب الألماس الإمبراطوري 💎',
      descAr: 'توهج ألماسي أرجواني وذهبي أسطوري لفيشات وأزرار الرهان',
      previewEmoji: '💎🐉',
      chipAuraClass:
        'ring-2 ring-fuchsia-300 shadow-[0_0_20px_rgba(232,121,249,0.95)]',
      selectedRingClass:
        'scale-115 ring-4 ring-fuchsia-200 shadow-[0_0_32px_rgba(240,171,252,1)]',
      badgeText: 'DIAMOND💎',
    },
    gradientClass: 'from-fuchsia-600 via-purple-800 to-slate-950',
    borderClass: 'border-fuchsia-300',
    textClass: 'text-fuchsia-300',
  },
];

/**
 * Calculates total Loyalty XP from rounds played, total Xcoins won, and total playtime:
 * - Each round played = +100 XP
 * - Each 50,000 Xcoins won = +1 XP (+20 XP per 1,000,000 Xcoins won)
 * - Each 10 seconds of playtime = +5 XP (+30 XP per minute of playtime)
 */
export function calculateLoyaltyXp(
  roundsPlayed: number,
  totalWon: number,
  playtimeSeconds: number = 0
): number {
  const roundsXp = Math.max(0, roundsPlayed) * 100;
  const wonXp = Math.floor(Math.max(0, totalWon) / 50000);
  const playtimeXp = Math.floor(Math.max(0, playtimeSeconds) / 10) * 5;
  return roundsXp + wonXp + playtimeXp;
}

/**
 * Determines the player's current VIP Tier and next VIP Tier progress.
 * A tier is unlocked if the player reaches requiredLoyaltyXp OR requiredTotalWon OR requiredPlaytimeMinutes OR requiredRounds.
 */
export function resolvePlayerVipTier(
  roundsPlayed: number,
  totalWon: number,
  playtimeSeconds: number = 0
): {
  currentTier: VipTierConfig;
  nextTier: VipTierConfig | null;
  loyaltyXp: number;
  playtimeMinutes: number;
  progressPercent: number;
  wonProgressPercent: number;
  playtimeProgressPercent: number;
  roundsProgressPercent: number;
  unlockedTiers: VipTierConfig[];
} {
  const loyaltyXp = calculateLoyaltyXp(roundsPlayed, totalWon, playtimeSeconds);
  const playtimeMinutes = Math.floor(Math.max(0, playtimeSeconds) / 60);

  const unlockedTiers = VIP_TIERS.filter(
    (t) =>
      loyaltyXp >= t.requiredLoyaltyXp ||
      totalWon >= t.requiredTotalWon ||
      playtimeMinutes >= t.requiredPlaytimeMinutes ||
      roundsPlayed >= t.requiredRounds
  );

  const currentTier =
    unlockedTiers[unlockedTiers.length - 1] || VIP_TIERS[0];
  const nextTierIndex = VIP_TIERS.findIndex((t) => t.id === currentTier.id) + 1;
  const nextTier =
    nextTierIndex < VIP_TIERS.length ? VIP_TIERS[nextTierIndex] : null;

  let progressPercent = 100;
  let wonProgressPercent = 100;
  let playtimeProgressPercent = 100;
  let roundsProgressPercent = 100;

  if (nextTier) {
    const xpPct = Math.min(
      100,
      Math.floor((loyaltyXp / Math.max(1, nextTier.requiredLoyaltyXp)) * 100)
    );
    wonProgressPercent = Math.min(
      100,
      Math.floor((totalWon / Math.max(1, nextTier.requiredTotalWon)) * 100)
    );
    playtimeProgressPercent = Math.min(
      100,
      Math.floor(
        (playtimeSeconds /
          Math.max(1, nextTier.requiredPlaytimeMinutes * 60)) *
          100
      )
    );
    roundsProgressPercent = Math.min(
      100,
      Math.floor((roundsPlayed / Math.max(1, nextTier.requiredRounds)) * 100)
    );

    progressPercent = Math.min(
      99,
      Math.max(
        xpPct,
        wonProgressPercent,
        playtimeProgressPercent,
        roundsProgressPercent
      )
    );
  }

  return {
    currentTier,
    nextTier,
    loyaltyXp,
    playtimeMinutes,
    progressPercent,
    wonProgressPercent,
    playtimeProgressPercent,
    roundsProgressPercent,
    unlockedTiers,
  };
}

// ============================================================================
// ACHIEVEMENTS & BADGES SYSTEM (نظام الإنجازات والأوسمة والجوائز)
// ============================================================================
export const GAME_ACHIEVEMENTS: AchievementConfig[] = [
  {
    id: 'ach_hit_5x',
    titleAr: 'صائد الخضروات (مضاعف ×5)',
    titleEn: 'Hit a 5x Multiplier',
    descriptionAr: 'حقق فوزاً على أي طبق بمضاعف ×5 أو أعلى في العجلة',
    badgeEmoji: '🥗',
    badgeTitleAr: 'صائد الـ ×5',
    metric: 'max_multiplier_hit',
    targetValue: 5,
    rewardCoins: 500000,
    rewardTickets: 3,
    accentGradient: 'from-emerald-500 to-teal-700',
  },
  {
    id: 'ach_win_10_rounds',
    titleAr: 'الفوز في 10 جولات',
    titleEn: 'Win 10 Rounds',
    descriptionAr: 'اربح في 10 جولات مختلفة على عجلة القط الجشع',
    badgeEmoji: '🏆',
    badgeTitleAr: 'بطل الـ 10 انتصارات',
    metric: 'rounds_won',
    targetValue: 10,
    rewardCoins: 2000000,
    rewardTickets: 8,
    accentGradient: 'from-amber-500 to-orange-600',
  },
  {
    id: 'ach_play_50_rounds',
    titleAr: 'لعب 50 جولة',
    titleEn: 'Play 50 Rounds',
    descriptionAr: 'شارك والعب 50 جولة كاملة في GREEDY CAT',
    badgeEmoji: '🎡',
    badgeTitleAr: 'محترف الـ 50 جولة',
    metric: 'rounds_played',
    targetValue: 50,
    rewardCoins: 5000000,
    rewardTickets: 15,
    accentGradient: 'from-sky-500 to-indigo-700',
  },
  {
    id: 'ach_hit_25x',
    titleAr: 'قناص اللحوم الكبرى (×25+)',
    titleEn: 'Hit a 25x+ Multiplier',
    descriptionAr: 'حقق فوزاً بمضاعف ×25 أو ×45 على أطباق اللحوم أو الفراخ',
    badgeEmoji: '🍗',
    badgeTitleAr: 'ملك المشويات ×45',
    metric: 'max_multiplier_hit',
    targetValue: 25,
    rewardCoins: 3500000,
    rewardTickets: 10,
    accentGradient: 'from-rose-500 to-red-700',
  },
  {
    id: 'ach_combo_master',
    titleAr: 'خبير البيتزا والسلطة الجماعية',
    titleEn: 'Combo Feast Winner',
    descriptionAr: 'اربح في 3 جولات تظهر فيها مكافأة البيتزا 🍕 أو السلطة 🥗',
    badgeEmoji: '🍕',
    badgeTitleAr: 'سيد الولائم',
    metric: 'combo_wins',
    targetValue: 3,
    rewardCoins: 4000000,
    rewardTickets: 12,
    accentGradient: 'from-orange-500 to-amber-700',
  },
  {
    id: 'ach_total_won_50m',
    titleAr: 'ثروة الـ 50 مليون Xcoins',
    titleEn: 'Accumulate 50M Xcoins Won',
    descriptionAr: 'اجمع إجمالي أرباح يصل إلى 50,000,000 Xcoins',
    badgeEmoji: '💰',
    badgeTitleAr: 'مليونير العجلة',
    metric: 'total_coins_won',
    targetValue: 50000000,
    rewardCoins: 7500000,
    rewardTickets: 20,
    accentGradient: 'from-yellow-500 to-amber-700',
  },
  {
    id: 'ach_golden_fish_jackpot',
    titleAr: 'أسطورة السمكة الذهبية (×100)',
    titleEn: 'Hit the 100x Golden Fish Jackpot',
    descriptionAr: 'اربح جاكبوت السمكة الذهبية الأسطورية بمضاعف ×100',
    badgeEmoji: '👑',
    badgeTitleAr: 'صائد الجاكبوت ×100',
    metric: 'jackpot_wins',
    targetValue: 1,
    rewardCoins: 25000000,
    rewardTickets: 50,
    accentGradient: 'from-fuchsia-500 via-amber-500 to-yellow-500',
  },
  {
    id: 'ach_reach_gold_vip',
    titleAr: 'الوصول إلى نادي الذهب VIP',
    titleEn: 'Reach Gold VIP Tier',
    descriptionAr: 'ارتقِ بمستوى الولاء الخاص بك إلى المستوى الذهبي (المستوى 3) أو أعلى',
    badgeEmoji: '🥇',
    badgeTitleAr: 'نخبة الـ VIP الذهبي',
    metric: 'vip_level_reached',
    targetValue: 3,
    rewardCoins: 10000000,
    rewardTickets: 25,
    accentGradient: 'from-amber-400 via-yellow-500 to-orange-700',
  },
  {
    id: 'ach_first_win',
    titleAr: 'الفوز الأول 🏆',
    titleEn: 'First Win',
    descriptionAr: 'حقق أول فوز لك في العجلة!',
    badgeEmoji: '🏅',
    badgeTitleAr: 'صاحب البداية القوية',
    metric: 'rounds_won',
    targetValue: 1,
    rewardCoins: 1000000,
    rewardTickets: 2,
    accentGradient: 'from-blue-400 to-indigo-600',
  },
  {
    id: 'ach_10_win_streak',
    titleAr: 'سلسلة الـ 10 انتصارات 🔥',
    titleEn: '10 Game Win Streak',
    descriptionAr: 'حقق 10 انتصارات متتالية دون انقطاع!',
    badgeEmoji: '🔥',
    badgeTitleAr: 'اللاعب الذي لا يقهر',
    metric: 'win_streak',
    targetValue: 10,
    rewardCoins: 15000000,
    rewardTickets: 30,
    accentGradient: 'from-orange-500 to-red-700',
  },
  {
    id: 'ach_master_bet_selection',
    titleAr: 'خبير اختيار المراهنات 🎯',
    titleEn: 'Master Bet Selection',
    descriptionAr: 'راهن على طبق بمضاعف ×10 أو أعلى 5 مرات متتالية!',
    badgeEmoji: '🎯',
    badgeTitleAr: 'قناص المضاعفات',
    metric: 'high_mult_streak',
    targetValue: 5,
    rewardCoins: 5000000,
    rewardTickets: 10,
    accentGradient: 'from-purple-500 to-pink-600',
  },
  {
    id: 'ach_billionaire_cat',
    titleAr: 'القط الملياردير 💰',
    titleEn: 'Billionaire Cat',
    descriptionAr: 'صل برصيدك الإجمالي إلى 1,000,000,000 عملة Xcoin!',
    badgeEmoji: '🏦',
    badgeTitleAr: 'إمبراطور الثروة',
    metric: 'total_coins_won',
    targetValue: 1000000000,
    rewardCoins: 100000000,
    rewardTickets: 100,
    accentGradient: 'from-yellow-400 via-amber-300 to-yellow-600',
  },
];

