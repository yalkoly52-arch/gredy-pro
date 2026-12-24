import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Coins,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  CheckCircle2,
  XCircle,
  Send,
  X,
  TrendingUp,
  TrendingDown,
  Zap,
  Gift,
  Copy,
  CreditCard,
  Smartphone,
  ShieldCheck,
  Check,
} from 'lucide-react';
import {
  OnlineCoinRequest,
  OnlineProfile,
  OnlineTransaction,
  OnlineWallet,
  PaymentMethod,
} from '../types/game';
import { TRIAL_COIN_PACKAGES } from '../constants/gameData';
import { PlayerAvatar } from './PlayerAvatar';
import { soundService } from '../services/soundService';

interface WalletAndCoinsModalProps {
  isOpen: boolean;
  initialTab?: 'xcoins_center' | 'payment_methods' | 'wallet_log';
  onClose: () => void;
  profile: OnlineProfile;
  wallet: OnlineWallet;
  transactions: OnlineTransaction[];
  coinRequests: OnlineCoinRequest[];
  onSubmitCoinRequest: (
    amount: number,
    note: string,
    paymentMethod?: string,
    senderAccount?: string,
    transactionReceiptId?: string
  ) => Promise<void>;
  onInstantRecharge?: (amount: number, targetPlayerId?: string) => Promise<void>;
}

export const WalletAndCoinsModal: React.FC<WalletAndCoinsModalProps> = ({
  isOpen,
  initialTab = 'payment_methods',
  onClose,
  profile,
  wallet,
  transactions,
  coinRequests,
  onSubmitCoinRequest,
  onInstantRecharge,
}) => {
  const [activeTab, setActiveTab] = useState<'xcoins_center' | 'payment_methods' | 'wallet_log'>(
    initialTab
  );
  const [selectedAmount, setSelectedAmount] = useState<number>(25000000);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [requestNote, setRequestNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Payment Methods State
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedMethodId, setSelectedMethodId] = useState<string>('vodafone_cash');
  const [senderAccountInput, setSenderAccountInput] = useState<string>('');
  const [receiptCodeInput, setReceiptCodeInput] = useState<string>('');
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);

  // Fetch active payment methods
  useEffect(() => {
    if (isOpen) {
      fetch('/api/payment-methods')
        .then((res) => res.json())
        .then((data) => {
          if (data.paymentMethods && data.paymentMethods.length > 0) {
            setPaymentMethods(data.paymentMethods);
            setSelectedMethodId(data.paymentMethods[0].id);
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const finalAmount =
    customAmount.trim().length > 0
      ? Math.floor(Number(customAmount))
      : selectedAmount;

  const activeMethod =
    paymentMethods.find((m) => m.id === selectedMethodId) || paymentMethods[0];

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedNumber(id);
    soundService.playButtonClick();
    setTimeout(() => setCopiedNumber(null), 2000);
  };

  const handleInstantTopUp = async (amount: number, customTargetId?: string) => {
    if (!onInstantRecharge || amount <= 0) return;
    setIsSubmitting(true);
    setFeedback(null);
    try {
      soundService.playWin(true);
      await onInstantRecharge(amount, customTargetId);
      setFeedback(
        customTargetId
          ? `✅ تم شحن +${amount.toLocaleString()} Xcoins فوريًا للحساب (${customTargetId}) بنجاح!`
          : `⚡ تم شحن +${amount.toLocaleString()} Xcoins فوريًا إلى رصيد محفظتك بنجاح!`
      );
      setCustomAmount('');
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'حدث خطأ أثناء الشحن الفوري');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendPaymentRecharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finalAmount || finalAmount <= 0) return;

    setIsSubmitting(true);
    setFeedback(null);
    try {
      const noteDetails = `طريقة الدفع: ${activeMethod?.nameAr || 'تحويل مباشر'} | المحول منه: ${senderAccountInput} | رقم المعاملة: ${receiptCodeInput}`;
      await onSubmitCoinRequest(
        finalAmount,
        noteDetails,
        activeMethod?.nameAr,
        senderAccountInput,
        receiptCodeInput
      );
      setCustomAmount('');
      setSenderAccountInput('');
      setReceiptCodeInput('');
      setFeedback(
        '✅ تم إرسال طلب الشحن وبيانات التحويل إلى لوحة تحكم الأدمن بنجاح! سيتم مراجعة الطلب وإضافة العملات لحسابك فوراً.'
      );
      soundService.playWin(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn select-none">
      <div className="relative w-full max-w-xl max-h-[92vh] rounded-3xl bg-gradient-to-b from-[#2B1055] via-slate-900 to-slate-950 border-3 border-amber-400 shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="px-4 py-3 bg-slate-950/80 border-b border-white/15 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <PlayerAvatar avatarUrl={profile.avatarUrl} sizeClass="w-10 h-10" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display font-black text-sm text-white">
                  {profile.displayName}
                </h3>
                <span className="px-2 py-0.2 rounded-full bg-amber-400/20 text-amber-300 font-num text-[10px] font-black border border-amber-400/40">
                  {profile.playerId}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-amber-300 font-num font-bold">
                <Coins className="w-3.5 h-3.5" />
                <span>رصيدك الحالي: {wallet.balance.toLocaleString()} Xcoins</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-white/10 bg-black/30 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundService.playButtonClick();
              setActiveTab('payment_methods');
            }}
            className={`flex-1 py-2.5 text-xs font-black flex items-center justify-center gap-1.5 transition ${
              activeTab === 'payment_methods'
                ? 'bg-amber-400/20 text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>طرق الدفع والشحن 💳</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundService.playButtonClick();
              setActiveTab('xcoins_center');
            }}
            className={`flex-1 py-2.5 text-xs font-black flex items-center justify-center gap-1.5 transition ${
              activeTab === 'xcoins_center'
                ? 'bg-amber-400/20 text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="w-4 h-4 text-emerald-400" />
            <span>شحن فوري سريع ⚡</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundService.playButtonClick();
              setActiveTab('wallet_log');
            }}
            className={`flex-1 py-2.5 text-xs font-black flex items-center justify-center gap-1.5 transition ${
              activeTab === 'wallet_log'
                ? 'bg-amber-400/20 text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>سجل المعاملات والطلبات ({transactions.length})</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {feedback && (
            <div className="p-3 rounded-2xl bg-emerald-950/90 border border-emerald-400 text-emerald-200 text-xs font-bold flex items-center gap-2 shadow animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {/* ================================================================
              TAB 1: PAYMENT GATEWAYS RECHARGE (VODAFONE CASH, INSTAPAY, USDT)
             ================================================================ */}
          {activeTab === 'payment_methods' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-black text-amber-300">
                  اختر طريقة الدفع المناسبة للشحن:
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  قم بالتحويل لرقم الحساب الرسمي ثم املأ نموذج التحقق أدناه للشحن المباشر.
                </p>
              </div>

              {/* Payment Methods Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {paymentMethods.map((m) => {
                  const isSelected = selectedMethodId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        soundService.playButtonClick();
                        setSelectedMethodId(m.id);
                      }}
                      className={`p-2.5 rounded-2xl border text-right transition-all ${
                        isSelected
                          ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 border-amber-400 ring-2 ring-yellow-400/40 shadow-lg scale-102'
                          : 'bg-slate-900/80 border-slate-700 hover:border-slate-500 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{m.icon}</span>
                        <div className="min-w-0">
                          <h5 className="font-black text-xs text-white truncate">
                            {m.nameAr.split(' ')[0]}
                          </h5>
                          <p className="text-[10px] text-amber-300/90 font-num truncate">
                            {m.nameEn}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Method Details Box */}
              {activeMethod && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-purple-950/60 to-slate-900 border-2 border-amber-400/50 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-3xl">{activeMethod.icon}</span>
                      <div>
                        <h4 className="font-black text-sm text-amber-300">
                          {activeMethod.nameAr}
                        </h4>
                        <span className="text-[11px] text-slate-300">
                          المستلم: {activeMethod.accountHolder}
                        </span>
                      </div>
                    </div>

                    {/* Copy Account Number Button */}
                    <div className="flex items-center gap-1.5 bg-black/60 px-3 py-1.5 rounded-xl border border-amber-400/40">
                      <span className="font-num font-black text-sm text-amber-300 tracking-wider">
                        {activeMethod.accountNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyText(activeMethod.accountNumber, activeMethod.id)}
                        className="p-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 transition"
                        title="نسخ الرقم"
                      >
                        {copiedNumber === activeMethod.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-200 leading-relaxed bg-black/30 p-2.5 rounded-xl border border-white/5">
                    💡 {activeMethod.instructionsAr}
                  </p>
                </div>
              )}

              {/* Recharge Form */}
              <form onSubmit={handleSendPaymentRecharge} className="space-y-3">
                {/* Preset Packages */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    اختر باقة الشحن:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {TRIAL_COIN_PACKAGES.map((pkg) => {
                      const isSel = selectedAmount === pkg.amount && !customAmount;
                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => {
                            soundService.playChipSelect();
                            setSelectedAmount(pkg.amount);
                            setCustomAmount('');
                          }}
                          className={`p-2 rounded-xl border text-center transition ${
                            isSel
                              ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black border-white shadow'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <div className="font-num text-xs font-black">
                            {pkg.amount >= 1000000
                              ? `${pkg.amount / 1000000}M`
                              : `${pkg.amount / 1000}K`}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {pkg.labelAr}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sender Account & Receipt Number */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      رقم هاتفك / اسم حسابك المحول منه:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="مثلاً 01012345678 أو حسابك"
                      value={senderAccountInput}
                      onChange={(e) => setSenderAccountInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      رقم العملية / الرقم المرجعي (TxID):
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="رقم إيصال التحويل..."
                      value={receiptCodeInput}
                      onChange={(e) => setReceiptCodeInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {/* Submit Recharge Request */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:brightness-110 active:scale-98 transition text-slate-950 font-display font-black text-sm flex items-center justify-center gap-2 shadow-[0_8px_25px_rgba(245,158,11,0.55)] border-2 border-white"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? 'جاري إرسال الطلب...'
                      : `تأكيد وإرسال طلب الشحن (+${finalAmount.toLocaleString()} Xcoins) 🚀`}
                  </span>
                </button>
              </form>
            </div>
          )}

          {/* ================================================================
              TAB 2: INSTANT TOP-UP (TRIAL OR SELF-RECHARGE)
             ================================================================ */}
          {activeTab === 'xcoins_center' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 space-y-1">
                <div className="flex items-center gap-2 text-emerald-300 font-black text-xs">
                  <Zap className="w-4 h-4 text-emerald-400" />
                  <span>الشحن الفوري التجريبي المباشر ⚡</span>
                </div>
                <p className="text-[11px] text-slate-300">
                  يمكنك شحن رصيدك أو رصيد أي صديق فوريًا دون انتظار موافقة المسؤول لتجربة اللعبة بحرية.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[10000000, 25000000, 50000000, 100000000, 250000000, 500000000].map(
                  (amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleInstantTopUp(amt)}
                      className="p-3 rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-amber-400/40 hover:border-amber-400 hover:scale-102 active:scale-98 transition text-center shadow"
                    >
                      <div className="font-num text-sm font-black text-amber-300">
                        +{amt >= 1000000 ? `${amt / 1000000}M` : amt}
                      </div>
                      <span className="text-[10px] text-emerald-400 font-bold">
                        شحن فوري بنقرة واحدة
                      </span>
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 3: TRANSACTIONS & REQUESTS LOG
             ================================================================ */}
          {activeTab === 'wallet_log' && (
            <div className="space-y-3">
              {/* Coin Requests Status */}
              {coinRequests.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-black text-amber-300">
                    طلبات الشحن المعلقة والمكتملة:
                  </h4>
                  {coinRequests.map((req) => (
                    <div
                      key={req.requestId}
                      className="p-2.5 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-num font-black text-amber-400">
                            +{req.amount.toLocaleString()} Xcoins
                          </span>
                          <span
                            className={`px-2 py-0.2 rounded-full font-bold text-[9px] ${
                              req.status === 'approved'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : req.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {req.status === 'approved'
                              ? 'تم الشحن ✅'
                              : req.status === 'rejected'
                              ? 'مرفوض ❌'
                              : 'قيد المراجعة ⏳'}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-num">
                          {req.note}
                        </p>
                      </div>
                      <span className="text-[10px] text-slate-500 font-num">
                        {req.createdAt.split('T')[0]}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Transactions List */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-black text-slate-300">سجل حركات المحفظة:</h4>
                {transactions.slice(0, 15).map((txn) => {
                  const isPositive =
                    txn.type === 'win' ||
                    txn.type === 'admin_add' ||
                    txn.type === 'coin_request' ||
                    txn.type === 'daily_bonus';
                  return (
                    <div
                      key={txn.transactionId}
                      className="p-2 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs font-num"
                    >
                      <div className="flex items-center gap-2">
                        {isPositive ? (
                          <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4 text-rose-400" />
                        )}
                        <div>
                          <span className="font-bold text-slate-200">
                            {txn.reason}
                          </span>
                          <div className="text-[9px] text-slate-500">
                            {txn.createdAt}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`font-black ${
                          isPositive ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isPositive ? '+' : '-'}
                        {txn.amount.toLocaleString()} 🪙
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
