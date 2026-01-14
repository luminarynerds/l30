// FIX: Changed `import type { Rarity }` to a value import to allow its use in `Object.values`.
import { Rarity, CardType } from './types';

export const CARD_TYPES = Object.values(CardType);
export const RARITIES = Object.values(Rarity);

export const RARITY_STYLES: { [key in Rarity]: { border: string; glow: string; name: string } } = {
    Common: {
        border: 'border-gray-400',
        glow: 'shadow-[0_0_10px_2px_rgba(156,163,175,0.6)]',
        name: 'text-gray-200',
    },
    Uncommon: {
        border: 'border-green-500',
        glow: 'shadow-[0_0_12px_3px_rgba(34,197,94,0.6)]',
        name: 'text-green-300',
    },
    Rare: {
        border: 'border-blue-500',
        glow: 'shadow-[0_0_15px_4px_rgba(59,130,246,0.7)]',
        name: 'text-blue-300',
    },
    Mythic: {
        border: 'border-purple-600',
        glow: 'shadow-[0_0_18px_5px_rgba(147,51,234,0.7)]',
        name: 'text-purple-300',
    },
    Legendary: {
        border: 'border-yellow-500',
        glow: 'shadow-[0_0_22px_6px_rgba(234,179,8,0.8)]',
        name: 'text-yellow-300',
    },
};