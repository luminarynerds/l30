
import React, { useState } from 'react';
import type { TradingCard } from '../types';
import { Rarity, CardType } from '../types';
import { RARITIES, CARD_TYPES } from '../constants';
import { generateCardDetails } from '../services/geminiService';

// To avoid re-rendering issues, helper components are defined outside the main component body.
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label: string;
}
const FormInput: React.FC<InputProps> = ({ label, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
        <input
            {...props}
            className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
        />
    </div>
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label: string;
    children: React.ReactNode;
}
const FormSelect: React.FC<SelectProps> = ({ label, children, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
        <select
            {...props}
            className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
        >
            {children}
        </select>
    </div>
);

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label: string;
}
const FormTextarea: React.FC<TextareaProps> = ({ label, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
        <textarea
            {...props}
            className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
        />
    </div>
);


interface CardFormProps {
    cardData: TradingCard;
    setCardData: React.Dispatch<React.SetStateAction<TradingCard>>;
    setImageFile: React.Dispatch<React.SetStateAction<File | null>>;
}

export const CardForm: React.FC<CardFormProps> = ({ cardData, setCardData, setImageFile }) => {
    const [aiPrompt, setAiPrompt] = useState<string>('A powerful dragon that breathes fire');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setCardData(prev => ({
            ...prev,
            [name]: e.target.type === 'number' ? (value === '' ? '' : Number(value)) : value,
        }));
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setImageFile(e.target.files[0]);
        }
    };
    
    const handleGenerateWithAI = async () => {
        if (!aiPrompt.trim()) {
            setError("Please enter a prompt for the AI.");
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            const generatedData = await generateCardDetails(aiPrompt);
            setCardData(generatedData);
        } catch (err) {
            setError(err instanceof Error ? err.message : "An unknown error occurred.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form className="space-y-4">
            <h2 className="text-2xl font-semibold text-white mb-4 border-b border-gray-600 pb-2">Card Customizer</h2>

            <div className="p-4 bg-gray-700/50 rounded-lg border border-indigo-500/30">
                <label htmlFor="ai-prompt" className="block text-sm font-medium text-indigo-300 mb-2">AI Card Idea</label>
                <div className="flex flex-col sm:flex-row gap-2">
                    <input
                        id="ai-prompt"
                        type="text"
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder="e.g., A wise old turtle mage"
                        className="flex-grow bg-gray-800 border border-gray-600 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                    />
                    <button
                        type="button"
                        onClick={handleGenerateWithAI}
                        disabled={isLoading}
                        className="flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-800 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-md transition duration-300 shadow-lg"
                    >
                         {isLoading ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Generating...
                            </>
                        ) : (
                            'Generate with AI'
                        )}
                    </button>
                </div>
                {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
            </div>

            <FormInput label="Card Name" name="name" type="text" value={cardData.name} onChange={handleInputChange} />
            <FormInput label="Card Image" name="image" type="file" accept="image/*" onChange={handleImageChange} />
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormSelect label="Card Type" name="cardType" value={cardData.cardType} onChange={handleInputChange}>
                    {CARD_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
                </FormSelect>
                <FormSelect label="Rarity" name="rarity" value={cardData.rarity} onChange={handleInputChange}>
                    {RARITIES.map(rarity => <option key={rarity} value={rarity}>{rarity}</option>)}
                </FormSelect>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormInput label="Mana Cost" name="manaCost" type="number" min="0" value={cardData.manaCost} onChange={handleInputChange} />
                <FormInput label="Attack" name="attack" type="number" min="0" value={cardData.attack} onChange={handleInputChange} />
                <FormInput label="Defense" name="defense" type="number" min="0" value={cardData.defense} onChange={handleInputChange} />
            </div>

            <FormTextarea label="Description / Abilities" name="description" rows={3} value={cardData.description} onChange={handleInputChange} />
            <FormTextarea label="Flavor Text" name="flavorText" rows={2} value={cardData.flavorText} onChange={handleInputChange} />
        </form>
    );
};
