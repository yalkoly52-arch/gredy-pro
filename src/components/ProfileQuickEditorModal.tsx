import React, { useState, useRef } from 'react';
import {
  X,
  Camera,
  Dices,
  Upload,
  Check,
  Copy,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import {
  AVATAR_FRAMES,
  ILLUSTRATED_AVATAR_GALLERY,
  buildIllustratedAvatarUrl,
} from '../constants/gameData';
import { OnlineProfile } from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';
import { soundService } from '../services/soundService';

interface ProfileQuickEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: OnlineProfile;
  equippedFrameId: string;
  unlockedFrames: string[];
  onEquipFrame: (frameId: string) => void;
  onSaveProfile: (displayName: string, avatarUrl: string) => Promise<void>;
}

export const ProfileQuickEditorModal: React.FC<
  ProfileQuickEditorModalProps
> = ({
  isOpen,
  onClose,
  profile,
  equippedFrameId,
  unlockedFrames,
  onEquipFrame,
  onSaveProfile,
}) => {
  const [nameInput, setNameInput] = useState(profile.displayName);
  const [selectedAvatar, setSelectedAvatar] = useState(profile.avatarUrl);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleRandomAvatar = () => {
    soundService.playButtonClick();
    const randomIndex = Math.floor(Math.random() * 400);
    setSelectedAvatar(buildIllustratedAvatarUrl(randomIndex));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    setIsSaving(true);
    setSavedSuccess(false);
    try {
      await onSaveProfile(nameInput.trim(), selectedAvatar);
      setSavedSuccess(true);
      window.setTimeout(() => {
        setSavedSuccess(false);
        onClose();
      }, 900);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyId = () => {
    navigator.clipboard?.writeText(profile.playerId);
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-[405px] max-h-[90dvh] rounded-3xl bg-gradient-to-b from-[#2B1055] via-[#1B0B38] to-[#110624] border-2 border-amber-400/80 shadow-[0_20px_60px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="px-4 pt-3.5 pb-2.5 bg-gradient-to-r from-amber-500/20 via-purple-500/20 to-amber-500/20 border-b border-amber-400/30 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 border border-white flex items-center justify-center text-slate-950 shadow-lg">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black text-sm text-amber-300">
                تغيير الصورة والاسم الشخصي
              </h2>
              <p className="text-[10.5px] text-amber-100/80">
                اختر صورة كرتونية مميزة أو ارفع صورتك وغير اسمك فوراً
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5"
        >
          {/* Top Preview Card */}
          <div className="rounded-2xl bg-slate-950/80 border border-amber-400/40 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <PlayerAvatar
                avatarUrl={selectedAvatar}
                frameId={equippedFrameId}
                sizeClass="w-16 h-16"
                textClass="text-2xl"
              />
              <div>
                <p className="font-black text-sm text-white">
                  {nameInput || profile.displayName}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="font-num font-bold text-xs text-amber-300 bg-white/10 px-2 py-0.5 rounded-lg border border-white/10">
                    {profile.playerId}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="px-2 py-0.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-[10px] font-bold text-amber-200 flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedId ? 'تم النسخ!' : 'نسخ ID للشحن'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Name Input */}
          <div>
            <label className="block text-xs font-black text-amber-300 mb-1.5">
              ✏️ الاسم الظاهر في اللعبة والتريند:
            </label>
            <input
              type="text"
              required
              maxLength={35}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="اكتب اسمك هنا..."
              className="w-full rounded-xl bg-slate-900 border-2 border-amber-400/50 focus:border-amber-300 px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none"
            />
          </div>

          {/* Random Avatar & Upload Photo Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleRandomAvatar}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 border border-purple-300/50 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow"
            >
              <Dices className="w-4 h-4 text-amber-300" />
              <span>صورة عشوائية حلوة 🎲</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 border border-sky-300/50 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow"
            >
              <Upload className="w-4 h-4 text-amber-200" />
              <span>رفع صورة من جهازك</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          {/* Illustrated Portrait Gallery */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-black text-amber-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>معرض الصور الكرتونية المميزة:</span>
              </span>
              <span className="text-[10px] text-white/60">اضغط للاختيار</span>
            </div>

            <div className="grid grid-cols-6 gap-2 max-h-44 overflow-y-auto p-2 rounded-2xl bg-slate-950/75 border border-white/10">
              {ILLUSTRATED_AVATAR_GALLERY.map((url, idx) => {
                const isSelected = selectedAvatar === url;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      soundService.playButtonClick();
                      setSelectedAvatar(url);
                    }}
                    className={`relative rounded-full p-0.5 border-2 transition-transform ${
                      isSelected
                        ? 'border-yellow-300 scale-110 shadow-[0_0_12px_rgba(250,204,21,0.8)]'
                        : 'border-white/15 hover:border-white/50'
                    }`}
                  >
                    <img
                      src={url}
                      alt={`Avatar ${idx + 1}`}
                      className="w-11 h-11 rounded-full object-cover bg-slate-800"
                      loading="lazy"
                    />
                    {isSelected && (
                      <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border border-white text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Frame Selector */}
          <div>
            <span className="block text-xs font-black text-amber-300 mb-1.5">
              🖼️ إطار الصورة الرمزية:
            </span>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {AVATAR_FRAMES.map((frame) => {
                const unlocked = unlockedFrames.includes(frame.id);
                const active = equippedFrameId === frame.id;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onEquipFrame(frame.id)}
                    className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-bold whitespace-nowrap flex items-center gap-1 ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-white font-black'
                        : unlocked
                        ? 'bg-white/10 text-white border-white/20'
                        : 'bg-slate-900/40 text-white/35 border-white/5'
                    }`}
                  >
                    <span>{frame.badgeEmoji}</span>
                    <span>{frame.nameAr}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {savedSuccess && (
            <div className="rounded-xl bg-emerald-500/20 border border-emerald-400 p-2.5 text-center text-xs font-black text-emerald-200 flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>تم حفظ صورتك واسمك الجديد بنجاح!</span>
            </div>
          )}

          {/* Save Button */}
          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-sm shadow-lg transition active:scale-98"
          >
            {isSaving ? 'جاري الحفظ...' : 'حفظ الصورة والاسم الجديد ✅'}
          </button>
        </form>
      </div>
    </div>
  );
};
