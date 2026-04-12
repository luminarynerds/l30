import * as Sentry from "@sentry/browser"
/**
 * Unified Accessibility Hook
 *
 * Provides access to unified accessibility settings and controls
 * Replaces both useAccessibility() and useNeurodivergentSettings()
 *
 * Includes:
 * - Full modern accessibility settings
 * - Category-based update helpers
 * - Preset system integration
 * - Analytics tracking
 * - Screen reader announcements
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { settings, updateSetting } = useUnifiedAccessibility();
 *
 *   return (
 *     <button onClick={() => updateSetting('fontSize', 'large')}>
 *       Increase Font Size
 *     </button>
 *   );
 * }
 * ```
 */

import { useCallback, useContext } from 'react';
import { UnifiedAccessibilityContext } from '../context/UnifiedAccessibilityContext';
import type {
  UpdateSetting,
  AccessibilitySettings,
} from '../types/accessibility.types';
import type { UnifiedAccessibilityContextType } from '../context/UnifiedAccessibilityContext';
import { logger } from '../../../utils/logger';

/**
 * Enhanced return type that includes all context methods and settings
 * as flat properties for convenience
 */
export interface UseUnifiedAccessibilityReturn
  extends UnifiedAccessibilityContextType,
  AccessibilitySettings {
  /**
   * Announce a message to screen readers
   */
  announceToScreenReader: (message: string) => void;
}

/**
 * Hook to access unified accessibility settings and controls
 *
 * This is the primary hook for all components needing accessibility settings.
 * It provides type-safe access to both modern and legacy settings in a unified way.
 *
 * @throws Error if used outside of UnifiedAccessibilityProvider
 *
 * @example
 * ```tsx
 * function AccessibilityButton() {
 *   const { settings, updateSetting, applyAccessibilityPreset } = useUnifiedAccessibility();
 *
 *   return (
 *     <button
 *       onClick={() => applyAccessibilityPreset('adhd-focus')}
 *       aria-label={`Apply ADHD Focus preset. Currently ${settings.focusMode ? 'enabled' : 'disabled'}`}
 *     >
 *       Apply Focus
 *     </button>
 *   );
 * }
 * ```
 */
export function useUnifiedAccessibility(): UseUnifiedAccessibilityReturn {
  const context = useContext(UnifiedAccessibilityContext);

  if (!context) {
    throw new Error(
      'useUnifiedAccessibility must be used within UnifiedAccessibilityProvider. ' +
      'Make sure your component is wrapped in <UnifiedAccessibilityProvider>.'
    );
  }

  const { settings, updateSetting: originalUpdateSetting, ...rest } = context;

  /**
   * Enhanced updateSetting with analytics tracking
   * Tracks all setting changes for analytics and debugging
   */
  const updateSetting = useCallback<UpdateSetting>((key, value) => {
    // Track usage analytics (only in production)
    if (typeof window !== 'undefined' && import.meta.env.PROD) {
      try {
        const analytics = {
          feature: key,
          action: 'changed',
          previousValue: settings[key as keyof AccessibilitySettings],
          newValue: value,
          timestamp: Date.now(),
          userAgent: navigator.userAgent,
          url: window.location.href,
        };

        const existing = localStorage.getItem('lsc-accessibility-analytics') || '[]';
        const analyticsData = JSON.parse(existing);
        analyticsData.push(analytics);

        // Keep only last 100 entries
        if (analyticsData.length > 100) {
          analyticsData.splice(0, analyticsData.length - 100);
        }

        localStorage.setItem('lsc-accessibility-analytics', JSON.stringify(analyticsData));
      } catch (_error: unknown) {
        Sentry.captureMessage('Accessibility analytics tracking failed:', 'warning');
      }
    }

    // Call original update
    originalUpdateSetting(key, value);
  }, [originalUpdateSetting, settings]);

  /**
   * Announce a message to screen readers
   * Creates a live region if it doesn't exist
   */
  const announceToScreenReader = useCallback((message: string) => {
    if (typeof window === 'undefined') return;

    const id = 'sr-announcer';
    let el = document.getElementById(id);

    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      el.className = 'sr-only';
      document.body.appendChild(el);
    }

    el.textContent = '';
    window.setTimeout(() => {
      if (el) el.textContent = message;
    }, 10);
  }, []);

  return {
    ...rest,
    settings,
    updateSetting,
    announceToScreenReader,
    // Spread all settings as flat properties for convenience
    ...settings,
  };
}

/**
 * Hook for backward compatibility with old useAccessibility hook
 * Use useUnifiedAccessibility() in new code
 *
 * @deprecated Use useUnifiedAccessibility() instead
 */
export function useAccessibility(): UseUnifiedAccessibilityReturn {
  logger.warn(
    'useAccessibility is deprecated. Use useUnifiedAccessibility() instead. ' +
    'Both hooks work the same, but useUnifiedAccessibility is the recommended name.'
  );
  return useUnifiedAccessibility();
}

/**
 * Hook for backward compatibility with old useNeurodivergentSettings hook
 * Use useUnifiedAccessibility() in new code
 *
 * Maps to UnifiedAccessibilityContextType for compatibility
 *
 * @deprecated Use useUnifiedAccessibility() instead
 */
export function useNeurodivergentSettings() {
  logger.warn(
    'useNeurodivergentSettings is deprecated. Use useUnifiedAccessibility() instead. ' +
    'The hook now returns all settings in a unified structure.'
  );

  const context = useContext(UnifiedAccessibilityContext);

  if (!context) {
    throw new Error(
      'useNeurodivergentSettings must be used within UnifiedAccessibilityProvider.'
    );
  }

  // Return context directly for legacy compatibility
  return context;
}
