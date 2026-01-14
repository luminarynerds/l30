
import React from 'react';
import type { TradingCard } from '../types';
import { Rarity } from '../types';
import { RARITY_STYLES } from '../constants';

interface CardPreviewProps {
    cardData: TradingCard;
    imageUrl: string | null;
}

const ManaIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6 text-cyan-300">
        <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12.75 6a.75.75 0 00-1.5 0v6c0 .414.336.75.75.75h4.5a.75.75 0 000-1.5h-3.75V6z" clipRule="evenodd" />
    </svg>
);

const AttackIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-red-400">
        <path d="M12.001 2.25a.75.75 0 01.75.75v11.19L18.7 9.53a.75.75 0 011.06 1.06l-7.5 7.5a.75.75 0 01-1.06 0l-7.5-7.5a.75.75 0 111.06-1.06l5.95 5.95V3a.75.75 0 01.75-.75z" />
        <path d="M12.75 16.5a.75.75 0 00-1.5 0v4.5a.75.75 0 001.5 0v-4.5z" />
    </svg>
);

const DefenseIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-blue-400">
        <path fillRule="evenodd" d="M12.963 2.286a.75.75 0 00-1.071 1.052A32.94 32.94 0 0112 11.55a32.94 32.94 0 01-7.893-8.212.75.75 0 00-1.071-1.052z" />
        <path fillRule="evenodd" d="M12 21.75c-2.43 0-4.63-.82-6.396-2.203a.75.75 0 00-.866 1.32C6.604 22.451 9.187 23.25 12 23.25c2.813 0 5.396-.799 7.262-2.134a.75.75 0 00-.866-1.32C16.63 20.93 14.43 21.75 12 21.75z" clipRule="evenodd" />
    </svg>
);

export const CardPreview: React.FC<CardPreviewProps> = ({ cardData, imageUrl }) => {
    const { name, manaCost, cardType, rarity, attack, defense, description, flavorText } = cardData;
    const styles = RARITY_STYLES[rarity] || RARITY_STYLES.Common;
    
    const isLegendary = rarity === Rarity.Legendary;

    return (
        <div className="w-[320px] h-[480px] select-none">
            <div className={`relative w-full h-full bg-gray-800 rounded-2xl border-4 ${styles.border} p-3 shadow-2xl ${styles.glow} transition-all duration-300 transform hover:scale-105 group`}>
                {isLegendary && (
                    <div className="absolute inset-0 rounded-xl overflow-hidden opacity-30 group-hover:opacity-40 transition-opacity duration-300">
                        <div className="absolute -inset-12 bg-gradient-to-r from-yellow-400 via-pink-500 to-purple-600 animate-[spin_10s_linear_infinite]"></div>
                    </div>
                )}
                
                <div className="relative w-full h-full bg-gray-900 rounded-lg flex flex-col overflow-hidden">
                    {/* Header */}
                    <div className="flex justify-between items-center px-3 pt-3 pb-2 bg-gray-900/80 backdrop-blur-sm">
                        <h2 className={`font-bold text-lg truncate ${styles.name}`}>{name || 'Card Name'}</h2>
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-700 border border-cyan-400/50">
                            <span className="font-bold text-lg text-white">{manaCost}</span>
                        </div>
                    </div>

                    {/* Image */}
                    <div className="relative h-40 bg-gray-700 mx-3 rounded-md overflow-hidden border-2 border-gray-700">
                        {imageUrl ? (
                            <img src={imageUrl} alt={name || 'Card artwork'} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-500">No Image</div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 to-transparent"></div>
                    </div>

                    {/* Type and Rarity */}
                    <div className="px-3 py-1.5 bg-gray-800 border-y border-gray-700 mx-3 text-sm flex justify-between items-center">
                        <span className="font-semibold text-gray-300">{cardType || 'Card Type'}</span>
                        <span className={`font-bold uppercase tracking-wider text-xs ${styles.name}`}>{rarity || 'Rarity'}</span>
                    </div>

                    {/* Description */}
                    <div className="flex-grow px-3 py-2 text-gray-300 text-sm space-y-2 overflow-y-auto">
                        <p className="leading-snug">{description || 'Card description and abilities go here.'}</p>
                        <p className="italic text-gray-400 leading-snug">{flavorText || 'Flavor text adds story and world-building.'}</p>
                    </div>

                    {/* Stats */}
                    {(cardType === 'Creature' || cardType === 'Hero') && (
                        <div className="flex justify-center items-center gap-6 bg-gray-800/70 py-2 border-t-2 border-gray-700 mt-auto">
                             <div className="flex items-center gap-1 font-bold text-xl text-white">
                                <AttackIcon />
                                <span>{attack}</span>
                            </div>
                            <div className="flex items-center gap-1 font-bold text-xl text-white">
                                <DefenseIcon />
                                <span>{defense}</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
