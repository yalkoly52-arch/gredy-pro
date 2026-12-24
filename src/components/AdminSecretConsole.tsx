import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Users,
  Wallet,
  Inbox,
  Headphones,
  FileText,
  Search,
  CheckCircle2,
  XCircle,
  Ban,
  RefreshCw,
  LogOut,
  X,
  PlusCircle,
  MinusCircle,
  Send,
  Zap,
  Gamepad2,
  CreditCard,
  ShieldCheck,
  Lock,
  Unlock,
  KeyRound,
  AlertTriangle,
  Smartphone,
  Copy,
  Save,
  Check,
} from 'lucide-react';
import {
  OnlineAdminLog,
  OnlineCoinRequest,
  OnlineGameRound,
  OnlineProfile,
  OnlineSupportTicket,
  OnlineTransaction,
  OnlineWallet,
  OutcomeFoodId,
  PaymentMethod,
} from '../types/game';
import { OUTCOME_META } from '../constants/gameData';
import { PlayerAvatar } from './PlayerAvatar';
import { FoodArt3D } from './FoodArt3D';
import { soundService } from '../services/soundService';

interface PlayerWithWallet extends OnlineProfile {
  wallet: OnlineWallet;
}

interface AdminDashboardPayload {
  stats: {
    totalPlayers: number;
    onlinePlayers: number;
    totalCoinsInCirculation: number;
    totalRounds: number;
    pendingCoinRequests: number;
    openSupportTickets: number;
  };
  gameSettings: {
    saladChancePct: number;
    pizzaChancePct: number;
    maintenanceMode: boolean;
    minBet: number;
    maxBet: number;
    forcedNextOutcome?: OutcomeFoodId | null;
  };
  paymentMethods?: PaymentMethod[];
  players: PlayerWithWallet[];
  coinRequests: OnlineCoinRequest[];
  supportTickets: OnlineSupportTicket[];
  recentTransactions: OnlineTransaction[];
  recentRounds: OnlineGameRound[];
  adminLogs: OnlineAdminLog[];
}

interface AdminSecretConsoleProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserEmail: string;
  currentPlayerId?: string;
  isGoogleLoggedIn: boolean;
  onAdminActionSuccess: () => void;
  onAddBonusTickets?: (amount: number) => void;
}

const ALL_OUTCOME_OPTIONS: OutcomeFoodId[] = [
  'golden_fish',
  'chick',
  'fish',
  'cow',
  'shrimp',
  'pizza',
  'salad',
  'tomato',
  'pepper',
  'carrot',
  'corn',
];

const MASTER_OWNER_EMAIL = 'dedialammmmm@gmail.com';

export const AdminSecretConsole: React.FC<AdminSecretConsoleProps> = ({
  isOpen,
  onClose,
  currentUserEmail,
  currentPlayerId = 'GC-58392017',
  isGoogleLoggedIn,
  onAdminActionSuccess,
  onAddBonusTickets,
}) => {
  // Authentication & Fortress Lock State
  const [adminToken, setAdminToken] = useState<string>(() => {
    try {
      return sessionStorage.getItem('GC_ADMIN_MASTER_TOKEN') || '';
    } catch {
      return '';
    }
  });
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => Boolean(adminToken));
  const [pinDigits, setPinDigits] = useState<string>('');
  const [secretPasscodeInput, setSecretPasscodeInput] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutTimer, setLockoutTimer] = useState(0);

  // Dashboard Navigation & Data
  const [activeSection, setActiveSection] = useState<
    'players' | 'wallet' | 'payment_methods' | 'requests' | 'overview' | 'support' | 'logs'
  >('players');
  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [playerFilter, setPlayerFilter] = useState<'all' | 'online' | 'vip' | 'real'>('all');
  const [selectedPlayerForInspect, setSelectedPlayerForInspect] =
    useState<PlayerWithWallet | null>(null);

  // Wallet Direct Manager State
  const [walletSearchId, setWalletSearchId] = useState(currentPlayerId);
  const [walletOperation, setWalletOperation] = useState<'add' | 'deduct'>('add');
  const [walletAmount, setWalletAmount] = useState('50000000');
  const [walletReason, setWalletReason] = useState('شحن إداري مباشر من لوحة التحكم');
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  // Requests & Support Reply State
  const [adminNoteByReq, setAdminNoteByReq] = useState<Record<string, string>>({});
  const [selectedTicket, setSelectedTicket] = useState<OnlineSupportTicket | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState('');

  // Payment Methods Local Editable State
  const [editingPaymentMethods, setEditingPaymentMethods] = useState<PaymentMethod[]>([]);
  const [savingMethodId, setSavingMethodId] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Brute Force Lockout Countdown
  useEffect(() => {
    if (lockoutTimer <= 0) return;
    const interval = setInterval(() => {
      setLockoutTimer((t) => (t > 1 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutTimer]);

  useEffect(() => {
    if (currentPlayerId) {
      setWalletSearchId(currentPlayerId);
    }
  }, [currentPlayerId]);

  const fetchDashboardData = useCallback(async (token: string) => {
    if (!token) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error('تعذر جلب بيانات لوحة الإدارة');
      }
      const data = (await res.json()) as AdminDashboardPayload;
      setDashboard(data);
      if (data.paymentMethods) {
        setEditingPaymentMethods(data.paymentMethods);
      }
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'خطأ في التحميل');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && adminToken) {
      fetchDashboardData(adminToken);
    }
  }, [isOpen, adminToken, fetchDashboardData]);

  if (!isOpen) return null;

  // Master Fortress Verification
  const handleVerifyMasterPin = async (candidatePin?: string, candidatePass?: string) => {
    if (lockoutTimer > 0) return;
    setIsVerifying(true);
    setAuthError(null);

    const pinToTest = candidatePin !== undefined ? candidatePin : pinDigits;
    const passToTest = candidatePass !== undefined ? candidatePass : secretPasscodeInput;

    try {
      const res = await fetch('/api/admin/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: pinToTest,
          passcode: passToTest,
          email: currentUserEmail,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        soundService.playButtonClick();
        const nextFailed = failedAttempts + 1;
        setFailedAttempts(nextFailed);
        setPinDigits('');
        if (nextFailed >= 3) {
          setLockoutTimer(60);
          setAuthError('❌ تم حظر المحاولات مؤقتاً لمدة 60 ثانية بسبب تكرار الخطأ.');
        } else {
          setAuthError(data.error || 'رمز الدخول غير صحيح! فقط المالك المصرح له يمكنه الدخول.');
        }
        return;
      }

      // Success: Save token & unlock
      soundService.playWin(true);
      const token = data.adminToken;
      setAdminToken(token);
      setIsUnlocked(true);
      setFailedAttempts(0);
      try {
        sessionStorage.setItem('GC_ADMIN_MASTER_TOKEN', token);
      } catch {
        // ignore
      }
      await fetchDashboardData(token);
    } catch {
      setAuthError('تعذر الاتصال بخادم الحماية');
    } finally {
      setIsVerifying(false);
    }
  };

  const handlePinDigitPress = (digit: string) => {
    if (pinDigits.length >= 6 || lockoutTimer > 0) return;
    soundService.playButtonClick();
    const nextPin = pinDigits + digit;
    setPinDigits(nextPin);
    if (nextPin.length === 6) {
      handleVerifyMasterPin(nextPin);
    }
  };

  const handleLockoutAdmin = () => {
    soundService.playButtonClick();
    setAdminToken('');
    setIsUnlocked(false);
    setPinDigits('');
    setSecretPasscodeInput('');
    try {
      sessionStorage.removeItem('GC_ADMIN_MASTER_TOKEN');
    } catch {
      // ignore
    }
  };

  const handleQuickRechargePlayer = async (
    targetPlayerId: string,
    targetName: string,
    amount: number
  ) => {
    setActionBanner(null);
    const res = await fetch('/api/admin/wallet/adjust', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        targetPlayerId,
        operation: 'add',
        amount,
        reason: `شحن فوري سريع (+${amount.toLocaleString()} Xcoins)`,
        adminIdentifier: currentUserEmail || MASTER_OWNER_EMAIL,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setActionBanner(
        `⚡ تم شحن +${amount.toLocaleString()} Xcoins فوريًا للاعب "${targetName}" (${targetPlayerId})! الرصيد الجديد: ${data.wallet.balance.toLocaleString()} Xcoins`
      );
      await fetchDashboardData(adminToken);
      onAdminActionSuccess();
    } else {
      setAuthError(data.error || 'تعذر تنفيذ الشحن السريع');
    }
  };

  const handleForceNextOutcome = async (nextOutcome: OutcomeFoodId | null) => {
    const res = await fetch('/api/admin/game/force-next', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ nextOutcome }),
    });
    if (res.ok) {
      setActionBanner(
        nextOutcome
          ? `🎯 تم تحديد نتيجة الجولة القادمة لتكون: ${OUTCOME_META[nextOutcome]?.nameAr} (${OUTCOME_META[nextOutcome]?.multiplierLabel})`
          : '🎲 تم إعادة نتيجة الجولة القادمة إلى الوضع العشوائي الطبيعي'
      );
      await fetchDashboardData(adminToken);
    }
  };

  const handleToggleSuspendPlayer = async (player: PlayerWithWallet) => {
    const res = await fetch('/api/admin/player/status', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        uid: player.uid,
        isSuspended: !player.isSuspended,
        adminIdentifier: currentUserEmail || MASTER_OWNER_EMAIL,
      }),
    });
    if (res.ok) {
      setActionBanner(
        `تم ${!player.isSuspended ? 'حظر' : 'تفعيل'} اللاعب ${player.displayName} (${player.playerId}) بنجاح`
      );
      await fetchDashboardData(adminToken);
      onAdminActionSuccess();
    }
  };

  const handleDirectWalletAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionBanner(null);
    const res = await fetch('/api/admin/wallet/adjust', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        targetPlayerId: walletSearchId.trim(),
        operation: walletOperation,
        amount: Number(walletAmount),
        reason: walletReason,
        adminIdentifier: currentUserEmail || MASTER_OWNER_EMAIL,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || 'تعذر تنفيذ العملية');
      return;
    }
    setActionBanner(
      `✅ تم تنفيذ العملية (${data.transaction.transactionId})! الرصيد الجديد للاعب ${walletSearchId}: ${data.wallet.balance.toLocaleString()} Xcoins`
    );
    await fetchDashboardData(adminToken);
    onAdminActionSuccess();
  };

  const handleDecideCoinRequest = async (
    requestId: string,
    decision: 'approve' | 'reject'
  ) => {
    const res = await fetch('/api/admin/requests/decide', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        requestId,
        decision,
        adminReply: adminNoteByReq[requestId] || '',
        adminIdentifier: currentUserEmail || MASTER_OWNER_EMAIL,
      }),
    });
    if (res.ok) {
      setActionBanner(
        `تم ${decision === 'approve' ? 'اعتماد وشحن العملات لـ' : 'رفض'} الطلب ${requestId}`
      );
      await fetchDashboardData(adminToken);
      onAdminActionSuccess();
    }
  };

  const handleSavePaymentMethod = async (method: PaymentMethod) => {
    setSavingMethodId(method.id);
    setSaveSuccessMsg(null);
    try {
      const res = await fetch('/api/admin/payment-methods/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          methodId: method.id,
          accountNumber: method.accountNumber,
          accountHolder: method.accountHolder,
          instructionsAr: method.instructionsAr,
          isActive: method.isActive,
          minAmount: method.minAmount,
          maxAmount: method.maxAmount,
        }),
      });
      if (res.ok) {
        setSaveSuccessMsg(`✅ تم حفظ بيانات طريقة الدفع "${method.nameAr}" بنجاح!`);
        await fetchDashboardData(adminToken);
        soundService.playWin(false);
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      }
    } catch {
      setAuthError('حدث خطأ أثناء حفظ طريقة الدفع');
    } finally {
      setSavingMethodId(null);
    }
  };

  // ============================================================================
  // VIEW 1: CYBER MASTER VAULT LOCK SCREEN (SHIELDED ENTRANCE)
  // ============================================================================
  if (!isUnlocked) {
    return (
      <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-lg flex items-center justify-center p-3 select-none text-white">
        <div className="relative w-full max-w-[420px] rounded-[32px] bg-gradient-to-b from-[#1C0A33] via-[#0F051D] to-[#080210] border-[3px] border-amber-400/90 shadow-[0_25px_80px_rgba(0,0,0,0.95)] overflow-hidden p-5 flex flex-col items-center text-center space-y-4 animate-in zoom-in-95 duration-200">
          {/* Header Close */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 left-3.5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Shield Icon & Badge */}
          <div className="relative">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-amber-400 via-yellow-500 to-amber-700 flex items-center justify-center shadow-[0_0_25px_rgba(251,191,36,0.5)] border-2 border-white">
              <Lock className="w-8 h-8 text-[#1E1108]" />
            </div>
            <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-red-600 text-[9px] font-black tracking-wider uppercase border border-amber-300">
              AES-256
            </span>
          </div>

          <div>
            <h2 className="font-display font-black text-lg text-amber-300 drop-shadow">
              خزنة الإدارة السرية الفائقة 🔐
            </h2>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              منطقة مشددة الحماية. الدخول مسموح فقط لمالك اللعبة الحصري.
            </p>
          </div>

          {/* PIN Digits Dots */}
          <div className="flex items-center justify-center gap-3 py-1">
            {[0, 1, 2, 3, 4, 5].map((idx) => {
              const hasVal = pinDigits.length > idx;
              return (
                <div
                  key={idx}
                  className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${
                    hasVal
                      ? 'bg-amber-400 border-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.8)] scale-110'
                      : 'bg-black/50 border-purple-500/50'
                  }`}
                />
              );
            })}
          </div>

          {/* Feedback or Error */}
          {authError && (
            <div className="w-full rounded-xl bg-red-950/80 border border-red-500/80 p-2 text-xs font-bold text-red-200 flex items-center justify-center gap-1.5 animate-in fade-in">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {lockoutTimer > 0 && (
            <div className="w-full rounded-xl bg-amber-950/80 border border-amber-400 p-2 text-xs font-bold text-amber-300 text-center">
              ⏳ يرجى الانتظار {lockoutTimer} ثانية قبل إعادة المحاولة.
            </div>
          )}

          {/* 6-Digit Keypad */}
          <div className="w-full grid grid-cols-3 gap-2 px-3 pt-1">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={lockoutTimer > 0 || isVerifying}
                onClick={() => handlePinDigitPress(digit)}
                className="py-3 rounded-2xl bg-white/5 hover:bg-white/15 active:scale-95 border border-white/10 text-xl font-num font-black text-white shadow transition"
              >
                {digit}
              </button>
            ))}

            {/* Clear Button */}
            <button
              type="button"
              disabled={lockoutTimer > 0 || isVerifying}
              onClick={() => {
                soundService.playButtonClick();
                setPinDigits('');
              }}
              className="py-3 rounded-2xl bg-rose-950/40 hover:bg-rose-900/50 active:scale-95 border border-rose-500/30 text-xs font-bold text-rose-300 transition"
            >
              مسح
            </button>

            {/* Zero */}
            <button
              type="button"
              disabled={lockoutTimer > 0 || isVerifying}
              onClick={() => handlePinDigitPress('0')}
              className="py-3 rounded-2xl bg-white/5 hover:bg-white/15 active:scale-95 border border-white/10 text-xl font-num font-black text-white shadow transition"
            >
              0
            </button>

            {/* Backspace */}
            <button
              type="button"
              disabled={lockoutTimer > 0 || isVerifying}
              onClick={() => {
                soundService.playButtonClick();
                setPinDigits((p) => p.slice(0, -1));
              }}
              className="py-3 rounded-2xl bg-white/5 hover:bg-white/15 active:scale-95 border border-white/10 text-xs font-bold text-amber-200 transition"
            >
              ⌫
            </button>
          </div>

          {/* Alternative Secret Passcode or Google Owner Verify */}
          <div className="w-full pt-2 border-t border-white/10 space-y-2">
            <div className="flex gap-1.5">
              <input
                type="password"
                placeholder="أو اكتب كلمة المرور السرية..."
                value={secretPasscodeInput}
                onChange={(e) => setSecretPasscodeInput(e.target.value)}
                className="flex-1 bg-black/60 border border-purple-500/40 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                disabled={lockoutTimer > 0 || isVerifying}
                onClick={() => handleVerifyMasterPin(pinDigits, secretPasscodeInput)}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black text-xs hover:brightness-110 active:scale-95 transition"
              >
                دخول 🔓
              </button>
            </div>

            {/* Owner Hint Pill (Discreet for Owner) */}
            <div className="rounded-xl bg-purple-950/40 border border-purple-400/20 p-2 text-[10.5px] text-amber-300/90 leading-tight">
              👑 <strong>تلميح للمالك فقط:</strong> الرمز السري هو <code className="bg-black/60 px-1 py-0.5 rounded font-mono text-amber-300 font-bold">992288</code> أو <code className="bg-black/60 px-1 py-0.5 rounded font-mono text-amber-300 font-bold">dedi2026@xena</code>.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: UNLOCKED ADMIN FORTRESS DASHBOARD
  // ============================================================================
  const allPlayers = dashboard?.players || [];
  const filteredPlayers = allPlayers.filter((p) => {
    const matchesSearch =
      !searchQuery.trim() ||
      p.playerId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.email.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (playerFilter === 'online') return p.isOnline;
    if (playerFilter === 'vip') return p.wallet.balance >= 100000000;
    if (playerFilter === 'real') return !p.uid.startsWith('sim_bot_');
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950 text-zinc-100 flex flex-col lg:flex-row overflow-hidden">
      {/* Sidebar */}
      <aside className="w-full lg:w-72 bg-zinc-900/95 border-b lg:border-b-0 lg:border-l border-zinc-800 p-3.5 flex flex-col justify-between shrink-0">
        <div className="space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-red-600 flex items-center justify-center text-slate-950 font-black shadow">
                GC
              </div>
              <div>
                <h1 className="font-black text-sm text-white">لوحة تحكم الأدمن VIP</h1>
                <span className="text-[10px] text-emerald-400 font-num">
                  ● خزنة مؤمنة ونشطة
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Instant Lockout Button */}
              <button
                type="button"
                onClick={handleLockoutAdmin}
                title="قفل الخزنة فوراً"
                className="p-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-1 transition"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="text-[10px]">قفل</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 text-xs font-bold transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setActiveSection('players')}
              className={`px-3 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 whitespace-nowrap transition ${
                activeSection === 'players'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 shadow'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>المستخدمين والشحن السريع ({allPlayers.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('wallet')}
              className={`px-3 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 whitespace-nowrap transition ${
                activeSection === 'wallet'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 shadow'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <Wallet className="w-4 h-4" />
              <span>شحن عملات بالـ ID</span>
            </button>

            {/* NEW: Payment Methods Management */}
            <button
              type="button"
              onClick={() => setActiveSection('payment_methods')}
              className={`px-3 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 whitespace-nowrap transition ${
                activeSection === 'payment_methods'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 shadow'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>طرق الدفع والشحن 💳</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('requests')}
              className={`px-3 py-2.5 rounded-xl text-xs font-black flex items-center justify-between gap-2 whitespace-nowrap transition ${
                activeSection === 'requests'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 shadow'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Inbox className="w-4 h-4" />
                <span>طلبات الشحن</span>
              </span>
              {(dashboard?.stats.pendingCoinRequests || 0) > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white font-num text-[10px] font-black">
                  {dashboard?.stats.pendingCoinRequests}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('overview')}
              className={`px-3 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 whitespace-nowrap transition ${
                activeSection === 'overview'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 shadow'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>التحكم في العجلة والإحصائيات</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('support')}
              className={`px-3 py-2.5 rounded-xl text-xs font-black flex items-center justify-between gap-2 whitespace-nowrap transition ${
                activeSection === 'support'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 shadow'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Headphones className="w-4 h-4" />
                <span>رسائل الدعم</span>
              </span>
              {(dashboard?.stats.openSupportTickets || 0) > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-sky-400 text-sky-950 font-num text-[10px] font-black">
                  {dashboard?.stats.openSupportTickets}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('logs')}
              className={`px-3 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 whitespace-nowrap transition ${
                activeSection === 'logs'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 shadow'
                  : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>سجل العمليات</span>
            </button>
          </nav>
        </div>

        {/* Bottom Fast Action */}
        <div className="pt-3 border-t border-zinc-800 space-y-2">
          {onAddBonusTickets && (
            <button
              type="button"
              onClick={() => onAddBonusTickets(100)}
              className="w-full py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow"
            >
              <span>🎟️ +100 تذكرة حظ مجانية</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleLockoutAdmin}
            className="w-full py-2 px-3 rounded-xl bg-zinc-800 hover:bg-rose-950 text-zinc-300 hover:text-rose-300 font-bold text-xs flex items-center justify-center gap-1.5 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>قفل وتسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4">
        {actionBanner && (
          <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-500 text-emerald-200 text-xs font-black flex items-center justify-between gap-2 shadow">
            <span>{actionBanner}</span>
            <button
              type="button"
              onClick={() => setActionBanner(null)}
              className="p-1 text-emerald-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ================================================================
            SECTION 1: PLAYERS & QUICK RECHARGE
           ================================================================ */}
        {activeSection === 'players' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="ابحث بالاسم أو ID اللاعب (مثلاً GC-58392017)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pr-9 pl-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800 text-xs shrink-0">
                {(['all', 'online', 'vip', 'real'] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setPlayerFilter(filter)}
                    className={`px-2.5 py-1.5 rounded-lg font-black transition ${
                      playerFilter === filter
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {filter === 'all'
                      ? 'الكل'
                      : filter === 'online'
                      ? 'متصلين'
                      : filter === 'vip'
                      ? 'VIP'
                      : 'حقيقيين'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredPlayers.map((p) => {
                const isReal = !p.uid.startsWith('sim_bot_');
                return (
                  <div
                    key={p.uid}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isReal
                        ? 'bg-gradient-to-r from-zinc-900 via-amber-950/20 to-zinc-900 border-amber-400/50'
                        : 'bg-zinc-900 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <PlayerAvatar avatarUrl={p.avatarUrl} sizeClass="w-12 h-12" />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-black text-sm text-white">
                              {p.displayName}
                            </span>
                            {isReal && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 font-black text-[9px]">
                                حقيقي
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-400 font-num">
                            {p.playerId}
                          </div>
                        </div>
                      </div>

                      <div className="text-left font-num">
                        <div className="text-sm font-black text-amber-300">
                          {p.wallet.balance.toLocaleString()} 🪙
                        </div>
                        <div className="text-[10px] text-zinc-400">
                          ربح: {p.wallet.totalWon.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {/* Quick Recharge Presets */}
                    <div className="mt-3 pt-2.5 border-t border-zinc-800/80 flex items-center justify-between gap-1 flex-wrap">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-zinc-400 font-bold">
                          شحن فوري:
                        </span>
                        {[10000000, 50000000, 100000000].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() =>
                              handleQuickRechargePlayer(p.playerId, p.displayName, amt)
                            }
                            className="px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 hover:text-white border border-emerald-500/40 text-emerald-300 font-num font-black text-[10px] transition"
                          >
                            +{amt >= 1000000 ? `${amt / 1000000}M` : amt}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setWalletSearchId(p.playerId);
                            setActiveSection('wallet');
                          }}
                          className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-400 hover:text-slate-950 border border-sky-500/40 text-sky-300 font-black text-[10px] transition"
                        >
                          مبلغ مخصص
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSuspendPlayer(p)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                            p.isSuspended
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-600/30 text-rose-300 hover:bg-rose-600 hover:text-white'
                          }`}
                        >
                          {p.isSuspended ? 'تفعيل' : 'حظر'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================
            SECTION 2: PAYMENT METHODS MANAGEMENT (NEW TAB)
           ================================================================ */}
        {activeSection === 'payment_methods' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-lg font-black text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-amber-400" />
                  <span>إدارة بوابات وطرق الدفع والشحن المعتمدة 💳</span>
                </h2>
                <p className="text-xs text-zinc-300 mt-0.5">
                  تحكم بأرقام محافظ الشحن (فودافون كاش، إنستاباي، USDT) والتعليمات الموجهة للاعبين.
                </p>
              </div>

              {saveSuccessMsg && (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-950 border border-emerald-400 text-emerald-300 text-xs font-black animate-in fade-in">
                  {saveSuccessMsg}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {editingPaymentMethods.map((method, idx) => (
                <div
                  key={method.id}
                  className={`p-4 rounded-2xl border transition-all ${
                    method.isActive
                      ? 'bg-zinc-900 border-amber-400/40 shadow-md'
                      : 'bg-zinc-950/80 border-zinc-800 opacity-60'
                  }`}
                >
                  {/* Top Row: Method Name & Active Toggle */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{method.icon}</span>
                      <div>
                        <h3 className="font-black text-sm text-white">{method.nameAr}</h3>
                        <span className="text-[10px] text-zinc-400 font-num">{method.nameEn}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const updated = [...editingPaymentMethods];
                        updated[idx].isActive = !updated[idx].isActive;
                        setEditingPaymentMethods(updated);
                      }}
                      className={`px-3 py-1 rounded-full text-xs font-black border transition ${
                        method.isActive
                          ? 'bg-emerald-500 text-slate-950 border-white'
                          : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                      }`}
                    >
                      {method.isActive ? 'مفعل ✅' : 'معطل ❌'}
                    </button>
                  </div>

                  {/* Editable Fields */}
                  <div className="space-y-2.5 text-xs">
                    <div>
                      <label className="block text-zinc-400 text-[11px] mb-1 font-bold">
                        رقم المحفظة / عنوان الحساب المستلم:
                      </label>
                      <input
                        type="text"
                        value={method.accountNumber}
                        onChange={(e) => {
                          const updated = [...editingPaymentMethods];
                          updated[idx].accountNumber = e.target.value;
                          setEditingPaymentMethods(updated);
                        }}
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-white font-num font-bold focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="block text-zinc-400 text-[11px] mb-1 font-bold">
                        اسم صاحب الحساب:
                      </label>
                      <input
                        type="text"
                        value={method.accountHolder}
                        onChange={(e) => {
                          const updated = [...editingPaymentMethods];
                          updated[idx].accountHolder = e.target.value;
                          setEditingPaymentMethods(updated);
                        }}
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="block text-zinc-400 text-[11px] mb-1 font-bold">
                        التعليمات الموجهة للاعب عند الشحن:
                      </label>
                      <textarea
                        rows={2}
                        value={method.instructionsAr}
                        onChange={(e) => {
                          const updated = [...editingPaymentMethods];
                          updated[idx].instructionsAr = e.target.value;
                          setEditingPaymentMethods(updated);
                        }}
                        className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="block text-zinc-400 text-[10px] mb-1 font-bold">
                          الحد الأدنى (Xcoins):
                        </label>
                        <input
                          type="number"
                          value={method.minAmount}
                          onChange={(e) => {
                            const updated = [...editingPaymentMethods];
                            updated[idx].minAmount = Number(e.target.value);
                            setEditingPaymentMethods(updated);
                          }}
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-white font-num text-xs focus:outline-none focus:border-amber-400"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-zinc-400 text-[10px] mb-1 font-bold">
                          الحد الأقصى (Xcoins):
                        </label>
                        <input
                          type="number"
                          value={method.maxAmount}
                          onChange={(e) => {
                            const updated = [...editingPaymentMethods];
                            updated[idx].maxAmount = Number(e.target.value);
                            setEditingPaymentMethods(updated);
                          }}
                          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-2.5 py-1.5 text-white font-num text-xs focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={savingMethodId === method.id}
                      onClick={() => handleSavePaymentMethod(method)}
                      className="w-full mt-2 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:brightness-110 active:scale-98 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow transition"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {savingMethodId === method.id
                          ? 'جاري حفظ التعديلات...'
                          : 'حفظ إعدادات طريقة الدفع 💾'}
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================
            SECTION 3: DIRECT ID WALLET ADJUSTER
           ================================================================ */}
        {activeSection === 'wallet' && (
          <div className="max-w-xl mx-auto space-y-4">
            <h2 className="text-lg font-black text-white">
              إدارة رصيد المحفظة المباشر (Direct Wallet Top-Up)
            </h2>

            <form
              onSubmit={handleDirectWalletAdjust}
              className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4 text-xs"
            >
              <div>
                <label className="block text-zinc-300 font-bold mb-1">
                  معرف اللاعب (Player ID أو UID):
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثلاً GC-58392017"
                  value={walletSearchId}
                  onChange={(e) => setWalletSearchId(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-white font-num font-bold focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-zinc-300 font-bold mb-1">نوع العملية:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWalletOperation('add')}
                    className={`py-2 rounded-xl font-black text-xs transition ${
                      walletOperation === 'add'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    + إضافة رصيد (شحن)
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalletOperation('deduct')}
                    className={`py-2 rounded-xl font-black text-xs transition ${
                      walletOperation === 'deduct'
                        ? 'bg-rose-600 text-white shadow'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    - خصم رصيد
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-zinc-300 font-bold mb-1">
                  الكمية (Xcoins):
                </label>
                <input
                  type="number"
                  required
                  value={walletAmount}
                  onChange={(e) => setWalletAmount(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-white font-num font-black text-base focus:outline-none focus:border-amber-400"
                />
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {[5000000, 25000000, 50000000, 100000000, 500000000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setWalletAmount(String(v))}
                      className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-300 font-num font-bold text-[10px]"
                    >
                      +{v / 1000000}M
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-zinc-300 font-bold mb-1">سبب العملية:</label>
                <input
                  type="text"
                  required
                  value={walletReason}
                  onChange={(e) => setWalletReason(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-sm shadow-lg active:scale-98 transition"
              >
                تنفيذ العملية وتحديث رصيد المستخدم فوراً ⚡
              </button>
            </form>
          </div>
        )}

        {/* ================================================================
            SECTION 4: COIN RECHARGE REQUESTS WITH PAYMENT DETAILS
           ================================================================ */}
        {activeSection === 'requests' && dashboard && (
          <div className="space-y-4">
            <h2 className="text-lg font-black text-white">
              مركز طلبات شحن العملات (Requests Center)
            </h2>

            <div className="space-y-3">
              {dashboard.coinRequests.map((req) => (
                <div
                  key={req.requestId}
                  className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-num font-black text-amber-400">
                        {req.requestId}
                      </span>
                      <span className="font-black text-white">
                        {req.playerName} ({req.playerId})
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-num font-black">
                        +{req.amount.toLocaleString()} Xcoins
                      </span>
                      {req.paymentMethod && (
                        <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-bold text-[10px]">
                          💳 {req.paymentMethod}
                        </span>
                      )}
                    </div>

                    {/* Sender and Receipt Info */}
                    {(req.senderAccount || req.transactionReceiptId) && (
                      <div className="flex items-center gap-3 text-[11px] text-zinc-300 font-num">
                        {req.senderAccount && (
                          <span>المحول منه: <strong className="text-amber-200">{req.senderAccount}</strong></span>
                        )}
                        {req.transactionReceiptId && (
                          <span>رقم العملية: <strong className="text-emerald-300">{req.transactionReceiptId}</strong></span>
                        )}
                      </div>
                    )}

                    <div className="text-zinc-400">{req.note}</div>
                  </div>

                  {req.status === 'pending' ? (
                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                      <input
                        type="text"
                        placeholder="ملاحظة للاعب..."
                        value={adminNoteByReq[req.requestId] || ''}
                        onChange={(e) =>
                          setAdminNoteByReq((prev) => ({
                            ...prev,
                            [req.requestId]: e.target.value,
                          }))
                        }
                        className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleDecideCoinRequest(req.requestId, 'approve')}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1 shadow"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>قبول وشحن فوراً</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecideCoinRequest(req.requestId, 'reject')}
                        className="px-3.5 py-1.5 rounded-xl bg-rose-600/30 hover:bg-rose-600 text-rose-300 hover:text-white font-bold text-xs flex items-center gap-1"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>رفض</span>
                      </button>
                    </div>
                  ) : (
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-black ${
                        req.status === 'approved'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {req.status === 'approved' ? 'تمت الموافقة والشحن ✅' : 'مرفوض ❌'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================
            SECTION 5: OVERVIEW & OUTCOME CONTROLLER
           ================================================================ */}
        {activeSection === 'overview' && dashboard && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-gradient-to-r from-zinc-900 via-purple-950/40 to-zinc-900 border-2 border-amber-400/60 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Gamepad2 className="w-5 h-5 text-amber-400" />
                  <div>
                    <h3 className="text-sm font-black text-amber-300">
                      التحكم السري المباشر في نتيجة الجولة القادمة 🎯
                    </h3>
                    <p className="text-xs text-zinc-300">
                      اختر أي طبق أو بيتزا أو سلطة ليفوز تلقائياً في اللفة القادمة!
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleForceNextOutcome(null)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border ${
                    !dashboard.gameSettings.forcedNextOutcome
                      ? 'bg-emerald-500 text-slate-950 border-white'
                      : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                  }`}
                >
                  🎲 وضع عشوائي طبيعي
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {ALL_OUTCOME_OPTIONS.map((foodId) => {
                  const meta = OUTCOME_META[foodId];
                  const isForced = dashboard.gameSettings.forcedNextOutcome === foodId;
                  return (
                    <button
                      key={foodId}
                      type="button"
                      onClick={() => handleForceNextOutcome(foodId)}
                      className={`p-2 rounded-xl border flex items-center gap-2 transition ${
                        isForced
                          ? 'bg-amber-400 text-slate-950 border-white font-black scale-102 shadow'
                          : 'bg-zinc-950/90 border-zinc-800 text-white hover:border-amber-400/50'
                      }`}
                    >
                      <FoodArt3D foodId={foodId} className="w-7 h-7 shrink-0" />
                      <div className="text-right min-w-0">
                        <div className="text-xs font-black truncate">
                          {meta.nameAr.split(' ')[0]}
                        </div>
                        <div
                          className={`text-[10px] font-num font-bold ${
                            isForced ? 'text-slate-900' : 'text-amber-400'
                          }`}
                        >
                          {meta.multiplierLabel}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* KPI Stat Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
                <div className="text-xs text-zinc-400">إجمالي اللاعبين</div>
                <div className="text-2xl font-black text-white font-num mt-1">
                  {dashboard.stats.totalPlayers}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
                <div className="text-xs text-zinc-400">اللاعبين المتصلين</div>
                <div className="text-2xl font-black text-emerald-400 font-num mt-1">
                  {dashboard.stats.onlinePlayers}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
                <div className="text-xs text-zinc-400">العملات المتداولة</div>
                <div className="text-lg font-black text-amber-300 font-num mt-1 truncate">
                  {dashboard.stats.totalCoinsInCirculation.toLocaleString()}
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
                <div className="text-xs text-zinc-400">طلبات الشحن المعلقة</div>
                <div className="text-2xl font-black text-orange-400 font-num mt-1">
                  {dashboard.stats.pendingCoinRequests}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================
            SECTION 6: SUPPORT TICKETS
           ================================================================ */}
        {activeSection === 'support' && dashboard && (
          <div className="space-y-4">
            <h2 className="text-lg font-black text-white">تذاكر الدعم الفني</h2>
            <div className="space-y-3">
              {dashboard.supportTickets.map((t) => (
                <div key={t.ticketId} className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-300">{t.playerName} ({t.playerId})</span>
                    <span className="text-zinc-400 font-num">{t.createdAt}</span>
                  </div>
                  <h4 className="text-sm font-black text-white">{t.subject}</h4>
                  <p className="text-xs text-zinc-300">{t.details}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================
            SECTION 7: LOGS
           ================================================================ */}
        {activeSection === 'logs' && dashboard && (
          <div className="space-y-4">
            <h2 className="text-lg font-black text-white">سجل العمليات الإدارية</h2>
            <div className="space-y-2">
              {dashboard.adminLogs.map((log) => (
                <div key={log.logId} className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs flex justify-between items-center">
                  <div>
                    <span className="font-bold text-amber-400">{log.action}</span>: {log.details}
                  </div>
                  <span className="text-zinc-500 font-num text-[10px]">{log.createdAt}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
