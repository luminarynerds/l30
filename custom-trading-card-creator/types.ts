
export enum Rarity {
    Common = 'Common',
    Uncommon = 'Uncommon',
    Rare = 'Rare',
    Mythic = 'Mythic',
    Legendary = 'Legendary',
}

export enum CardType {
    Creature = 'Creature',
    Spell = 'Spell',
    Item = 'Item',
    Hero = 'Hero',
    Land = 'Land',
}

export interface TradingCard {
    name: string;
    manaCost: number;
    cardType: CardType;
    rarity: Rarity;
    attack: number;
    defense: number;
    description: string;
    flavorText: string;
}
