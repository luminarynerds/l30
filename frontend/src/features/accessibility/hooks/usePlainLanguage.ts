/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Plain Language Hook
 *
 * React hook for transforming text to plain language based on
 * accessibility settings.
 *
 * @module usePlainLanguage
 */

import { useMemo, useCallback } from 'react';
import { useAccessibility } from './useAccessibility';
import {
  transformToPlainLanguage,
  estimateReadingLevel,
  needsSimplification,
  getPlainLanguageExplanation,
} from '../utils/plainLanguageTransformer';

/**
 * Hook for plain language transformations
 *
 * @example
 * ```tsx
 * const { transform, isEnabled } = usePlainLanguage();
 * const simpleText = transform("Please authenticate your credentials");
 * // Returns: "Please log in with your username and password"
 * ```
 */
export function usePlainLanguage() {
  const { settings } = useAccessibility();

  /**
   * Whether plain language mode is enabled
   */
  const isEnabled = useMemo(() => settings.plainLanguage, [settings.plainLanguage]);

  /**
   * Transform text to plain language
   */
  const transform = useCallback(
    (text: string, options?: Parameters<typeof transformToPlainLanguage>[1]) => {
      if (!isEnabled) return text;
      return transformToPlainLanguage(text, options);
    },
    [isEnabled]
  );

  /**
   * Get reading level of text
   */
  const getReadingLevel = useCallback((text: string) => {
    return estimateReadingLevel(text);
  }, []);

  /**
   * Check if text needs simplification
   */
  const shouldSimplify = useCallback(
    (text: string, targetLevel = 6) => {
      return isEnabled && needsSimplification(text, targetLevel);
    },
    [isEnabled]
  );

  /**
   * Get plain language explanation for a term
   */
  const explain = useCallback((term: string, context?: string) => {
    return getPlainLanguageExplanation(term, context);
  }, []);

  return {
    isEnabled,
    transform,
    getReadingLevel,
    shouldSimplify,
    explain,
  };
}

export default usePlainLanguage;
