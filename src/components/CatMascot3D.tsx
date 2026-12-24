import React from 'react';
import { CatMood } from '../types/game';

interface CatMascot3DProps {
  mood: CatMood;
  lookAngleDeg: number | null;
  isFever: boolean;
}

/**
 * Interactive 3D Cartoon Greedy Cat Mascot in the center of the turntable.
 * Features big expressive eyes that dynamically follow the active wheel plate,
 * animated ears, chef bandana, royal golden crown, and mood-based expressions.
 */
export const CatMascot3D: React.FC<CatMascot3DProps> = ({
  mood,
  lookAngleDeg,
  isFever,
}) => {
  // Compute pupil offset from lookAngleDeg (0 deg = top, 90 deg = right)
  let pupilX = 0;
  let pupilY = 0;
  if (lookAngleDeg !== null) {
    const rad = ((lookAngleDeg - 90) * Math.PI) / 180;
    pupilX = Math.cos(rad) * 3.8;
    pupilY = Math.sin(rad) * 3.8;
  }

  const isWin = mood === 'win' || mood === 'bigwin';
  const isLoss = mood === 'loss';
  const isSpinning = mood === 'spinning';

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center select-none ${
        isSpinning ? 'scale-105' : 'animate-cat-breathe'
      } transition-transform duration-300`}
    >
      {/* Fever / Win Golden Aura */}
      {(isFever || isWin) && (
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(255,215,0,0.65) 0%, rgba(255,143,0,0.25) 55%, transparent 75%)',
            animation: 'pulseRing 1.6s infinite',
          }}
        />
      )}

      <svg
        viewBox="0 0 160 160"
        className="w-full h-full drop-shadow-[0_10px_14px_rgba(62,27,2,0.55)]"
        aria-label="القطة الجشعة GREEDY CAT"
      >
        <defs>
          <radialGradient id="catFur3D" cx="38%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FFCC80" />
            <stop offset="48%" stopColor="#FFA726" />
            <stop offset="85%" stopColor="#F57C00" />
            <stop offset="100%" stopColor="#E65100" />
          </radialGradient>
          <radialGradient id="catMuzzle3D" cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="70%" stopColor="#FFF8E1" />
            <stop offset="100%" stopColor="#FFE0B2" />
          </radialGradient>
          <linearGradient id="crownGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF59D" />
            <stop offset="50%" stopColor="#FFC107" />
            <stop offset="100%" stopColor="#FF8F00" />
          </linearGradient>
          <radialGradient id="eyeIris" cx="40%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#69F0AE" />
            <stop offset="55%" stopColor="#00C853" />
            <stop offset="100%" stopColor="#1B5E20" />
          </radialGradient>
        </defs>

        {/* Left & Right 3D Ears */}
        <g
          className={
            isSpinning
              ? 'origin-center animate-pulse'
              : ''
          }
        >
          <path
            d="M34 64 L22 22 L62 42 Z"
            fill="url(#catFur3D)"
            stroke="#BF360C"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M36 56 L28 29 L55 43 Z" fill="#FF8A80" />

          <path
            d="M126 64 L138 22 L98 42 Z"
            fill="url(#catFur3D)"
            stroke="#BF360C"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M124 56 L132 29 L105 43 Z" fill="#FF8A80" />
        </g>

        {/* Royal 3D Golden Crown */}
        <g
          transform={
            isWin ? 'translate(0, -4) scale(1.04)' : 'translate(0, 0)'
          }
        >
          <path
            d="M55 36 L62 14 L80 28 L98 14 L105 36 Z"
            fill="url(#crownGold)"
            stroke="#B25900"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="62" cy="12" r="3.5" fill="#FFF59D" stroke="#B25900" strokeWidth="1.5" />
          <circle cx="80" cy="10" r="4.5" fill="#FF1744" stroke="#B25900" strokeWidth="1.5" />
          <circle cx="98" cy="12" r="3.5" fill="#FFF59D" stroke="#B25900" strokeWidth="1.5" />
        </g>

        {/* Chubby 3D Head */}
        <ellipse
          cx="80"
          cy="86"
          rx="54"
          ry="46"
          fill="url(#catFur3D)"
          stroke="#BF360C"
          strokeWidth="3"
        />

        {/* Forehead Tabby Stripes */}
        <path
          d="M80 43 V57 M70 46 L73 57 M90 46 L87 57"
          stroke="#BF360C"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Cheek Tufts & White Muzzle */}
        <ellipse cx="56" cy="96" rx="22" ry="16" fill="url(#catMuzzle3D)" />
        <ellipse cx="104" cy="96" rx="22" ry="16" fill="url(#catMuzzle3D)" />
        <ellipse cx="80" cy="99" rx="32" ry="22" fill="url(#catMuzzle3D)" />

        {/* Rosy Blushing Cheeks */}
        <ellipse cx="42" cy="94" rx="8" ry="4.5" fill="rgba(255, 82, 82, 0.45)" />
        <ellipse cx="118" cy="94" rx="8" ry="4.5" fill="rgba(255, 82, 82, 0.45)" />

        {/* Big Expressive 3D Eyes */}
        {isWin ? (
          /* Happy Joyful Arcs + Sparkling Stars on Win */
          <g>
            <path
              d="M45 78 C51 66 65 66 71 78"
              fill="none"
              stroke="#3E1B02"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M89 78 C95 66 109 66 115 78"
              fill="none"
              stroke="#3E1B02"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Floating Gold Stars near eyes */}
            <path
              d="M34 62 L37 68 L43 69 L38 73 L40 79 L34 76 L28 79 L30 73 L25 69 L31 68 Z"
              fill="#FFD600"
            />
            <path
              d="M126 62 L129 68 L135 69 L130 73 L132 79 L126 76 L120 79 L122 73 L117 69 L123 68 Z"
              fill="#FFD600"
            />
          </g>
        ) : (
          <g>
            {/* Left Eye */}
            <circle
              cx="57"
              cy="76"
              r="14.5"
              fill="#FFFFFF"
              stroke="#3E1B02"
              strokeWidth="2.8"
            />
            <circle
              cx={57 + pupilX}
              cy={76 + pupilY}
              r="9.5"
              fill="url(#eyeIris)"
            />
            <circle
              cx={57 + pupilX}
              cy={76 + pupilY}
              r="5.5"
              fill="#0F172A"
            />
            <circle
              cx={53.5 + pupilX * 0.5}
              cy={72 + pupilY * 0.5}
              r="3.4"
              fill="#FFFFFF"
            />
            <circle
              cx={60 + pupilX * 0.5}
              cy={79 + pupilY * 0.5}
              r="1.6"
              fill="#FFFFFF"
            />

            {/* Right Eye */}
            <circle
              cx="103"
              cy="76"
              r="14.5"
              fill="#FFFFFF"
              stroke="#3E1B02"
              strokeWidth="2.8"
            />
            <circle
              cx={103 + pupilX}
              cy={76 + pupilY}
              r="9.5"
              fill="url(#eyeIris)"
            />
            <circle
              cx={103 + pupilX}
              cy={76 + pupilY}
              r="5.5"
              fill="#0F172A"
            />
            <circle
              cx={99.5 + pupilX * 0.5}
              cy={72 + pupilY * 0.5}
              r="3.4"
              fill="#FFFFFF"
            />
            <circle
              cx={106 + pupilX * 0.5}
              cy={79 + pupilY * 0.5}
              r="1.6"
              fill="#FFFFFF"
            />

            {/* Cute Teardrop on Loss */}
            {isLoss && (
              <>
                <path
                  d="M44 86 C41 92 44 96 47 96 C50 96 52 92 49 86 Z"
                  fill="#40C4FF"
                />
                <path
                  d="M116 86 C113 92 116 96 119 96 C122 96 124 92 121 86 Z"
                  fill="#40C4FF"
                />
              </>
            )}
          </g>
        )}

        {/* Cute Pink 3D Nose */}
        <path
          d="M74 88 C74 85 86 85 86 88 L82 94 C80 96 80 96 78 94 Z"
          fill="#FF5252"
          stroke="#880E4F"
          strokeWidth="1.8"
        />

        {/* Expressive Mouth */}
        {isLoss ? (
          /* Sad Wavy Mouth */
          <path
            d="M68 106 Q80 98 92 106"
            fill="none"
            stroke="#3E1B02"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        ) : (
          /* Greedy Happy Cat Mouth + Tongue */
          <g>
            <path
              d="M67 98 Q74 114 80 114 Q86 114 93 98"
              fill="#D50000"
              stroke="#3E1B02"
              strokeWidth="2.5"
            />
            <path
              d="M73 105 Q80 115 87 105"
              fill="#FF8A80"
            />
            <path
              d="M64 97 Q72 104 80 96 Q88 104 96 97"
              fill="none"
              stroke="#3E1B02"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Whiskers */}
        <path
          d="M34 90 L14 86 M34 96 L12 97 M36 102 L16 107 M126 90 L146 86 M126 96 L148 97 M124 102 L144 107"
          stroke="#5D4037"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Red Chef Collar & Golden Bell */}
        <path
          d="M44 122 Q80 138 116 122 L108 134 Q80 148 52 134 Z"
          fill="#E53935"
          stroke="#8E0000"
          strokeWidth="2"
        />
        <circle
          cx="80"
          cy="135"
          r="9"
          fill="url(#crownGold)"
          stroke="#B25900"
          strokeWidth="2"
        />
        <circle cx="80" cy="137" r="2.2" fill="#5D4037" />

        {/* Chubby White Paws Resting on the Rim */}
        <ellipse
          cx="48"
          cy="134"
          rx="14"
          ry="10"
          fill="url(#catMuzzle3D)"
          stroke="#BF360C"
          strokeWidth="2.5"
        />
        <ellipse
          cx="112"
          cy="134"
          rx="14"
          ry="10"
          fill="url(#catMuzzle3D)"
          stroke="#BF360C"
          strokeWidth="2.5"
        />
      </svg>
    </div>
  );
};
