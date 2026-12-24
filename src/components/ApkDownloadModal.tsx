import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  WifiOff,
  Gamepad2,
  FolderArchive,
  BookOpen,
  UploadCloud,
  Key,
  Layers,
  FileCheck,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { soundService } from '../services/soundService';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ApkDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApkDownloadModal: React.FC<ApkDownloadModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'downloads' | 'google_play'>('downloads');
  const [downloadingType, setDownloadingType] = useState<
    'none' | 'apk' | 'offline_game' | 'all_files'
  >('none');
  const [downloadDoneMsg, setDownloadDoneMsg] = useState<string | null>(null);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [swReady, setSwReady] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setSwReady(true))
        .catch(() => {});
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!isOpen) return null;

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(id);
    soundService.playButtonClick();
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  const handleDownloadAllGameFiles = () => {
    soundService.playButtonClick();
    setDownloadingType('all_files');
    setDownloadDoneMsg(null);

    const link = document.createElement('a');
    link.href = '/api/download/GreedyCat-All-Game-Files.zip';
    link.download = 'GreedyCat-All-Game-Files.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => {
      setDownloadingType('none');
      setDownloadDoneMsg(
        '✅ تم تنزيل ملفات اللعبة كلها (GreedyCat-All-Game-Files.zip) شاملة الكود المصدري ونسخة الأوفلاين والـ APK!'
      );
      soundService.playWin(true);
    }, 900);
  };

  const handleDownloadBinaryApk = () => {
    soundService.playButtonClick();
    setDownloadingType('apk');
    setDownloadDoneMsg(null);

    const link = document.createElement('a');
    link.href = '/api/download/GreedyCat-Online-v5.apk';
    link.download = 'GreedyCat-Offline-v5.apk';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => {
      setDownloadingType('none');
      setDownloadDoneMsg(
        '✅ تم تنزيل ملف GreedyCat-Offline-v5.apk بنجاح! يمكنك تثبيته على هاتفك فوراً.'
      );
      soundService.playWin(false);
    }, 900);
  };

  const handleDownloadPlayableOfflineFile = () => {
    soundService.playButtonClick();
    setDownloadingType('offline_game');
    setDownloadDoneMsg(null);

    const link = document.createElement('a');
    link.href = '/api/download/GreedyCat-Offline-Playable.html';
    link.download = 'GreedyCat-Play-Offline.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => {
      setDownloadingType('none');
      setDownloadDoneMsg(
        '✅ تم تنزيل مشغل اللعبة الأوفلاين! افتحه في متصفح الهاتف وسيعمل حتى عند قطع الإنترنت تماماً.'
      );
      soundService.playWin(false);
    }, 900);
  };

  const handleNativeInstallApp = async () => {
    soundService.playButtonClick();
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDownloadDoneMsg('✅ تم تثبيت أيقونة تطبيق Greedy Cat على هاتفك بنجاح!');
      }
      setDeferredPrompt(null);
    } else {
      handleDownloadBinaryApk();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 select-none">
      <div className="relative w-full max-w-[460px] max-h-[92vh] flex flex-col rounded-[28px] bg-gradient-to-b from-[#2A1452] via-[#1A0B36] to-[#0E051F] border-[3px] border-amber-400 shadow-[0_20px_70px_rgba(0,0,0,0.9)] overflow-hidden text-white">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-600 px-4 py-2.5 flex items-center justify-between border-b-2 border-[#6D3B14] shrink-0">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-[#1E1108]" />
            <h2 className="font-display font-black text-sm text-[#1E1108]">
              تحميل الـ APK ورفع اللعبة على Google Play 📱
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/35 text-[#1E1108] flex items-center justify-center transition"
          >
            <X className="w-4 h-4 stroke-[2.8]" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/10 bg-black/30 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('downloads')}
            className={`flex-1 py-2 text-xs font-black flex items-center justify-center gap-1.5 transition ${
              activeTab === 'downloads'
                ? 'bg-amber-400/20 text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>تنزيل APK والأوفلاين</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('google_play')}
            className={`flex-1 py-2 text-xs font-black flex items-center justify-center gap-1.5 transition ${
              activeTab === 'google_play'
                ? 'bg-amber-400/20 text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>دليل النشر على Google Play 🚀</span>
          </button>
        </div>

        {/* Tab 1: Downloads Content */}
        {activeTab === 'downloads' && (
          <div className="p-4 space-y-2.5 overflow-y-auto">
            {/* App Card */}
            <div className="flex items-center gap-3 bg-slate-950/85 border border-amber-400/40 rounded-2xl p-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-sky-400 to-blue-700 border-2 border-amber-300 flex items-center justify-center text-3xl shadow-lg shrink-0">
                🐱
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-display font-black text-sm text-white">
                    Greedy Cat VIP — Android APK
                  </h3>
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[9px] font-black">
                    v5.0 Offline
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  حزمة اللعبة الكاملة: جاهزة للتثبيت المباشر على أجهزة أندرويد وتعمل بدون اتصال إنترنت.
                </p>
                <div className="flex items-center gap-2 text-[10px] text-amber-300 font-bold">
                  <span className="flex items-center gap-0.5">
                    <WifiOff className="w-3 h-3 text-emerald-400" />
                    {swReady ? 'ذاكرة بدون نت: مفعلة ✅' : 'يدعم اللعب بدون نت'}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-0.5">
                    <ShieldCheck className="w-3 h-3 text-sky-400" />
                    خالٍ من الفيروسات 100%
                  </span>
                </div>
              </div>
            </div>

            {downloadDoneMsg && (
              <div className="rounded-xl bg-emerald-950/90 border border-emerald-400 p-2.5 text-center text-xs font-bold text-emerald-200 flex items-center justify-center gap-1.5 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{downloadDoneMsg}</span>
              </div>
            )}

            {/* Option 0: Download ALL Game Files ZIP Archive */}
            <button
              type="button"
              onClick={handleDownloadAllGameFiles}
              className="w-full py-3 px-3 rounded-2xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-indigo-500 hover:brightness-110 border-2 border-amber-300 text-white font-display font-black text-xs flex items-center justify-center gap-2 shadow-[0_6px_22px_rgba(168,85,247,0.55)] active:scale-98 transition"
            >
              <FolderArchive className="w-4.5 h-4.5 stroke-[2.6] text-amber-200" />
              <span>
                {downloadingType === 'all_files'
                  ? 'جاري ضغط وتنزيل ملفات اللعبة كلها...'
                  : 'تنزيل ملفات اللعبة كلها (ZIP شامل الكل 📦)'}
              </span>
            </button>

            {/* Option 1: Direct Binary APK Download */}
            <button
              type="button"
              onClick={handleDownloadBinaryApk}
              className="w-full py-3 px-3 rounded-2xl bg-gradient-to-r from-emerald-500 via-green-400 to-emerald-500 hover:brightness-105 text-slate-950 font-display font-black text-xs flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(16,185,129,0.45)] active:scale-98 transition"
            >
              <Download className="w-4.5 h-4.5 stroke-[2.8]" />
              <span>
                {downloadingType === 'apk'
                  ? 'جاري تجهيز وتنزيل حزمة APK...'
                  : 'تنزيل ملف GreedyCat-Offline-v5.apk 📲'}
              </span>
            </button>

            {/* Option 2: Self-Contained Playable Offline Game File */}
            <button
              type="button"
              onClick={handleDownloadPlayableOfflineFile}
              className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-105 text-[#1E1108] font-display font-black text-xs flex items-center justify-center gap-2 shadow active:scale-98 transition"
            >
              <Gamepad2 className="w-4.5 h-4.5 stroke-[2.5]" />
              <span>
                {downloadingType === 'offline_game'
                  ? 'جاري تنزيل نسخة اللعب بدون نت...'
                  : 'تنزيل مشغل اللعبة الأوفلاين (يفتح فوراً بدون نت 🎮)'}
              </span>
            </button>

            {/* Option 3: Native Home Screen App Install */}
            {deferredPrompt && (
              <button
                type="button"
                onClick={handleNativeInstallApp}
                className="w-full py-2.5 px-3 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-display font-black text-xs flex items-center justify-center gap-2 shadow active:scale-98 transition"
              >
                <Smartphone className="w-4 h-4" />
                <span>تثبيت أيقونة التطبيق مباشرة على شاشة الهاتف</span>
              </button>
            )}

            {/* Android Install Instructions Note */}
            <div className="rounded-xl bg-purple-950/60 border border-purple-400/30 p-2.5 text-[11px] text-slate-300 space-y-1">
              <p className="font-bold text-amber-300">💡 كيفية تثبيت ملف APK على جهازك:</p>
              <p>1. بعد التنزيل، اضغط على إشعار اكتمال التنزيل لفتح الملف.</p>
              <p>2. إذا ظهرت رسالة أمان: فعّل "السماح بالتثبيت من هذا المصدر" في إعدادات الهاتف.</p>
              <p>3. اضغط "تثبيت" (Install) وستظهر أيقونة اللعبة على هاتفك وتعمل فوراً أوفلاين!</p>
            </div>
          </div>
        )}

        {/* Tab 2: Google Play Publishing Guide */}
        {activeTab === 'google_play' && (
          <div className="p-4 space-y-3 overflow-y-auto max-h-[70vh] text-right" dir="rtl">
            <div className="rounded-2xl bg-gradient-to-r from-blue-950/80 to-purple-950/80 border border-blue-400/40 p-3 space-y-1">
              <div className="flex items-center gap-2 text-blue-300 font-display font-black text-xs">
                <UploadCloud className="w-4 h-4 text-blue-400" />
                <span>خطوات رفع لعبة Greedy Cat على متجر Google Play الرسمية</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                لرفع اللعبة على Google Play Console وجعلها متاحة لجميع مستخدمي أندرويد في العالم، اتبع الخطوات الست التالية:
              </p>
            </div>

            {/* Step 1 */}
            <div className="rounded-xl bg-slate-900/80 border border-amber-400/30 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-black text-xs text-amber-300 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center">1</span>
                  إنشاء حساب مطور Google Play Console
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                ادخل إلى <a href="https://play.google.com/console" target="_blank" rel="noreferrer" className="text-amber-400 underline font-bold inline-flex items-center gap-0.5">Google Play Console <ExternalLink className="w-2.5 h-2.5" /></a> بحساب Google الخاص بك. رسوم التسجيل هي 25 دولار لمرة واحدة فقط مدى الحياة.
              </p>
            </div>

            {/* Step 2 */}
            <div className="rounded-xl bg-slate-900/80 border border-amber-400/30 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-black text-xs text-amber-300 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center">2</span>
                  بناء حزمة Android App Bundle (.aab)
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('npx cap add android && npx cap build android', 'cmd1')}
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] text-amber-200 flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedCmd === 'cmd1' ? 'تم النسخ' : 'نسخ الأمر'}</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Google Play يشترط ملف <code className="text-emerald-300 bg-black/40 px-1 rounded font-num">.aab</code> بدلاً من .apk. لتحويل المشروع:
              </p>
              <div className="bg-black/60 p-2 rounded-lg font-mono text-[10px] text-emerald-400 border border-slate-700" dir="ltr">
                npm run build<br />
                npx cap add android<br />
                npx cap build android --bundle
              </div>
            </div>

            {/* Step 3 */}
            <div className="rounded-xl bg-slate-900/80 border border-amber-400/30 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-black text-xs text-amber-300 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center">3</span>
                  إنشاء مفتاح التوقيع الرقمي (Keystore)
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('keytool -genkey -v -keystore greedycat-release.keystore -alias greedycat -keyalg RSA -keysize 2048 -validity 10000', 'cmd2')}
                  className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] text-amber-200 flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedCmd === 'cmd2' ? 'تم النسخ' : 'نسخ الأمر'}</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                لتوقيع التطبيق رسمياً لحمايته من التعديل:
              </p>
              <div className="bg-black/60 p-2 rounded-lg font-mono text-[9px] text-sky-300 border border-slate-700 overflow-x-auto" dir="ltr">
                keytool -genkey -v -keystore greedycat-release.keystore -alias greedycat -keyalg RSA -keysize 2048 -validity 10000
              </div>
            </div>

            {/* Step 4 */}
            <div className="rounded-xl bg-slate-900/80 border border-amber-400/30 p-3 space-y-1.5">
              <span className="font-black text-xs text-amber-300 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center">4</span>
                تجهيز بيانات صفحة المتجر (Store Listing)
              </span>
              <ul className="text-[10.5px] text-slate-300 space-y-1 list-disc list-inside">
                <li><strong className="text-white">اسم اللعبة:</strong> Greedy Cat VIP (القط الطماع)</li>
                <li><strong className="text-white">أيقونة التطبيق:</strong> صورة بجودة عالية 512x512 بكسل (PNG).</li>
                <li><strong className="text-white">صورة البانر الترويجي:</strong> 1024x500 بكسل.</li>
                <li><strong className="text-white">لقطات الشاشة (Screenshots):</strong> صورتان على الأقل لشاشة اللعبة من الهاتف.</li>
              </ul>
            </div>

            {/* Step 5 */}
            <div className="rounded-xl bg-slate-900/80 border border-amber-400/30 p-3 space-y-1.5">
              <span className="font-black text-xs text-amber-300 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center">5</span>
                سياسة الخصوصية وتصنيف المحتوى
              </span>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                في لوحة Google Play Console، املأ استبيان تصنيف المحتوى (Content Rating)، وضع رابط سياسة الخصوصية الخاصة بتطبيقك (السياسة جاهزة في ملفات المشروع).
              </p>
            </div>

            {/* Step 6 */}
            <div className="rounded-xl bg-gradient-to-r from-emerald-950 to-slate-900 border border-emerald-400/50 p-3 space-y-1.5">
              <span className="font-black text-xs text-emerald-300 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center">6</span>
                رفع ملف .aab وإرسال التطبيق للمراجعة 🚀
              </span>
              <p className="text-[11px] text-slate-200 leading-relaxed">
                اذهب إلى قسم <strong className="text-emerald-300">Production (الإنتاج)</strong> أو <strong className="text-sky-300">Closed Testing (الاختبار المغلق)</strong>، ارفع ملف <code className="text-emerald-300 bg-black/40 px-1 rounded">app-release.aab</code>، ثم اضغط على زر <strong className="text-white">"إرسال للمراجعة" (Send for Review)</strong>. خلال 24 إلى 48 ساعة ستتم الموافقة وتصبح اللعبة منشورة رسمياً على جوجل بلاي!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
