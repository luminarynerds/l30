/**
 * Theme Application Hook
 * Handles applying accessibility settings to the DOM
 */

import { useEffect } from 'react';
import type { AccessibilitySettings } from '../types/accessibility.types';
import { applyThemeClasses, removeThemeClasses } from '../utils/cssApplicator';

/**
 * Hook to apply accessibility settings to the DOM
 * Manages CSS classes and custom properties
 *
 * This hook handles all side effects of changing accessibility settings:
 * - CSS class application
 * - Custom property updates
 *
 * Note: Language changes are managed exclusively by I18nContext via the
 * LanguageSwitcher component. The AccessibilityContext language field
 * should not override I18nContext language.
 */
export function useThemeApplication(
  settings: AccessibilitySettings
): void {
  // Apply CSS classes and custom properties
  useEffect(() => {
    applyThemeClasses(settings);

    // Cleanup on unmount
    return () => {
      removeThemeClasses();
    };
  }, [settings]);

  // Language is managed independently by I18nContext
  // Do not force AccessibilityContext language onto I18nContext

  // Listen for system theme changes when theme is set to 'system'
  useEffect(() => {
    if (settings.theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

      const handleSystemThemeChange = () => {
        // Re-apply theme classes when system preference changes
        applyThemeClasses(settings);
      };

      // Add listener for system theme changes
      mediaQuery.addEventListener('change', handleSystemThemeChange);

      // Cleanup listener on unmount or when theme changes
      return () => {
        mediaQuery.removeEventListener('change', handleSystemThemeChange);
      };
    }
  }, [settings.theme, settings]); // Include settings to ensure we have latest settings
}
