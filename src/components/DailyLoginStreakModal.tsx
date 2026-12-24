import React, { useState, useEffect } from 'react';
import {
  X,
  Flame,
  Gift,
  CheckCircle2,
  Lock,
  Sparkles,
  Ticket,
  Zap,
  Clock,
  Crown,
} from 'lucide-react';
import { soundService } from '../services/soundService';

export interface DailyStreakDayReward {
  day: number;
  tickets: number;
  energy: number;
  coins: number;
  titleAr: string;
  isJackpot?: boolean;
}

export const DAILY_STREAK_REWARDS: DailyStreakDayReward[] = [
  {
    day: 1,
    tickets: 5,
    energy: 100,
    coins: 25000,
    titleAr: 'بداية الحظ 🌟',
  },
  {
    day: 2,
    tickets: 10,
    energy: 150,
    coins: 50000,
    titleAr: 'طاقة إضافية ⚡',
  },
  {
    day: 3,
    tickets: 20,
    energy: 200,
    coins: 100000,
    titleAr: 'مضاعفة التذاكر 🎟️',
  },
  {
    day: 4,
    tickets: 35,
    energy: 300,
    coins: 250000,
    titleAr: 'صندوق البرونز 🥉',
  },
  {
    day: 5,
    tickets: 50,
    energy: 400,
    coins: 500000,
    titleAr: 'صندوق الفضة 🥈',
  },
  {
    day: 6,
    tickets: 75,
    energy: 600,
    coins: 1000000,
    titleAr: 'شحنة الذهب 🥇',
  },
  {
    day: 7,
    tickets: 150,
    energy: 1000,
    coins: 5000000,
    titleAr: 'التاج الملكي الفائق 👑',
    isJackpot: true,
  },
];

interface DailyLoginStreakModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStreak: number;
  claimedToday: boolean;
  onClaimReward: (reward: DailyStreakDayReward) => Promise<void> | void;
}

export const DailyLoginStreakModal: React.FC<DailyLoginStreakModalProps> = ({
  isOpen,
  onClose,
  currentStreak,
  claimedToday,
  onClaimReward,
}) => {
  const [isClaiming, setIsClaiming] = useState(false);
  const [celebrateEffect, setCelebrateEffect] = useState(false);
  const [timeUntilTomorrow, setTimeUntilTomorrow] = useState('');

  // Calculate live countdown to midnight (next daily reset)
  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setHours(24, 0, 0, 0);
      const diffMs = tomorrow.getTime() - now.getTime();
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
      setTimeUntilTomorrow(
        `${String(hours).padStart(2, '0')}:${String(minutes).padStart(
          2,
          '0'
        )}:${String(seconds).padStart(2, '0')}`
      );
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!isOpen) return null;

  // The active day (1 to 7)
  const activeDayIndex = Math.min(
    7,
    Math.max(1, claimedToday ? currentStreak : currentStreak + 1)
  );
  const todayReward =
    DAILY_STREAK_REWARDS[activeDayIndex - 1] || DAILY_STREAK_REWARDS[0];

  const handleClaim = async () => {
    if (claimedToday || isClaiming) return;
    setIsClaiming(true);
    soundService.playWin(true);
    setCelebrateEffect(true);

    try {
      await onClaimReward(todayReward);
      setTimeout(() => {
        setCelebrateEffect(false);
      }, 3500);
    } catch {
      // ignore
    } finally {
      setIsClaiming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 select-none">
      <div className="relative w-full max-w-[440px] rounded-[30px] bg-gradient-to-b from-[#2E1045] via-[#1C092E] to-[#0E031A] border-[3px] border-amber-400 shadow-[0_20px_70px_rgba(0,0,0,0.9)] overflow-hidden text-white animate-in fade-in zoom-in-95 duration-200">
        {/* Confetti & Golden Sparkle Celebration Overlay */}
        {celebrateEffect && (
          <div className="absolute inset-0 z-40 pointer-events-none flex items-center justify-center bg-black/40 backdrop-blur-xs">
            <div className="text-center space-y-2 animate-bounce">
              <span className="text-6xl drop-shadow-lg">🎉 👑 🎟️</span>
              <p className="font-display font-black text-2xl text-amber-300 drop-shadow-[0_2px_8px_rgba(251,191,36,0.9)]">
                تم استلام مكافأة اليوم بنجاح!
              </p>
              <p className="text-xs text-amber-100 font-bold">
                +{todayReward.tickets} تذكرة • +{todayReward.energy} طاقة • +
                {todayReward.coins.toLocaleString()} Xcoins
              </p>
            </div>
          </div>
        )}

        {/* Top Header */}
        <div className="relative bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-600 px-4 py-3 flex items-center justify-between border-b-2 border-[#5C2B0B]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[#1E0F05] flex items-center justify-center text-amber-400 shadow">
              <Flame className="w-5 h-5 fill-amber-400 text-red-500 animate-pulse" />
            </div>
            <div>
              <h2 className="font-display font-black text-sm text-[#1E0F05] leading-tight">
                سلسلة تسجيل الدخول اليومي 🔥
              </h2>
              <p className="text-[10px] text-[#3D1D09] font-bold">
                العب يومياً لزيادة التذاكر المجانية والطاقة والعملات!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/35 text-[#1E0F05] flex items-center justify-center transition"
          >
            <X className="w-4 h-4 stroke-[2.8]" />
          </button>
        </div>

        {/* Current Streak Status Banner */}
        <div className="p-3.5 space-y-3">
          <div className="rounded-2xl bg-gradient-to-r from-purple-950/90 via-indigo-950/80 to-purple-950/90 border border-amber-400/40 p-3 flex items-center justify-between shadow-inner">
            <div className="flex items-center gap-2.5">
              <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 flex items-center justify-center shadow-lg border-2 border-amber-200">
                <Flame className="w-7 h-7 fill-red-500 text-yellow-200 animate-bounce" />
                <span className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-full bg-red-600 text-[9px] font-black text-white border border-amber-300">
                  {currentStreak}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-display font-black text-sm text-amber-300">
                    السلسلة الحالية:
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 font-num font-black text-xs border border-amber-400/50">
                    {currentStreak} {currentStreak === 1 ? 'يوم' : 'أيام'}
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-300 leading-snug mt-0.5">
                  {claimedToday
                    ? '✅ طالبت بمكافأة اليوم. عد غداً لمضاعفة التذاكر!'
                    : '🎉 مكافأتك اليومية جاهزة للمطالبة الآن!'}
                </p>
              </div>
            </div>

            <div className="text-left shrink-0">
              <div className="flex items-center gap-1 text-[9.5px] text-amber-200/80 font-bold justify-end">
                <Clock className="w-3 h-3 text-amber-400" />
                <span>إعادة التعيين بعد:</span>
              </div>
              <span className="font-num font-black text-xs text-amber-300 tracking-wider">
                {timeUntilTomorrow}
              </span>
            </div>
          </div>

          {/* 7-Days Reward Grid */}
          <div className="grid grid-cols-4 gap-2">
            {DAILY_STREAK_REWARDS.slice(0, 4).map((reward) => {
              const isClaimed =
                reward.day <= (claimedToday ? currentStreak : currentStreak);
              const isToday = !claimedToday && reward.day === currentStreak + 1;
              const isLocked = !isClaimed && !isToday;

              return (
                <div
                  key={reward.day}
                  className={`relative rounded-2xl p-2 flex flex-col items-center justify-between text-center border transition-all duration-200 ${
                    isClaimed
                      ? 'bg-slate-900/80 border-emerald-500/50 text-slate-400'
                      : isToday
                      ? 'bg-gradient-to-b from-amber-500/25 via-purple-900/60 to-purple-950 border-2 border-amber-300 ring-2 ring-yellow-400/50 shadow-[0_0_15px_rgba(251,191,36,0.35)] scale-102'
                      : 'bg-black/40 border-purple-500/20 text-slate-400'
                  }`}
                >
                  <span className="font-display font-black text-[10px] text-amber-300">
                    اليوم {reward.day}
                  </span>

                  <div className="my-1 flex items-center justify-center">
                    {isClaimed ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                    ) : isToday ? (
                      <Gift className="w-6 h-6 text-amber-300 animate-pulse" />
                    ) : (
                      <Lock className="w-5 h-5 text-slate-500" />
                    )}
                  </div>

                  <div className="space-y-0.5 w-full">
                    <div className="flex items-center justify-center gap-0.5 text-[9.5px] font-black text-amber-200">
                      <Ticket className="w-2.5 h-2.5 text-amber-400" />
                      <span>+{reward.tickets}</span>
                    </div>
                    <div className="flex items-center justify-center gap-0.5 text-[8.5px] font-bold text-sky-300">
                      <Zap className="w-2.5 h-2.5 text-sky-400" />
                      <span>+{reward.energy}</span>
                    </div>
                  </div>

                  {isClaimed && (
                    <span className="mt-1 px-1 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[8px]">
                      مستلم
                    </span>
                  )}
                  {isToday && (
                    <span className="mt-1 px-1 rounded-full bg-amber-400 text-[#1E0F05] font-black text-[8px] animate-pulse">
                      اليوم!
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Days 5, 6, and Day 7 (Jackpot) */}
          <div className="grid grid-cols-3 gap-2">
            {DAILY_STREAK_REWARDS.slice(4).map((reward) => {
              const isClaimed =
                reward.day <= (claimedToday ? currentStreak : currentStreak);
              const isToday = !claimedToday && reward.day === currentStreak + 1;
              const isLocked = !isClaimed && !isToday;

              return (
                <div
                  key={reward.day}
                  className={`relative rounded-2xl p-2.5 flex flex-col items-center justify-between text-center border transition-all duration-200 ${
                    reward.isJackpot
                      ? isToday
                        ? 'col-span-1 bg-gradient-to-b from-amber-500/40 via-yellow-600/30 to-purple-950 border-2 border-amber-300 ring-2 ring-yellow-300 shadow-[0_0_20px_rgba(251,191,36,0.6)]'
                        : 'col-span-1 bg-gradient-to-b from-amber-950/60 to-purple-950/80 border border-amber-400/50'
                      : isClaimed
                      ? 'bg-slate-900/80 border-emerald-500/50 text-slate-400'
                      : isToday
                      ? 'bg-gradient-to-b from-amber-500/25 via-purple-900/60 to-purple-950 border-2 border-amber-300 ring-2 ring-yellow-400/50 shadow'
                      : 'bg-black/40 border-purple-500/20 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    {reward.isJackpot && (
                      <Crown className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                    )}
                    <span
                      className={`font-display font-black text-[10.5px] ${
                        reward.isJackpot ? 'text-amber-300' : 'text-amber-200'
                      }`}
                    >
                      اليوم {reward.day} {reward.isJackpot ? '👑' : ''}
                    </span>
                  </div>

                  <div className="my-1.5">
                    {isClaimed ? (
                      <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                    ) : reward.isJackpot ? (
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center text-lg shadow-lg border-2 border-white animate-pulse">
                        👑
                      </div>
                    ) : isToday ? (
                      <Gift className="w-7 h-7 text-amber-300 animate-bounce" />
                    ) : (
                      <Lock className="w-6 h-6 text-slate-500" />
                    )}
                  </div>

                  <div className="space-y-0.5 w-full">
                    <div className="flex items-center justify-center gap-1 text-[10px] font-black text-amber-200">
                      <Ticket className="w-3 h-3 text-amber-400" />
                      <span>+{reward.tickets} تذكرة</span>
                    </div>
                    <div className="flex items-center justify-center gap-1 text-[9px] font-bold text-sky-300">
                      <Zap className="w-2.5 h-2.5 text-sky-400" />
                      <span>+{reward.energy} طاقة</span>
                    </div>
                    <div className="text-[8.5px] font-bold text-amber-300 font-num">
                      +{reward.coins.toLocaleString()} 🪙
                    </div>
                  </div>

                  {isClaimed && (
                    <span className="mt-1 px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[8.5px]">
                      مستلم ✅
                    </span>
                  )}
                  {isToday && (
                    <span className="mt-1 px-1.5 py-0.2 rounded-full bg-amber-400 text-[#1E0F05] font-black text-[8.5px] animate-pulse">
                      جاهز للمطالبة!
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Action Claim Button */}
          <div className="pt-1">
            {claimedToday ? (
              <div className="w-full py-3 rounded-2xl bg-slate-900/90 border border-slate-700 text-slate-400 text-center text-xs font-bold flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>
                  تم استلام مكافأة اليوم بنجاح! عد غداً للمكافأة القادمة.
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleClaim}
                disabled={isClaiming}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 active:scale-98 transition text-[#1E0F05] font-display font-black text-sm flex items-center justify-center gap-2 shadow-[0_8px_25px_rgba(245,158,11,0.55)] border-2 border-white"
              >
                <Sparkles className="w-5 h-5 fill-amber-700 text-amber-900" />
                <span>
                  {isClaiming
                    ? 'جاري إضافة المكافآت...'
                    : `مطالبة بمكافأة اليوم ${activeDayIndex} (تذاكر + طاقة + عملات) 🎁`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
