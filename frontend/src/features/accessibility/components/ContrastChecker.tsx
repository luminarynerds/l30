/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Contrast Checker Component
 *
 * Interactive UI for checking color contrast ratios
 * and WCAG compliance levels.
 */

import { useState, useMemo } from 'react';
import { Check, X, AlertTriangle, Info } from 'lucide-react';
import {
  checkContrast,
  suggestAccessibleColor,
  rgbToHex,
  getCommonContrastPairs,
  type WCAGLevel,
} from '../utils/contrastChecker';
import { t } from '@/i18n'

interface ContrastCheckerProps {
  /** Initial foreground color */
  initialForeground?: string;
  /** Initial background color */
  initialBackground?: string;
  /** Callback when colors change */
  onColorsChange?: (foreground: string, background: string) => void;
  /** Show common color pairs */
  showCommonPairs?: boolean;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Get icon and color for WCAG level
 */
function getLevelDisplay(level: WCAGLevel) {
  switch (level) {
    case 'AAA':
      return {
        icon: Check,
        color: 'text-status-success-600 dark:text-status-success-400',
        bg: 'bg-status-success-100 dark:bg-status-success-900/30',
        label: 'AAA - Excellent',
      };
    case 'AA':
      return {
        icon: Check,
        color: 'text-lsc-rose dark:text-lsc-rose-light',
        bg: 'bg-earth-100 dark:bg-earth-800/30',
        label: 'AA - Good',
      };
    case 'AA-large':
      return {
        icon: AlertTriangle,
        color: 'text-status-warning-600 dark:text-status-warning-400',
        bg: 'bg-status-warning-100 dark:bg-status-warning-900/30',
        label: 'Large text only',
      };
    case 'fail':
      return {
        icon: X,
        color: 'text-status-danger-600 dark:text-status-danger-400',
        bg: 'bg-status-danger-100 dark:bg-status-danger-900/30',
        label: 'Fails',
      };
  }
}

export function ContrastChecker({
  initialForeground = '#000000',
  initialBackground = '#ffffff',
  onColorsChange,
  showCommonPairs = true,
  className = '',
}: ContrastCheckerProps) {
  const [foreground, setForeground] = useState(initialForeground);
  const [background, setBackground] = useState(initialBackground);

  // Calculate contrast
  const result = useMemo(() => checkContrast(foreground, background), [foreground, background]);

  // Get suggested accessible color
  const suggestedColor = useMemo(() => {
    if (result && !result.passesAA) {
      return rgbToHex(suggestAccessibleColor(background, 4.5));
    }
    return null;
  }, [result, background]);

  // Common pairs
  const commonPairs = useMemo(() => (showCommonPairs ? getCommonContrastPairs() : []), [showCommonPairs]);

  // Handle color changes
  const handleForegroundChange = (color: string) => {
    setForeground(color);
    onColorsChange?.(color, background);
  };

  const handleBackgroundChange = (color: string) => {
    setBackground(color);
    onColorsChange?.(foreground, color);
  };

  const handleSwapColors = () => {
    setForeground(background);
    setBackground(foreground);
    onColorsChange?.(background, foreground);
  };

  const handleUseSuggestion = () => {
    if (suggestedColor) {
      setForeground(suggestedColor);
      onColorsChange?.(suggestedColor, background);
    }
  };

  const normalTextLevel = result ? getLevelDisplay(result.levelNormalText) : null;
  const largeTextLevel = result ? getLevelDisplay(result.levelLargeText) : null;

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Color inputs */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
            Text Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={foreground}
              onChange={(e) => handleForegroundChange(e.target.value)}
              className="w-12 h-12 rounded-lg cursor-pointer border-2 border-lsc-border dark:border-earth-700"
              aria-label={t('aria.accessibility.selectTextColor')}
            />
            <input
              type="text"
              value={foreground}
              onChange={(e) => handleForegroundChange(e.target.value)}
              className="flex-1 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-sm font-mono"
              placeholder={t('placeholder.accessibility.000000')}
              aria-label={t('aria.accessibility.textColorHexValue')}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
            Background Color
          </label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={background}
              onChange={(e) => handleBackgroundChange(e.target.value)}
              className="w-12 h-12 rounded-lg cursor-pointer border-2 border-lsc-border dark:border-earth-700"
              aria-label={t('aria.accessibility.selectBackgroundColor')}
            />
            <input
              type="text"
              value={background}
              onChange={(e) => handleBackgroundChange(e.target.value)}
              className="flex-1 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-sm font-mono"
              placeholder={t('placeholder.accessibility.ffffff')}
              aria-label={t('aria.accessibility.backgroundColorHexValue')}
            />
          </div>
        </div>
      </div>

      {/* Swap button */}
      <button
        onClick={handleSwapColors}
        className="w-full py-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-earth-900 dark:hover:text-earth-100 border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition-colors"
        aria-label={t('aria.accessibility.swapForegroundAndBackgroundColors')}
      >
        ↔ Swap Colors
      </button>

      {/* Preview */}
      <div
        className="p-6 rounded-xl border-2 border-lsc-border dark:border-earth-700"
        style={{ backgroundColor: background, color: foreground }}
      >
        <p className="text-2xl font-bold mb-2">Preview Text</p>
        <p className="text-base mb-2">
          This is how your text will appear with these color choices.
          Check if it's easy to read.
        </p>
        <p className="text-sm">Small text example for reference.</p>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {/* Contrast ratio */}
          <div className="flex items-center justify-between p-4 bg-earth-50 dark:bg-earth-800 rounded-xl">
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Contrast Ratio</p>
              <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                {result.ratioString}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">WCAG Minimum</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                4.5:1 (AA) / 7:1 (AAA)
              </p>
            </div>
          </div>

          {/* WCAG levels */}
          <div className="grid grid-cols-2 gap-4">
            {/* Normal text */}
            <div className={`p-4 rounded-xl ${normalTextLevel?.bg}`}>
              <div className="flex items-center gap-2 mb-1">
                {normalTextLevel && (
                  <normalTextLevel.icon className={`w-5 h-5 ${normalTextLevel.color}`} />
                )}
                <span className={`font-medium ${normalTextLevel?.color}`}>
                  {normalTextLevel?.label}
                </span>
              </div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Normal Text</p>
            </div>

            {/* Large text */}
            <div className={`p-4 rounded-xl ${largeTextLevel?.bg}`}>
              <div className="flex items-center gap-2 mb-1">
                {largeTextLevel && (
                  <largeTextLevel.icon className={`w-5 h-5 ${largeTextLevel.color}`} />
                )}
                <span className={`font-medium ${largeTextLevel?.color}`}>
                  {largeTextLevel?.label}
                </span>
              </div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Large Text (18pt+)</p>
            </div>
          </div>

          {/* Suggestions */}
          {result.suggestions.length > 0 && (
            <div className="p-4 bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-xl">
              <div className="flex items-start gap-2">
                <Info className="w-5 h-5 text-status-warning-600 dark:text-status-warning-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-status-warning-800 dark:text-status-warning-200 mb-1">
                    Suggestions
                  </p>
                  <ul className="text-sm text-status-warning-700 dark:text-status-warning-300 space-y-1">
                    {result.suggestions.map((suggestion, index) => (
                      <li key={index}>• {suggestion}</li>
                    ))}
                  </ul>

                  {suggestedColor && (
                    <button
                      onClick={handleUseSuggestion}
                      className="mt-3 flex items-center gap-2 px-3 py-1.5 bg-status-warning-200 dark:bg-status-warning-800 hover:bg-status-warning-300 dark:hover:bg-status-warning-700 text-status-warning-800 dark:text-status-warning-200 rounded-lg text-sm transition-colors"
                    >
                      <div
                        className="w-4 h-4 rounded border border-status-warning-400"
                        style={{ backgroundColor: suggestedColor }}
                      />
                      Use suggested color: {suggestedColor}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Common pairs */}
      {showCommonPairs && commonPairs.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
            Common Color Pairs
          </h3>
          <div className="space-y-2">
            {commonPairs.map((pair, index) => {
              const level = getLevelDisplay(pair.result.levelNormalText);
              return (
                <button
                  key={index}
                  onClick={() => {
                    setForeground(pair.foreground);
                    setBackground(pair.background);
                    onColorsChange?.(pair.foreground, pair.background);
                  }}
                  className="w-full flex items-center justify-between p-3 border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded flex items-center justify-center text-xs font-bold border"
                      style={{
                        backgroundColor: pair.background,
                        color: pair.foreground,
                        borderColor: pair.foreground,
                      }}
                    >
                      Aa
                    </div>
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{pair.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{pair.result.ratioString}</span>
                    <level.icon className={`w-4 h-4 ${level.color}`} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default ContrastChecker;
