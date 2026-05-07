/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Contrast Checker Utility
 *
 * Calculates WCAG 2.1 color contrast ratios and provides
 * accessibility compliance checking for text/background combinations.
 */

/**
 * Color representation in RGB format
 */
interface RGBColor {
  r: number;
  g: number;
  b: number;
}

/**
 * WCAG compliance levels
 */
export type WCAGLevel = 'AAA' | 'AA' | 'AA-large' | 'fail';

/**
 * Contrast check result
 */
export interface ContrastResult {
  /** The calculated contrast ratio */
  ratio: number;
  /** Formatted ratio string (e.g., "4.5:1") */
  ratioString: string;
  /** WCAG compliance level for normal text */
  levelNormalText: WCAGLevel;
  /** WCAG compliance level for large text (18pt+ or 14pt bold) */
  levelLargeText: WCAGLevel;
  /** WCAG compliance level for UI components */
  levelUI: WCAGLevel;
  /** Whether it passes WCAG AA for normal text */
  passesAA: boolean;
  /** Whether it passes WCAG AAA for normal text */
  passesAAA: boolean;
  /** Suggestions for improvement */
  suggestions: string[];
}

/**
 * Parse a color string to RGB values
 */
export function parseColor(color: string): RGBColor | null {
  // Remove whitespace
  color = color.trim();

  // Hex format: #RGB, #RRGGBB, #RRGGBBAA
  if (color.startsWith('#')) {
    const hex = color.slice(1);

    if (hex.length === 3) {
      return {
        r: parseInt(hex[0]! + hex[0]!, 16),
        g: parseInt(hex[1]! + hex[1]!, 16),
        b: parseInt(hex[2]! + hex[2]!, 16),
      };
    }

    if (hex.length === 6 || hex.length === 8) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
      };
    }
  }

  // RGB format: rgb(r, g, b) or rgba(r, g, b, a)
  const rgbMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    return {
      r: parseInt(rgbMatch[1]!, 10),
      g: parseInt(rgbMatch[2]!, 10),
      b: parseInt(rgbMatch[3]!, 10),
    };
  }

  // Named colors (basic set)
  const namedColors: Record<string, RGBColor> = {
    white: { r: 255, g: 255, b: 255 },
    black: { r: 0, g: 0, b: 0 },
    red: { r: 255, g: 0, b: 0 },
    green: { r: 0, g: 128, b: 0 },
    blue: { r: 0, g: 0, b: 255 },
    yellow: { r: 255, g: 255, b: 0 },
    orange: { r: 255, g: 165, b: 0 },
    purple: { r: 128, g: 0, b: 128 },
    gray: { r: 128, g: 128, b: 128 },
    grey: { r: 128, g: 128, b: 128 },
  };

  return namedColors[color.toLowerCase()] || null;
}

/**
 * Calculate relative luminance of a color
 * Based on WCAG 2.1 formula
 */
export function getRelativeLuminance(color: RGBColor): number {
  const channels = [color.r, color.g, color.b].map((c) => {
    const sRGB = c / 255;
    return sRGB <= 0.03928
      ? sRGB / 12.92
      : Math.pow((sRGB + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

/**
 * Calculate contrast ratio between two colors
 */
export function getContrastRatio(color1: RGBColor, color2: RGBColor): number {
  const l1 = getRelativeLuminance(color1);
  const l2 = getRelativeLuminance(color2);

  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);

  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Determine WCAG compliance level based on contrast ratio
 */
export function getWCAGLevel(ratio: number, isLargeText: boolean = false): WCAGLevel {
  if (isLargeText) {
    if (ratio >= 4.5) return 'AAA';
    if (ratio >= 3) return 'AA';
    return 'fail';
  }

  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA-large';
  return 'fail';
}

/**
 * Check contrast between two colors and get detailed results
 */
export function checkContrast(
  foreground: string | RGBColor,
  background: string | RGBColor
): ContrastResult | null {
  const fg = typeof foreground === 'string' ? parseColor(foreground) : foreground;
  const bg = typeof background === 'string' ? parseColor(background) : background;

  if (!fg || !bg) {
    return null;
  }

  const ratio = getContrastRatio(fg, bg);
  const suggestions: string[] = [];

  // Generate suggestions
  if (ratio < 4.5) {
    suggestions.push('Increase contrast by darkening the foreground or lightening the background');

    if (ratio < 3) {
      suggestions.push('This color combination is not accessible for any text size');
    } else {
      suggestions.push('This combination only passes for large text (18pt+ or 14pt bold)');
    }
  }

  if (ratio < 7 && ratio >= 4.5) {
    suggestions.push('For AAA compliance, consider increasing contrast further');
  }

  return {
    ratio,
    ratioString: `${ratio.toFixed(2)}:1`,
    levelNormalText: getWCAGLevel(ratio, false),
    levelLargeText: getWCAGLevel(ratio, true),
    levelUI: ratio >= 3 ? 'AA' : 'fail',
    passesAA: ratio >= 4.5,
    passesAAA: ratio >= 7,
    suggestions,
  };
}

/**
 * Find a color that provides sufficient contrast
 */
export function suggestAccessibleColor(
  background: string | RGBColor,
  targetRatio: number = 4.5
): RGBColor {
  const bg = typeof background === 'string' ? parseColor(background) : background;

  if (!bg) {
    return { r: 0, g: 0, b: 0 }; // Fallback to black
  }

  const bgLuminance = getRelativeLuminance(bg);

  // Determine if we should go lighter or darker
  if (bgLuminance > 0.5) {
    // Dark text on light background
    // Start with black and lighten until we hit target
    for (let lightness = 0; lightness <= 128; lightness++) {
      const color = { r: lightness, g: lightness, b: lightness };
      const ratio = getContrastRatio(color, bg);
      if (ratio >= targetRatio) {
        return color;
      }
    }
    return { r: 0, g: 0, b: 0 };
  } else {
    // Light text on dark background
    // Start with white and darken until we hit target
    for (let lightness = 255; lightness >= 128; lightness--) {
      const color = { r: lightness, g: lightness, b: lightness };
      const ratio = getContrastRatio(color, bg);
      if (ratio >= targetRatio) {
        return color;
      }
    }
    return { r: 255, g: 255, b: 255 };
  }
}

/**
 * Convert RGB to hex color string
 */
export function rgbToHex(color: RGBColor): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

/**
 * Get contrast information for common color pairs
 */
export function getCommonContrastPairs(): Array<{
  name: string;
  foreground: string;
  background: string;
  result: ContrastResult;
}> {
  const pairs = [
    { name: 'Black on White', foreground: '#000000', background: '#ffffff' },
    { name: 'White on Black', foreground: '#ffffff', background: '#000000' },
    { name: 'Brand Orange on Cream', foreground: '#C67C48', background: '#F9F6F0' },
    { name: 'Dark text on Light', foreground: '#333333', background: '#f5f5f5' },
    { name: 'Link Blue on White', foreground: '#0066cc', background: '#ffffff' },
    { name: 'Error Red on White', foreground: '#dc2626', background: '#ffffff' },
    { name: 'Success Green on White', foreground: '#16a34a', background: '#ffffff' },
  ];

  return pairs.map((pair) => ({
    ...pair,
    result: checkContrast(pair.foreground, pair.background)!,
  }));
}

export type { RGBColor };
