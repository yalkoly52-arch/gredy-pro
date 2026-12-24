import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { Volume2, VolumeX, FileText } from 'lucide-react';
import { LuckyWheelSlice } from '../constants/gameData';
import { soundService } from '../services/soundService';

interface LuckyWheelModalProps {
  isOpen: boolean;
  onClose: () => void;
  tickets: number;
  energyRemainder: number;
  totalEnergyEarned: number;
  unlockedFrames: string[];
  equippedFrameId: string;
  onEquipFrame: (frameId: string) => void;
  onSpinComplete: (ticketCost: number, prize: LuckyWheelSlice) => void;
  onAddBonusTickets?: (amount: number) => void;
  coinBalance?: number;
  onCoinLuckySpinComplete?: (
    coinCost: number,
    rewardCoins: number,
    prizeLabelAr: string
  ) => void;
  initialMode?: 'coin_spin' | 'ticket_wheel';
  coinsConsumedToday?: number;
}

type WoodlandSymbolId = 'egg' | 'mushroom' | 'sheep' | 'deer' | 'house';

interface PaytableRule {
  symbol: WoodlandSymbolId;
  count: 2 | 3;
  payout: number;
}

const PAYTABLE_RULES: PaytableRule[] = [
  { symbol: 'egg', count: 2, payout: 10000 },
  { symbol: 'mushroom', count: 2, payout: 25000 },
  { symbol: 'sheep', count: 2, payout: 50000 },
  { symbol: 'deer', count: 2, payout: 150000 },
  { symbol: 'house', count: 2, payout: 500000 },
  { symbol: 'egg', count: 3, payout: 1000000 },
  { symbol: 'mushroom', count: 3, payout: 2500000 },
  { symbol: 'sheep', count: 3, payout: 5000000 },
  { symbol: 'deer', count: 3, payout: 10000000 },
  { symbol: 'house', count: 3, payout: 25000000 },
];

const ALL_SYMBOLS: WoodlandSymbolId[] = [
  'egg',
  'mushroom',
  'sheep',
  'deer',
  'house',
];

// Gold Star Coin Icon (Matches exact gold star coin in Screenshots 1, 2, 3, 5, 6)
export const GoldStarCoinIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="goldStarCoinGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FFFBEB" />
        <stop offset="40%" stopColor="#FDE047" />
        <stop offset="85%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </radialGradient>
    </defs>
    <circle
      cx="18"
      cy="18"
      r="16"
      fill="url(#goldStarCoinGrad)"
      stroke="#B45309"
      strokeWidth="2"
    />
    <circle
      cx="18"
      cy="18"
      r="12.5"
      fill="none"
      stroke="#FEF08A"
      strokeWidth="1.5"
    />
    <polygon
      points="18,8 20.8,14 27.2,14.8 22.4,19.2 23.7,25.6 18,22.4 12.3,25.6 13.6,19.2 8.8,14.8 15.2,14"
      fill="#F59E0B"
      stroke="#FEF9C3"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

// Battery / Spin Cylinder Icon (Matches the exact blue-gold cylinder in Screenshots 1, 2, 3, 6)
export const SpinCylinderIcon: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <g transform="rotate(-30 18 18)">
      <rect
        x="10"
        y="6"
        width="16"
        height="24"
        rx="4"
        fill="#0284C7"
        stroke="#78350F"
        strokeWidth="1.8"
      />
      <rect
        x="10"
        y="6"
        width="16"
        height="7"
        rx="3"
        fill="#F59E0B"
        stroke="#78350F"
        strokeWidth="1.5"
      />
      <rect
        x="10"
        y="23"
        width="16"
        height="7"
        rx="3"
        fill="#F59E0B"
        stroke="#78350F"
        strokeWidth="1.5"
      />
      <rect x="14" y="3" width="8" height="3" rx="1.5" fill="#FDE047" />
      <circle cx="18" cy="18" r="3.5" fill="#FDE047" />
    </g>
  </svg>
);

// 3D Woodland Slot Symbols (Spotted Egg, Red Mushroom, White Sheep, Cute Deer, Golden Roof House)
const WoodlandSymbolArt: React.FC<{
  symbol: WoodlandSymbolId;
  className?: string;
}> = ({ symbol, className = 'w-14 h-14' }) => {
  switch (symbol) {
    case 'egg':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="eggShell" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#F5F5F4" />
              <stop offset="100%" stopColor="#D6D3D1" />
            </radialGradient>
          </defs>
          <ellipse cx="32" cy="56" rx="16" ry="4" fill="rgba(0,0,0,0.16)" />
          <path
            d="M32 8 C19 8 13 26 13 40 C13 51 21 56 32 56 C43 56 51 51 51 40 C51 26 45 8 32 8 Z"
            fill="url(#eggShell)"
            stroke="#78716C"
            strokeWidth="2"
          />
          {/* Brown Spots */}
          <ellipse cx="26" cy="22" rx="4.5" ry="5.5" transform="rotate(-15 26 22)" fill="#A16207" opacity="0.85" />
          <ellipse cx="40" cy="27" rx="4" ry="5" transform="rotate(20 40 27)" fill="#92400E" opacity="0.85" />
          <ellipse cx="22" cy="38" rx="5.5" ry="4.5" transform="rotate(12 22 38)" fill="#92400E" opacity="0.85" />
          <ellipse cx="36" cy="42" rx="5" ry="6" transform="rotate(-18 36 42)" fill="#78350F" opacity="0.85" />
          <circle cx="31" cy="31" r="2.5" fill="#A16207" opacity="0.85" />
          <circle cx="27" cy="49" r="3" fill="#78350F" opacity="0.85" />
        </svg>
      );

    case 'mushroom':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="mushCap" cx="35%" cy="25%" r="70%">
              <stop offset="0%" stopColor="#FB923C" />
              <stop offset="45%" stopColor="#EF4444" />
              <stop offset="100%" stopColor="#991B1B" />
            </radialGradient>
          </defs>
          <ellipse cx="32" cy="56" rx="18" ry="4" fill="rgba(0,0,0,0.18)" />
          {/* Main Stem */}
          <path
            d="M23 32 C21 44 21 53 28 54 C35 54 36 45 34 32 Z"
            fill="#FDE68A"
            stroke="#92400E"
            strokeWidth="2"
          />
          {/* Main Red Cap */}
          <path
            d="M8 32 C8 14 22 9 32 9 C42 9 54 15 54 32 C42 36 20 36 8 32 Z"
            fill="url(#mushCap)"
            stroke="#7F1D1D"
            strokeWidth="2"
          />
          <circle cx="20" cy="22" r="4" fill="#FEF08A" opacity="0.9" />
          <circle cx="33" cy="16" r="3.5" fill="#FEF08A" opacity="0.9" />
          <circle cx="43" cy="24" r="4.5" fill="#FEF08A" opacity="0.9" />
          {/* Baby Mushroom on Right */}
          <path
            d="M39 42 C38 49 39 54 44 54 C48 54 49 49 47 42 Z"
            fill="#FDE68A"
            stroke="#92400E"
            strokeWidth="1.6"
          />
          <path
            d="M33 43 C33 34 40 31 45 32 C50 32 55 36 54 43 Z"
            fill="url(#mushCap)"
            stroke="#7F1D1D"
            strokeWidth="1.6"
          />
          <circle cx="41" cy="37" r="2.2" fill="#FEF08A" />
          <circle cx="49" cy="39" r="2" fill="#FEF08A" />
        </svg>
      );

    case 'sheep':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="56" rx="18" ry="4" fill="rgba(0,0,0,0.16)" />
          {/* Side Ears */}
          <ellipse
            cx="12"
            cy="32"
            rx="8"
            ry="4.5"
            transform="rotate(-18 12 32)"
            fill="#F5F5F4"
            stroke="#78716C"
            strokeWidth="1.8"
          />
          <ellipse
            cx="12"
            cy="32"
            rx="5"
            ry="2.2"
            transform="rotate(-18 12 32)"
            fill="#FDA4AF"
          />
          <ellipse
            cx="52"
            cy="32"
            rx="8"
            ry="4.5"
            transform="rotate(18 52 32)"
            fill="#F5F5F4"
            stroke="#78716C"
            strokeWidth="1.8"
          />
          <ellipse
            cx="52"
            cy="32"
            rx="5"
            ry="2.2"
            transform="rotate(18 52 32)"
            fill="#FDA4AF"
          />
          {/* Face */}
          <ellipse
            cx="32"
            cy="36"
            rx="16"
            ry="15"
            fill="#FAFAF9"
            stroke="#78716C"
            strokeWidth="2"
          />
          {/* Fluffy Wool Crown */}
          <path
            d="M17 28 C14 20 21 14 27 17 C30 11 38 11 41 17 C47 14 52 21 48 28 C44 31 38 29 32 30 C26 29 21 31 17 28 Z"
            fill="#FFFFFF"
            stroke="#A8A29E"
            strokeWidth="2"
          />
          {/* Big Cute Blue/Dark Eyes */}
          <circle cx="25" cy="36" r="4" fill="#1E3A8A" />
          <circle cx="25" cy="36" r="2.2" fill="#0F172A" />
          <circle cx="23.8" cy="34.5" r="1.2" fill="#FFFFFF" />
          <circle cx="39" cy="36" r="4" fill="#1E3A8A" />
          <circle cx="39" cy="36" r="2.2" fill="#0F172A" />
          <circle cx="37.8" cy="34.5" r="1.2" fill="#FFFFFF" />
          {/* Cute Pink Nose & Smile */}
          <ellipse cx="32" cy="42" rx="3" ry="2" fill="#FDA4AF" />
          <path
            d="M29 45 Q32 48 35 45"
            fill="none"
            stroke="#57534E"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'deer':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="56" rx="16" ry="4" fill="rgba(0,0,0,0.16)" />
          {/* Left & Right Tall Fawn Ears */}
          <path
            d="M20 26 C11 16 12 7 18 9 C23 11 26 19 25 25 Z"
            fill="#EA580C"
            stroke="#7C2D12"
            strokeWidth="1.8"
          />
          <path d="M19 23 C14 16 15 11 18 12 C21 14 23 19 23 23 Z" fill="#FDE68A" />
          <path
            d="M44 26 C53 16 52 7 46 9 C41 11 38 19 39 25 Z"
            fill="#EA580C"
            stroke="#7C2D12"
            strokeWidth="1.8"
          />
          <path d="M45 23 C50 16 49 11 46 12 C43 14 41 19 41 23 Z" fill="#FDE68A" />
          {/* Fawn Head */}
          <path
            d="M17 34 C17 22 24 18 32 18 C40 18 47 22 47 34 C49 44 42 52 32 52 C22 52 15 44 17 34 Z"
            fill="#F97316"
            stroke="#7C2D12"
            strokeWidth="2"
          />
          {/* Cream Cheeks & Snout */}
          <ellipse cx="32" cy="43" rx="12" ry="8.5" fill="#FEF3C7" />
          {/* Forehead White Spots */}
          <circle cx="28" cy="23" r="1.8" fill="#FEF3C7" />
          <circle cx="36" cy="23" r="1.8" fill="#FEF3C7" />
          <circle cx="32" cy="26" r="1.5" fill="#FEF3C7" />
          {/* Big Expressive Dark Eyes */}
          <circle cx="24.5" cy="36" r="4.2" fill="#1C1917" />
          <circle cx="23.2" cy="34.5" r="1.4" fill="#FFFFFF" />
          <circle cx="39.5" cy="36" r="4.2" fill="#1C1917" />
          <circle cx="38.2" cy="34.5" r="1.4" fill="#FFFFFF" />
          {/* Little Dark Nose */}
          <ellipse cx="32" cy="42" rx="3.2" ry="2.2" fill="#431407" />
        </svg>
      );

    case 'house':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="56" rx="22" ry="4.5" fill="rgba(0,0,0,0.22)" />
          {/* Chimney */}
          <rect
            x="16"
            y="11"
            width="8"
            height="14"
            rx="1.5"
            fill="#D97706"
            stroke="#78350F"
            strokeWidth="1.8"
          />
          {/* Wooden Cabin Walls */}
          <polygon
            points="14,28 32,16 50,28 50,52 14,52"
            fill="#B45309"
            stroke="#451A03"
            strokeWidth="2"
          />
          {/* Horizontal Log Lines */}
          <line x1="14" y1="35" x2="50" y2="35" stroke="#78350F" strokeWidth="1.6" />
          <line x1="14" y1="42" x2="50" y2="42" stroke="#78350F" strokeWidth="1.6" />
          {/* Door & Glowing Window */}
          <rect
            x="22"
            y="36"
            width="9"
            height="16"
            rx="1.5"
            fill="#78350F"
            stroke="#451A03"
            strokeWidth="1.5"
          />
          <rect
            x="35"
            y="36"
            width="9"
            height="9"
            rx="1.5"
            fill="#FEF08A"
            stroke="#78350F"
            strokeWidth="1.5"
          />
          {/* Golden Shingled Roof */}
          <polygon
            points="8,30 32,11 56,30 51,34 32,19 13,34"
            fill="#FACC15"
            stroke="#92400E"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

export const LuckyWheelModal: React.FC<LuckyWheelModalProps> = ({
  isOpen,
  onClose,
  tickets,
  onAddBonusTickets,
  coinBalance = 0,
  onCoinLuckySpinComplete,
  coinsConsumedToday = 850000000,
}) => {
  const [multiplier, setMultiplier] = useState<1 | 10 | 50 | 100>(10);
  const [multiplierPopupOpen, setMultiplierPopupOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [todaySlotWon, setTodaySlotWon] = useState<number>(398000);
  const [lastSpinWin, setLastSpinWin] = useState<number>(0);
  const [claimedBubbleIndices, setClaimedBubbleIndices] = useState<number[]>([
    0,
  ]);
  const [isMuted, setIsMuted] = useState<boolean>(soundService.isMuted());
  const [countdownStr, setCountdownStr] = useState<string>('04:17:05');

  // 3x3 Slot Grid (3 columns/reels, each with 3 visible rows: [top, middle, bottom] — matches Screenshot 1)
  const [grid, setGrid] = useState<WoodlandSymbolId[][]>([
    ['deer', 'house', 'deer'],
    ['sheep', 'sheep', 'sheep'],
    ['mushroom', 'house', 'sheep'],
  ]);

  const autoSpinRef = useRef(autoSpin);
  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  // Live countdown timer in top-right (04:17:05)
  useEffect(() => {
    if (!isOpen) return;
    const updateClock = () => {
      const now = new Date();
      const remHours = String(23 - now.getHours()).padStart(2, '0');
      const remMins = String(59 - now.getMinutes()).padStart(2, '0');
      const remSecs = String(59 - now.getSeconds()).padStart(2, '0');
      setCountdownStr(`${remHours}:${remMins}:${remSecs}`);
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  const milestoneTargets = [
    { label: '180M', value: 180000000, spinsReward: 20 },
    { label: '200M', value: 200000000, spinsReward: 20 },
    { label: '300M', value: 300000000, spinsReward: 100 },
    { label: '400M', value: 400000000, spinsReward: 100 },
    { label: '500M', value: 500000000, spinsReward: 100 },
  ];

  const executeSlotSpin = () => {
    if (isSpinning) return;

    // If player doesn't have enough spins (لفات), grant a free starter pack seamlessly
    if (tickets < multiplier) {
      if (onAddBonusTickets) {
        onAddBonusTickets(multiplier * 5);
      }
    }

    setIsSpinning(true);
    setMultiplierPopupOpen(false);
    soundService.playChipPlace();

    let ticks = 0;
    const rollInterval = window.setInterval(() => {
      ticks += 1;
      soundService.playWheelTick(ticks / 14);
      setGrid([
        [
          ALL_SYMBOLS[Math.floor(Math.random() * 5)],
          ALL_SYMBOLS[Math.floor(Math.random() * 5)],
          ALL_SYMBOLS[Math.floor(Math.random() * 5)],
        ],
        [
          ALL_SYMBOLS[Math.floor(Math.random() * 5)],
          ALL_SYMBOLS[Math.floor(Math.random() * 5)],
          ALL_SYMBOLS[Math.floor(Math.random() * 5)],
        ],
        [
          ALL_SYMBOLS[Math.floor(Math.random() * 5)],
          ALL_SYMBOLS[Math.floor(Math.random() * 5)],
          ALL_SYMBOLS[Math.floor(Math.random() * 5)],
        ],
      ]);

      if (ticks >= 12) {
        window.clearInterval(rollInterval);

        // Generous, high-payout woodland slot odds (10x boosted payouts!)
        const roll = Math.random() * 100;
        let midRow: [WoodlandSymbolId, WoodlandSymbolId, WoodlandSymbolId];
        let baseWin = 0;

        if (roll < 5) {
          midRow = ['house', 'house', 'house'];
          baseWin = 25000000;
        } else if (roll < 12) {
          midRow = ['deer', 'deer', 'deer'];
          baseWin = 10000000;
        } else if (roll < 22) {
          midRow = ['sheep', 'sheep', 'sheep'];
          baseWin = 5000000;
        } else if (roll < 34) {
          midRow = ['mushroom', 'mushroom', 'mushroom'];
          baseWin = 2500000;
        } else if (roll < 48) {
          midRow = ['egg', 'egg', 'egg'];
          baseWin = 1000000;
        } else if (roll < 62) {
          midRow = ['house', 'house', 'egg'];
          baseWin = 500000;
        } else if (roll < 74) {
          midRow = ['deer', 'deer', 'sheep'];
          baseWin = 150000;
        } else if (roll < 84) {
          midRow = ['sheep', 'sheep', 'mushroom'];
          baseWin = 50000;
        } else if (roll < 91) {
          midRow = ['mushroom', 'mushroom', 'deer'];
          baseWin = 25000;
        } else if (roll < 96) {
          midRow = ['egg', 'egg', 'house'];
          baseWin = 10000;
        } else {
          midRow = ['deer', 'mushroom', 'sheep'];
          baseWin = 0;
        }

        const finalWin = baseWin * multiplier;

        setGrid([
          [
            ALL_SYMBOLS[Math.floor(Math.random() * 5)],
            midRow[0],
            ALL_SYMBOLS[Math.floor(Math.random() * 5)],
          ],
          [
            ALL_SYMBOLS[Math.floor(Math.random() * 5)],
            midRow[1],
            ALL_SYMBOLS[Math.floor(Math.random() * 5)],
          ],
          [
            ALL_SYMBOLS[Math.floor(Math.random() * 5)],
            midRow[2],
            ALL_SYMBOLS[Math.floor(Math.random() * 5)],
          ],
        ]);

        setLastSpinWin(finalWin);
        if (finalWin > 0) {
          setTodaySlotWon((prev) => prev + finalWin);
          soundService.playWin(finalWin >= 500000);
          if (finalWin >= 500000) {
            confetti({ particleCount: 75, spread: 80, origin: { y: 0.6 } });
          }
          if (onCoinLuckySpinComplete) {
            onCoinLuckySpinComplete(0, finalWin, `سلوت مجاني x${multiplier}`);
          }
        } else {
          soundService.playButtonClick();
        }

        setIsSpinning(false);
      }
    }, 85);
  };

  // Trigger auto-spin if active
  useEffect(() => {
    if (!isOpen) {
      setAutoSpin(false);
      return;
    }
    if (autoSpin && !isSpinning) {
      const t = window.setTimeout(() => {
        if (autoSpinRef.current) {
          executeSlotSpin();
        }
      }, 650);
      return () => window.clearTimeout(t);
    }
  }, [autoSpin, isSpinning, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center select-none">
      {/* Main Free Slot Container matching Screenshot 1 in full screen */}
      <div className="relative w-full max-w-[430px] h-dvh sm:h-[96dvh] sm:max-h-[880px] sm:rounded-[28px] overflow-hidden flex flex-col justify-between bg-gradient-to-b from-[#1E88E5] via-[#64B5F6] to-[#81C784] sm:border-4 sm:border-[#64B5F6] shadow-[0_-10px_40px_rgba(0,0,0,0.75)]">
        {/* ================================================================
            1. TOP HEADER BAR: WOODEN SIGN "سلوت مجاني" + 4 BLUE GLOSSY BUTTONS
           ================================================================ */}
        <div
          dir="ltr"
          className="relative z-20 px-2.5 pt-2 pb-1 flex items-center justify-between"
        >
          {/* Left 2 Blue Buttons: Rules/Log + Sound Toggle */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setRulesModalOpen(true);
              }}
              className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#42A5F5] to-[#1565C0] border-2 border-[#90CAF9] shadow-[0_3px_0_#0D47A1] flex items-center justify-center text-white active:translate-y-0.5"
              title="سجل وقواعد السلوت"
            >
              <FileText className="w-4.5 h-4.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const next = soundService.toggleMute();
                setIsMuted(next);
              }}
              className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#42A5F5] to-[#1565C0] border-2 border-[#90CAF9] shadow-[0_3px_0_#0D47A1] flex items-center justify-center text-white active:translate-y-0.5"
              title="الصوت"
            >
              {isMuted ? (
                <VolumeX className="w-4.5 h-4.5 text-rose-200" />
              ) : (
                <Volume2 className="w-4.5 h-4.5 text-white" />
              )}
            </button>
          </div>

          {/* Center Wooden Sign with Green Leaves: "سلوت مجاني" */}
          <div className="relative flex items-center justify-center">
            {/* Left & Right Green Jungle Leaves */}
            <span className="absolute -left-5 text-2xl -rotate-25 select-none pointer-events-none">
              🌿
            </span>
            <span className="absolute -right-5 text-2xl rotate-25 select-none pointer-events-none">
              🌿
            </span>
            <div className="relative px-6 py-1.5 rounded-2xl bg-gradient-to-b from-[#8D4E2A] via-[#6D3B1E] to-[#4E2712] border-2 border-[#A1623B] shadow-[0_4px_8px_rgba(0,0,0,0.45),inset_0_2px_2px_rgba(255,255,255,0.25)]">
              <span
                className="font-display font-black text-lg tracking-wide"
                style={{
                  background:
                    'linear-gradient(180deg, #FDE047 0%, #F59E0B 60%, #D97706 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 2px 1px #271206)',
                }}
              >
                سلوت مجاني
              </span>
            </div>
          </div>

          {/* Right 2 Blue Buttons: ? Rules + Back Arrow */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setRulesModalOpen(true);
              }}
              className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#42A5F5] to-[#1565C0] border-2 border-[#90CAF9] shadow-[0_3px_0_#0D47A1] flex items-center justify-center font-num font-black text-lg text-white active:translate-y-0.5"
              title="قواعد اللعبة"
            >
              ?
            </button>
            <button
              type="button"
              onClick={() => {
                soundService.playButtonClick();
                setAutoSpin(false);
                onClose();
              }}
              className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#42A5F5] to-[#1565C0] border-2 border-[#90CAF9] shadow-[0_3px_0_#0D47A1] flex items-center justify-center text-white font-black text-lg active:translate-y-0.5"
              title="رجوع"
            >
              ↩
            </button>
          </div>
        </div>

        {/* ================================================================
            2. BLUE CONSUMED COINS PROGRESS TRACK (18M, 20M, 30M, 40M, 50M — Screenshot 1)
           ================================================================ */}
        <div className="relative z-20 mx-2.5 rounded-2xl bg-gradient-to-b from-[#0D47A1]/90 via-[#1565C0]/85 to-[#1E88E5]/85 border border-sky-300/40 px-3 py-2 shadow-inner">
          <div
            dir="ltr"
            className="flex items-center justify-between text-[11px] font-bold text-sky-100 mb-1.5"
          >
            <span>عملة ذهبية تم استهلاكها في الألعاب المحظوظة</span>
            <span className="font-num font-black text-white">
              {countdownStr}
            </span>
          </div>

          {/* 5 Glass Bubbles with Spin Cylinders (x20, x20, x100, x100, x100) + Green Checkmark Badge */}
          <div dir="ltr" className="grid grid-cols-5 gap-2 items-center mb-1.5">
            {milestoneTargets.map((m, idx) => {
              const isClaimed = claimedBubbleIndices.includes(idx);
              return (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => {
                    if (isClaimed) return;
                    soundService.playChestOpen();
                    setClaimedBubbleIndices((prev) => [...prev, idx]);
                    if (onAddBonusTickets) {
                      onAddBonusTickets(m.spinsReward);
                    }
                  }}
                  title={`اضغط لاستلام +${m.spinsReward} لفة مجانية!`}
                  className="relative mx-auto w-13 h-13 rounded-full flex flex-col items-center justify-center transition-transform hover:scale-105 active:scale-95"
                  style={{
                    background:
                      'radial-gradient(circle at 30% 25%, rgba(255,255,255,0.65) 0%, rgba(125,211,252,0.28) 55%, rgba(3,105,161,0.5) 100%)',
                    border: '1.5px solid rgba(224,242,254,0.8)',
                    boxShadow: 'inset 0 2px 6px rgba(255,255,255,0.65)',
                  }}
                >
                  {isClaimed && (
                    <span className="absolute -top-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-emerald-500 border border-white text-white text-[10px] font-black flex items-center justify-center shadow z-10">
                      ✓
                    </span>
                  )}
                  <SpinCylinderIcon className="w-7 h-7 drop-shadow" />
                  <span className="-mt-1 font-num font-black text-[10px] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                    x{m.spinsReward}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Orange Progress Bar with Glowing Orange-White Thumb Indicator (Screenshot 1) */}
          <div className="relative w-full h-2.5 rounded-full bg-[#7C2D12] border border-amber-300/40 mb-1.5 flex items-center">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-400 to-yellow-300"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(22, (coinsConsumedToday / 50000000) * 100)
                )}%`,
              }}
            />
            <span
              className="absolute w-4 h-4 rounded-full bg-gradient-to-b from-orange-400 to-red-500 border-2 border-white shadow-[0_0_8px_rgba(251,146,60,0.95)] -translate-x-1/2 pointer-events-none"
              style={{
                left: `${Math.min(
                  96,
                  Math.max(22, (coinsConsumedToday / 50000000) * 100)
                )}%`,
              }}
            />
          </div>

          {/* 5 Gold Coin Milestones (18M, 20M, 30M, 40M, 50M) */}
          <div dir="ltr" className="grid grid-cols-5 gap-1 text-center">
            {milestoneTargets.map((m) => (
              <div
                key={m.label}
                className="flex items-center justify-center gap-0.5"
              >
                <GoldStarCoinIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="font-num font-black text-[10px] text-white drop-shadow">
                  {m.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ================================================================
            3. THREE WOODEN PLAQUES: الرصيد | الفوز اليوم | لفات
           ================================================================ */}
        <div dir="ltr" className="relative z-20 px-3 grid grid-cols-3 gap-2 my-1">
          {/* Left Plaque: الرصيد */}
          <div className="relative rounded-xl bg-gradient-to-b from-[#C88A56] to-[#9C5E31] border-2 border-[#6D3B14] px-2 py-1 flex flex-col items-center shadow-md">
            <span className="-mt-2.5 px-2 rounded bg-[#8D4E2A] border border-amber-200/50 font-black text-[11px] text-white drop-shadow">
              الرصيد
            </span>
            <div className="mt-0.5 w-full rounded-lg bg-[#6D3B14]/80 px-1.5 py-0.5 flex items-center justify-between">
              <GoldStarCoinIcon className="w-4 h-4 shrink-0" />
              <span className="font-num font-black text-[11px] text-white truncate">
                {coinBalance.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Center Plaque: الفوز اليوم */}
          <div className="relative rounded-xl bg-gradient-to-b from-[#C88A56] to-[#9C5E31] border-2 border-[#6D3B14] px-2 py-1 flex flex-col items-center shadow-md">
            <span className="-mt-2.5 px-2 rounded bg-[#8D4E2A] border border-amber-200/50 font-black text-[11px] text-white drop-shadow">
              الفوز اليوم
            </span>
            <div className="mt-0.5 w-full rounded-lg bg-[#6D3B14]/80 px-1.5 py-0.5 flex items-center justify-between">
              <GoldStarCoinIcon className="w-4 h-4 shrink-0" />
              <span className="font-num font-black text-[11px] text-yellow-200 truncate">
                {todaySlotWon.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Right Plaque: لفات */}
          <div
            onClick={() => {
              if (onAddBonusTickets) {
                soundService.playChestOpen();
                onAddBonusTickets(100);
              }
            }}
            title="اضغط لإضافة +100 لفة مجانية فوراً!"
            className="relative rounded-xl bg-gradient-to-b from-[#C88A56] to-[#9C5E31] border-2 border-[#6D3B14] px-2 py-1 flex flex-col items-center shadow-md cursor-pointer hover:brightness-105"
          >
            <span className="-mt-2.5 px-2 rounded bg-[#8D4E2A] border border-amber-200/50 font-black text-[11px] text-white drop-shadow">
              لفات
            </span>
            <div className="mt-0.5 w-full rounded-lg bg-[#6D3B14]/80 px-1.5 py-0.5 flex items-center justify-between">
              <SpinCylinderIcon className="w-4 h-4 shrink-0" />
              <span className="font-num font-black text-[11px] text-white">
                {tickets}
              </span>
            </div>
          </div>
        </div>

        {/* ================================================================
            4. STONE ARCH 3x3 SLOT MACHINE WITH WOODLAND ANIMALS
           ================================================================ */}
        <div className="relative z-20 mx-3 flex-1 flex flex-col items-center justify-center">
          {/* Stone Frame Outer Box */}
          <div className="relative w-full max-w-[366px] rounded-[26px] bg-gradient-to-b from-[#B68D6A] via-[#9C7250] to-[#7D573B] border-4 border-[#634128] p-2.5 shadow-[0_10px_25px_rgba(0,0,0,0.45)]">
            {/* Top Stone Recessed Score Screen */}
            <div className="mx-auto mb-2 w-[78%] h-9 rounded-xl bg-[#7A5438] border-2 border-[#C89D78] flex items-center justify-center shadow-inner">
              <span className="font-num font-black text-xl text-[#FDE047] drop-shadow-[0_2px_2px_rgba(0,0,0,0.7)]">
                {lastSpinWin > 0 ? lastSpinWin.toLocaleString() : '0'}
              </span>
            </div>

            {/* Golden Inner Frame Around the 3x3 Reels */}
            <div className="relative rounded-2xl bg-gradient-to-b from-[#FACC15] via-[#EAB308] to-[#CA8A04] p-1.5 border-2 border-[#713F12] shadow-lg">
              {/* Cyan Crystal Left Payline Pointer Arrow */}
              <div className="absolute -left-4 top-1/2 -translate-y-1/2 z-30 pointer-events-none">
                <svg viewBox="0 0 44 36" className="w-10 h-8 drop-shadow">
                  <polygon
                    points="2,18 18,4 42,18 18,32"
                    fill="#22D3EE"
                    stroke="#B45309"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <polygon points="6,18 18,8 36,18" fill="#A5F3FC" />
                </svg>
              </div>

              {/* 3 Reels Grid on Warm Cream Paper */}
              <div
                dir="ltr"
                className="relative grid grid-cols-3 rounded-xl bg-gradient-to-b from-[#E7D8C5] via-[#FFFDF9] to-[#E7D8C5] overflow-hidden border-2 border-[#854D0E] h-[182px]"
              >
                {/* Vertical Golden Reel Dividers */}
                <div className="absolute top-0 bottom-0 left-1/3 w-1 bg-gradient-to-b from-amber-300 via-amber-500 to-amber-300 z-10" />
                <div className="absolute top-0 bottom-0 left-2/3 w-1 bg-gradient-to-b from-amber-300 via-amber-500 to-amber-300 z-10" />

                {/* Middle Winning Row Subtle Highlight */}
                <div className="absolute inset-x-0 top-1/3 h-1/3 bg-amber-300/15 border-y border-amber-400/35 pointer-events-none" />

                {grid.map((reelSymbols, colIdx) => (
                  <div
                    key={colIdx}
                    className={`flex flex-col items-center justify-around py-1 ${
                      isSpinning ? 'animate-pulse' : ''
                    }`}
                  >
                    {reelSymbols.map((sym, rowIdx) => (
                      <div
                        key={`${colIdx}-${rowIdx}`}
                        className={`flex items-center justify-center transition-transform ${
                          rowIdx === 1 ? 'scale-105' : 'opacity-85 scale-90'
                        }`}
                      >
                        <WoodlandSymbolArt
                          symbol={sym}
                          className="w-13 h-13 drop-shadow"
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {/* Multiplier Popup ("كل مرات الفوز" x1, x10, x50, x100 — Exact Screenshot 6) */}
              {multiplierPopupOpen && (
                <div
                  dir="ltr"
                  className="absolute left-1/2 -translate-x-1/2 bottom-8 z-40 w-[235px] rounded-2xl bg-[#FEF08A] border-2 border-[#D97706] p-2 shadow-2xl animate-fadeIn"
                >
                  <div className="-mt-4 mx-auto w-32 py-0.5 rounded-full bg-gradient-to-b from-orange-400 to-orange-600 border border-amber-200 text-center font-black text-[11px] text-white shadow">
                    كل مرات الفوز
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {([1, 10, 50, 100] as const).map((mVal) => (
                      <button
                        key={mVal}
                        type="button"
                        onClick={() => {
                          soundService.playChipSelect();
                          setMultiplier(mVal);
                          setMultiplierPopupOpen(false);
                        }}
                        className={`py-1 rounded-lg font-num font-black text-xs border transition ${
                          multiplier === mVal
                            ? 'bg-gradient-to-b from-teal-400 to-teal-600 border-teal-200 text-white shadow'
                            : 'bg-gradient-to-b from-orange-300 to-orange-400 border-orange-500 text-[#7C2D12] hover:brightness-105'
                        }`}
                      >
                        x{mVal}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Teal "Play x1 ▲" Button Directly Below Reels */}
            <div className="-mb-5 mt-1 flex justify-center relative z-30">
              <button
                type="button"
                onClick={() => {
                  soundService.playButtonClick();
                  setMultiplierPopupOpen((p) => !p);
                }}
                className="px-5 py-1 rounded-xl bg-gradient-to-b from-[#26A69A] to-[#00796B] border-2 border-[#FACC15] text-white font-num font-black text-xs flex items-center gap-1.5 shadow-lg hover:brightness-110 active:scale-95"
              >
                <span>Play x{multiplier}</span>
                <span className="text-[10px]">▲</span>
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================
            5. BOTTOM GREEN MEADOW: DEER LEFT + 3D SPIN BUTTON + SHEEP RIGHT
           ================================================================ */}
        <div
          dir="ltr"
          className="relative z-20 pt-3 pb-2 px-3 flex items-end justify-between bg-gradient-to-t from-[#388E3C] via-[#66BB6A] to-transparent"
        >
          {/* Bottom-Left Sitting Cute Fawn/Deer Companion */}
          <div className="w-20 h-22 -mb-1 pointer-events-none">
            <WoodlandSymbolArt symbol="deer" className="w-20 h-20 drop-shadow-md" />
          </div>

          {/* Center 3D Silver/Grey SPIN Pedestal Button + Auto-Spin Pill + Spin Cost Bubble */}
          <div className="relative flex flex-col items-center">
            {/* Yellow Speech Bubble on Right: 🔋 x1 */}
            <div className="absolute -right-16 top-2 z-30 px-2.5 py-1 rounded-full bg-gradient-to-b from-[#FEF08A] to-[#FACC15] border-2 border-[#CA8A04] shadow-md flex items-center gap-1">
              <SpinCylinderIcon className="w-4 h-4" />
              <span className="font-num font-black text-xs text-[#92400E]">
                x{multiplier}
              </span>
            </div>

            {/* 3D Silver SPIN Button */}
            <button
              type="button"
              disabled={isSpinning}
              onClick={executeSlotSpin}
              className="relative z-20 w-32 h-14 rounded-2xl bg-gradient-to-b from-[#E2E8F0] via-[#94A3B8] to-[#475569] border-2 border-white/80 shadow-[0_7px_0_#334155,0_10px_18px_rgba(0,0,0,0.45)] flex items-center justify-center active:translate-y-1 transition-all"
            >
              <span className="font-num font-black text-2xl tracking-wider text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]">
                SPIN
              </span>
            </button>

            {/* Blue Pedestal Base with "تلقائي 🔄" Auto-Spin Toggle */}
            <div className="-mt-3 pt-4 pb-1.5 px-6 rounded-b-2xl bg-gradient-to-b from-[#64B5F6] to-[#3949AB] border-x-2 border-b-2 border-[#90CAF9] shadow-lg flex items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  soundService.playButtonClick();
                  setAutoSpin((prev) => !prev);
                }}
                className={`px-3.5 py-0.5 rounded-full font-black text-xs flex items-center gap-1 border transition ${
                  autoSpin
                    ? 'bg-amber-400 border-white text-slate-950 animate-pulse'
                    : 'bg-[#1E293B]/85 border-slate-500 text-white hover:bg-slate-800'
                }`}
              >
                <span>🔄</span>
                <span>تلقائي</span>
              </button>
            </div>
          </div>

          {/* Bottom-Right Sitting Fluffy White Sheep Companion */}
          <div className="w-20 h-22 -mb-1 pointer-events-none">
            <WoodlandSymbolArt symbol="sheep" className="w-20 h-20 drop-shadow-md" />
          </div>
        </div>

        {/* ================================================================
            6. "قواعد اللعبة" (GAME RULES MODAL — EXACT SCREENSHOTS 1 & 3)
           ================================================================ */}
        {rulesModalOpen && (
          <div className="absolute inset-0 z-50 bg-black/65 flex items-end justify-center animate-fadeIn">
            <div className="relative w-full h-[76%] rounded-t-[28px] bg-gradient-to-b from-[#E6C29F] to-[#D4A67A] border-t-4 border-[#8D5B34] flex flex-col overflow-hidden shadow-2xl">
              {/* Top Stone Banner Header: قواعد اللعبة + Red X Button */}
              <div className="relative py-2.5 px-4 bg-gradient-to-b from-[#795548] to-[#4E342E] border-b-4 border-[#689F38] flex items-center justify-center">
                <div className="px-8 py-1 rounded-full bg-[#6D4C41] border-2 border-[#A1887F] shadow-inner">
                  <span className="font-display font-black text-base text-[#FDE047] drop-shadow">
                    قواعد اللعبة
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setRulesModalOpen(false)}
                  className="absolute right-3 top-2.5 w-8 h-8 rounded-full bg-gradient-to-b from-red-500 to-red-700 border-2 border-white text-white font-black text-sm flex items-center justify-center shadow"
                >
                  ✕
                </button>
              </div>

              {/* Scrollable Rules Text & Paytable */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-right text-[#8D4E2A]">
                <p className="text-xs font-extrabold leading-relaxed">
                  1. عن طريق لعب الألعاب (🔋) يمكنك الحصول على تدوير المحظوظة.
                  كلما زاد عدد العملات الذهبية أو العملات المحظوظة التي
                  تستهلكها، زادت فرص الحصول على تدوير.
                </p>
                <p className="text-xs font-extrabold leading-relaxed">
                  2. من خلال خاصية الدوران، يمكنك لعب لعبة صائد الكنوز والحصول
                  على فرصة لربح الكثير من عملة ذهبية.
                </p>

                {/* Exact Paytable from Screenshots 1 & 3 */}
                <div className="rounded-2xl overflow-hidden border-2 border-[#B88655] bg-[#E8C59E]">
                  <div className="grid grid-cols-2 bg-[#C89662] text-white font-black text-sm py-2 px-3 text-center">
                    <span>عملة ذهبية</span>
                    <span>خيارات</span>
                  </div>
                  <div className="divide-y divide-[#C89662]">
                    {PAYTABLE_RULES.map((rule, idx) => (
                      <div
                        key={idx}
                        dir="ltr"
                        className="grid grid-cols-2 items-center py-2 px-3"
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          {Array.from({ length: rule.count }).map((_, sIdx) => (
                            <div
                              key={sIdx}
                              className="w-10 h-10 rounded-xl bg-[#D9AF82] p-1 flex items-center justify-center shadow-inner"
                            >
                              <WoodlandSymbolArt
                                symbol={rule.symbol}
                                className="w-8.5 h-8.5"
                              />
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center justify-center gap-1.5 font-num font-black text-base text-[#9A4E1C]">
                          <span>{rule.payout}</span>
                          <GoldStarCoinIcon className="w-5 h-5" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
