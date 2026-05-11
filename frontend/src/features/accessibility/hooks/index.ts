/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Accessibility Hooks Index
 *
 * Exports all accessibility-related hooks for easy importing.
 */

// Core accessibility hook
export { useAccessibility } from './useAccessibility';

// Bionic reading
export { useBionicReading } from './useBionicReading';
export { default as useBionicReadingDefault } from './useBionicReading';

// Voice control
export { useVoiceControl } from './useVoiceControl';
export { default as useVoiceControlDefault } from './useVoiceControl';
export type {
  VoiceCommand,
  UseVoiceControlOptions,
  VoiceControlState,
} from './useVoiceControl';

// Settings persistence
export { useSettingsPersistence, loadSettingsFromStorage } from './useSettingsPersistence';

// Theme application
export { useThemeApplication } from './useThemeApplication';

// Dyslexic font
export { useDyslexicFont } from './useDyslexicFont';

// Haptic feedback
export { useHapticFeedback, hapticPatterns } from './useHapticFeedback';
export { default as useHapticFeedbackDefault } from './useHapticFeedback';
export type { VibrationPattern, UseHapticFeedbackOptions } from './useHapticFeedback';

// RTL support
export {
  useRTL,
  isRTLLanguage,
  getTextDirection,
  createRTLClassHelper,
  transformSpacing,
  transformTranslate,
  RTL_LANGUAGES,
} from './useRTL';
export { default as useRTLDefault } from './useRTL';
export type { RTLState, RTLLanguage } from './useRTL';

// Reduced data mode
export { useReducedData } from './useReducedData';
export { default as useReducedDataDefault } from './useReducedData';
export type { ReducedDataState, ReducedDataImageProps, ConnectionQuality } from './useReducedData';

// Plain language transformation
export { usePlainLanguage } from './usePlainLanguage';
export { default as usePlainLanguageDefault } from './usePlainLanguage';

// Neurodivergent-first component hooks
export { useReadingRuler } from '../components/ReadingRuler';
export { useBlinders } from '../components/BlindersOverlay';

// Accessibility analytics
export { useAccessibilityAnalytics } from './useAccessibilityAnalytics';
