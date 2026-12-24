export type FoodId =
  | 'tomato'
  | 'pepper'
  | 'carrot'
  | 'corn'
  | 'fish'
  | 'cow'
  | 'shrimp'
  | 'chick'
  | 'golden_fish';

export type OutcomeFoodId = FoodId | 'salad' | 'pizza';

export type FoodCategory = 'veg' | 'meat';

export interface FoodItem {
  id: FoodId;
  index: number;
  nameAr: string;
  nameEn: string;
  emoji: string;
  multiplier: number;
  category: FoodCategory;
  probability: number;
  accentColor: string;
  badgeGradient: string;
  angleDeg: number;
}

export type CatMood = 'idle' | 'spinning' | 'win' | 'bigwin' | 'loss' | 'fever';

export interface OnlineProfile {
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

export interface OnlineWallet {
  uid: string;
  playerId: string;
  balance: number;
  totalWon: number;
  totalLost: number;
  roundsPlayed: number;
  updatedAt: string;
}

export interface OnlineTransaction {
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

export interface OnlineGameRound {
  roundId: string;
  roundNumber: number;
  uid: string;
  playerId: string;
  winningItem: OutcomeFoodId;
  winningPlateIndex: number;
  multiplier: number;
  totalBet: number;
  totalWin: number;
  netProfit: number;
  bets: Record<string, number>;
  createdAt: string;
}

export interface OnlineCoinRequest {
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

export interface OnlineSupportMessage {
  messageId: string;
  ticketId: string;
  senderUid: string;
  senderName: string;
  senderRole: 'player' | 'admin';
  messageText: string;
  createdAt: string;
}

export interface OnlineSupportTicket {
  ticketId: string;
  uid: string;
  playerId: string;
  playerName: string;
  category: string;
  subject: string;
  details: string;
  attachmentUrl: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  messages: OnlineSupportMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface OnlineFriendRequest {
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

export interface OnlineChatMessage {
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

export interface OnlineNotification {
  notificationId: string;
  uid: string;
  title: string;
  body: string;
  type: 'wallet' | 'support' | 'friend' | 'system';
  isRead: boolean;
  createdAt: string;
}

export interface OnlineAdminLog {
  logId: string;
  adminUid: string;
  action: string;
  targetPlayerId: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface DailyChest {
  id: string;
  labelShort: string; // e.g. '20M', '50M', '100M', '200M', '500M'
  titleAr: string;
  tier: 'bronze' | 'silver' | 'gold';
  rewardCoins: number;
  rewardEnergy: number;
  requiredRounds: number;
  requiredTodayWin: number;
  claimedToday: boolean;
}

export interface PlayerSaveState {
  version: number;
  balance: number;
  roundNumber: number;
  energy: number;
  isFeverActive: boolean;
  totalWins: number;
  totalRoundsPlayed: number;
  biggestWin: number;
  history: OnlineGameRound[];
  claimedChestIds: string[];
  lastDailyDate: string;
  updatedAt: string;
}

export interface DriveSaveFileMetadata {
  id: string;
  name: string;
  modifiedTime: string;
  size?: string;
  description?: string;
}

export interface PaymentMethod {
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

export interface DailyStreakState {
  currentStreak: number;
  lastClaimDate: string;
  claimedToday: boolean;
  totalDaysClaimed: number;
  history: string[];
}

// ============================================================================
// VIP & LOYALTY SYSTEM + ACHIEVEMENTS TYPES
// ============================================================================
export type VipTierId = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

export type CatCosmeticId =
  | 'cat_classic'
  | 'cat_sailor'
  | 'cat_pharaoh'
  | 'cat_cyber'
  | 'cat_emperor';

export type PlatformCosmeticId =
  | 'platform_wood'
  | 'platform_silver'
  | 'platform_gold'
  | 'platform_platinum'
  | 'platform_diamond';

export type BettingFlairId =
  | 'flair_bronze'
  | 'flair_silver'
  | 'flair_gold'
  | 'flair_platinum'
  | 'flair_diamond';

export interface VipTierConfig {
  id: VipTierId;
  level: number;
  nameAr: string;
  nameEn: string;
  badgeIcon: string;
  requiredLoyaltyXp: number;
  requiredRounds: number;
  requiredTotalWon: number;
  requiredPlaytimeMinutes: number;
  maxBetPerRound: number;
  unlockedBetChip: number;
  winBonusPercent: number;
  rewardCoins: number;
  rewardTickets: number;
  dailyRebateCoins: number;
  catCosmetic: {
    id: CatCosmeticId;
    nameAr: string;
    descAr: string;
    previewEmoji: string;
  };
  platformCosmetic: {
    id: PlatformCosmeticId;
    nameAr: string;
    descAr: string;
    rimStroke: string;
    spokeOuterStroke: string;
    spokeInnerStroke: string;
    hubBgClass: string;
  };
  bettingFlair: {
    id: BettingFlairId;
    nameAr: string;
    descAr: string;
    previewEmoji: string;
    chipAuraClass: string;
    selectedRingClass: string;
    badgeText: string;
  };
  gradientClass: string;
  borderClass: string;
  textClass: string;
}

export type AchievementMetricType =
  | 'rounds_played'
  | 'rounds_won'
  | 'max_multiplier_hit'
  | 'total_coins_won'
  | 'jackpot_wins'
  | 'vip_level_reached'
  | 'win_streak'
  | 'high_mult_streak'
  | 'combo_wins';

export interface AchievementConfig {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  badgeEmoji: string;
  badgeTitleAr: string;
  metric: AchievementMetricType;
  targetValue: number;
  rewardCoins: number;
  rewardTickets: number;
  accentGradient: string;
}

export interface PlayerLoyaltyAndAchievementsState {
  claimedVipTierIds: VipTierId[];
  lastDailyVipRebateDate: string;
  equippedCatCosmetic: CatCosmeticId;
  equippedPlatformCosmetic: PlatformCosmeticId;
  equippedBettingFlair?: BettingFlairId;
  totalPlaytimeSeconds?: number;
  claimedAchievementIds: string[];
  equippedBadgeId: string | null;
  highestMultiplierHit: number;
  comboWinsCount: number;
  jackpotWinsCount: number;
  currentWinStreak: number;
  highMultBetsInARow: number;
  luckyTreatRounds: number;
  lastLandedFoodId: OutcomeFoodId | null;
  consecutiveFoodCount: number;
}


