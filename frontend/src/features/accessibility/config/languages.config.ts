/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Language Configuration
 *
 * This file contains metadata for all supported languages including:
 * - Display names (in English and native language)
 * - Flag emojis
 * - Text direction (LTR/RTL)
 * - Regional information
 *
 * @module languages.config
 */

import type { Language } from '../types/accessibility.types';

/**
 * Language metadata interface
 */
export interface LanguageMetadata {
  /** Language code (ISO 639-1) */
  code: Language;
  /** Display name in English */
  name: string;
  /** Display name in native language */
  nativeName: string;
  /** Flag emoji for visual representation */
  flag: string;
  /** Text direction */
  direction: 'ltr' | 'rtl';
  /** ISO 639-1 code */
  iso: string;
  /** Common regions where this language is spoken */
  regions?: string[];
}

/**
 * Complete language metadata registry
 *
 * Maps each supported language code to its complete metadata.
 * Used for rendering language selection UI and applying text direction.
 */
export const LANGUAGE_METADATA: Record<Language, LanguageMetadata> = {
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇺🇸',
    direction: 'ltr',
    iso: 'en',
    regions: ['United States', 'United Kingdom', 'Australia'],
  },

  es: {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    flag: '🇪🇸',
    direction: 'ltr',
    iso: 'es',
    regions: ['Spain', 'Mexico', 'Argentina', 'Colombia'],
  },

  fr: {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    flag: '🇫🇷',
    direction: 'ltr',
    iso: 'fr',
    regions: ['France', 'Belgium', 'Switzerland'],
  },

  de: {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    flag: '🇩🇪',
    direction: 'ltr',
    iso: 'de',
    regions: ['Germany', 'Austria', 'Switzerland'],
  },

  zh: {
    code: 'zh',
    name: 'Chinese',
    nativeName: '中文',
    flag: '🇨🇳',
    direction: 'ltr',
    iso: 'zh',
    regions: ['China', 'Taiwan', 'Singapore'],
  },

  ar: {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    flag: '🇸🇦',
    direction: 'rtl',
    iso: 'ar',
    regions: ['Saudi Arabia', 'Egypt', 'UAE', 'Morocco'],
  },

  ru: {
    code: 'ru',
    name: 'Russian',
    nativeName: 'Русский',
    flag: '🇷🇺',
    direction: 'ltr',
    iso: 'ru',
    regions: ['Russia', 'Belarus', 'Kazakhstan'],
  },
} as const;

/**
 * Get language metadata by code
 *
 * @param code - Language code
 * @returns Language metadata or undefined if not found
 */
export function getLanguageMetadata(code: string): LanguageMetadata | undefined {
  return LANGUAGE_METADATA[code as Language];
}

/**
 * Check if a language uses RTL (right-to-left) text direction
 *
 * @param code - Language code
 * @returns true if RTL, false if LTR or unknown
 */
export function isRTLLanguage(code: string): boolean {
  const metadata = getLanguageMetadata(code);
  return metadata?.direction === 'rtl';
}

/**
 * Get all available language codes
 *
 * @returns Array of language codes
 */
export function getAvailableLanguages(): Language[] {
  return Object.keys(LANGUAGE_METADATA) as Language[];
}

/**
 * Get language display name
 *
 * @param code - Language code
 * @param useNative - If true, returns native name; otherwise English name
 * @returns Display name or the code itself if not found
 */
export function getLanguageName(code: string, useNative = false): string {
  const metadata = getLanguageMetadata(code);
  if (!metadata) return code;
  return useNative ? metadata.nativeName : metadata.name;
}
