import React from 'react';
import { OutcomeFoodId } from '../types/game';

interface FoodArt3DProps {
  foodId: OutcomeFoodId;
  className?: string;
  variant?: 'food' | 'bubble' | 'result';
}

export const WHEEL_BUBBLE_CROPS: Record<string, string> = {
  tomato: '/assets/crops/bubble_tomato.png',
  chick: '/assets/crops/bubble_steak.png',
  cow: '/assets/crops/bubble_ham.png',
  fish: '/assets/crops/bubble_fish.png',
  shrimp: '/assets/crops/bubble_hotdog.png',
  carrot: '/assets/crops/bubble_carrot.png',
  corn: '/assets/crops/bubble_corn.png',
  pepper: '/assets/crops/bubble_cabbage.png',
  salad: '/assets/crops/combo_salad.png',
  pizza: '/assets/crops/combo_pizza.png',
};

export const RESULT_SQUARE_CROPS: Partial<Record<OutcomeFoodId, string>> = {
  tomato: '/assets/crops/res_tomato.png',
  corn: '/assets/crops/res_corn.png',
  carrot: '/assets/crops/res_carrot.png',
  pepper: '/assets/crops/res_cabbage.png',
  shrimp: '/assets/crops/res_hotdog.png',
};

export const FOOD_ICON_CROPS: Partial<Record<OutcomeFoodId, string>> = {
  tomato: '/assets/crops/food_tomato.png',
  corn: '/assets/crops/res_corn.png',
  carrot: '/assets/crops/res_carrot.png',
  pepper: '/assets/crops/res_cabbage.png',
  chick: '/assets/crops/food_steak.png',
  cow: '/assets/crops/food_ham.png',
  fish: '/assets/crops/food_fish.png',
  shrimp: '/assets/crops/food_hotdog.png',
  salad: '/assets/crops/bubble_salad_only.png',
  pizza: '/assets/crops/bubble_pizza_only.png',
};

/**
 * Exact Cropped Game Art directly from the user's Greedy Pro screenshot:
 * - tomato (12:00, x5): Cropped Tomato
 * - chick (1:30, x45): Cropped Steak
 * - cow (3:00, x25): Cropped Roast Ham
 * - fish (4:30, x15): Cropped Grilled Fish
 * - shrimp (6:00, x10): Cropped Hotdog
 * - carrot (7:30, x5): Cropped Carrot
 * - corn (9:00, x5): Cropped Sweetcorn
 * - pepper (10:30, x5): Cropped Cabbage
 * - salad (bottom-left): Cropped Salad Bowl
 * - pizza (bottom-right): Cropped Pizza Slice
 * - golden_fish: Royal 3D solid-gold Jackpot fish (×100)
 */
export const FoodArt3D: React.FC<FoodArt3DProps> = ({
  foodId,
  className = 'w-12 h-12',
  variant = 'food',
}) => {
  if (foodId === 'golden_fish') {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="realGoldAura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#F59E0B" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="realGoldFish" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="25%" stopColor="#FDE047" />
            <stop offset="60%" stopColor="#F59E0B" />
            <stop offset="85%" stopColor="#B45309" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
        </defs>
        <circle cx="40" cy="42" r="35" fill="url(#realGoldAura)" />
        <path
          d="M56 41 L74 22 C71 32 71 50 74 60 Z"
          fill="url(#realGoldFish)"
          stroke="#451A03"
          strokeWidth="2.2"
        />
        <path
          d="M10 41 C16 22 42 21 60 41 C42 61 16 60 10 41 Z"
          fill="url(#realGoldFish)"
          stroke="#451A03"
          strokeWidth="2.5"
        />
        <circle
          cx="21"
          cy="38"
          r="5"
          fill="#FFFFFF"
          stroke="#451A03"
          strokeWidth="1.8"
        />
        <circle cx="20.5" cy="38" r="2.6" fill="#1E1108" />
        <g transform="translate(15, 11)">
          <polygon
            points="0,14 4,2 9,10 14,0 19,10 24,2 28,14"
            fill="#FACC15"
            stroke="#451A03"
            strokeWidth="1.8"
          />
        </g>
      </svg>
    );
  }

  const src =
    variant === 'bubble'
      ? WHEEL_BUBBLE_CROPS[foodId] || FOOD_ICON_CROPS[foodId]
      : variant === 'result'
      ? RESULT_SQUARE_CROPS[foodId] ||
        WHEEL_BUBBLE_CROPS[foodId] ||
        FOOD_ICON_CROPS[foodId]
      : FOOD_ICON_CROPS[foodId] || WHEEL_BUBBLE_CROPS[foodId];

  if (!src) return null;

  return (
    <img
      src={src}
      alt={foodId}
      draggable={false}
      className={`${className} object-contain select-none pointer-events-none rounded-full`}
    />
  );
};

