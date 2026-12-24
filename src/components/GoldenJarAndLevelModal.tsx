import React, { useState } from 'react';
import {
  ChevronRight,
  FileText,
  Check,
  UserPlus,
  LogIn,
  HelpCircle,
} from 'lucide-react';
import { GoldStarCoinIcon } from './LuckyWheelModal';
import { ILLUSTRATED_AVATAR_GALLERY } from '../constants/gameData';
import { PlayerAvatar } from './PlayerAvatar';
import { soundService } from '../services/soundService';

export const GOLDEN_JAR_TARGET_COINS = 400000; // 400K target to withdraw
export const GOLDEN_JAR_BET_STEP = 500000; // Every 500K bet
export const GOLDEN_JAR_REWARD_PER_STEP = 10000; // Adds 10K to the jar

// ============================================================================
// DISTINCTIVE ACCOUNT LEVEL SYSTEM (المستوى — Screenshots 3 & 4)
// Steeply increasing EXP curve per level so each new level requires much more
// betting volume than the previous level!
// ============================================================================
export interface AccountLevelTierShape {
  minLevel: number;
  maxLevel: number;
  titleAr: string;
  shapeNameAr: string;
  rewardCoins: number;
  primaryColor: string;
  secondaryColor: string;
  borderColor: string;
}

export const ACCOUNT_LEVEL_SHAPES: AccountLevelTierShape[] = [
  {
    minLevel: 1,
    maxLevel: 2,
    titleAr: 'درع المبتدئ البرونزي (Lv.2)',
    shapeNameAr: 'درع سداسي برونزي',
    rewardCoins: 1000,
    primaryColor: '#D97706',
    secondaryColor: '#78350F',
    borderColor: '#FDE68A',
  },
  {
    minLevel: 3,
    maxLevel: 4,
    titleAr: 'وسام الفارس الفضي (Lv.4)',
    shapeNameAr: 'درع مجنح فضي',
    rewardCoins: 5000,
    primaryColor: '#64748B',
    secondaryColor: '#1E293B',
    borderColor: '#E2E8F0',
  },
  {
    minLevel: 5,
    maxLevel: 9,
    titleAr: 'درع النخبة الذهبي (Lv.6)',
    shapeNameAr: 'درع خماسي نيون أزرق وذهبي',
    rewardCoins: 10000,
    primaryColor: '#2563EB',
    secondaryColor: '#1E1B4B',
    borderColor: '#FBBF24',
  },
  {
    minLevel: 10,
    maxLevel: 14,
    titleAr: 'درع الزمرد الملكي (Lv.12)',
    shapeNameAr: 'درع الكريستال الأخضر',
    rewardCoins: 150000,
    primaryColor: '#10B981',
    secondaryColor: '#064E3B',
    borderColor: '#A7F3D0',
  },
  {
    minLevel: 15,
    maxLevel: 17,
    titleAr: 'وسام البطولة المميز (Lv.15)',
    shapeNameAr: 'درع الزمرد + بطاقة الحساب',
    rewardCoins: 250000,
    primaryColor: '#059669',
    secondaryColor: '#064E3B',
    borderColor: '#6EE7B7',
  },
  {
    minLevel: 18,
    maxLevel: 23,
    titleAr: 'تاج السلطان الذهبي (Lv.18)',
    shapeNameAr: 'درع التاج الذهبي المشع',
    rewardCoins: 400000,
    primaryColor: '#F59E0B',
    secondaryColor: '#78350F',
    borderColor: '#FEF08A',
  },
  {
    minLevel: 24,
    maxLevel: 29,
    titleAr: 'درع الزمرد الفضي (Lv.24)',
    shapeNameAr: 'درع الجوهرة الخضراء (Lv.24)',
    rewardCoins: 1200000,
    primaryColor: '#15803D',
    secondaryColor: '#14532D',
    borderColor: '#E2E8F0',
  },
  {
    minLevel: 30,
    maxLevel: 39,
    titleAr: 'وسام الفرسان الملكي (Lv.30)',
    shapeNameAr: 'درع الفارس الذهبي + شعار 7 أيام',
    rewardCoins: 1500000,
    primaryColor: '#9333EA',
    secondaryColor: '#3B0764',
    borderColor: '#F0ABFC',
  },
  {
    minLevel: 40,
    maxLevel: 999,
    titleAr: 'أسطورة السيف والدرع (Lv.40 - Lv.120)',
    shapeNameAr: 'علامة المستوى الخاصة (Lv.100 / Lv.110 / Lv.120)',
    rewardCoins: 5000000,
    primaryColor: '#DC2626',
    secondaryColor: '#450A0A',
    borderColor: '#FDE047',
  },
];

// Progressive EXP required to go from Level L to Level L+1
// Every level requires significantly more betting volume than the previous level!
export function getExpRequiredForLevelStep(level: number): number {
  const safeLvl = Math.max(1, level);
  // Steep curve: higher multiplier and power to make it very demanding
  return Math.round(5000 * Math.pow(safeLvl, 1.85) + safeLvl * 15000);
}

export function computeAccountLevelState(
  roundsPlayed: number,
  totalWon: number,
  totalBetVolume: number = 0
) {
  // Base starter EXP + EXP from betting volume + rounds + winnings
  const betExp = Math.floor(totalBetVolume / 500);
  const wonExp = Math.floor(totalWon / 1500);
  const rawXp = 14500 + roundsPlayed * 450 + betExp + wonExp;

  let level = 1;
  let cumulativeRequired = 0;
  while (level < 120) {
    const stepNeeded = getExpRequiredForLevelStep(level);
    if (rawXp < cumulativeRequired + stepNeeded) {
      break;
    }
    cumulativeRequired += stepNeeded;
    level += 1;
  }

  const currentStepNeeded = getExpRequiredForLevelStep(level);
  const nextLevelTotalExp = cumulativeRequired + currentStepNeeded;
  const expInCurrentLevel = Math.max(0, rawXp - cumulativeRequired);
  const remainingExpToNext = Math.max(0, nextLevelTotalExp - rawXp);
  const progressPercent = Math.min(
    99,
    Math.max(4, Math.floor((expInCurrentLevel / currentStepNeeded) * 100))
  );

  const shapeTier =
    ACCOUNT_LEVEL_SHAPES.find(
      (s) => level >= s.minLevel && level <= s.maxLevel
    ) || ACCOUNT_LEVEL_SHAPES[2];

  return {
    level,
    rawXp,
    nextLevelTotalExp,
    remainingExpToNext,
    currentStepNeeded,
    progressPercent,
    shapeTier,
  };
}

// Distinctive 3D SVG Shield/Emblem Shape for each Account Level Tier
export const AccountLevelShieldBadge: React.FC<{
  level: number;
  sizeClass?: string;
  onClick?: () => void;
}> = ({ level, sizeClass = 'w-9 h-9', onClick }) => {
  const tier =
    ACCOUNT_LEVEL_SHAPES.find(
      (s) => level >= s.minLevel && level <= s.maxLevel
    ) || ACCOUNT_LEVEL_SHAPES[2];

  return (
    <button
      type="button"
      onClick={onClick}
      title={`مستوى الحساب Lv.${level} — ${tier.titleAr}`}
      className={`relative inline-flex items-center justify-center select-none transition-transform hover:scale-105 active:scale-95 ${sizeClass}`}
    >
      <svg
        viewBox="0 0 56 56"
        className="w-full h-full drop-shadow-[0_3px_6px_rgba(0,0,0,0.75)]"
      >
        <defs>
          <linearGradient id={`lvlGrad-${level}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tier.primaryColor} />
            <stop offset="100%" stopColor={tier.secondaryColor} />
          </linearGradient>
        </defs>

        {level <= 2 ? (
          <polygon
            points="28,4 48,15 48,39 28,52 8,39 8,15"
            fill={`url(#lvlGrad-${level})`}
            stroke={tier.borderColor}
            strokeWidth="3"
          />
        ) : level <= 4 ? (
          <g>
            <path
              d="M4 18 L16 14 L14 34 L6 28 Z M52 18 L40 14 L42 34 L50 28 Z"
              fill="#CBD5E1"
              stroke="#475569"
              strokeWidth="1.5"
            />
            <polygon
              points="28,5 44,14 40,39 28,51 16,39 12,14"
              fill={`url(#lvlGrad-${level})`}
              stroke={tier.borderColor}
              strokeWidth="3"
            />
          </g>
        ) : level <= 9 ? (
          <g>
            <polygon
              points="10,8 46,8 50,24 28,50 6,24"
              fill="#FBBF24"
              stroke="#78350F"
              strokeWidth="2"
            />
            <polygon
              points="14,11 42,11 45,24 28,45 11,24"
              fill={`url(#lvlGrad-${level})`}
              stroke="#93C5FD"
              strokeWidth="2"
            />
          </g>
        ) : level <= 29 ? (
          <g>
            <path
              d="M10 10 L28 4 L46 10 L44 34 L28 52 L12 34 Z"
              fill="#E2E8F0"
              stroke="#475569"
              strokeWidth="2"
            />
            <path
              d="M14 13 L28 8 L42 13 L40 33 L28 47 L16 33 Z"
              fill="url(#lvlGrad-24)"
              stroke="#86EFAC"
              strokeWidth="2"
            />
            <polygon points="28,15 36,27 28,39 20,27" fill="#4ADE80" />
          </g>
        ) : (
          <g>
            <polygon
              points="28,2 53,20 44,51 12,51 3,20"
              fill={`url(#lvlGrad-${level})`}
              stroke={tier.borderColor}
              strokeWidth="3"
            />
            <polygon
              points="28,7 46,21 39,45 17,45 10,21"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="1.5"
            />
          </g>
        )}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-num font-black text-white text-[13px] drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]">
        {level}
      </span>
    </button>
  );
};

// ============================================================================
// GOLDEN COIN JAR MODAL (البرطمان الذهبي)
// ============================================================================
interface GoldenJarModalProps {
  isOpen: boolean;
  onClose: () => void;
  jarCoins: number;
  playerId: string;
  onClaimJarCoins: () => void;
}

export const GoldenJarModal: React.FC<GoldenJarModalProps> = ({
  isOpen,
  onClose,
  jarCoins,
  playerId,
  onClaimJarCoins,
}) => {
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'info';
    text: string;
  } | null>(null);

  if (!isOpen) return null;

  const isReadyToWithdraw = jarCoins >= GOLDEN_JAR_TARGET_COINS;
  const fillPercentage = Math.min(
    100,
    Math.max(8, Math.round((jarCoins / GOLDEN_JAR_TARGET_COINS) * 100))
  );
  const remainingToTarget = Math.max(0, GOLDEN_JAR_TARGET_COINS - jarCoins);

  const handleStoreWithdrawClick = () => {
    if (isReadyToWithdraw) {
      const fullJarBalance = jarCoins;
      soundService.playChestOpen();
      onClaimJarCoins();
      setFeedbackBanner({
        type: 'success',
        text: `🎉 مبروك! تم سحب كامل رصيد البرطمان (${fullJarBalance.toLocaleString()} عملة ذهبية) وتحويله لحسابك وتفريغ الصندوق بالكامل!`,
      });
    } else {
      soundService.playButtonClick();
      setFeedbackBanner({
        type: 'info',
        text: `🏺 رصيد البرطمان حالياً ${jarCoins.toLocaleString()} من 400,000 عملة (يتبقى ${remainingToTarget.toLocaleString()} عملة). كل رهان بـ 500 ألف يضيف 10 آلاف للبرطمان وعند الوصول إلى 400 ألف أو أكثر يمكنك سحب المبلغ بالكامل فوراً!`,
      });
    }
  };

  const allJarCoinCoords: [number, number][] = [
    [52, 158],
    [70, 160],
    [90, 160],
    [110, 160],
    [128, 157],
    [48, 146],
    [66, 148],
    [85, 147],
    [104, 148],
    [123, 145],
    [54, 134],
    [74, 136],
    [94, 135],
    [114, 135],
    [128, 132],
    [49, 122],
    [68, 123],
    [88, 122],
    [108, 123],
    [124, 120],
    [55, 109],
    [75, 110],
    [95, 109],
    [115, 110],
    [50, 96],
    [70, 97],
    [90, 96],
    [110, 97],
    [125, 95],
    [56, 84],
    [76, 85],
    [96, 84],
    [116, 85],
    [66, 73],
    [88, 72],
    [108, 73],
  ];

  const visibleCoinsCount = Math.max(
    12,
    Math.round((fillPercentage / 100) * allJarCoinCoords.length)
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#FDFBF7] flex flex-col justify-between overflow-y-auto select-none animate-fadeIn">
      <div className="w-full max-w-[430px] mx-auto min-h-dvh flex flex-col bg-[#FFFDF9] shadow-2xl">
        <header
          dir="ltr"
          className="relative bg-gradient-to-b from-[#FACC15] to-[#FBBF24] px-4 py-3.5 flex items-center justify-between text-white shadow-xs"
        >
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/25 hover:bg-white/35 flex items-center justify-center text-white transition"
          >
            <FileText className="w-5 h-5" />
          </button>

          <h2 className="font-display font-black text-lg text-white drop-shadow-xs">
            اللعبة المفضلة لك
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/25 flex items-center justify-center text-white transition"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </header>

        <div className="p-4 space-y-4 flex-1">
          <div className="rounded-3xl bg-[#FBF9E8] border border-[#F3E5AB] overflow-hidden shadow-sm">
            <div className="bg-[#FCE28B] px-5 py-4 text-center">
              <p className="font-display font-black text-base text-[#78350F] leading-relaxed">
                مرحبًا بك في هذا الموقع، شكرًا لك. مهما كان الأمر، إذا كنت لا
                ترغب في ذلك الحد الأقصى المسموح به
              </p>
            </div>

            <div className="relative py-5 px-4 flex flex-col items-center">
              <div className="relative w-56 h-52 flex items-center justify-center">
                <svg viewBox="0 0 180 190" className="w-48 h-48 drop-shadow-lg">
                  <defs>
                    <linearGradient id="jarLidGrad3D" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#B45309" />
                      <stop offset="25%" stopColor="#FDE047" />
                      <stop offset="50%" stopColor="#FFFBEB" />
                      <stop offset="75%" stopColor="#F59E0B" />
                      <stop offset="100%" stopColor="#92400E" />
                    </linearGradient>
                    <linearGradient id="jarGlassGrad3D" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="rgba(254,240,138,0.5)" />
                      <stop offset="45%" stopColor="rgba(255,255,255,0.82)" />
                      <stop offset="100%" stopColor="rgba(253,224,71,0.45)" />
                    </linearGradient>
                    <radialGradient id="jarCoinFace" cx="35%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#FFFBEB" />
                      <stop offset="40%" stopColor="#FDE047" />
                      <stop offset="85%" stopColor="#EAB308" />
                      <stop offset="100%" stopColor="#A16207" />
                    </radialGradient>
                  </defs>

                  <ellipse cx="90" cy="176" rx="52" ry="8" fill="rgba(180,83,9,0.22)" />
                  <rect
                    x="30"
                    y="36"
                    width="120"
                    height="140"
                    rx="24"
                    fill="url(#jarGlassGrad3D)"
                    stroke="#EAB308"
                    strokeWidth="2.8"
                  />

                  <g>
                    {allJarCoinCoords
                      .slice(0, visibleCoinsCount)
                      .map(([cx, cy], idx) => (
                        <g key={idx}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r="11.5"
                            fill="url(#jarCoinFace)"
                            stroke="#B45309"
                            strokeWidth="1.5"
                          />
                          <circle
                            cx={cx}
                            cy={cy}
                            r="8"
                            fill="none"
                            stroke="#F59E0B"
                            strokeWidth="1"
                          />
                          <polygon
                            points={`${cx},${cy - 4.5} ${cx + 1.4},${cy - 1.4} ${cx + 4.6},${cy - 1.4} ${cx + 2},${cy + 0.8} ${cx + 3},${cy + 4} ${cx},${cy + 2} ${cx - 3},${cy + 4} ${cx - 2},${cy + 0.8} ${cx - 4.6},${cy - 1.4} ${cx - 1.4},${cy - 1.4}`}
                            fill="#F59E0B"
                          />
                        </g>
                      ))}
                  </g>

                  <rect
                    x="39"
                    y="46"
                    width="11"
                    height="116"
                    rx="5.5"
                    fill="rgba(255,255,255,0.72)"
                  />
                  <rect
                    x="54"
                    y="52"
                    width="4"
                    height="100"
                    rx="2"
                    fill="rgba(255,255,255,0.45)"
                  />
                  <rect
                    x="132"
                    y="46"
                    width="7"
                    height="116"
                    rx="3.5"
                    fill="rgba(255,255,255,0.5)"
                  />

                  <ellipse
                    cx="90"
                    cy="34"
                    rx="50"
                    ry="11.5"
                    fill="url(#jarLidGrad3D)"
                    stroke="#92400E"
                    strokeWidth="2.2"
                  />
                  <ellipse
                    cx="90"
                    cy="25"
                    rx="50"
                    ry="11.5"
                    fill="url(#jarLidGrad3D)"
                    stroke="#92400E"
                    strokeWidth="2.2"
                  />
                  <rect
                    x="66"
                    y="23"
                    width="48"
                    height="4.5"
                    rx="2.2"
                    fill="#451A03"
                    stroke="#FEF08A"
                    strokeWidth="0.8"
                  />
                </svg>

                <div
                  dir="ltr"
                  className="absolute left-0 top-1/2 -translate-y-1/2 px-3 py-1.5 rounded-xl bg-white border-2 border-amber-200 shadow-md flex items-center gap-1.5"
                >
                  <GoldStarCoinIcon className="w-5 h-5" />
                  <span className="font-num font-black text-sm text-[#D97706] tabular-nums">
                    {jarCoins.toLocaleString()}
                  </span>
                </div>
              </div>

              <p className="mt-1 font-display font-black text-sm text-[#EA580C]">
                عددها 400 K عددها
              </p>

              <div className="w-full max-w-[320px] mt-2 space-y-1">
                <div className="w-full h-3 rounded-full bg-amber-100 border border-amber-300 overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-emerald-500 transition-all duration-300"
                    style={{ width: `${fillPercentage}%` }}
                  />
                </div>
                <p className="text-[11px] font-bold text-[#9A3412] text-center">
                  كل رهان بـ <span className="font-num font-black">500,000</span> يضيف{' '}
                  <span className="font-num font-black text-emerald-700">+10,000</span> عملة للبرطمان تلقائياً
                </p>
              </div>

              {feedbackBanner && (
                <div
                  className={`mt-2.5 w-full rounded-2xl px-3.5 py-2 text-xs font-black text-center border shadow-xs ${
                    feedbackBanner.type === 'success'
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                      : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}
                >
                  {feedbackBanner.text}
                </div>
              )}

              <div
                dir="ltr"
                className="mt-4 w-full grid grid-cols-2 gap-3 items-start"
              >
                <button
                  type="button"
                  onClick={handleStoreWithdrawClick}
                  className="py-2.5 px-4 rounded-full bg-gradient-to-b from-[#FB923C] to-[#F97316] hover:brightness-105 text-white font-display font-black text-sm leading-tight shadow-md active:scale-95 transition"
                >
                  <div>هذا المبلغ</div>
                  <div className="font-num text-xs">(0.5$)</div>
                </button>

                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={handleStoreWithdrawClick}
                    className={`w-full py-3 px-4 rounded-full font-display font-black text-sm leading-tight shadow-md transition active:scale-95 ${
                      isReadyToWithdraw
                        ? 'bg-gradient-to-r from-emerald-500 via-green-500 to-teal-600 text-white ring-3 ring-amber-300 animate-pulse'
                        : 'bg-[#BDBDBD] hover:bg-[#A8A8A8] text-white'
                    }`}
                  >
                    <div>مرحبا بكم في متجرنا</div>
                    {isReadyToWithdraw && (
                      <div className="text-[10px] text-amber-200 font-num mt-0.5">
                        اضغط لسحب كامل المبلغ ({jarCoins.toLocaleString()}) وتفريغ الصندوق!
                      </div>
                    )}
                  </button>
                  <div className="-mt-1.5 w-[94%] rounded-xl bg-white border border-slate-200 px-2.5 py-1.5 text-center shadow-sm">
                    <div className="font-display font-black text-xs text-[#92400E]">
                      رقم الحساب {(jarCoins / 1000).toFixed(1)} K
                    </div>
                    <div className="font-display font-bold text-[11px] text-[#B45309]">
                      رقم حسابي ({playerId})
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="px-2 space-y-2 text-right text-[#8D4E15]">
            <h3 className="font-display font-black text-base text-[#78350F]">
              القواعد
            </h3>
            <p className="text-xs font-extrabold leading-relaxed">
              1. في كل مرة تراهن فيها بمبلغ 500,000 عملة في اللعبة يتم إيداع 10,000 عملة ذهبية داخل البرطمان الذهبي تلقائياً بدون حد أقصى للتراكم.
            </p>
            <p className="text-xs font-extrabold leading-relaxed">
              2. بمجرد وصول رصيد البرطمان إلى 400,000 عملة (400K) أو أكثر مهما بلغ الرقم، اضغط على &quot;مرحبا بكم في متجرنا&quot; ليتم تحويل كامل المبلغ الموجود في البرطمان إلى حسابك فوراً وتفريغ الصندوق بالكامل.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3D GOLD COIN STACK ICON FOR LEVEL REWARD CARDS (Matches Screenshot 3)
// ============================================================================
const GoldCoinsPileArt: React.FC<{ className?: string }> = ({
  className = 'w-14 h-12',
}) => (
  <svg viewBox="0 0 80 64" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="coinStackGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFF9DB" />
        <stop offset="45%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    {/* Back Coin Stack */}
    <ellipse cx="32" cy="44" rx="15" ry="6" fill="#B45309" />
    <ellipse cx="32" cy="40" rx="15" ry="6" fill="url(#coinStackGrad)" stroke="#B45309" strokeWidth="1.5" />
    <ellipse cx="32" cy="34" rx="15" ry="6" fill="url(#coinStackGrad)" stroke="#B45309" strokeWidth="1.5" />
    <ellipse cx="32" cy="28" rx="15" ry="6" fill="url(#coinStackGrad)" stroke="#B45309" strokeWidth="1.5" />
    <ellipse cx="32" cy="22" rx="15" ry="6" fill="url(#coinStackGrad)" stroke="#B45309" strokeWidth="1.5" />
    {/* Left Mini Stack */}
    <ellipse cx="18" cy="46" rx="13" ry="5.5" fill="url(#coinStackGrad)" stroke="#B45309" strokeWidth="1.5" />
    <ellipse cx="18" cy="40" rx="13" ry="5.5" fill="url(#coinStackGrad)" stroke="#B45309" strokeWidth="1.5" />
    <ellipse cx="18" cy="34" rx="13" ry="5.5" fill="url(#coinStackGrad)" stroke="#B45309" strokeWidth="1.5" />
    {/* Front Star Coin */}
    <circle cx="50" cy="38" r="16" fill="url(#coinStackGrad)" stroke="#B45309" strokeWidth="2" />
    <circle cx="50" cy="38" r="12" fill="none" stroke="#FEF08A" strokeWidth="1.2" />
    <polygon
      points="50,29 52.5,34.5 58.5,35.2 54,39 55.2,45 50,42 44.8,45 46,39 41.5,35.2 47.5,34.5"
      fill="#F59E0B"
    />
  </svg>
);

// ============================================================================
// SCREENSHOTS 3 & 4 REPLICA: "المستوى" (ACCOUNT LEVEL & SPECIAL BADGE EFFECT)
// ============================================================================
interface AccountAndLevelModalProps {
  isOpen: boolean;
  initialTab?: 'level' | 'account';
  onClose: () => void;
  displayName: string;
  playerId: string;
  avatarUrl: string;
  roundsPlayed: number;
  totalWon: number;
  totalBetVolume?: number;
  isGoogleLoggedIn: boolean;
  onSaveAccount: (name: string, avatar: string) => void;
  onGoogleLogin: () => void;
  onGoogleLogout: () => void;
  onClaimLevelReward: (tier: AccountLevelTierShape) => void;
  claimedLevelMinIds: number[];
}

interface LevelMilestoneItem {
  level: number;
  coins: number;
  hasProfileCard?: boolean;
  hasMountDays?: number;
  hasSpecialBadgePreview?: boolean;
}

const LEVEL_GROUPS: {
  groupTitle: string;
  items: LevelMilestoneItem[];
}[] = [
  {
    groupTitle: 'LV1-10',
    items: [
      { level: 2, coins: 1000 },
      { level: 4, coins: 5000 },
      { level: 6, coins: 10000 },
      { level: 8, coins: 50000 },
      { level: 10, coins: 100000 },
    ],
  },
  {
    groupTitle: 'LV11-20',
    items: [
      { level: 12, coins: 150000 },
      { level: 15, coins: 250000, hasProfileCard: true },
      { level: 18, coins: 400000 },
    ],
  },
  {
    groupTitle: 'LV21-30',
    items: [
      { level: 24, coins: 800000 },
      { level: 27, coins: 1200000 },
      { level: 30, coins: 1500000, hasMountDays: 7 },
    ],
  },
  {
    groupTitle: 'LV31-40',
    items: [
      { level: 35, coins: 3000000, hasMountDays: 14 },
      {
        level: 40,
        coins: 5000000,
        hasMountDays: 30,
        hasSpecialBadgePreview: true,
      },
    ],
  },
  {
    groupTitle: 'LV41-50',
    items: [
      { level: 43, coins: 6000000, hasProfileCard: true },
      { level: 46, coins: 7000000 },
      { level: 50, coins: 10000000, hasSpecialBadgePreview: true },
    ],
  },
];

export const AccountAndLevelModal: React.FC<AccountAndLevelModalProps> = ({
  isOpen,
  initialTab = 'level',
  onClose,
  displayName,
  playerId,
  avatarUrl,
  roundsPlayed,
  totalWon,
  totalBetVolume = 0,
  isGoogleLoggedIn,
  onSaveAccount,
  onGoogleLogin,
  onGoogleLogout,
  onClaimLevelReward,
  claimedLevelMinIds,
}) => {
  const [tab, setTab] = useState<'level' | 'account'>(initialTab);
  const [showSpecialBadgeModal, setShowSpecialBadgeModal] = useState(false);
  const [nameInput, setNameInput] = useState(displayName);
  const [selectedAvatar, setSelectedAvatar] = useState(
    avatarUrl || ILLUSTRATED_AVATAR_GALLERY[0]
  );

  React.useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setNameInput(displayName);
      setSelectedAvatar(avatarUrl || ILLUSTRATED_AVATAR_GALLERY[0]);
    }
  }, [isOpen, initialTab, displayName, avatarUrl]);

  if (!isOpen) return null;

  const {
    level,
    rawXp,
    nextLevelTotalExp,
    remainingExpToNext,
    progressPercent,
  } = computeAccountLevelState(roundsPlayed, totalWon, totalBetVolume);

  return (
    <div
      dir="ltr"
      className="fixed inset-0 z-50 bg-[#0E1318] text-white flex flex-col items-center justify-start overflow-y-auto select-none animate-fadeIn"
    >
      <div className="relative w-full max-w-[430px] min-h-dvh flex flex-col bg-gradient-to-b from-[#171F26] via-[#10151A] to-[#0B0E12] shadow-2xl">
        {/* ================================================================
            1. TOP BAR: '?' LEFT | "المستوى" CENTER | '>' RIGHT (Screenshot 3)
           ================================================================ */}
        <header className="sticky top-0 z-30 bg-[#141B22]/90 backdrop-blur-md px-4 py-3 flex items-center justify-between border-b border-white/5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setShowSpecialBadgeModal(true);
              }}
              className="w-8 h-8 rounded-full border border-white/40 flex items-center justify-center text-white/90 hover:bg-white/10 transition"
              title="تأثير خاص لعلامة المستوى"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setTab((prev) => (prev === 'level' ? 'account' : 'level'));
              }}
              className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[10px] font-black text-emerald-300 flex items-center gap-1"
            >
              <UserPlus className="w-3 h-3" />
              <span>{tab === 'level' ? 'إعداد الحساب' : 'شاشة المستوى'}</span>
            </button>
          </div>

          <h2 className="font-display font-black text-lg text-white tracking-wide">
            {tab === 'level' ? 'المستوى' : 'إعداد الحساب'}
          </h2>

          <button
            type="button"
            onClick={() => {
              soundService.playButtonClick();
              onClose();
            }}
            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </header>

        {tab === 'level' ? (
          <div className="flex-1 pb-8">
            {/* ==============================================================
                2. TOP HERO: 3D GREEN CRYSTAL SHIELD + FUNGO PEDESTAL (Left)
                   & PLAYER AVATAR + EXP PROGRESS BAR (Right) — Screenshot 3
               ============================================================== */}
            <div className="relative px-4 pt-3 pb-5 flex items-center justify-between gap-2 overflow-hidden">
              {/* Left: 3D Metallic Emerald Shield + Black Hexagonal FUNGO Pedestal */}
              <div
                onClick={() => {
                  soundService.playButtonClick();
                  setShowSpecialBadgeModal(true);
                }}
                title="اضغط لمعاينة علامات المستوى الخاصة (Lv.100 - Lv.120)"
                className="relative w-[178px] flex flex-col items-center cursor-pointer group shrink-0"
              >
                {/* 3D Metallic Emerald Shield SVG matching Screenshot 3 */}
                <div className="relative z-10 w-36 h-36 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <svg viewBox="0 0 160 160" className="w-full h-full drop-shadow-[0_10px_20px_rgba(0,0,0,0.85)]">
                    <defs>
                      <linearGradient id="silverRim" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#FFFFFF" />
                        <stop offset="45%" stopColor="#CBD5E1" />
                        <stop offset="100%" stopColor="#475569" />
                      </linearGradient>
                      <linearGradient id="emeraldWing" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#4ADE80" />
                        <stop offset="50%" stopColor="#15803D" />
                        <stop offset="100%" stopColor="#052E16" />
                      </linearGradient>
                      <linearGradient id="darkInner" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#334155" />
                        <stop offset="100%" stopColor="#0F172A" />
                      </linearGradient>
                    </defs>
                    {/* Outer Emerald & Silver Shield Wings */}
                    <path
                      d="M22 24 Q80 12 138 24 L132 96 Q80 142 80 148 Q80 142 28 96 Z"
                      fill="url(#emeraldWing)"
                      stroke="url(#silverRim)"
                      strokeWidth="5"
                    />
                    {/* Inner Metallic Shield Plate */}
                    <path
                      d="M38 34 Q80 22 122 34 L116 92 Q80 128 80 132 Q80 128 44 92 Z"
                      fill="url(#darkInner)"
                      stroke="url(#silverRim)"
                      strokeWidth="4"
                    />
                    {/* Center Faceted Glowing Green Diamond Crystal */}
                    <polygon
                      points="80,44 102,74 80,104 58,74"
                      fill="#86EFAC"
                      stroke="#ECFDF5"
                      strokeWidth="2"
                    />
                    <polygon points="80,44 102,74 80,74" fill="#22C55E" />
                    <polygon points="80,74 102,74 80,104" fill="#15803D" />
                    <polygon points="80,44 58,74 80,74" fill="#BBF7D0" />
                    {/* Green Ribbon Banner with Lv.{level} */}
                    <path
                      d="M34 112 L126 112 L118 132 L42 132 Z"
                      fill="url(#emeraldWing)"
                      stroke="url(#silverRim)"
                      strokeWidth="2.5"
                    />
                  </svg>
                  <span className="absolute bottom-5 font-num font-black text-base text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]">
                    Lv.{level}
                  </span>
                </div>

                {/* Black Hexagonal Pedestal with Golden "FUNGO" Inscription */}
                <div className="-mt-4 w-42 h-18 rounded-2xl bg-gradient-to-b from-[#263238] via-[#11171A] to-[#080B0D] border-t-2 border-cyan-200/30 shadow-[0_12px_25px_rgba(0,0,0,0.9)] flex flex-col items-center justify-center relative overflow-hidden">
                  <div className="w-28 h-1.5 rounded-full bg-amber-200/40 mb-2" />
                  <span className="font-num font-bold tracking-[0.22em] text-xs text-[#D4AF37]/80">
                    FUNGO
                  </span>
                </div>
              </div>

              {/* Right: Player Name + Avatar + EXP Progress Bar */}
              <div className="flex-1 flex flex-col items-end text-right min-w-0">
                <div className="flex items-center gap-2.5">
                  <span
                    dir="auto"
                    className="font-num font-black text-sm text-white truncate max-w-[115px]"
                  >
                    {displayName}
                  </span>
                  <PlayerAvatar
                    avatarUrl={avatarUrl || ILLUSTRATED_AVATAR_GALLERY[0]}
                    sizeClass="w-13 h-13"
                    showFrame={false}
                    className="border-2 border-white/30 shadow-lg shrink-0"
                  />
                </div>

                {/* EXP Ratio (e.g. 202236 / 262800) */}
                <div className="mt-4 font-num font-bold text-xs text-slate-300 tabular-nums">
                  <span className="text-slate-400">
                    {nextLevelTotalExp.toLocaleString()}
                  </span>
                  <span className="mx-0.5 text-slate-400">/</span>
                  <span className="text-white font-black">
                    {rawXp.toLocaleString()}
                  </span>
                </div>

                {/* White Glowing Progress Line with Dot */}
                <div className="relative w-full h-1.5 rounded-full bg-slate-700 my-2 flex items-center">
                  <div
                    className="h-full rounded-full bg-white shadow-[0_0_8px_#FFFFFF]"
                    style={{ width: `${progressPercent}%` }}
                  />
                  <span
                    className="absolute w-3 h-3 rounded-full bg-white shadow-[0_0_10px_#FFFFFF]"
                    style={{ left: `calc(${progressPercent}% - 6px)` }}
                  />
                </div>

                <p
                  dir="rtl"
                  className="text-[11px] font-bold text-slate-400 leading-snug"
                >
                  تحتاج{' '}
                  <span className="font-num font-black text-white">
                    {remainingExpToNext.toLocaleString()}
                  </span>{' '}
                  EXP للوصول إلى المستوى التالي
                </p>
                <p
                  dir="rtl"
                  className="mt-1 text-[10px] font-bold text-amber-300/90 leading-snug"
                >
                  🔥 كل مستوى جديد يحتاج رهانات أعلى لتحفيز التنافس!
                </p>
              </div>
            </div>

            {/* ==============================================================
                3. LEVEL MILESTONE CARDS (LV1-10, LV11-20, LV21-30, LV31-40, LV41-50)
                   Matching Screenshot 3 & Screenshot 4
               ============================================================== */}
            <div className="px-3 space-y-3.5">
              {LEVEL_GROUPS.map((group) => (
                <div
                  key={group.groupTitle}
                  className="rounded-3xl bg-[#141A20]/95 border border-white/10 p-3.5 shadow-lg"
                >
                  {/* Group Header: 🌾 LV1-10 🌾 + رجوع ↰ */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-12" />
                    <div className="flex items-center gap-2">
                      <span className="text-slate-300 text-xs">🌿</span>
                      <span className="font-num font-black text-sm text-white tracking-wider">
                        {group.groupTitle}
                      </span>
                      <span className="text-slate-300 text-xs">🌿</span>
                    </div>
                    <button
                      type="button"
                      onClick={onClose}
                      className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <span>رجوع</span>
                      <span>↰</span>
                    </button>
                  </div>

                  {/* Horizontal Scrollable Row of Level Cards */}
                  <div
                    dir="rtl"
                    className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-1"
                  >
                    {group.items.map((item) => {
                      const isUnlocked = level >= item.level;
                      const isClaimed = claimedLevelMinIds.includes(item.level);
                      const matchingTier: AccountLevelTierShape =
                        ACCOUNT_LEVEL_SHAPES.find(
                          (t) => item.level >= t.minLevel && item.level <= t.maxLevel
                        ) || {
                          minLevel: item.level,
                          maxLevel: item.level,
                          titleAr: `مكافأة المستوى Lv.${item.level}`,
                          shapeNameAr: `درع Lv.${item.level}`,
                          rewardCoins: item.coins,
                          primaryColor: '#F59E0B',
                          secondaryColor: '#78350F',
                          borderColor: '#FEF08A',
                        };

                      return (
                        <div
                          key={item.level}
                          className="flex flex-col items-center shrink-0 min-w-[106px]"
                        >
                          <div
                            onClick={() => {
                              if (item.hasSpecialBadgePreview) {
                                soundService.playButtonClick();
                                setShowSpecialBadgeModal(true);
                                return;
                              }
                              if (isUnlocked && !isClaimed) {
                                onClaimLevelReward({
                                  ...matchingTier,
                                  minLevel: item.level,
                                  rewardCoins: item.coins,
                                });
                              }
                            }}
                            className={`w-full rounded-2xl bg-gradient-to-b from-[#1E262E] to-[#141A20] border p-2.5 flex items-center justify-center gap-2.5 cursor-pointer transition ${
                              isUnlocked
                                ? 'border-amber-400/60 hover:brightness-110'
                                : 'border-white/10 opacity-85'
                            }`}
                          >
                            {/* Main Gold Coins Stack + Amount Pill */}
                            <div className="flex flex-col items-center">
                              <GoldCoinsPileArt className="w-15 h-12 drop-shadow" />
                              <span
                                dir="ltr"
                                className="mt-1 px-2.5 py-0.5 rounded-full bg-[#0B1938] border border-blue-400/40 font-num font-black text-[11px] text-white"
                              >
                                {item.coins}x
                              </span>
                            </div>

                            {/* Extra Special Visual if Lv.15 (Profile Card) or Lv.30/40 (Mount / Lv.100-120 Badges) */}
                            {item.hasProfileCard && (
                              <div className="w-16 h-13 rounded-xl bg-gradient-to-br from-purple-900 via-rose-800 to-amber-700 border border-amber-300/60 p-1 flex flex-col items-center justify-center text-center shadow">
                                <span className="text-xs">🏎️</span>
                                <span className="text-[8px] font-black text-white leading-tight mt-0.5">
                                  بطاقة اللاعب
                                </span>
                              </div>
                            )}

                            {item.hasSpecialBadgePreview && (
                              <div
                                onClick={(e) => {
                                  e.stopPropagation();
                                  soundService.playButtonClick();
                                  setShowSpecialBadgeModal(true);
                                }}
                                className="px-2 py-1 rounded-xl bg-black/50 border border-amber-400/60 flex flex-col items-center gap-0.5 hover:scale-105 transition"
                                title="اضغط لمعاينة علامات Lv.100 / Lv.110 / Lv.120"
                              >
                                <span className="px-1.5 py-0.2 rounded bg-amber-700/80 border border-amber-300 font-num font-black text-[8px] text-white">
                                  🛡️ Lv.100
                                </span>
                                <span className="px-1.5 py-0.2 rounded bg-red-700/80 border border-amber-300 font-num font-black text-[8px] text-white">
                                  ⚔️ Lv.110
                                </span>
                                <span className="px-1.5 py-0.2 rounded bg-stone-800 border border-amber-300 font-num font-black text-[8px] text-amber-200">
                                  👑 Lv.120
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Golden Dot + Level Label + Claim Indicator */}
                          <span
                            className={`mt-2 w-1.5 h-1.5 rounded-full ${
                              isUnlocked ? 'bg-amber-300' : 'bg-amber-200/40'
                            }`}
                          />
                          <div className="mt-1 flex items-center gap-1">
                            <span className="font-num font-black text-xs text-white">
                              Lv.{item.level}
                            </span>
                            {isUnlocked && !isClaimed && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 font-black text-[9px]">
                                استلام
                              </span>
                            )}
                            {isClaimed && (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Account Setup & Google Binding Tab */
          <div dir="rtl" className="p-4 space-y-4 flex-1">
            <div className="rounded-2xl bg-[#182028] border border-white/10 p-4 space-y-3">
              <label className="block text-xs font-black text-amber-300">
                اسم الحساب في اللعبة:
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="اكتب اسم حسابك..."
                className="w-full rounded-xl bg-black/50 border border-white/20 px-3 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
              />

              <label className="block text-xs font-black text-amber-300 pt-1">
                اختر صورة الحساب المميزة:
              </label>
              <div className="grid grid-cols-5 gap-2 max-h-44 overflow-y-auto p-1">
                {ILLUSTRATED_AVATAR_GALLERY.slice(0, 15).map((av, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedAvatar(av)}
                    className={`relative rounded-full p-0.5 transition ${
                      selectedAvatar === av
                        ? 'ring-2 ring-amber-400 scale-105'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    <PlayerAvatar
                      avatarUrl={av}
                      sizeClass="w-11 h-11"
                      showFrame={false}
                    />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!nameInput.trim()) return;
                  onSaveAccount(nameInput.trim(), selectedAvatar);
                  setTab('level');
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 font-black text-xs shadow-lg hover:brightness-105"
              >
                حفظ وتفعيل الحساب فوراً
              </button>
            </div>

            <div className="rounded-2xl bg-[#182028] border border-white/10 p-4 space-y-2.5">
              <div className="text-xs font-black text-white">
                ربط الحساب بحساب Google لحفظ اللفل والعملات:
              </div>
              {isGoogleLoggedIn ? (
                <button
                  type="button"
                  onClick={onGoogleLogout}
                  className="w-full py-2 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white font-black text-xs"
                >
                  تسجيل الخروج من Google
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoogleLogin}
                  className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-black text-xs flex items-center justify-center gap-2 shadow"
                >
                  <LogIn className="w-4 h-4 text-blue-600" />
                  <span>تسجيل الدخول / إنشاء حساب بـ Google</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            4. SCREENSHOT 4 REPLICA: "تأثير خاص لعلامة المستوى" OVERLAY POPUP
               (Lv.100, Lv.110, Lv.120 Sword-Shield Badges on Dark Crown Pedestal)
           ================================================================ */}
        {showSpecialBadgeModal && (
          <div
            onClick={() => setShowSpecialBadgeModal(false)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-4 animate-fadeIn"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[360px] flex flex-col items-center"
            >
              {/* Title with Wheat Ears: 🌾 تأثير خاص لعلامة المستوى 🌾 */}
              <div className="flex items-center gap-2.5 mb-8">
                <span className="text-amber-200 text-lg">🌾</span>
                <h3 className="font-display font-black text-xl text-[#FDE68A] tracking-wide drop-shadow-[0_2px_8px_rgba(250,204,21,0.5)]">
                  تأثير خاص لعلامة المستوى
                </h3>
                <span className="text-amber-200 text-lg">🌾</span>
              </div>

              {/* Golden Aura Glow Behind the 3 Stacked Level Badges */}
              <div className="relative flex flex-col items-center">
                <div className="absolute -inset-6 rounded-full bg-amber-500/20 blur-2xl pointer-events-none" />

                {/* 3 Stacked Sword-Shield Level Tags: Lv.100, Lv.110, Lv.120 */}
                <div className="relative z-10 flex flex-col items-center gap-3.5">
                  {/* Lv.100 Orange-Gold Sword Shield */}
                  <div className="flex items-center">
                    <div className="relative z-10 -mr-3 w-11 h-12 flex items-center justify-center">
                      <svg viewBox="0 0 48 54" className="w-full h-full drop-shadow">
                        <polygon
                          points="24,2 44,10 38,38 24,52 10,38 4,10"
                          fill="#B45309"
                          stroke="#FDE047"
                          strokeWidth="2.5"
                        />
                        <rect x="22" y="6" width="4" height="40" fill="#FFFBEB" />
                        <rect x="14" y="16" width="20" height="4" fill="#FDE047" />
                      </svg>
                    </div>
                    <div className="pl-5 pr-4 py-1 rounded-full bg-gradient-to-r from-[#9A3412] via-[#C2410C] to-[#9A3412] border-2 border-[#FBBF24] shadow-[0_0_15px_rgba(245,158,11,0.5)]">
                      <span className="font-num font-black text-xl text-white tracking-wide">
                        Lv.100
                      </span>
                    </div>
                  </div>

                  {/* Lv.110 Crimson-Gold Sword Shield */}
                  <div className="flex items-center">
                    <div className="relative z-10 -mr-3 w-11 h-12 flex items-center justify-center">
                      <svg viewBox="0 0 48 54" className="w-full h-full drop-shadow">
                        <polygon
                          points="24,2 44,10 38,38 24,52 10,38 4,10"
                          fill="#991B1B"
                          stroke="#FDE047"
                          strokeWidth="2.5"
                        />
                        <rect x="22" y="6" width="4" height="40" fill="#FFFBEB" />
                        <rect x="14" y="16" width="20" height="4" fill="#FDE047" />
                      </svg>
                    </div>
                    <div className="pl-5 pr-4 py-1 rounded-full bg-gradient-to-r from-[#7F1D1D] via-[#B91C1C] to-[#7F1D1D] border-2 border-[#FBBF24] shadow-[0_0_15px_rgba(239,68,68,0.5)]">
                      <span className="font-num font-black text-xl text-white tracking-wide">
                        Lv.110
                      </span>
                    </div>
                  </div>

                  {/* Lv.120 Obsidian-Gold Winged Sword Shield */}
                  <div className="flex items-center">
                    <div className="relative z-10 -mr-3 w-12 h-13 flex items-center justify-center">
                      <svg viewBox="0 0 52 56" className="w-full h-full drop-shadow">
                        <polygon
                          points="26,2 48,12 40,40 26,54 12,40 4,12"
                          fill="#1C1917"
                          stroke="#FDE047"
                          strokeWidth="3"
                        />
                        <rect x="24" y="6" width="4" height="42" fill="#FFFBEB" />
                        <rect x="14" y="16" width="24" height="4.5" fill="#FACC15" />
                      </svg>
                    </div>
                    <div className="pl-5 pr-4 py-1 rounded-full bg-gradient-to-r from-[#292524] via-[#44403C] to-[#292524] border-2 border-[#FACC15] shadow-[0_0_18px_rgba(250,204,21,0.65)]">
                      <span className="font-num font-black text-xl text-[#FEF08A] tracking-wide">
                        Lv.120
                      </span>
                    </div>
                  </div>
                </div>

                {/* Dark Spiked Crown Pedestal Below Badges (Exact Screenshot 4) */}
                <div className="-mt-2 w-56 h-28 flex flex-col items-center">
                  <svg viewBox="0 0 220 110" className="w-full h-full drop-shadow-[0_15px_25px_rgba(0,0,0,0.95)]">
                    <ellipse
                      cx="110"
                      cy="26"
                      rx="86"
                      ry="18"
                      fill="#334155"
                      stroke="#94A3B8"
                      strokeWidth="2"
                    />
                    <path
                      d="M24 26 L42 96 Q110 108 178 96 L196 26 Q110 44 24 26 Z"
                      fill="#0F172A"
                      stroke="#475569"
                      strokeWidth="2"
                    />
                    {/* Crown Spikes */}
                    <polygon points="24,26 30,8 44,30" fill="#64748B" />
                    <polygon points="110,42 110,12 122,42" fill="#475569" />
                    <polygon points="196,26 190,8 176,30" fill="#64748B" />
                  </svg>
                </div>
              </div>

              {/* Bottom Circle '✕' Close Button */}
              <button
                type="button"
                onClick={() => setShowSpecialBadgeModal(false)}
                className="mt-6 w-10 h-10 rounded-full border-2 border-white/80 flex items-center justify-center text-white text-lg font-black hover:bg-white/10 transition"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
