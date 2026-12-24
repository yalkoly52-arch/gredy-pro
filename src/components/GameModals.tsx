import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Smartphone,
  Cloud,
  UploadCloud,
  DownloadCloud,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  X,
  Trophy,
  Gift,
  BookOpen,
  History,
  Sparkles,
  LogOut,
  UserCheck,
  Copy,
  Edit3,
  Users,
  Flame,
  FolderArchive,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  DailyChest,
  DriveSaveFileMetadata,
  OnlineGameRound,
  OnlineProfile,
  OnlineWallet,
  OutcomeFoodId,
} from '../types/game';
import {
  AVATAR_PRESETS,
  FOOD_ITEMS,
  GENERATED_ASSETS,
  OUTCOME_META,
} from '../constants/gameData';
import { FoodArt3D } from './FoodArt3D';

export interface RoundResultModalData {
  roundNumber: number;
  winningItem: OutcomeFoodId;
  multiplier: number;
  totalBet: number;
  winAmount: number;
  netProfit: number;
  winningDishes: string[];
}

interface ConfirmActionState {
  type: 'overwrite_drive' | 'delete_drive';
  file: DriveSaveFileMetadata;
  title: string;
  description: string;
}

interface GameModalsProps {
  activeModal: 'none' | 'rules' | 'chests' | 'history' | 'settings' | 'result';
  onCloseModal: () => void;
  resultData: RoundResultModalData | null;
  onPlayAgainSameBet: () => void;
  // Player Profile & Account Switching
  profile: OnlineProfile;
  wallet: OnlineWallet;
  testAccounts: { profile: OnlineProfile; wallet: OnlineWallet }[];
  onSwitchAccount: (uid: string) => void;
  onUpdateProfile: (displayName: string, avatarUrl: string) => Promise<void>;
  // Daily Chests
  chests: DailyChest[];
  roundsPlayedToday: number;
  todayWon: number;
  onClaimChest: (chestId: string) => void;
  // History
  history: OnlineGameRound[];
  totalWins: number;
  biggestWin: number;
  // Audio & Settings
  isMuted: boolean;
  volume: number;
  vibrationEnabled: boolean;
  onToggleMute: () => void;
  onChangeVolume: (val: number) => void;
  onToggleVibration: () => void;
  // Google Drive Cloud Save
  googleUser: User | null;
  needsAuth: boolean;
  isDriveLoading: boolean;
  driveFiles: DriveSaveFileMetadata[];
  driveStatusMsg: string | null;
  driveErrorMsg: string | null;
  onGoogleLogin: () => void;
  onGoogleLogout: () => void;
  onRefreshDriveFiles: () => void;
  onCreateDriveSave: () => void;
  onLoadDriveSave: (file: DriveSaveFileMetadata) => void;
  onOverwriteDriveSaveConfirmed: (file: DriveSaveFileMetadata) => void;
  onDeleteDriveSaveConfirmed: (file: DriveSaveFileMetadata) => void;
  isLuckyTreatActive?: boolean;
}

export const GameModals: React.FC<GameModalsProps> = ({
  activeModal,
  onCloseModal,
  resultData,
  onPlayAgainSameBet,
  profile,
  wallet,
  testAccounts,
  onSwitchAccount,
  onUpdateProfile,
  chests,
  roundsPlayedToday,
  todayWon,
  onClaimChest,
  history,
  totalWins,
  biggestWin,
  isMuted,
  volume,
  vibrationEnabled,
  onToggleMute,
  onChangeVolume,
  onToggleVibration,
  googleUser,
  needsAuth,
  isDriveLoading,
  driveFiles,
  driveStatusMsg,
  driveErrorMsg,
  onGoogleLogin,
  onGoogleLogout,
  onRefreshDriveFiles,
  onCreateDriveSave,
  onLoadDriveSave,
  onOverwriteDriveSaveConfirmed,
  onDeleteDriveSaveConfirmed,
  isLuckyTreatActive = false,
}) => {
  const [confirmState, setConfirmState] = useState<ConfirmActionState | null>(
    null
  );
  const [chestImgError, setChestImgError] = useState(false);
  const [editName, setEditName] = useState(profile.displayName);
  const [editAvatar, setEditAvatar] = useState(profile.avatarUrl || '🐱');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    setEditName(profile.displayName);
    setEditAvatar(profile.avatarUrl || '🐱');
  }, [profile.displayName, profile.avatarUrl]);

  // Compute chronological player winning streaks across history (oldest -> newest)
  const { historyWithStreaks, currentWinStreak, bestWinStreak } =
    React.useMemo(() => {
      const streaks = new Array<number>(history.length).fill(0);
      let runningStreak = 0;
      let maxStreak = 0;

      for (let i = history.length - 1; i >= 0; i--) {
        if (history[i].totalWin > 0) {
          runningStreak += 1;
          if (runningStreak > maxStreak) {
            maxStreak = runningStreak;
          }
        } else {
          runningStreak = 0;
        }
        streaks[i] = runningStreak;
      }

      return {
        historyWithStreaks: history.map((item, idx) => ({
          item,
          winStreak: streaks[idx],
          isStreakThreeOrMore: streaks[idx] >= 3,
        })),
        currentWinStreak: streaks[0] || 0,
        bestWinStreak: maxStreak,
      };
    }, [history]);

  if (activeModal === 'none') return null;

  const handleDownloadAllFilesZip = () => {
    const link = document.createElement('a');
    link.href = '/api/download/GreedyCat-All-Game-Files.zip';
    link.download = 'GreedyCat-All-Game-Files.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyPlayerId = () => {
    navigator.clipboard?.writeText(profile.playerId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const handleSaveProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setIsSavingProfile(true);
    try {
      await onUpdateProfile(editName.trim(), editAvatar);
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fadeIn"
      role="dialog"
      aria-modal="true"
    >
      {/* Explicit Confirmation Sub-Dialog for Overwrite / Delete on Google Drive */}
      {confirmState && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-amber-900 via-amber-950 to-slate-950 border-4 border-amber-400 p-5 text-white shadow-2xl">
            <div className="flex items-center gap-3 mb-3 text-amber-300">
              <AlertTriangle className="w-7 h-7 shrink-0" />
              <h3 className="text-lg font-extrabold">{confirmState.title}</h3>
            </div>
            <p className="text-sm text-amber-100/90 leading-relaxed mb-5">
              {confirmState.description}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const current = confirmState;
                  setConfirmState(null);
                  if (current.type === 'overwrite_drive') {
                    onOverwriteDriveSaveConfirmed(current.file);
                  } else if (current.type === 'delete_drive') {
                    onDeleteDriveSaveConfirmed(current.file);
                  }
                }}
                className="flex-1 py-2.5 px-4 rounded-xl btn-3d-crimson text-white font-extrabold text-sm"
              >
                نعم، تأكيد
              </button>
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-sm"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. ROUND RESULT MODAL (WIN OR LOSS + SALAD/PIZZA SPECIALS) */}
      {activeModal === 'result' && resultData && (
        <div className={`relative w-full max-w-sm rounded-3xl p-6 text-center text-white shadow-[0_20px_60px_rgba(0,0,0,0.8)] overflow-hidden border-4 ${
          isLuckyTreatActive 
            ? 'bg-gradient-to-b from-[#452c03] via-[#855708] to-[#241902] border-amber-300' 
            : 'bg-gradient-to-b from-sky-900 via-indigo-950 to-slate-950 border-amber-400'
        }`}>
          {resultData.winAmount > 0 && (
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-amber-400/25 blur-2xl pointer-events-none" />
          )}

          <button
            type="button"
            onClick={onCloseModal}
            aria-label="إغلاق"
            className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>نتيجة الجولة #{resultData.roundNumber}</span>
          </div>

          {isLuckyTreatActive && (
            <div className="mb-2">
              <span className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-200 text-[#451A03] text-[10px] font-black uppercase tracking-widest shadow-lg animate-pulse">
                ✨ Lucky Treat ACTIVE (x2 Bonus) ✨
              </span>
            </div>
          )}

          <h2
            className={`text-2xl font-black mb-1 text-outline-dark ${
              resultData.winAmount > 0 ? 'text-amber-300' : 'text-sky-200'
            }`}
          >
            {resultData.winningItem === 'pizza'
              ? '🍕 جاكبوت البيتزا الأسطوري!'
              : resultData.winningItem === 'salad'
              ? '🥗 مكافأة السلطة الجماعية!'
              : resultData.winAmount > 0
              ? '🎉 مبروك! فوز رائع!'
              : '😿 حظاً أوفر في الجولة القادمة!'}
          </h2>

          <p className="text-xs text-sky-200/90 mb-4">
            {resultData.winningItem === 'salad'
              ? 'ظهرت السلطة 🥗 وفازت جميع رهانات الخضروات (×5)!'
              : resultData.winningItem === 'pizza'
              ? 'ظهرت البيتزا 🍕 وفازت جميع رهانات اللحوم بمضاعفاتها الأصلية!'
              : resultData.winAmount > 0
              ? 'اختارت القطة الجشعة طبقك المفضل!'
              : `توقفت العجلة على ${OUTCOME_META[resultData.winningItem]?.nameAr}`}
          </p>

          {/* Winning Dish 3D Display */}
          <div className="relative mx-auto w-28 h-28 rounded-full plate-3d-active flex flex-col items-center justify-center mb-4">
            <FoodArt3D
              foodId={resultData.winningItem}
              className="w-16 h-16"
            />
            <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-red-600 text-white font-num text-xs font-black shadow border border-white">
              {OUTCOME_META[resultData.winningItem]?.nameAr}{' '}
              {OUTCOME_META[resultData.winningItem]?.multiplierLabel}
            </span>
          </div>

          {/* Payout Summary Box */}
          <div className="rounded-2xl bg-slate-900/90 border border-white/15 p-3.5 mb-5 space-y-2 text-sm">
            <div className="flex items-center justify-between text-sky-200">
              <span>إجمالي الرهان:</span>
              <span className="font-num font-bold text-white">
                {resultData.totalBet.toLocaleString()} Xcoins
              </span>
            </div>
            <div className="border-t border-white/10 pt-2 flex items-center justify-between text-base">
              <span className="font-extrabold text-amber-300">
                إجمالي الربح:
              </span>
              <span
                className={`font-num font-black text-lg ${
                  resultData.winAmount > 0
                    ? 'text-emerald-400'
                    : 'text-slate-400'
                }`}
              >
                +{resultData.winAmount.toLocaleString()} Xcoins
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onPlayAgainSameBet}
              className="flex-1 py-3 px-4 rounded-2xl btn-3d-gold text-amber-950 font-black text-sm flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" />
              <span>إعادة نفس الرهان</span>
            </button>
            <button
              type="button"
              onClick={onCloseModal}
              className="py-3 px-4 rounded-2xl btn-3d-blue text-white font-bold text-sm"
            >
              متابعة
            </button>
          </div>
        </div>
      )}

      {/* 2. DAILY REWARD CHESTS MODAL */}
      {activeModal === 'chests' && (
        <div className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-amber-800 via-amber-950 to-slate-950 border-4 border-amber-400 p-5 text-white shadow-2xl max-h-[88vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Gift className="w-6 h-6 text-amber-300" />
              <h2 className="text-lg font-black text-amber-200">
                صناديق الجوائز اليومية
              </h2>
            </div>
            <button
              type="button"
              onClick={onCloseModal}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-black/35 p-3 border border-amber-400/30 mb-4">
            {!chestImgError ? (
              <img
                src={GENERATED_ASSETS.treasureChest}
                alt="صندوق الكنز"
                onError={() => setChestImgError(true)}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-300 shadow-md shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-amber-500/30 border-2 border-amber-300 flex items-center justify-center text-3xl shrink-0">
                🎁
              </div>
            )}
            <div className="text-xs leading-relaxed text-amber-100">
              <p className="font-bold text-amber-300 mb-0.5">
                افتح صناديق الكنز الزرقاء حسب أرباحك اليومية!
              </p>
              <p>
                فائز اليوم الحالي:{' '}
                <span className="font-num font-black text-yellow-300 px-1.5 py-0.5 rounded bg-amber-500/30">
                  {todayWon.toLocaleString()} Xcoins
                </span>
              </p>
              <p className="text-[10px] text-amber-200/80 mt-0.5">
                كلما وصلت أرباحك في (فائز اليوم) إلى 20M ثم 50M ثم 100M ثم 200M ثم 500M يفتح الصندوق الخاص بها!
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {[...chests].reverse().map((chest) => {
              const unlocked = todayWon >= chest.requiredTodayWin;
              const canClaim = unlocked && !chest.claimedToday;
              const pct = Math.min(
                100,
                Math.floor((todayWon / chest.requiredTodayWin) * 100)
              );

              return (
                <div
                  key={chest.id}
                  className={`rounded-2xl p-3.5 border-2 flex items-center justify-between gap-3 ${
                    chest.claimedToday
                      ? 'bg-slate-900/60 border-emerald-500/40 opacity-80'
                      : canClaim
                      ? 'bg-gradient-to-r from-sky-500/30 to-amber-500/25 border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.35)]'
                      : 'bg-slate-900/80 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-sky-400 to-blue-700 flex flex-col items-center justify-center shadow border border-white/60 shrink-0">
                      <span className="text-lg leading-none">🧰</span>
                      <span className="font-num font-black text-[10px] text-white">
                        {chest.labelShort}
                      </span>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-extrabold text-sm text-white">
                        {chest.titleAr}
                      </h3>
                      <p className="text-xs text-amber-300 font-num font-bold">
                        المكافأة: +{chest.rewardCoins.toLocaleString()} Xcoins
                      </p>
                      <p className="text-[11px] text-sky-200 mt-0.5">
                        يفتح عند وصول فائز اليوم إلى:{' '}
                        <strong className="font-num text-white">
                          {chest.requiredTodayWin.toLocaleString()}
                        </strong>{' '}
                        ({pct}%)
                      </p>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                        <div
                          className="h-full bg-gradient-to-r from-sky-400 to-amber-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {chest.claimedToday ? (
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      تم الفتح
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canClaim}
                      onClick={() => onClaimChest(chest.id)}
                      className={`px-3.5 py-2 rounded-xl font-black text-xs shrink-0 ${
                        canClaim
                          ? 'btn-3d-gold text-amber-950 animate-bounce'
                          : 'bg-slate-800 text-slate-400 border border-white/10 cursor-not-allowed'
                      }`}
                    >
                      {canClaim ? 'افتح الصندوق!' : `🔒 ${chest.labelShort}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. ROUND HISTORY & STATS MODAL */}
      {activeModal === 'history' && (
        <div className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-sky-900 via-slate-900 to-slate-950 border-4 border-sky-400 p-5 text-white shadow-2xl max-h-[88vh] flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <History className="w-6 h-6 text-sky-300" />
              <h2 className="text-lg font-black text-sky-200">
                سجل الجولات والإحصائيات
              </h2>
            </div>
            <button
              type="button"
              onClick={onCloseModal}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5 mb-3">
            <div className="rounded-2xl bg-slate-950/70 border border-white/10 p-2 text-center">
              <span className="text-[10px] text-sky-300 block">عدد الفوز</span>
              <span className="font-num font-black text-sm text-white">
                {totalWins}
              </span>
            </div>
            <div className="rounded-2xl bg-slate-950/70 border border-white/10 p-2 text-center">
              <span className="text-[10px] text-amber-300 block">أكبر ربح</span>
              <span className="font-num font-black text-sm text-amber-300">
                {biggestWin.toLocaleString()}
              </span>
            </div>
            <div className="rounded-2xl bg-slate-950/70 border border-white/10 p-2 text-center">
              <span className="text-[10px] text-emerald-300 block">
                إجمالي الجولات
              </span>
              <span className="font-num font-black text-sm text-emerald-300">
                {wallet.roundsPlayed}
              </span>
            </div>
            <div
              className={`rounded-2xl p-2 text-center border ${
                bestWinStreak >= 3
                  ? 'bg-amber-950/80 border-amber-400 shadow-[0_0_12px_rgba(250,204,21,0.45)]'
                  : 'bg-slate-950/70 border-white/10'
              }`}
            >
              <span className="text-[10px] text-yellow-300 block">
                أعلى سلسلة
              </span>
              <span className="font-num font-black text-sm text-yellow-300">
                🔥 ×{bestWinStreak}
              </span>
            </div>
          </div>

          {bestWinStreak >= 3 && (
            <div className="mb-3 rounded-2xl bg-gradient-to-r from-amber-500/25 via-emerald-500/25 to-amber-500/25 border border-amber-400/70 px-3 py-2 flex items-center justify-between text-xs shadow-[0_0_18px_rgba(250,204,21,0.3)]">
              <div className="flex items-center gap-1.5 font-black text-amber-200">
                <Flame className="w-4 h-4 text-amber-400 fill-amber-400 animate-bounce" />
                <span>
                  {currentWinStreak >= 3
                    ? `سلسلة انتصارات نشطة الآن: ${currentWinStreak} جولات فوز متتالية!`
                    : `تم تحقيق سلسلة فوز متتالية (×${bestWinStreak}) متوهجة باللون الذهبي!`}
                </span>
              </div>
              <span className="font-num font-black text-[11px] text-emerald-300">
                +Glow ✨
              </span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 py-1 px-0.5">
            {historyWithStreaks.length === 0 ? (
              <p className="text-center text-sm text-slate-400 py-8">
                لا توجد جولات مسجلة بعد. ابدأ اللعب الآن!
              </p>
            ) : (
              historyWithStreaks.map(
                ({ item, winStreak, isStreakThreeOrMore }, index) => {
                  const meta =
                    OUTCOME_META[item.winningItem] || OUTCOME_META.tomato;
                  const isWin = item.totalWin > 0;
                  return (
                    <div
                      key={`${item.roundId}-${item.roundNumber}-${index}`}
                      className={`rounded-2xl p-2.5 flex items-center justify-between gap-2 transition-all duration-300 ${
                        isStreakThreeOrMore
                          ? 'animate-win-streak-entry bg-gradient-to-r from-amber-950/90 via-emerald-950/85 to-amber-950/90 border-2 border-amber-400 hover:scale-[1.035]'
                          : isWin
                          ? 'bg-slate-950/80 border border-emerald-500/35 hover:border-emerald-400/60'
                          : 'bg-slate-950/65 border border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-10 h-10 rounded-full plate-3d flex items-center justify-center shrink-0 ${
                            isStreakThreeOrMore
                              ? 'animate-win-streak-orb ring-2 ring-amber-300'
                              : ''
                          }`}
                        >
                          <FoodArt3D
                            foodId={item.winningItem}
                            className="w-7 h-7"
                          />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-xs text-white">
                              جولة #{item.roundNumber} — {meta.nameAr}
                            </span>
                            <span className="px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-300 font-num text-[10px] font-bold">
                              {meta.multiplierLabel}
                            </span>
                            {isStreakThreeOrMore && (
                              <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 text-slate-950 font-num text-[10px] font-black flex items-center gap-0.5 shadow-[0_0_10px_rgba(250,204,21,0.8)]">
                                <Flame className="w-3 h-3 fill-red-600 text-red-600" />
                                <span>سلسلة فوز ×{winStreak}</span>
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-300 block mt-0.5">
                            الرهان: {item.totalBet.toLocaleString()} Xcoins •{' '}
                            {new Date(item.createdAt).toLocaleTimeString(
                              'ar-EG'
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="text-left font-num shrink-0">
                        <span
                          className={`text-xs font-black block ${
                            isStreakThreeOrMore
                              ? 'text-yellow-300 drop-shadow-[0_0_8px_rgba(250,204,21,0.9)]'
                              : isWin
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {isWin
                            ? `+${item.totalWin.toLocaleString()}`
                            : `-${item.totalBet.toLocaleString()}`}{' '}
                          Xcoins
                        </span>
                        {isStreakThreeOrMore && (
                          <span className="text-[9px] font-bold text-emerald-300 block">
                            ✨ توهج الانتصار المتتالي
                          </span>
                        )}
                      </div>
                    </div>
                  );
                }
              )
            )}
          </div>
        </div>
      )}

      {/* 4. GAME RULES & FINAL FOOD SYSTEM MODAL */}
      {activeModal === 'rules' && (
        <div className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-indigo-900 via-slate-900 to-slate-950 border-4 border-amber-400 p-5 text-white shadow-2xl max-h-[88vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-amber-300" />
              <h2 className="text-lg font-black text-amber-200">
                قواعد GREEDY CAT ONLINE والمضاعفات
              </h2>
            </div>
            <button
              type="button"
              onClick={onCloseModal}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-sky-100">
            <div className="rounded-2xl bg-slate-950/60 p-3.5 border border-white/10">
              <h3 className="font-extrabold text-amber-300 text-sm mb-1.5">
                🎮 نظام اللعب السحابي الموثوق (Server-Authoritative)
              </h3>
              <ul className="list-disc list-inside space-y-1">
                <li>
                  اختر قيمة عملة الرهان (10، 50، 100، 500، 1000) ثم اضغط على أي
                  طبق لوضع رهانك، أو راهن على عدة أطباق معاً في نفس الجولة.
                </li>
                <li>
                  يتم حساب النتيجة والمضاعفات وتحديث محفظة{' '}
                  <strong className="text-amber-300">Xcoins</strong> في الخادم
                  الموثوق (Backend) مباشرةً.
                </li>
              </ul>
            </div>

            {/* Ultra-Rare Golden Fish Jackpot Special Rule Card */}
            <div className="rounded-2xl bg-gradient-to-r from-amber-950/90 via-yellow-950/80 to-amber-950/90 p-3.5 border-2 border-amber-400 shadow-[0_0_18px_rgba(250,204,21,0.35)]">
              <div className="flex items-center gap-2.5 mb-1">
                <FoodArt3D foodId="golden_fish" className="w-10 h-10 shrink-0" />
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-black text-yellow-300 text-sm">
                      👑 سمكة الجاكبوت الذهبية (Golden Fish Jackpot)
                    </h4>
                    <span className="px-1.5 py-0.2 rounded-full bg-red-600 text-white font-num font-black text-[9px] animate-bounce">
                      ×100
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-100/90 mt-0.5 leading-relaxed">
                    تظهر باحتمالية نادرة ومثيرة في أحد الأطباق الثمانية على العجلة بهالة ذهبية وتاج ملكي، وتمنح الفائز مضاعفاً أسطورياً خارقاً <strong>×100</strong> يضاعف الرهان مئة ضعف فوراً!
                  </p>
                </div>
              </div>
            </div>

            {/* Special Salad & Pizza Rules */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-emerald-950/60 p-3 border border-emerald-400/40">
                <div className="flex items-center gap-2 mb-1">
                  <FoodArt3D foodId="salad" className="w-8 h-8" />
                  <h4 className="font-black text-emerald-300 text-sm">
                    السلطة 🥗 (نادر)
                  </h4>
                </div>
                <p className="text-[11px] text-emerald-100">
                  عند ظهور السلطة تفوز جميع رهانات الخضروات:{' '}
                  <strong>الطماطم 🍅، الفلفل 🌶️، الجزر 🥕، الذرة 🌽</strong>{' '}
                  ويحسب كل رهان بمضاعفه <strong>×5</strong>!
                </p>
              </div>

              <div className="rounded-2xl bg-rose-950/60 p-3 border border-rose-400/40">
                <div className="flex items-center gap-2 mb-1">
                  <FoodArt3D foodId="pizza" className="w-8 h-8" />
                  <h4 className="font-black text-amber-300 text-sm">
                    البيتزا 🍕 (نادر جداً)
                  </h4>
                </div>
                <p className="text-[11px] text-rose-100">
                  عند ظهور البيتزا تفوز جميع رهانات اللحوم:{' '}
                  <strong>السمك ×25، البقرة ×15، الجمبري ×10، الكتكوت ×45</strong>{' '}
                  بمضاعفاتها الأصلية!
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-950/60 p-3.5 border border-white/10">
              <h3 className="font-extrabold text-amber-300 text-sm mb-2">
                🍽️ جدول الأطباق الثمانية والمضاعفات
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {FOOD_ITEMS.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-white/5 p-2 border border-white/10 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <FoodArt3D foodId={item.id} className="w-7 h-7" />
                      <div>
                        <span className="font-bold text-white block text-xs">
                          {item.nameAr}
                        </span>
                        <span className="text-[10px] text-sky-300">
                          {item.category === 'veg' ? '🥗 خضار' : '🍖 لحوم'}
                        </span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-300 font-num font-black text-xs">
                      ×{item.multiplier}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. PROFILE, GOOGLE ACCOUNT, TEST ACCOUNTS & CLOUD SAVE MODAL */}
      {activeModal === 'settings' && (
        <div className="relative w-full max-w-md rounded-3xl bg-gradient-to-b from-slate-800 via-slate-900 to-slate-950 border-4 border-amber-400 p-5 text-white shadow-2xl max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-amber-300">
              ⚙️ الحساب الشخصي والإعدادات
            </h2>
            <button
              type="button"
              onClick={onCloseModal}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-4">
            {/* Permanent Player ID & Profile Editor (Section 3) */}
            <div className="rounded-2xl bg-gradient-to-b from-indigo-950/90 to-slate-950 p-4 border-2 border-indigo-400/40 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border-2 border-amber-300 flex items-center justify-center text-2xl">
                    {profile.avatarUrl && profile.avatarUrl.startsWith('http') ? (
                      <img
                        src={profile.avatarUrl}
                        alt={profile.displayName}
                        className="w-full h-full rounded-2xl object-cover"
                      />
                    ) : (
                      <span>{profile.avatarUrl || '🐱'}</span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-white">
                      {profile.displayName}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="font-num text-xs font-black text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-md border border-amber-400/30">
                        {profile.playerId}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyPlayerId}
                        className="text-[11px] px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-sky-200 flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedId ? 'تم النسخ!' : 'نسخ ID'}</span>
                      </button>
                    </div>
                  </div>
                </div>
                <span className="px-2 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold">
                  ● متصل أونلاين
                </span>
              </div>

              <form onSubmit={handleSaveProfileSubmit} className="space-y-2.5 pt-2 border-t border-white/10">
                <div>
                  <label className="text-[11px] font-bold text-sky-200 block mb-1">
                    تغيير اسم اللاعب وصورته الرمزية:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      maxLength={40}
                      className="flex-1 rounded-xl bg-slate-900 border border-white/15 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                      placeholder="اسم اللاعب"
                    />
                    <button
                      type="submit"
                      disabled={isSavingProfile}
                      className="px-3 py-1.5 rounded-xl btn-3d-gold text-amber-950 font-black text-xs flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{isSavingProfile ? '...' : 'حفظ'}</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {AVATAR_PRESETS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setEditAvatar(emoji)}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-base border transition-transform ${
                        editAvatar === emoji
                          ? 'bg-amber-400/30 border-amber-300 scale-110'
                          : 'bg-slate-900 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </form>
            </div>

            {/* Automatic Permanent Account Status */}
            <div className="rounded-2xl bg-slate-950/80 p-3 border border-emerald-400/30 flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-300 text-xs font-extrabold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>حسابك التلقائي مفعل ومحفوظ تلقائياً على هذا الجهاز</span>
              </div>
              <span className="font-num text-[10px] font-black text-amber-300 bg-white/5 px-2 py-0.5 rounded-lg border border-white/10">
                {profile.playerId}
              </span>
            </div>

            {/* Google OAuth & Google Drive Cloud Backup Section */}
            <div className="rounded-2xl bg-gradient-to-b from-sky-950 to-slate-950 p-4 border-2 border-sky-400/40 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cloud className="w-5 h-5 text-sky-300" />
                  <h3 className="font-black text-sm text-sky-200">
                    حساب Google & الحفظ السحابي (Drive)
                  </h3>
                </div>
                {googleUser && !needsAuth && (
                  <button
                    type="button"
                    onClick={onGoogleLogout}
                    className="text-xs text-rose-300 hover:text-rose-200 flex items-center gap-1"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>خروج</span>
                  </button>
                )}
              </div>

              {needsAuth ? (
                <div className="flex flex-col items-center pt-1">
                  <button
                    type="button"
                    onClick={onGoogleLogin}
                    disabled={isDriveLoading}
                    className="gsi-material-button w-full max-w-[260px]"
                  >
                    <div className="gsi-material-button-state" />
                    <div className="gsi-material-button-content-wrapper">
                      <div className="gsi-material-button-icon">
                        <svg
                          version="1.1"
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 48 48"
                          style={{ display: 'block' }}
                        >
                          <path
                            fill="#EA4335"
                            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                          />
                          <path
                            fill="#4285F4"
                            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                          />
                          <path
                            fill="#34A853"
                            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                          />
                        </svg>
                      </div>
                      <span className="gsi-material-button-contents">
                        Sign in with Google
                      </span>
                    </div>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between bg-slate-900/90 px-3 py-2 rounded-xl border border-white/10 text-xs">
                    <span className="text-sky-200 truncate">
                      {googleUser?.displayName || googleUser?.email || 'حساب Google متصل'}
                    </span>
                    <button
                      type="button"
                      onClick={onRefreshDriveFiles}
                      disabled={isDriveLoading}
                      className="text-sky-300 hover:text-white flex items-center gap-1"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          isDriveLoading ? 'animate-spin' : ''
                        }`}
                      />
                      <span>تحديث</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onCreateDriveSave}
                    disabled={isDriveLoading}
                    className="w-full py-2 px-3 rounded-xl btn-3d-emerald text-emerald-950 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>حفظ نسخة احتياطية في Google Drive</span>
                  </button>

                  {driveFiles.length > 0 && (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {driveFiles.map((file) => (
                        <div
                          key={file.id}
                          className="rounded-xl bg-slate-900/90 p-2 border border-white/10 flex items-center justify-between gap-2"
                        >
                          <p className="text-[11px] font-bold text-white truncate">
                            {file.name}
                          </p>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onLoadDriveSave(file)}
                              className="p-1.5 rounded-lg bg-sky-500/20 text-sky-300"
                              title="استعادة"
                            >
                              <DownloadCloud className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  type: 'overwrite_drive',
                                  file,
                                  title: 'تأكيد استبدال النسخة السحابية',
                                  description: `هل تريد تحديث الملف "${file.name}" ببياناتك الحالية؟`,
                                })
                              }
                              className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300"
                              title="تحديث"
                            >
                              <UploadCloud className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  type: 'delete_drive',
                                  file,
                                  title: 'تأكيد حذف النسخة السحابية',
                                  description: `هل أنت متأكد من حذف "${file.name}" من Google Drive؟`,
                                })
                              }
                              className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300"
                              title="حذف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {driveStatusMsg && (
                <p className="text-[11px] text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-xl px-3 py-1.5">
                  {driveStatusMsg}
                </p>
              )}
              {driveErrorMsg && (
                <p className="text-[11px] text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-1.5">
                  {driveErrorMsg}
                </p>
              )}
            </div>

            {/* Sound & Vibration Controls */}
            <div className="rounded-2xl bg-slate-950/70 p-3.5 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {isMuted ? (
                    <VolumeX className="w-5 h-5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-emerald-400" />
                  )}
                  <span className="text-sm font-bold">المؤثرات الصوتية</span>
                </div>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`px-3 py-1 rounded-xl font-bold text-xs ${
                    isMuted
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  }`}
                >
                  {isMuted ? 'مكتوم' : 'مفعل'}
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>مستوى الصوت</span>
                  <span className="font-num font-bold">
                    {Math.round(volume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-sky-400" />
                  <span className="text-sm font-bold">اهتزاز الهاتف</span>
                </div>
                <button
                  type="button"
                  onClick={onToggleVibration}
                  className={`px-3 py-1 rounded-xl font-bold text-xs ${
                    vibrationEnabled
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                      : 'bg-slate-800 text-slate-400 border border-white/10'
                  }`}
                >
                  {vibrationEnabled ? 'مفعل' : 'متوقف'}
                </button>
              </div>
            </div>

            {/* Download All Game Files Full Archive */}
            <div className="rounded-2xl bg-slate-950/70 p-3.5 border border-amber-400/40 space-y-2">
              <div className="flex items-center gap-2">
                <FolderArchive className="w-5 h-5 text-amber-300" />
                <h3 className="font-extrabold text-sm text-amber-200">
                  تنزيل ملفات اللعبة كلها (ZIP شامل)
                </h3>
              </div>
              <p className="text-[11px] text-slate-300">
                قم بتنزيل أرشيف ZIP يحتوي على جميع ملفات المشروع البرمجية + نسخة
                الأوفلاين + ملف الـ APK.
              </p>
              <button
                type="button"
                onClick={handleDownloadAllFilesZip}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-105 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow"
              >
                <FolderArchive className="w-4 h-4" />
                <span>تنزيل ملفات اللعبة كلها (GreedyCat-All-Game-Files.zip)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
