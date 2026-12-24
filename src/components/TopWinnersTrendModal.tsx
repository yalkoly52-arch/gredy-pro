import React, { useState, useEffect } from 'react';
import { ChevronRight, Flame, Camera } from 'lucide-react';
import {
  createMonthlyTop15,
  createWeeklyTop15,
  DailyLeaderboardEntry,
  HotDishTrendItem,
  INITIAL_HOT_DISHES_TREND,
  OUTCOME_META,
} from '../constants/gameData';
import { FoodArt3D } from './FoodArt3D';
import { PlayerAvatar } from './PlayerAvatar';
import { OutcomeFoodId } from '../types/game';
import { soundService } from '../services/soundService';

export type RankingPeriod = 'daily' | 'weekly' | 'monthly';

interface TopWinnersTrendModalProps {
  isOpen: boolean;
  onClose: () => void;
  leaderboard: DailyLeaderboardEntry[];
  hotDishes?: HotDishTrendItem[];
  initialPeriod?: RankingPeriod;
  onOpenProfileEditor?: () => void;
  currentUserEntry: {
    name: string;
    playerId: string;
    avatar: string;
    frameId: string;
    todayWon: number;
    bestFoodId: OutcomeFoodId;
    bestSingleWin: number;
    rank: number | null;
  };
}

// Laurel Wreath SVG for 1st, 2nd, 3rd (Matches Screenshot 2 right-side badge)
const RankLaurelBadge: React.FC<{ rank: 1 | 2 | 3 }> = ({ rank }) => {
  const colors =
    rank === 1
      ? { stroke: '#FEF08A', fill: '#F59E0B', text: '#FFFBEB', label: '1st' }
      : rank === 2
      ? { stroke: '#E2E8F0', fill: '#94A3B8', text: '#F8FAFC', label: '2nd' }
      : { stroke: '#FDE68A', fill: '#B45309', text: '#FEF3C7', label: '3rd' };

  return (
    <div className="relative w-12 h-10 flex items-center justify-center shrink-0 select-none">
      <svg viewBox="0 0 64 52" className="w-full h-full drop-shadow">
        {/* Left & Right Laurel Branches */}
        <path
          d="M22 44 C10 38 6 24 12 10 C15 18 16 28 24 38"
          fill="none"
          stroke={colors.stroke}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M42 44 C54 38 58 24 52 10 C49 18 48 28 40 38"
          fill="none"
          stroke={colors.stroke}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="10" cy="24" r="2.5" fill={colors.stroke} />
        <circle cx="12" cy="16" r="2.2" fill={colors.stroke} />
        <circle cx="15" cy="32" r="2.5" fill={colors.stroke} />
        <circle cx="54" cy="24" r="2.5" fill={colors.stroke} />
        <circle cx="52" cy="16" r="2.2" fill={colors.stroke} />
        <circle cx="49" cy="32" r="2.5" fill={colors.stroke} />
      </svg>
      <span
        className="absolute font-num font-black italic text-xs tracking-tighter"
        style={{ color: colors.text }}
      >
        {colors.label}
      </span>
    </div>
  );
};

export const TopWinnersTrendModal: React.FC<TopWinnersTrendModalProps> = ({
  isOpen,
  onClose,
  leaderboard,
  hotDishes = INITIAL_HOT_DISHES_TREND,
  initialPeriod = 'daily',
  onOpenProfileEditor,
  currentUserEntry,
}) => {
  const [period, setPeriod] = useState<RankingPeriod>(initialPeriod);
  const [showHotDishesSheet, setShowHotDishesSheet] = useState(false);
  const [countdownStr, setCountdownStr] = useState('04:17:43');
  const [jackpotPool, setJackpotPool] = useState(48129868);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setInterval(() => {
      const now = new Date();
      const h = String(23 - now.getHours()).padStart(2, '0');
      const m = String(59 - now.getMinutes()).padStart(2, '0');
      const s = String(59 - now.getSeconds()).padStart(2, '0');
      setCountdownStr(`${h}:${m}:${s}`);
      setJackpotPool((prev) => prev + Math.floor(Math.random() * 90 + 15));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  if (!isOpen) return null;

  const activeLeaderboard =
    period === 'weekly'
      ? createWeeklyTop15(leaderboard)
      : period === 'monthly'
      ? createMonthlyTop15(leaderboard)
      : leaderboard;

  // Authentic high-roller entries matching Screenshot 2 at the top, followed by live entries
  const screenshotTopEntries = [
    {
      name: 'فوُضى 😈',
      score: 2147610500,
      jackpotReward: 20214555,
      avatar:
        activeLeaderboard[0]?.avatar ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    },
    {
      name: '{{ جده غير }} 🇸🇦🔰',
      score: 2012691300,
      jackpotReward: 8663376,
      avatar:
        activeLeaderboard[1]?.avatar ||
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    },
    {
      name: '🤍✨ JORDAN 🕊️',
      score: 1289174400,
      jackpotReward: 4812986,
      avatar:
        activeLeaderboard[2]?.avatar ||
        'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
    },
    {
      name: 'قهوة مالحة ///☕',
      score: 1188150000,
      jackpotReward: 2406493,
      avatar:
        activeLeaderboard[3]?.avatar ||
        'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80',
    },
    {
      name: 'فهد',
      score: 985400000,
      jackpotReward: 2406493,
      avatar:
        activeLeaderboard[4]?.avatar ||
        'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&auto=format&fit=crop&q=80',
    },
  ];

  const fullRows = [
    ...screenshotTopEntries,
    ...activeLeaderboard.slice(5, 15).map((item, idx) => ({
      name: item.name,
      score: Math.max(120000000 - idx * 9500000, item.todayTotalWon),
      jackpotReward: Math.max(480000, Math.floor(1500000 / (idx + 1))),
      avatar: item.avatar,
    })),
  ];

  const cyclePeriod = () => {
    soundService.playButtonClick();
    setPeriod((prev) =>
      prev === 'daily' ? 'weekly' : prev === 'weekly' ? 'monthly' : 'daily'
    );
  };

  const periodLabel =
    period === 'daily' ? '11/05' : period === 'weekly' ? 'أسبوعي' : 'شهري';

  return (
    <div
      dir="ltr"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex flex-col items-center justify-end select-none animate-fadeIn"
    >
      <div className="relative w-full max-w-[430px] h-[82dvh] max-h-[760px] flex flex-col items-center">
        {/* Top Floating Glowing "Greedy Pro" Title (Exact Screenshot 2) */}
        <div className="relative z-20 -mb-3 pointer-events-none">
          <span
            className="font-num font-black italic text-[32px] tracking-wide"
            style={{
              color: '#FFFFFF',
              textShadow:
                '0 0 12px #A855F7, 0 0 24px #7E22CE, 0 3px 0 #3B0764',
            }}
          >
            Greedy Pro
          </span>
        </div>

        {/* Main Cosmic Purple Rounded Container */}
        <div className="relative w-full flex-1 rounded-t-[30px] bg-gradient-to-b from-[#1A093E] via-[#2B125E] to-[#1D0B43] border-t-2 border-x border-[#C084FC]/70 shadow-[0_-12px_40px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
          {/* Top Left '?' & Top Right '>' Buttons */}
          <div className="px-3.5 pt-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setShowHotDishesSheet((prev) => !prev);
              }}
              className="w-9 h-9 rounded-full bg-gradient-to-b from-[#A855F7] to-[#6B21A8] border-2 border-[#E9D5FF] text-white font-num font-black text-lg flex items-center justify-center shadow-md active:scale-95"
              title="تريند الأكلات وقواعد الجاكبوت"
            >
              ?
            </button>

            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                onClose();
              }}
              className="w-9 h-9 rounded-full bg-gradient-to-b from-[#A855F7] to-[#6B21A8] border-2 border-[#E9D5FF] text-white flex items-center justify-center shadow-md active:scale-95"
              title="إغلاق"
            >
              <ChevronRight className="w-5 h-5 stroke-[3]" />
            </button>
          </div>

          {/* Center "Ranking Jackpot" + Gold/Purple Number Frame (48129868) */}
          <div className="px-5 -mt-2 flex flex-col items-center">
            <div className="relative z-10 -mb-2.5 flex items-center justify-center">
              <span
                className="font-num font-black italic text-[24px] tracking-tight"
                style={{
                  background:
                    'linear-gradient(180deg, #FFFBEB 0%, #FDE047 45%, #F59E0B 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 2px 3px rgba(120,53,15,0.95))',
                }}
              >
                Ranking Jackpot
              </span>
            </div>

            <div className="w-full max-w-[330px] rounded-full p-[4px] bg-gradient-to-b from-[#FDE68A] via-[#D97706] to-[#78350F] shadow-[0_6px_20px_rgba(0,0,0,0.65)]">
              <div className="rounded-full bg-gradient-to-b from-[#4C1D95] via-[#6B21A8] to-[#3B0764] border border-amber-300/40 py-1.5 px-4 flex items-center justify-center shadow-inner">
                <span
                  className="font-num font-black text-[26px] tracking-wider tabular-nums"
                  style={{
                    background:
                      'linear-gradient(180deg, #FEF08A 0%, #FACC15 55%, #D97706 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.85))',
                  }}
                >
                  {jackpotPool}
                </span>
              </div>
            </div>
          </div>

          {/* Date Selector Pill (Left: ▼ 11/05) & Countdown Bar (Center: العد التنازلي:04:17:43) */}
          <div className="mt-2.5 px-3.5 flex items-center justify-between">
            <button
              type="button"
              onClick={cyclePeriod}
              className="px-3 py-0.5 rounded-lg bg-[#4C1D95] border border-purple-300/50 text-white font-num font-black text-xs flex items-center gap-1.5 shadow"
            >
              <span className="text-[9px]">▼</span>
              <span>{periodLabel}</span>
            </button>

            <div className="flex-1 mx-2 py-0.5 px-3 rounded-lg bg-gradient-to-r from-transparent via-[#581C87]/90 to-transparent text-center">
              <span
                dir="rtl"
                className="font-display font-black text-xs text-white tracking-wide"
              >
                العد التنازلي:{countdownStr}
              </span>
            </div>

            <div className="w-12" />
          </div>

          {/* Optional Hot Dishes & Profile Quick Sheet when clicking '?' */}
          {showHotDishesSheet && (
            <div
              dir="rtl"
              className="mx-3 mt-2 rounded-2xl bg-[#1E0B3B]/95 border border-amber-400/50 p-2.5 space-y-2 animate-fadeIn"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-300 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-orange-400 fill-orange-400" />
                  <span>تريند الأكلات الأكثر ربحاً اليوم</span>
                </span>
                {onOpenProfileEditor && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProfileEditor();
                    }}
                    className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px] flex items-center gap-1"
                  >
                    <Camera className="w-3 h-3" />
                    <span>تعديل صورتي واسمي</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {hotDishes.slice(0, 4).map((d) => {
                  const meta = OUTCOME_META[d.foodId];
                  return (
                    <div
                      key={d.foodId}
                      className="rounded-xl bg-purple-950/80 border border-white/10 p-1.5 flex flex-col items-center"
                    >
                      <FoodArt3D
                        foodId={d.foodId}
                        variant="food"
                        className="w-7 h-7 object-contain"
                      />
                      <span className="font-num font-black text-[9px] text-amber-300 mt-0.5">
                        {meta?.multiplierLabel} ({d.timesLandedToday}x)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Scrollable Ranking Cards List (Exact Screenshot 2: 1st Gold, 2nd Silver, 3rd Bronze, 4th+ Purple) */}
          <div className="mt-2 flex-1 overflow-y-auto px-3 pb-3 space-y-2">
            {fullRows.map((row, idx) => {
              const rank = idx + 1;
              const rowStyle =
                rank === 1
                  ? 'bg-gradient-to-r from-[#B45309] via-[#EAB308] to-[#FACC15] border-[#FEF08A]'
                  : rank === 2
                  ? 'bg-gradient-to-r from-[#475569] via-[#94A3B8] to-[#CBD5E1] border-[#F1F5F9]'
                  : rank === 3
                  ? 'bg-gradient-to-r from-[#78350F] via-[#B45309] to-[#D97706] border-[#FDE68A]/80'
                  : 'bg-gradient-to-r from-[#581C87] via-[#6B21A8] to-[#581C87] border-purple-300/35';

              return (
                <div
                  key={rank}
                  dir="ltr"
                  className={`rounded-2xl border px-3 py-2 flex items-center justify-between gap-2 shadow-md ${rowStyle}`}
                >
                  {/* Left: Jackpot Share Reward + Star Coin */}
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="font-num font-black text-sm text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] tabular-nums">
                      {row.jackpotReward}
                    </span>
                    <img
                      src="/assets/crops/win_star_coin.png"
                      alt="coin"
                      draggable={false}
                      className="w-4.5 h-4.5 object-contain"
                    />
                  </div>

                  {/* Right Group: Name + Total Won + Avatar + Rank Badge */}
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex flex-col items-end min-w-0">
                      <span
                        dir="auto"
                        className="font-display font-black text-xs text-white truncate max-w-[135px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]"
                      >
                        {row.name}
                      </span>
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="font-num font-black text-xs text-white/95 tabular-nums">
                          {row.score.toLocaleString()}
                        </span>
                        <img
                          src="/assets/crops/win_star_coin.png"
                          alt="coin"
                          draggable={false}
                          className="w-3.5 h-3.5 object-contain"
                        />
                      </div>
                    </div>

                    <PlayerAvatar
                      avatarUrl={row.avatar}
                      sizeClass="w-11 h-11"
                      showFrame={false}
                      className="border-2 border-white/80 shrink-0 shadow"
                    />

                    {rank === 1 || rank === 2 || rank === 3 ? (
                      <RankLaurelBadge rank={rank} />
                    ) : (
                      <div className="w-10 text-center font-num font-black italic text-sm text-white shrink-0">
                        {rank}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Sticky Current User Row (Exact Screenshot 2 Footer) */}
          <div
            dir="ltr"
            onClick={() => {
              if (onOpenProfileEditor) {
                onClose();
                onOpenProfileEditor();
              }
            }}
            title="اضغط لتغيير اسمك أو صورتك الشخصية"
            className="bg-gradient-to-r from-[#3B0764] via-[#4C1D95] to-[#3B0764] border-t border-purple-300/35 px-4 py-2.5 flex items-center justify-between cursor-pointer hover:brightness-110 transition shrink-0"
          >
            {/* Left: User's Jackpot Share (0 + Star Coin) */}
            <div className="flex items-center gap-1">
              <span className="font-num font-black text-sm text-white">
                {currentUserEntry.rank && currentUserEntry.rank <= 15
                  ? Math.floor(2406493 / currentUserEntry.rank)
                  : 0}
              </span>
              <img
                src="/assets/crops/win_star_coin.png"
                alt="coin"
                draggable={false}
                className="w-4.5 h-4.5 object-contain"
              />
            </div>

            {/* Right: User Name + TodayWon + Avatar + Rank (+20) */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex flex-col items-end min-w-0">
                <span
                  dir="auto"
                  className="font-display font-black text-xs text-white truncate max-w-[140px]"
                >
                  {currentUserEntry.name}
                </span>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="font-num font-black text-xs text-white tabular-nums">
                    {currentUserEntry.todayWon.toLocaleString()}
                  </span>
                  <img
                    src="/assets/crops/win_star_coin.png"
                    alt="coin"
                    draggable={false}
                    className="w-4 h-4 object-contain"
                  />
                </div>
              </div>

              <PlayerAvatar
                avatarUrl={currentUserEntry.avatar}
                sizeClass="w-11 h-11"
                showFrame={false}
                className="border-2 border-purple-200/80 shrink-0 shadow"
              />

              <span className="font-num font-black italic text-sm text-white shrink-0">
                {currentUserEntry.rank ? `#${currentUserEntry.rank}` : '+20'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
