/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * RTL (Right-to-Left) Support Hook
 *
 * Provides RTL language support for Arabic, Hebrew, Persian, and other
 * RTL languages. Automatically applies direction and layout adjustments.
 */

import { useEffect, useMemo, useCallback } from 'react';
import { useAccessibility } from './useAccessibility';

/**
 * Languages that use right-to-left text direction
 */
const RTL_LANGUAGES = [
  'ar', // Arabic
  'he', // Hebrew
  'fa', // Persian/Farsi
  'ur', // Urdu
  'yi', // Yiddish
  'ps', // Pashto
  'sd', // Sindhi
  'ug', // Uyghur
] as const;

type RTLLanguage = typeof RTL_LANGUAGES[number];

/**
 * Check if a language code is RTL
 */
export function isRTLLanguage(language: string): boolean {
  const langCode = (language.split('-')[0] || '').toLowerCase();
  return RTL_LANGUAGES.includes(langCode as RTLLanguage);
}

/**
 * Get text direction for a language
 */
export function getTextDirection(language: string): 'ltr' | 'rtl' {
  return isRTLLanguage(language) ? 'rtl' : 'ltr';
}

/**
 * RTL support state
 */
export interface RTLState {
  /** Whether current language is RTL */
  isRTL: boolean;
  /** Current text direction */
  direction: 'ltr' | 'rtl';
  /** Current language code */
  language: string;
  /** Check if a specific language is RTL */
  isLanguageRTL: (lang: string) => boolean;
  /** Get CSS logical properties for current direction */
  getLogicalProperty: (property: 'start' | 'end') => 'left' | 'right';
  /** Mirror a value for RTL (e.g., margins, paddings) */
  mirrorValue: <T>(ltrValue: T, rtlValue: T) => T;
}

/**
 * Hook for RTL language support
 *
 * @example
 * const { isRTL, direction, getLogicalProperty } = useRTL();
 *
 * return (
 *   <div style={{ textAlign: getLogicalProperty('start') }}>
 *     {isRTL ? 'مرحبا' : 'Hello'}
 *   </div>
 * );
 */
export function useRTL(): RTLState {
  const { settings } = useAccessibility();
  const language = settings.language;

  const isRTL = useMemo(() => isRTLLanguage(language), [language]);
  const direction = useMemo(() => getTextDirection(language), [language]);

  // Apply RTL direction to document
  useEffect(() => {
    const html = document.documentElement;

    // Set direction attribute
    html.setAttribute('dir', direction);
    html.setAttribute('lang', language);

    // Add/remove RTL class
    if (isRTL) {
      html.classList.add('rtl');
    } else {
      html.classList.remove('rtl');
    }

    return () => {
      // Cleanup if needed
    };
  }, [direction, language, isRTL]);

  /**
   * Get logical property value based on direction
   */
  const getLogicalProperty = useCallback(
    (property: 'start' | 'end'): 'left' | 'right' => {
      if (property === 'start') {
        return isRTL ? 'right' : 'left';
      }
      return isRTL ? 'left' : 'right';
    },
    [isRTL]
  );

  /**
   * Mirror a value for RTL layout
   */
  const mirrorValue = useCallback(
    <T>(ltrValue: T, rtlValue: T): T => {
      return isRTL ? rtlValue : ltrValue;
    },
    [isRTL]
  );

  return {
    isRTL,
    direction,
    language,
    isLanguageRTL: isRTLLanguage,
    getLogicalProperty,
    mirrorValue,
  };
}

/**
 * RTL-aware CSS class generator
 *
 * @example
 * const cls = rtlClass('ml-4', 'mr-4');
 * // Returns 'ml-4' for LTR, 'mr-4' for RTL
 */
export function createRTLClassHelper(isRTL: boolean) {
  return (ltrClass: string, rtlClass: string): string => {
    return isRTL ? rtlClass : ltrClass;
  };
}

/**
 * Transform a margin/padding value for RTL
 * Swaps left/right values
 *
 * @example
 * transformSpacing('0 16px 0 8px', true) // Returns '0 8px 0 16px'
 */
export function transformSpacing(value: string, isRTL: boolean): string {
  if (!isRTL) return value;

  const parts = value.split(' ');
  if (parts.length === 4) {
    // top right bottom left -> top left bottom right
    return `${parts[0]} ${parts[3]} ${parts[2]} ${parts[1]}`;
  }
  return value;
}

/**
 * Transform a translate value for RTL
 *
 * @example
 * transformTranslate('translateX(10px)', true) // Returns 'translateX(-10px)'
 */
export function transformTranslate(value: string, isRTL: boolean): string {
  if (!isRTL) return value;

  return value.replace(/translateX\((-?\d+(?:\.\d+)?)(px|%|em|rem)\)/g, (_, num, unit) => {
    const negated = parseFloat(num) * -1;
    return `translateX(${negated}${unit})`;
  });
}

export { RTL_LANGUAGES };
export type { RTLLanguage };
export default useRTL;
