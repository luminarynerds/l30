/**
 * Accessibility Feature - Main Entry Point
 *
 * This module provides a centralized, accessible system for customizing
 * the user experience. It includes WCAG 2.2/3.0 compliant features and
 * neuro-inclusive design options.
 *
 * @example
 * ```tsx
 * import { AccessibilityProvider, useAccessibility } from '@/features/accessibility';
 *
 * function App() {
 *   return (
 *     <AccessibilityProvider>
 *       <MyApp />
 *     </AccessibilityProvider>
 *   );
 * }
 *
 * function MyComponent() {
 *   const { settings, updateSetting } = useAccessibility();
 *   // Use settings...
 * }
 * ```
 */

// ============================================================================
// Main Exports
// ============================================================================

/**
 * Provider component - wrap your app with this
 */
export { AccessibilityProvider } from './context/AccessibilityContext';

/**
 * Main hook for accessing settings
 */
export { useAccessibility } from './hooks/useAccessibility';

// ============================================================================
// Type Exports
// ============================================================================

export type {
  // Main interfaces
  AccessibilitySettings,
  AccessibilityContextType,
  UpdateSetting,
  PartialSettings,

  // Individual setting types
  Language,
  FontSize,
  LineSpacing,
  LetterSpacing,
  FontWeight,
  Theme,
  ColorBlindMode,
  EnhancedFocusOpacity,

  // Type utilities
  SettingKey,
  SettingValue,
  ValidationResult,
} from './types/accessibility.types';

// ============================================================================
// Configuration Exports (for advanced usage)
// ============================================================================

/**
 * Default settings - useful for comparisons or resets
 */
export { DEFAULT_SETTINGS } from './config/defaults.config';

/**
 * Theme class mappings - useful for custom CSS implementations
 */
export {
  FONT_SIZE_CLASSES,
  FONT_SCALE_VALUES,
  LINE_SPACING_CLASSES,
  LETTER_SPACING_CLASSES,
  BODY_LETTER_SPACING_CLASSES,
  HEADER_LETTER_SPACING_CLASSES,
  COLOR_BLIND_MODE_CLASSES,
} from './config/theme.config';

// ============================================================================
// Constant Exports (for validation and UI)
// ============================================================================

export {
  LANGUAGES,
  FONT_SIZES,
  LINE_SPACINGS,
  LETTER_SPACINGS,
  FONT_WEIGHTS,
  THEMES,
  COLOR_BLIND_MODES,
  ENHANCED_FOCUS_OPACITIES,
} from './types/accessibility.types';

// ============================================================================
// Type Guard Exports (for runtime validation)
// ============================================================================

export {
  isLanguage,
  isFontSize,
  isLineSpacing,
  isLetterSpacing,
  isFontWeight,
  isTheme,
  isColorBlindMode,
  isEnhancedFocusOpacity,
  isSettingKey,
} from './types/accessibility.types';

// ============================================================================
// Utility Exports (for advanced usage)
// ============================================================================

/**
 * Persistence utilities
 */
export {
  loadSettingsFromStorage,
  clearSettingsFromStorage,
  cleanupLegacyStorage,
  hasLegacySettings,
  LEGACY_KEYS,
} from './hooks/useSettingsPersistence';

/**
 * CSS application utilities
 */
export {
  applyThemeClasses,
  removeThemeClasses,
  clearThemeCache,
  validateAndMergeSettings,
} from './utils/cssApplicator';
