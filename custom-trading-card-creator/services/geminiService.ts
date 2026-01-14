
import { GoogleGenAI, Type } from "@google/genai";
import type { TradingCard } from "../types";
import { Rarity, CardType } from "../types";

// Prefer Vite-style browser env var, fall back to generic API_KEY
const apiKey =
  (import.meta as any).env?.VITE_GEMINI_API_KEY ?? process.env.API_KEY;

if (!apiKey) {
  console.warn(
    "Gemini API key is not configured. Set VITE_GEMINI_API_KEY (or API_KEY) to enable AI features.",
  );
}

const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        name: {
            type: Type.STRING,
            description: "A cool and evocative name for a fantasy trading card. Should be 2-3 words."
        },
        manaCost: {
            type: Type.INTEGER,
            description: "The cost to play the card, from 0 to 10. Should be balanced with its power."
        },
        cardType: {
            type: Type.STRING,
            enum: Object.values(CardType),
            description: "The type of the card."
        },
        rarity: {
            type: Type.STRING,
            enum: Object.values(Rarity),
            description: "The rarity of the card, reflecting its power and complexity."
        },
        attack: {
            type: Type.INTEGER,
            description: "The attack power of the card (0-10). Only applicable for 'Creature' or 'Hero' types, otherwise 0."
        },
        defense: {
            type: Type.INTEGER,
            description: "The defense or health of the card (1-10). Only applicable for 'Creature' or 'Hero' types, otherwise 0."
        },
        description: {
            type: Type.STRING,
            description: "A brief description of the card's abilities or effects, written in clear game-rule language. Max 1-2 sentences."
        },
        flavorText: {
            type: Type.STRING,
            description: "A short, thematic, and immersive quote or piece of lore for the card. Should be italicized in spirit."
        }
    },
    required: ["name", "manaCost", "cardType", "rarity", "attack", "defense", "description", "flavorText"]
};

export const generateCardDetails = async (
  prompt: string,
): Promise<TradingCard> => {
  if (!ai) {
    throw new Error(
      "AI features are not configured yet. Please add your Gemini API key.",
    );
  }

  try {
    const fullPrompt = `You are a creative fantasy trading card game designer. Based on the following user idea, generate all the details for a new, balanced trading card.
        
        User Idea: "${prompt}"
        
        Generate a JSON object that strictly follows the provided schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: fullPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error("Gemini response did not include any text.");
    }
    const jsonText = rawText.trim();
    const parsedData = JSON.parse(jsonText);

    // Validate and cast enum values to ensure type safety
    const cardData: TradingCard = {
      ...parsedData,
      cardType: Object.values(CardType).includes(parsedData.cardType)
        ? parsedData.cardType
        : CardType.Creature,
      rarity: Object.values(Rarity).includes(parsedData.rarity)
        ? parsedData.rarity
        : Rarity.Common,
    };

    return cardData;
  } catch (error) {
    console.error("Error generating card details with Gemini:", error);
    throw new Error(
      "Failed to generate card details. Please check your prompt and API key.",
    );
  }
};
