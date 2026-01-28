/**
 * Theme Application Hook
 * Handles applying accessibility settings to the DOM
 */

import { useEffect } from 'react';
import { useLanguage } from '../../../i18n';
import type { AccessibilitySettings } from '../types/accessibility.types';
import { applyThemeClasses, removeThemeClasses } from '../utils/cssApplicator';
import { logger } from '@/utils/logger';

/**
 * Hook to apply accessibility settings to the DOM
 * Manages CSS classes and custom properties
 *
 * This hook handles all side effects of changing accessibility settings:
 * - CSS class application
 * - Custom property updates
 * - Language synchronization with i18n context
 */
export function useThemeApplication(
  settings: AccessibilitySettings
): void {
  const { language, setLanguage } = useLanguage();

  // Apply CSS classes and custom properties
  useEffect(() => {
    applyThemeClasses(settings);

    // Cleanup on unmount
    return () => {
      removeThemeClasses();
    };
  }, [settings]);

  // Sync language with i18n context
  // This is separate to avoid infinite loops if i18n triggers re-renders
  useEffect(() => {
    if (language !== settings.language) {
      try {
        setLanguage(settings.language as any);
      } catch (error) {
        logger.error('Failed to change language:', error);
      }
    }
  }, [settings.language, language, setLanguage]);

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
