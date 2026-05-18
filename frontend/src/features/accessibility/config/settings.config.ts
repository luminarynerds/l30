/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Settings Metadata Configuration
 *
 * This file contains metadata for all accessibility settings including:
 * - Display labels
 * - Descriptions
 * - Available options
 * - Categories
 * - Help text
 *
 * This configuration is used by UI components to render settings panels.
 *
 * @module settings.config
 */

import type {
  FontSize,
  LineSpacing,
  Theme,
  ColorBlindMode,
  EnhancedFocusOpacity,
  FontWeight,
  LetterSpacing,
} from '../types/accessibility.types';

/**
 * Setting option metadata for rendering UI controls
 */
export interface SettingOption<T> {
  value: T;
  label: string;
  description?: string;
  icon?: string;
}

/**
 * Complete setting metadata including all options
 */
export interface SettingMetadata<T> {
  key: string;
  label: string;
  description: string;
  category: 'language' | 'typography' | 'visual' | 'reading' | 'neuro' | 'privacy';
  type: 'boolean' | 'select' | 'radio';
  options?: SettingOption<T>[];
  helpText?: string;
}

/**
 * Font size setting options
 */
export const FONT_SIZE_OPTIONS: SettingOption<FontSize>[] = [
  {
    value: 'normal',
    label: 'A',
    description: 'Normal size (100%)',
  },
  {
    value: 'large',
    label: 'A+',
    description: 'Large size (112.5%)',
  },
  {
    value: 'xlarge',
    label: 'A++',
    description: 'Extra large size (125%)',
  },
] as const;

/**
 * Line spacing setting options
 */
export const LINE_SPACING_OPTIONS: SettingOption<LineSpacing>[] = [
  {
    value: 'normal',
    label: 'Normal',
    description: 'Standard line height',
  },
  {
    value: 'relaxed',
    label: 'Relaxed',
    description: 'Increased line height',
  },
  {
    value: 'loose',
    label: 'Loose',
    description: 'Maximum line height',
  },
] as const;

/**
 * Letter spacing setting options
 */
export const LETTER_SPACING_OPTIONS: SettingOption<LetterSpacing>[] = [
  {
    value: 'normal',
    label: 'Normal',
    description: 'Standard spacing',
  },
  {
    value: 'wide',
    label: 'Wide',
    description: 'Increased spacing',
  },
  {
    value: 'wider',
    label: 'Wider',
    description: 'Maximum spacing',
  },
] as const;

/**
 * Theme setting options
 */
export const THEME_OPTIONS: SettingOption<Theme>[] = [
  {
    value: 'light',
    label: 'Light',
    description: 'Light color scheme',
    icon: 'sun',
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Dark color scheme',
    icon: 'moon',
  },
  {
    value: 'high-contrast',
    label: 'High Contrast',
    description: 'Maximum contrast',
    icon: 'contrast',
  },
] as const;

/**
 * Color blind mode setting options
 */
export const COLOR_BLIND_MODE_OPTIONS: SettingOption<ColorBlindMode>[] = [
  {
    value: 'none',
    label: 'None',
    description: 'No color blind filter',
  },
  {
    value: 'deuteranopia',
    label: 'Deuteranopia',
    description: 'Red-green (most common)',
  },
  {
    value: 'protanopia',
    label: 'Protanopia',
    description: 'Red-green',
  },
  {
    value: 'tritanopia',
    label: 'Tritanopia',
    description: 'Blue-yellow',
  },
  {
    value: 'achromatopsia',
    label: 'Achromatopsia',
    description: 'Complete (monochrome)',
  },
] as const;

/**
 * Font weight setting options
 */
export const FONT_WEIGHT_OPTIONS: SettingOption<FontWeight>[] = [
  {
    value: 400,
    label: 'Normal',
    description: 'Regular weight',
  },
  {
    value: 500,
    label: 'Medium',
    description: 'Medium weight',
  },
  {
    value: 600,
    label: 'Semibold',
    description: 'Bold weight',
  },
] as const;

/**
 * Enhanced focus opacity setting options
 */
export const ENHANCED_FOCUS_OPACITY_OPTIONS: SettingOption<EnhancedFocusOpacity>[] = [
  {
    value: 50,
    label: '50%',
    description: 'Maximum dimming',
  },
  {
    value: 60,
    label: '60%',
    description: 'High dimming',
  },
  {
    value: 70,
    label: '70%',
    description: 'Medium dimming',
  },
  {
    value: 80,
    label: '80%',
    description: 'Light dimming',
  },
] as const;

/**
 * Complete settings metadata registry
 *
 * Maps each setting key to its metadata including label, description,
 * category, and available options. Used for rendering settings UI.
 */
export const SETTING_METADATA = {
  // Typography Settings
  fontSize: {
    key: 'fontSize',
    label: 'Text Size',
    description: 'Adjust the size of text throughout the interface',
    category: 'typography',
    type: 'radio',
    options: FONT_SIZE_OPTIONS,
    helpText: 'Larger text improves readability for everyone.',
  },

  lineSpacing: {
    key: 'lineSpacing',
    label: 'Line Spacing',
    description: 'Adjust vertical spacing between lines of text',
    category: 'typography',
    type: 'radio',
    options: LINE_SPACING_OPTIONS,
    helpText: 'Increased line spacing improves readability and reduces eye strain.',
  },

  fontWeight: {
    key: 'fontWeight',
    label: 'Font Weight',
    description: 'Adjust the boldness of text',
    category: 'typography',
    type: 'radio',
    options: FONT_WEIGHT_OPTIONS,
    helpText: 'Heavier weights can improve readability for some users.',
  },

  dyslexiaFont: {
    key: 'dyslexiaFont',
    label: 'Dyslexia-Friendly Font',
    description: 'Enable Atkinson Hyperlegible font for clearer letterforms',
    category: 'typography',
    type: 'boolean',
    helpText: 'Atkinson Hyperlegible differentiates similar characters (b/d, 1/l/I, 0/O).',
  },

  letterSpacing: {
    key: 'letterSpacing',
    label: 'Letter Spacing (Legacy)',
    description: 'Adjust spacing between all letters',
    category: 'typography',
    type: 'radio',
    options: LETTER_SPACING_OPTIONS,
    helpText: 'Wider spacing makes letters more distinct and easier to read.',
  },

  letterSpacingBody: {
    key: 'letterSpacingBody',
    label: 'Letter Spacing (Body)',
    description: 'Adjust spacing between letters in body text',
    category: 'typography',
    type: 'radio',
    options: LETTER_SPACING_OPTIONS,
  },

  letterSpacingHeaders: {
    key: 'letterSpacingHeaders',
    label: 'Letter Spacing (Headers)',
    description: 'Adjust spacing between letters in headers',
    category: 'typography',
    type: 'radio',
    options: LETTER_SPACING_OPTIONS,
  },

  // Visual Settings
  theme: {
    key: 'theme',
    label: 'Color Theme',
    description: 'Choose your preferred color scheme',
    category: 'visual',
    type: 'radio',
    options: THEME_OPTIONS,
    helpText: 'Dark mode reduces eye strain in low-light environments.',
  },

  highContrast: {
    key: 'highContrast',
    label: 'High Contrast',
    description: 'Increase contrast for better visibility',
    category: 'visual',
    type: 'boolean',
    helpText: 'High contrast mode meets WCAG AAA standards.',
  },

  colorBlindMode: {
    key: 'colorBlindMode',
    label: 'Color Blind Mode',
    description: 'Apply color filters for different types of color blindness',
    category: 'visual',
    type: 'select',
    options: COLOR_BLIND_MODE_OPTIONS,
    helpText: 'Adjust colors for different types of color vision.',
  },

  reduceMotion: {
    key: 'reduceMotion',
    label: 'Reduce Motion',
    description: 'Disable animations and transitions',
    category: 'visual',
    type: 'boolean',
    helpText: 'Reduces motion for users sensitive to movement.',
  },

  // Reading Assistance
  readingGuide: {
    key: 'readingGuide',
    label: 'Reading Guide',
    description: 'Show a horizontal line to guide reading',
    category: 'reading',
    type: 'boolean',
    helpText: 'Helps maintain reading position on the page.',
  },

  focusMode: {
    key: 'focusMode',
    label: 'Focus Mode',
    description: 'Minimize distractions while reading',
    category: 'reading',
    type: 'boolean',
    helpText: 'Simplifies the interface to reduce cognitive load.',
  },

  // Neuro-Inclusive Features
  quietMode: {
    key: 'quietMode',
    label: 'Quiet Mode',
    description: 'Collapse carousels, hide animations, reduce visual noise',
    category: 'neuro',
    type: 'boolean',
    helpText: 'WCAG 3.0 compliant feature for cognitive accessibility.',
  },

  quietModeLite: {
    key: 'quietModeLite',
    label: 'Quiet Mode Lite',
    description: 'Quiet mode but keeps functional animations',
    category: 'neuro',
    type: 'boolean',
    helpText: 'Balance between quiet mode and full functionality.',
  },

  reducedCognitiveLoad: {
    key: 'reducedCognitiveLoad',
    label: 'Reduced Cognitive Load',
    description: 'Simplify layouts and remove decorative elements',
    category: 'neuro',
    type: 'boolean',
    helpText: 'Helps all users focus on content by reducing visual clutter.',
  },

  predictableNavigation: {
    key: 'predictableNavigation',
    label: 'Predictable Navigation',
    description: 'Show breadcrumbs and persistent undo options',
    category: 'neuro',
    type: 'boolean',
    helpText: 'Makes navigation more predictable and increases confidence.',
  },

  enhancedFocus: {
    key: 'enhancedFocus',
    label: 'Enhanced Focus',
    description: 'Highlight active elements and dim background',
    category: 'neuro',
    type: 'boolean',
    helpText: 'Helps you focus on the active area by gently dimming the background.',
  },

  enhancedFocusOpacity: {
    key: 'enhancedFocusOpacity',
    label: 'Focus Dimming Intensity',
    description: 'How much to dim the background when focusing',
    category: 'neuro',
    type: 'radio',
    options: ENHANCED_FOCUS_OPACITY_OPTIONS,
    helpText: 'Lower values create more dramatic dimming effect.',
  },

  enhancedFocusIndicatorOnly: {
    key: 'enhancedFocusIndicatorOnly',
    label: 'Focus Indicator Only',
    description: 'Show focus ring without background dimming',
    category: 'neuro',
    type: 'boolean',
    helpText: 'Provides visual focus indication without changing background.',
  },

  // Privacy & Device Settings
  enableCameraFeatures: {
    key: 'enableCameraFeatures',
    label: 'Camera Features',
    description: 'Enable camera-based features like barcode scanning and AR previews',
    category: 'privacy',
    type: 'boolean',
    helpText: 'Disabling prevents camera permission requests. You can still upload images manually.',
  },

  enableARFeatures: {
    key: 'enableARFeatures',
    label: 'Augmented Reality',
    description: 'Enable AR features for book previews and local history tours',
    category: 'privacy',
    type: 'boolean',
    helpText: 'AR features require camera access and may request network permissions.',
  },

  enableBarcodeScanning: {
    key: 'enableBarcodeScanning',
    label: 'Barcode Scanning',
    description: 'Enable automatic barcode scanning for inventory and checkouts',
    category: 'privacy',
    type: 'boolean',
    helpText: 'Barcode scanning uses your camera to read ISBNs and other codes.',
  },
} as const;

/**
 * Category labels for grouping settings in UI
 */
export const CATEGORY_LABELS = {
  language: 'Language',
  typography: 'Text & Typography',
  visual: 'Visual Appearance',
  reading: 'Reading Assistance',
  neuro: 'Neuro-Inclusive Features',
  privacy: 'Privacy & Device Access',
} as const;

/**
 * Category descriptions for help text
 */
export const CATEGORY_DESCRIPTIONS = {
  language: 'Choose your preferred language for the interface',
  typography: 'Customize text appearance for better readability',
  visual: 'Adjust colors, themes, and visual effects',
  reading: 'Tools to assist with reading and comprehension',
  neuro: 'Features for focus, calm, and predictable navigation',
  privacy: 'Control camera and device access permissions',
} as const;
