
import React, { useState, useEffect } from 'react';
import { CardForm } from './components/CardForm';
import { CardPreview } from './components/CardPreview';
import type { TradingCard } from './types';
import { Rarity, CardType } from './types';

const App: React.FC = () => {
    const [cardData, setCardData] = useState<TradingCard>({
        name: 'Glimmerwing Sprite',
        manaCost: 2,
        cardType: CardType.Creature,
        rarity: Rarity.Common,
        attack: 1,
        defense: 3,
        description: 'Flying. When Glimmerwing Sprite enters the battlefield, you may draw a card.',
        flavorText: '"They dance on moonbeams, their laughter like tiny, silver bells."',
    });

    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imageUrl, setImageUrl] = useState<string | null>('https://picsum.photos/seed/sprite/400/300');

    useEffect(() => {
        if (!imageFile) {
            return;
        }
        const newImageUrl = URL.createObjectURL(imageFile);
        setImageUrl(newImageUrl);

        // Clean up the object URL when the component unmounts or the file changes
        return () => URL.revokeObjectURL(newImageUrl);
    }, [imageFile]);

    return (
        <div className="min-h-screen bg-gray-900 font-sans p-4 sm:p-6 lg:p-8">
            <header className="text-center mb-8">
                <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-600">
                    Custom Trading Card Creator
                </h1>
                <p className="text-gray-400 mt-2">Design your own cards, powered by Gemini AI.</p>
            </header>
            <main className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
                <div className="bg-gray-800 p-6 rounded-2xl shadow-lg border border-gray-700">
                    <CardForm
                        cardData={cardData}
                        setCardData={setCardData}
                        setImageFile={setImageFile}
                    />
                </div>
                <div className="flex items-center justify-center p-6">
                    <CardPreview cardData={cardData} imageUrl={imageUrl} />
                </div>
            </main>
        </div>
    );
};

export default App;
