import React, { useState } from 'react';
import {
  Headphones,
  Send,
  MessageCircle,
  CheckCircle2,
  Clock,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import { OnlineProfile, OnlineSupportTicket } from '../types/game';

interface SupportCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: OnlineProfile;
  tickets: OnlineSupportTicket[];
  onCreateTicket: (
    category: string,
    subject: string,
    details: string,
    attachmentUrl: string
  ) => Promise<void>;
  onReplyTicket: (ticketId: string, messageText: string) => Promise<void>;
}

const ISSUE_CATEGORIES = [
  'مشكلة في الرصيد أو المحفظة',
  'استفسار عن طلب عملات Xcoins',
  'مشكلة تقنية في اللعبة أو الصوت',
  'بلاغ عن لاعب أو محادثة',
  'اقتراح أو استفسار عام',
];

export const SupportCenterModal: React.FC<SupportCenterModalProps> = ({
  isOpen,
  onClose,
  profile,
  tickets,
  onCreateTicket,
  onReplyTicket,
}) => {
  const [category, setCategory] = useState(ISSUE_CATEGORIES[0]);
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    tickets[0]?.ticketId || null
  );
  const [replyText, setReplyText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedTicket =
    tickets.find((t) => t.ticketId === selectedTicketId) || tickets[0] || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.trim()) return;
    setIsSubmitting(true);
    setFeedback(null);
    try {
      await onCreateTicket(
        category,
        subject.trim() || category,
        details.trim(),
        attachmentUrl.trim()
      );
      setSubject('');
      setDetails('');
      setAttachmentUrl('');
      setFeedback(
        'تم إنشاء تذكرة الدعم الفني بنجاح وإرسالها إلى قسم Support Inbox في لوحة الإدارة!'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    const msg = replyText.trim();
    setReplyText('');
    await onReplyTicket(selectedTicket.ticketId, msg);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-2xl max-h-[90vh] rounded-3xl bg-gradient-to-b from-sky-900 via-slate-900 to-slate-950 border-4 border-amber-400 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-950/80 border-b border-white/15 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Headphones className="w-6 h-6 text-amber-300" />
            <div>
              <h2 className="text-lg font-black text-white">
                🎧 مركز الدعم الفني المباشر
              </h2>
              <p className="text-[11px] text-sky-300 font-num">
                المعرف: {profile.playerId} · تصل رسائلك مباشرة إلى فريق الإدارة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Create New Ticket Form */}
          <form
            onSubmit={handleSubmit}
            className="p-4 rounded-2xl bg-slate-900/90 border border-white/15 space-y-3 h-fit"
          >
            <h3 className="text-sm font-black text-amber-300">
              إرسال تذكرة دعم جديدة
            </h3>

            {feedback && (
              <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold">
                {feedback}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-sky-200 mb-1">
                نوع المشكلة:
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-950 border border-white/20 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
              >
                {ISSUE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-sky-200 mb-1">
                عنوان مختصر:
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="مثال: استفسار عن رصيد الجولة"
                className="w-full bg-slate-950 border border-white/20 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-sky-200 mb-1">
                تفاصيل المشكلة أو الرسالة:
              </label>
              <textarea
                rows={3}
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="اشرح المشكلة بالتفصيل ليتمكن فريق الدعم من مساعدتك فوراً..."
                className="w-full bg-slate-950 border border-white/20 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-sky-200 mb-1 flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5 text-sky-300" />
                <span>رابط صورة مرفقة (اختياري):</span>
              </label>
              <input
                type="text"
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                placeholder="https://... أو وصف اللقطة"
                className="w-full bg-slate-950 border border-white/20 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !details.trim()}
              className="w-full py-2.5 rounded-xl btn-3d-gold text-amber-950 font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>
                {isSubmitting ? 'جاري الإرسال...' : 'إرسال طلب الدعم الفني'}
              </span>
            </button>
          </form>

          {/* Existing Tickets & Live Conversation Thread */}
          <div className="flex flex-col space-y-3">
            <h3 className="text-sm font-black text-white flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 text-amber-300" />
              <span>تذاكري وردود الإدارة ({tickets.length})</span>
            </h3>

            {tickets.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-900/60 border border-white/10 text-center text-xs text-slate-400">
                لا توجد تذاكر دعم سابقة.
              </div>
            ) : (
              <>
                {/* Ticket Selector Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {tickets.map((t) => (
                    <button
                      key={t.ticketId}
                      type="button"
                      onClick={() => setSelectedTicketId(t.ticketId)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-num font-black shrink-0 border ${
                        selectedTicket?.ticketId === t.ticketId
                          ? 'bg-amber-400 text-amber-950 border-white'
                          : 'bg-slate-900 text-sky-200 border-white/10'
                      }`}
                    >
                      {t.ticketId}
                    </button>
                  ))}
                </div>

                {selectedTicket && (
                  <div className="flex-1 rounded-2xl bg-slate-900/90 border border-white/15 p-3.5 flex flex-col justify-between space-y-3">
                    <div className="border-b border-white/10 pb-2 flex items-center justify-between">
                      <div>
                        <div className="font-black text-xs text-white">
                          {selectedTicket.subject}
                        </div>
                        <div className="text-[10px] text-sky-300 font-num">
                          {selectedTicket.ticketId} · {selectedTicket.category}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black flex items-center gap-1 ${
                          selectedTicket.status === 'resolved' ||
                          selectedTicket.status === 'closed'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {selectedTicket.status === 'resolved' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        <span>{selectedTicket.status.toUpperCase()}</span>
                      </span>
                    </div>

                    {/* Thread Messages */}
                    <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                      {selectedTicket.messages.map((m) => {
                        const isAdmin = m.senderRole === 'admin';
                        return (
                          <div
                            key={m.messageId}
                            className={`p-2.5 rounded-xl text-xs ${
                              isAdmin
                                ? 'bg-amber-400/20 border border-amber-300/50 text-amber-100'
                                : 'bg-slate-950/80 border border-white/10 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-black mb-1">
                              <span
                                className={
                                  isAdmin ? 'text-amber-300' : 'text-sky-300'
                                }
                              >
                                {isAdmin ? '🛡️ رد الإدارة (الدعم الفني)' : m.senderName}
                              </span>
                              <span className="text-slate-400 font-num">
                                {new Date(m.createdAt).toLocaleTimeString(
                                  'ar-EG',
                                  {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  }
                                )}
                              </span>
                            </div>
                            <p className="leading-relaxed">{m.messageText}</p>
                          </div>
                        );
                      })}
                    </div>

                    {selectedTicket.status !== 'closed' && (
                      <form
                        onSubmit={handleSendFollowUp}
                        className="flex items-center gap-1.5 pt-2 border-t border-white/10"
                      >
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="أضف رداً على التذكرة..."
                          className="flex-1 bg-slate-950 border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-xl bg-amber-400 text-amber-950 font-black text-xs"
                        >
                          إرسال
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
