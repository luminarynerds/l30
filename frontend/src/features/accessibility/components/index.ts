/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Accessibility Components Index
 *
 * Exports all accessibility-related components for easy importing.
 */

// Core overlay and integration
export { AccessibilityOverlay } from './AccessibilityOverlay';
export { default as AccessibilityOverlayDefault } from './AccessibilityOverlay';

// Color blind support
export { ColorBlindFilters } from './ColorBlindFilters';
export { default as ColorBlindFiltersDefault } from './ColorBlindFilters';

// Reading assistance
export { ReadingMask } from './ReadingMask';
export { default as ReadingMaskDefault } from './ReadingMask';
export { LineFocusGuide } from './LineFocusGuide';
export { default as LineFocusGuideDefault } from './LineFocusGuide';

// Session and break management
export { SessionTimeAwareness } from './SessionTimeAwareness';
export { default as SessionTimeAwarenessDefault } from './SessionTimeAwareness';

// Voice control
export { VoiceControlIndicator } from './VoiceControlIndicator';
export { default as VoiceControlIndicatorDefault } from './VoiceControlIndicator';

// Content complexity
export {
  ContentComplexityIndicator,
  useContentMetrics,
} from './ContentComplexityIndicator';
export { default as ContentComplexityIndicatorDefault } from './ContentComplexityIndicator';
export type { ContentMetrics, ComplexityLevel } from './ContentComplexityIndicator';

// Bionic reading text component
export { BionicText, withBionicReading } from './BionicText';
export { default as BionicTextDefault } from './BionicText';

// Preset selector
export { AccessibilityPresetSelector } from './AccessibilityPresetSelector';
export { default as AccessibilityPresetSelectorDefault } from './AccessibilityPresetSelector';

// Quick toggle widget
export { QuickAccessibilityWidget } from './QuickAccessibilityWidget';
export { default as QuickAccessibilityWidgetDefault } from './QuickAccessibilityWidget';

// Keyboard shortcuts
export { KeyboardShortcutsOverlay, useKeyboardShortcut } from './KeyboardShortcutsOverlay';
export { default as KeyboardShortcutsOverlayDefault } from './KeyboardShortcutsOverlay';

// Settings export/import
export {
  SettingsExportImport,
  validateSettings,
  generateShareableUrl,
  parseSettingsFromUrl,
} from './SettingsExportImport';
export { default as SettingsExportImportDefault } from './SettingsExportImport';

// Onboarding wizard
export { AccessibilityOnboarding, useAccessibilityOnboarding } from './AccessibilityOnboarding';
export { default as AccessibilityOnboardingDefault } from './AccessibilityOnboarding';

// Contrast checker
export { ContrastChecker } from './ContrastChecker';
export { default as ContrastCheckerDefault } from './ContrastChecker';

// Neurodivergent-first components
export { BreakReminder } from './BreakReminder';
export { default as BreakReminderDefault } from './BreakReminder';
export type { BreakReminderProps } from './BreakReminder';

export { ReadingRuler, useReadingRuler } from './ReadingRuler';
export { default as ReadingRulerDefault } from './ReadingRuler';
export type { ReadingRulerProps } from './ReadingRuler';

export { BlindersOverlay, useBlinders } from './BlindersOverlay';
export { default as BlindersOverlayDefault } from './BlindersOverlay';
export type { BlindersOverlayProps } from './BlindersOverlay';

export { TaskBreakdownForm } from './TaskBreakdownForm';
export { default as TaskBreakdownFormDefault } from './TaskBreakdownForm';
export type { TaskBreakdownFormProps, FormStep } from './TaskBreakdownForm';

export { DecisionHelpHint, FieldWithHint } from './DecisionHelpHint';
export { default as DecisionHelpHintDefault } from './DecisionHelpHint';
export type { DecisionHelpHintProps, FieldWithHintProps, HintType } from './DecisionHelpHint';

export {
  PlainLanguageText,
  PlainLanguageHeading,
  PlainLanguageParagraph,
  withPlainLanguage,
} from './PlainLanguageText';
export { default as PlainLanguageTextDefault } from './PlainLanguageText';
export type { PlainLanguageTextProps } from './PlainLanguageText';
