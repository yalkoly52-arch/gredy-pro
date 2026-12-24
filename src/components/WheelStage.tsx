import React, { useState, useEffect, useRef } from 'react';
import {
  FOOD_ITEMS,
  ILLUSTRATED_AVATAR_GALLERY,
  VIP_TIERS,
} from '../constants/gameData';
import {
  BettingFlairId,
  CatCosmeticId,
  FoodCategory,
  FoodId,
  OutcomeFoodId,
  PlatformCosmeticId,
} from '../types/game';
import { FoodArt3D, WHEEL_BUBBLE_CROPS } from './FoodArt3D';
import { soundService } from '../services/soundService';

export type RoundPhase = 'betting' | 'spinning' | 'showtime';
export type CatRoundResult = 'win' | 'loss' | 'none';

interface WheelStageProps {
  activePlateIndex: number | null;
  winningPlateIndex: number | null;
  winningOutcome: OutcomeFoodId | null;
  selectedPlateIndex: number | null;
  bets: Record<FoodId, number>;
  saladBet: number;
  pizzaBet: number;
  roundPhase: RoundPhase;
  phaseSeconds: number;
  bulbTick: number;
  onPlateClick: (index: number) => void;
  onComboBet: (category: FoodCategory) => void;
  onOpenRules: () => void;
  onOpenProfile: () => void;
  onOpenLuckySpin?: () => void;
  avatarUrl: string;
  trendFoodId?: OutcomeFoodId;
  trendAmountLabel?: string;
  spinTargetIndex?: number | null;
  spinDurationMs?: number;
  lastRoundResult?: CatRoundResult;
  jackpotPlateIndex?: number | null;
  equippedCatCosmetic?: CatCosmeticId;
  equippedPlatformCosmetic?: PlatformCosmeticId;
  equippedBettingFlair?: BettingFlairId;
  jackpotPool?: number;
  top3RankAvatars?: string[];
  luckyTreatRounds?: number;
}

export function formatCompactBet(amount: number): string {
  if (amount >= 1000000) {
    return `${(amount / 1000000).toFixed(amount % 1000000 === 0 ? 0 : 1)}M`;
  }
  if (amount >= 1000) {
    return `${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}K`;
  }
  return String(amount);
}

// Mini Casino Poker Chip inside a Glass Bubble when a bet is placed (uses the real cropped poker chips!)
const BubbleBetChipBadge: React.FC<{ amount: number }> = ({ amount }) => {
  const is5M = amount >= 5000000;
  const is1M = amount >= 1000000 && amount < 5000000;
  const is500K = amount >= 500000 && amount < 1000000;
  const is200K = amount >= 200000 && amount < 500000;
  const is100K = amount >= 100000 && amount < 200000;
  const is50K = amount >= 50000 && amount < 100000;
  const is10K = amount >= 10000 && amount < 50000;
  const is1K = amount >= 1000 && amount < 10000;

  const chipImg = is5M
    ? '/assets/crops/chip_5m.png'
    : is1M
    ? '/assets/crops/chip_1m.png'
    : is500K
    ? '/assets/crops/chip_500k.png'
    : is200K
    ? '/assets/crops/chip_200k.png'
    : is100K
    ? '/assets/crops/chip_100k.png'
    : is50K
    ? '/assets/crops/chip_50k.png'
    : is10K
    ? '/assets/crops/chip_10k.png'
    : is1K
    ? '/assets/crops/chip_1k.png'
    : '/assets/crops/chip_100.png';

  return (
    <div
      dir="ltr"
      className="absolute right-0.5 top-1/2 -translate-y-1/2 z-30 w-6 h-6 rounded-full flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.85)] pointer-events-none"
    >
      <img
        src={chipImg}
        alt=""
        draggable={false}
        className="w-full h-full object-contain rounded-full"
      />
    </div>
  );
};

// White Gloved Cartoon Hand Pointer (Matches the exact pointer on the x45 Steak / x5 Carrot)
const CartoonPointerHand: React.FC = () => (
  <svg
    viewBox="0 0 48 48"
    className="w-8 h-8 drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)] animate-bounce pointer-events-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="gloveGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="70%" stopColor="#F1F5F9" />
        <stop offset="100%" stopColor="#CBD5E1" />
      </linearGradient>
    </defs>
    <path
      d="M17 6 C17 2.5 23 2.5 23 6 L23 18 L26.5 16 C29 15 31 17 31 19.5 L34 18.5 C36.5 18.5 38.5 21 37.5 24 L39.5 24 C42 25 42 28.5 40.5 31.5 L37.5 39 C35.5 43.5 30 45.5 24.5 45.5 L18.5 45.5 C13 45.5 9.5 41 8.5 35.5 L6.5 27 C5.5 23.5 8.5 21.5 12 23.5 L15 27 L15 6 Z"
      fill="url(#gloveGrad)"
      stroke="#334155"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M21 33 V39 M26 33 V39 M31 34 V39"
      stroke="#94A3B8"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const WheelStage: React.FC<WheelStageProps> = ({
  activePlateIndex,
  winningPlateIndex,
  winningOutcome,
  selectedPlateIndex,
  bets,
  saladBet,
  pizzaBet,
  roundPhase,
  phaseSeconds,
  bulbTick,
  onPlateClick,
  onComboBet,
  onOpenProfile,
  spinTargetIndex = null,
  spinDurationMs = 2500,
  lastRoundResult = 'none',
  jackpotPlateIndex = null,
  equippedCatCosmetic = 'cat_classic',
  equippedPlatformCosmetic = 'platform_wood',
  equippedBettingFlair = 'flair_bronze',
  jackpotPool = 21879478,
  top3RankAvatars = [
    ILLUSTRATED_AVATAR_GALLERY[0],
    ILLUSTRATED_AVATAR_GALLERY[1],
    ILLUSTRATED_AVATAR_GALLERY[2],
  ],
  luckyTreatRounds = 0,
}) => {
  void top3RankAvatars;
  const isSaladOutcome = winningOutcome === 'salad';
  const isPizzaOutcome = winningOutcome === 'pizza';

  const [isChefPlayful, setIsChefPlayful] = useState(false);
  const playfulTimerRef = useRef<number | null>(null);

  const handleChefInteract = () => {
    soundService.playCatMeow();
    setIsChefPlayful(true);
    if (playfulTimerRef.current) {
      window.clearTimeout(playfulTimerRef.current);
    }
    playfulTimerRef.current = window.setTimeout(() => {
      setIsChefPlayful(false);
    }, 950);
  };

  useEffect(() => {
    return () => {
      if (playfulTimerRef.current) {
        window.clearTimeout(playfulTimerRef.current);
      }
    };
  }, []);

  const isWinningState = roundPhase === 'showtime' && lastRoundResult === 'win';
  const isLosingState = roundPhase === 'showtime' && lastRoundResult === 'loss';

  // Resolve active platform cosmetic configuration from VIP_TIERS
  const activePlatformTier =
    VIP_TIERS.find((t) => t.platformCosmetic.id === equippedPlatformCosmetic) ||
    VIP_TIERS[0];
  const platformStyle = activePlatformTier.platformCosmetic;

  // Resolve active betting button visual flair from VIP_TIERS
  const activeFlairTier =
    VIP_TIERS.find((t) => t.bettingFlair.id === equippedBettingFlair) ||
    VIP_TIERS[0];
  const bettingFlairStyle = activeFlairTier.bettingFlair;

  // Exact millimeter proportions matching the original Greedy Pro screenshot (288x288 wheel stage)
  const wheelSize = 288;
  const wheelCenter = wheelSize / 2; // 144
  const wheelRadius = 100;

  return (
    <div className={`relative w-full flex-1 flex flex-col items-center justify-between pt-0.5 pb-0.5 select-none transition-colors duration-1000 overflow-hidden ${
      (luckyTreatRounds || 0) > 0 
        ? 'bg-gradient-to-b from-[#1a1103] via-[#3d2a08] to-[#1a1103]' 
        : 'bg-gradient-to-b from-[#0C0524] via-[#1B0E4A] to-[#2C1872]'
    }`}>
      {/* Golden Aura for Lucky Treat */}
      {(luckyTreatRounds || 0) > 0 && (
        <div className="absolute inset-0 bg-radial from-amber-500/20 via-transparent to-transparent opacity-60 animate-pulse-slow" />
      )}
      {/* ====================================================================
          NIGHT CITY SKYLINE & COSMIC FIREWORKS BACKGROUND
         ==================================================================== */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-4 left-7 w-1.5 h-1.5 rounded-full bg-white/85 animate-ping" />
        <div className="absolute top-10 right-14 w-1.5 h-1.5 rounded-full bg-amber-200/85 animate-pulse" />
        <div className="absolute top-24 left-1/4 w-1 h-1 rounded-full bg-sky-200/75" />
        <div className="absolute top-16 right-1/3 w-1.5 h-1.5 rounded-full bg-pink-200/75" />

        {/* Fireworks Burst Left of Jackpot */}
        <svg
          viewBox="0 0 80 80"
          className="absolute top-0.5 left-2 w-16 h-16 opacity-80"
        >
          <g stroke="#F9A8D4" strokeWidth="1.6" strokeLinecap="round">
            <line x1="40" y1="40" x2="40" y2="8" />
            <line x1="40" y1="40" x2="40" y2="72" />
            <line x1="40" y1="40" x2="8" y2="40" />
            <line x1="40" y1="40" x2="72" y2="40" />
            <line x1="40" y1="40" x2="16" y2="16" />
            <line x1="40" y1="40" x2="64" y2="64" />
            <line x1="40" y1="40" x2="64" y2="16" />
            <line x1="40" y1="40" x2="16" y2="64" />
          </g>
        </svg>

        {/* Bottom Neon City Skyline Silhouette */}
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#120836] via-[#24135E]/65 to-transparent" />
        <svg
          viewBox="0 0 400 90"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-full h-22 opacity-40"
        >
          <path
            d="M0 90 V45 H22 V28 H45 V55 H65 V18 H95 V50 H120 V33 H148 V60 H255 V30 H285 V52 H310 V16 H342 V48 H370 V32 H400 V90 Z"
            fill="#08031A"
          />
        </svg>
      </div>

      {/* ====================================================================
          1. TOP 3D JACKPOT BANNER (20,710,912) + TOP-RIGHT CROPPED RANK PILL
         ==================================================================== */}
      <div
        dir="ltr"
        className="relative z-30 w-full px-2 pt-0.5 flex items-center justify-center shrink-0"
      >
        {/* Center JACKPOT Metallic Gold & Purple Capsule with 3D Gold Coin Stacks */}
        <div className="relative flex flex-col items-center">
          <div
            className="font-display font-black text-[19px] tracking-wider uppercase leading-none select-none z-20"
            style={{
              background:
                'linear-gradient(180deg, #FFFFFF 0%, #FEF08A 35%, #F59E0B 75%, #92400E 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter:
                'drop-shadow(0 2px 0px #78350F) drop-shadow(0 3px 5px rgba(0,0,0,0.85))',
            }}
          >
            JACKPOT
          </div>

          <div className="relative -mt-1 flex items-center">
            {/* Left Pile of 3D Gold Coins */}
            <div className="-mr-2.5 z-10 flex items-end">
              <svg viewBox="0 0 52 36" className="w-10 h-6.5 drop-shadow-md">
                <ellipse cx="16" cy="29" rx="12" ry="5" fill="#B45309" stroke="#78350F" strokeWidth="1.2" />
                <ellipse cx="16" cy="25" rx="12" ry="5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
                <ellipse cx="16" cy="21" rx="12" ry="5" fill="#FDE047" stroke="#92400E" strokeWidth="1.2" />
                <ellipse cx="33" cy="30" rx="13" ry="5.5" fill="#B45309" stroke="#78350F" strokeWidth="1.2" />
                <ellipse cx="33" cy="25" rx="13" ry="5.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
                <ellipse cx="33" cy="20" rx="13" ry="5.5" fill="#FDE047" stroke="#92400E" strokeWidth="1.2" />
                <ellipse cx="25" cy="15" rx="12" ry="5" fill="#FEF08A" stroke="#B45309" strokeWidth="1.2" />
              </svg>
            </div>

            {/* Purple-Gold Jackpot Number Frame */}
            <div className="relative z-20 px-3.5 py-0.5 rounded-full bg-gradient-to-b from-[#581C87] via-[#3B0764] to-[#2E1065] border-[2px] border-[#FBBF24] shadow-[0_0_14px_rgba(251,191,36,0.6),inset_0_2px_4px_rgba(255,255,255,0.35)] min-w-[162px] text-center">
              <span
                className="font-num font-black text-[17px] tracking-wider tabular-nums"
                style={{
                  background:
                    'linear-gradient(180deg, #FFFFFF 0%, #FEF08A 45%, #F59E0B 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.85))',
                }}
              >
                {jackpotPool.toLocaleString()}
              </span>
            </div>

            {/* Right Pile of 3D Gold Coins */}
            <div className="-ml-2.5 z-10 flex items-end">
              <svg viewBox="0 0 52 36" className="w-10 h-6.5 drop-shadow-md">
                <ellipse cx="36" cy="29" rx="12" ry="5" fill="#B45309" stroke="#78350F" strokeWidth="1.2" />
                <ellipse cx="36" cy="25" rx="12" ry="5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
                <ellipse cx="36" cy="21" rx="12" ry="5" fill="#FDE047" stroke="#92400E" strokeWidth="1.2" />
                <ellipse cx="19" cy="30" rx="13" ry="5.5" fill="#B45309" stroke="#78350F" strokeWidth="1.2" />
                <ellipse cx="19" cy="25" rx="13" ry="5.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
                <ellipse cx="19" cy="20" rx="13" ry="5.5" fill="#FDE047" stroke="#92400E" strokeWidth="1.2" />
                <ellipse cx="27" cy="15" rx="12" ry="5" fill="#FEF08A" stroke="#B45309" strokeWidth="1.2" />
              </svg>
            </div>
          </div>
        </div>

        {/* Top-Right Cropped RANK Badge from Screenshot */}
        <button
          type="button"
          onClick={onOpenProfile}
          title="ترتيب الملوك RANK"
          className="absolute right-1.5 top-1 z-30 rounded-xl overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.65)] hover:scale-105 active:scale-95 transition"
        >
          <img
            src="/assets/crops/rank_badge.png"
            alt="RANK"
            draggable={false}
            className="h-7.5 w-auto object-contain select-none"
          />
        </button>
      </div>

      {/* Lucky Treat Banner */}
      {(luckyTreatRounds || 0) > 0 && (
        <div className="absolute top-[52px] z-40 animate-bounce-slow">
          <div className="px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-400 border-2 border-amber-600 shadow-[0_0_15px_rgba(251,191,36,0.8)] flex items-center gap-2">
            <span className="text-sm font-black text-amber-900 drop-shadow-sm uppercase tracking-tighter">
              Lucky Treat Active!
            </span>
            <div className="w-6 h-6 rounded-full bg-white/40 flex items-center justify-center font-num font-black text-xs text-amber-900">
              {luckyTreatRounds}
            </div>
            <span className="text-xs font-bold text-amber-800">الأرباح x2! 🍭</span>
          </div>
        </div>
      )}

      {/* ====================================================================
          2. FULL-SIZE NEON ARCH FRAME & 8 CLEAN CROPPED GLASS BUBBLES
         ==================================================================== */}
      <div className="relative w-full flex-1 flex items-center justify-center px-1.5 py-0.5">
        {/* Glowing VIP Platform Arch Border around the Stage */}
        <div
          className="relative w-full max-w-[388px] h-full min-h-[312px] max-h-[372px] rounded-[30px] border-[2.5px] flex items-center justify-center overflow-visible transition-colors duration-300"
          style={{
            borderColor: platformStyle.rimStroke,
            boxShadow: `0 0 20px ${platformStyle.rimStroke}88, inset 0 0 16px ${platformStyle.rimStroke}55`,
          }}
        >
          {/* Left & Right Glowing Marquee Bulbs on the Platform Frame */}
          {[0, 1, 2, 3, 4].map((i) => (
            <React.Fragment key={i}>
              <span
                className="absolute -left-[5px] w-2 h-2 rounded-full transition-all duration-300"
                style={{
                  top: `${14 + i * 18}%`,
                  backgroundColor:
                    (bulbTick + i) % 2 === 0
                      ? '#FEF08A'
                      : platformStyle.rimStroke,
                  boxShadow:
                    (bulbTick + i) % 2 === 0
                      ? '0 0 10px #FDE047'
                      : `0 0 6px ${platformStyle.rimStroke}`,
                }}
              />
              <span
                className="absolute -right-[5px] w-2 h-2 rounded-full transition-all duration-300"
                style={{
                  top: `${14 + i * 18}%`,
                  backgroundColor:
                    (bulbTick + i) % 2 === 1
                      ? '#FEF08A'
                      : platformStyle.rimStroke,
                  boxShadow:
                    (bulbTick + i) % 2 === 1
                      ? '0 0 10px #FDE047'
                      : `0 0 6px ${platformStyle.rimStroke}`,
                }}
              />
            </React.Fragment>
          ))}

          {/* Proportional Wheel Container (288x288) */}
          <div className="relative w-[288px] h-[288px] flex items-center justify-center">
            {/* Stationary Neon Pedestal Base (at 6:00) */}
            <svg
              viewBox="0 0 288 288"
              className="absolute inset-0 w-full h-full pointer-events-none z-0"
            >
              <defs>
                <linearGradient id="neonPedestalFull" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#818CF8" stopOpacity="0.88" />
                  <stop offset="60%" stopColor="#6366F1" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#4338CA" stopOpacity="0.92" />
                </linearGradient>
              </defs>
              <polygon
                points="118,162 170,162 196,288 92,288"
                fill="url(#neonPedestalFull)"
                stroke={platformStyle.rimStroke}
                strokeWidth="2.5"
              />
              <line
                x1="134"
                y1="180"
                x2="110"
                y2="298"
                stroke="#E0E7FF"
                strokeWidth="1.5"
                opacity="0.65"
              />
              <line
                x1="170"
                y1="180"
                x2="194"
                y2="298"
                stroke="#E0E7FF"
                strokeWidth="1.5"
                opacity="0.65"
              />
            </svg>

            {/* Rotating Spokes + 8 Clean Cropped Glass Bubble Circles */}
            <div
              key={
                roundPhase === 'spinning' && spinTargetIndex !== null
                  ? `spin-target-${spinTargetIndex}`
                  : 'wheel-idle'
              }
              className={`absolute inset-0 ${
                roundPhase === 'spinning' && spinTargetIndex !== null
                  ? 'animate-wheel-spin-to-target'
                  : ''
              }`}
              style={
                roundPhase === 'spinning' && spinTargetIndex !== null
                  ? ({
                      '--wheel-target-deg': `${
                        1440 + ((8 - spinTargetIndex) % 8) * 45
                      }deg`,
                      '--wheel-spin-duration': `${spinDurationMs}ms`,
                    } as React.CSSProperties)
                  : undefined
              }
            >
              {/* Glowing VIP Platform Spokes */}
              <svg
                viewBox="0 0 288 288"
                className="absolute inset-0 w-full h-full pointer-events-none z-0"
              >
                {FOOD_ITEMS.map((item) => {
                  const rad = ((item.angleDeg - 90) * Math.PI) / 180;
                  const x2 = wheelCenter + Math.cos(rad) * wheelRadius;
                  const y2 = wheelCenter + Math.sin(rad) * wheelRadius;
                  return (
                    <g key={`spoke-${item.id}`}>
                      <line
                        x1={wheelCenter}
                        y1={wheelCenter}
                        x2={x2}
                        y2={y2}
                        stroke={platformStyle.spokeOuterStroke}
                        strokeWidth="8.5"
                        strokeLinecap="round"
                        opacity="0.7"
                      />
                      <line
                        x1={wheelCenter}
                        y1={wheelCenter}
                        x2={x2}
                        y2={y2}
                        stroke={platformStyle.spokeInnerStroke}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* 8 Clean Cropped Circular Dishes (68px x 68px) */}
              {FOOD_ITEMS.map((item, idx) => {
                const rad = ((item.angleDeg - 90) * Math.PI) / 180;
                const x = wheelCenter + Math.cos(rad) * wheelRadius;
                const y = wheelCenter + Math.sin(rad) * wheelRadius;

                const isJackpotPlate = jackpotPlateIndex === idx;
                let effectiveMultiplier = isJackpotPlate
                  ? 100
                  : item.multiplier;
                
                // Double multiplier display during Lucky Treat
                if ((luckyTreatRounds || 0) > 0) {
                  effectiveMultiplier *= 2;
                }

                const isSelected = selectedPlateIndex === idx;
                const isSpinActive = activePlateIndex === idx;
                const isWinner =
                  winningPlateIndex === idx ||
                  (isSaladOutcome && item.category === 'veg') ||
                  (isPizzaOutcome && item.category === 'meat');
                const betAmount = isJackpotPlate
                  ? bets.golden_fish || bets[item.id] || 0
                  : bets[item.id] || 0;

                const isGoldenHighlight =
                  isSelected || isSpinActive || isWinner;

                const croppedBubbleSrc =
                  WHEEL_BUBBLE_CROPS[item.id] || '/assets/crops/bubble_tomato.png';

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={roundPhase !== 'betting'}
                    onClick={() => onPlateClick(idx)}
                    style={{ left: `${x}px`, top: `${y}px` }}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 w-[60px] h-[60px] rounded-full flex items-center justify-center transition-transform duration-150 select-none z-20 ${
                      isWinner
                        ? 'scale-115 ring-3 ring-yellow-300 shadow-[0_0_24px_rgba(250,204,21,0.98)] z-30'
                        : isSpinActive
                        ? 'scale-110 ring-3 ring-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.95)] z-30'
                        : isSelected
                        ? 'scale-105 ring-2 ring-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.85)]'
                        : 'hover:scale-105 active:scale-95'
                    }`}
                  >
                    {/* Counter-rotation wrapper during spin */}
                    <div
                      className={`relative w-full h-full rounded-full overflow-hidden flex items-center justify-center shadow-[0_5px_12px_rgba(0,0,0,0.6)] ${
                        roundPhase === 'spinning' && spinTargetIndex !== null
                          ? 'animate-wheel-counter-spin-to-target'
                          : ''
                      }`}
                    >
                      {/* Exact Clean Cropped Glass Bubble Circle */}
                      <img
                        src={croppedBubbleSrc}
                        alt={item.nameAr}
                        draggable={false}
                        className="w-full h-full object-cover rounded-full select-none pointer-events-none"
                      />

                      {/* Warm Golden-Orange Base Highlight when Selected/Active (Matches Carrot x5 in Screenshot 2!) */}
                      {isGoldenHighlight && !isJackpotPlate && (
                        <div
                          dir="ltr"
                          className="absolute inset-x-0 bottom-0 h-[21px] bg-gradient-to-b from-[#FDE047] via-[#F59E0B] to-[#D97706] border-t border-yellow-200 flex items-center justify-center font-num font-black text-[11.5px] text-[#451A03] leading-none shadow-inner pointer-events-none"
                        >
                          x{effectiveMultiplier}
                        </div>
                      )}

                      {/* Special Golden Fish Jackpot Overlay when Jackpot spawns on this plate */}
                      {isJackpotPlate && (
                        <div className="absolute inset-0 rounded-full overflow-hidden">
                          {/* Pulsing Outer Glow Aura */}
                          <div className="absolute inset-0 rounded-full bg-amber-400/40 shadow-[0_0_40px_rgba(251,191,36,1)] animate-pulse" />
                          
                          {/* Rotating Light Rays */}
                          <div className="absolute inset-0 flex items-center justify-center opacity-60 animate-spin-slow">
                            <div className="w-[180%] h-[35%] bg-gradient-to-r from-transparent via-white/40 to-transparent rotate-45" />
                            <div className="w-[180%] h-[35%] bg-gradient-to-r from-transparent via-white/40 to-transparent -rotate-45" />
                          </div>

                          <div className="absolute inset-0 rounded-full bg-radial from-amber-300/60 via-amber-600/50 to-slate-950/95 border-2 border-yellow-300 flex flex-col items-center justify-between overflow-hidden">
                            <div className="mt-0.5 flex items-center justify-center">
                              <FoodArt3D
                                foodId="golden_fish"
                                className="w-10 h-10 drop-shadow-[0_0_15px_rgba(251,191,36,1)] animate-bounce-slow"
                              />
                            </div>
                            <div
                                dir="ltr"
                                className="w-full h-[18px] bg-gradient-to-b from-[#FFF59D] via-[#FBBF24] to-[#B45309] text-[#451A03] border-t border-yellow-200 flex items-center justify-center font-num font-black text-[10px] leading-none shadow-[0_-2px_6px_rgba(0,0,0,0.4)]"
                              >
                                x{effectiveMultiplier}
                              </div>
                          </div>
                          
                          {/* Sparkling Particles */}
                          <div className="absolute inset-0 pointer-events-none">
                            <div className="absolute top-2 left-3 w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                            <div className="absolute bottom-4 right-2 w-2 h-2 bg-yellow-100 rounded-full animate-pulse" />
                          </div>
                        </div>
                      )}

                      {/* Live Bet Chip Badge when Player Bets on this Dish */}
                      {betAmount > 0 && (
                        <BubbleBetChipBadge amount={betAmount} />
                      )}
                    </div>

                    {/* Cartoon White Gloved Hand Pointer on Selected Plate */}
                    {isSelected && roundPhase === 'betting' && (
                      <div className="absolute -bottom-2.5 -right-2.5 z-40 pointer-events-none">
                        <CartoonPointerHand />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* ==============================================================
                3. CENTER HUB: EXACT CROPPED "Greedy Pro" CHEF (108x115)
               ============================================================== */}
            <div
              onClick={handleChefInteract}
              title="اضغط على الشيف Greedy Pro!"
              className={`relative z-30 w-[100px] h-[106px] flex items-center justify-center cursor-pointer select-none transition-all duration-300 ${
                isChefPlayful
                  ? 'animate-cat-playful'
                  : isWinningState
                  ? 'animate-cat-win'
                  : isLosingState
                  ? 'animate-cat-loss'
                  : 'animate-cat-idle'
              }`}
            >
              {/* Exact Cropped Chef Hub Image from Screenshot */}
              <img
                src="/assets/crops/chef_hub.png"
                alt="Greedy Pro Chef"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)] select-none pointer-events-none"
              />

              {/* Exclusive VIP Crown / Accessory Badge above Chef Hat when unlocked */}
              {equippedCatCosmetic !== 'cat_classic' && (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-40 px-1.5 py-0.2 rounded-full bg-slate-950/90 border border-amber-300 text-[9px] shadow pointer-events-none">
                  {equippedCatCosmetic === 'cat_sailor'
                    ? '⚓'
                    : equippedCatCosmetic === 'cat_pharaoh'
                    ? '👑'
                    : equippedCatCosmetic === 'cat_cyber'
                    ? '🕶️'
                    : '💎'}
                </div>
              )}

              {/* Live Phase Label & Countdown Overlay over the Chef Hub's Ribbon & Timer Box */}
              <div className="absolute bottom-[20px] left-1/2 -translate-x-1/2 w-[64px] py-[1px] rounded-sm bg-gradient-to-r from-[#D97706] via-[#FDE047] to-[#D97706] text-[#1E1108] font-black text-[7.5px] text-center leading-tight shadow-sm pointer-events-none">
                {roundPhase === 'betting'
                  ? 'حدد الوقت'
                  : roundPhase === 'spinning'
                  ? 'يدور الآن'
                  : 'النتيجة'}
              </div>

              <div
                dir="ltr"
                className="absolute bottom-[5px] left-1/2 -translate-x-1/2 w-[50px] py-[1px] rounded-b-full bg-gradient-to-b from-[#3B82F6] to-[#2563EB] text-white font-num font-black text-[12px] text-center leading-none drop-shadow tabular-nums pointer-events-none"
              >
                {phaseSeconds}s
              </div>
            </div>
          </div>

          {/* ================================================================
              4. BOTTOM-LEFT (سلطة) & BOTTOM-RIGHT (بيتزا) CROPPED CIRCLES
             ================================================================ */}
          {/* Bottom-Left: سلطة */}
          <button
            type="button"
            disabled={roundPhase !== 'betting'}
            onClick={() => onComboBet('veg')}
            className={`absolute left-2 bottom-1.5 z-30 flex flex-col items-center group transition-transform ${
              isSaladOutcome
                ? 'scale-110 ring-2 ring-emerald-300 rounded-2xl'
                : 'hover:scale-105 active:scale-95'
            } ${bettingFlairStyle.chipAuraClass}`}
          >
            <div className="relative w-[54px] h-[58px] flex items-center justify-center">
              <img
                src="/assets/crops/combo_salad.png"
                alt="سلطة"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.65)] select-none pointer-events-none"
              />
              {saladBet > 0 && <BubbleBetChipBadge amount={saladBet} />}
            </div>
          </button>

          {/* Bottom-Right: بيتزا */}
          <button
            type="button"
            disabled={roundPhase !== 'betting'}
            onClick={() => onComboBet('meat')}
            className={`absolute right-2 bottom-1.5 z-30 flex flex-col items-center group transition-transform ${
              isPizzaOutcome
                ? 'scale-110 ring-2 ring-amber-300 rounded-2xl'
                : 'hover:scale-105 active:scale-95'
            } ${bettingFlairStyle.chipAuraClass}`}
          >
            <div className="relative w-[54px] h-[58px] flex items-center justify-center">
              <img
                src="/assets/crops/combo_pizza.png"
                alt="بيتزا"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.65)] select-none pointer-events-none"
              />
              {pizzaBet > 0 && <BubbleBetChipBadge amount={pizzaBet} />}
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
