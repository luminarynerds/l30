import * as Sentry from "@sentry/browser"
/**
 * Main Accessibility Hook
 * Provides access to accessibility settings and update functions
 */

import { useCallback, useContext } from 'react';
import { UnifiedAccessibilityContext } from '../context/UnifiedAccessibilityContext';
import type {
  UpdateSetting,
  AccessibilityContextType,
  AccessibilitySettings,
} from '../types/accessibility.types';

/**
 * Hook to access accessibility settings and controls
 *
 * This is the primary way components should interact with
 * accessibility settings. It provides type-safe access to:
 * - Current settings
 * - Update function
 * - Reset function
 *
 * Features automatic usage analytics tracking to understand
 * how accessibility features are being used.
 *
 * @throws Error if used outside of AccessibilityProvider
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { settings, updateSetting } = useAccessibility();
 *
 *   return (
 *     <button onClick={() => updateSetting('fontSize', 'large')}>
 *       Increase Font Size
 *     </button>
 *   );
 * }
 * ```
 */
export function useAccessibility(): AccessibilityContextType &
  AccessibilitySettings & {
    announceToScreenReader: (message: string) => void;
  } {
  const context = useContext(UnifiedAccessibilityContext);

  if (!context) {
    throw new Error(
      'useAccessibility must be used within AccessibilityProvider. ' +
      'Make sure your component is wrapped in <AccessibilityProvider>.'
    );
  }

  const { settings, updateSetting: originalUpdateSetting } = context;

  // Enhanced updateSetting with analytics tracking
  const updateSetting = useCallback<UpdateSetting>((key, value) => {
    // Track usage analytics (only in production, not development spam)
    if (typeof window !== 'undefined' && import.meta.env.PROD) {
      try {
        // Simple analytics - could be enhanced with proper analytics service
        const analytics = {
          feature: key,
          action: 'changed',
          previousValue: settings[key],
          newValue: value,
          timestamp: Date.now(),
          userAgent: navigator.userAgent,
          url: window.location.href
        };

        // Store locally for now - could be sent to analytics service
        const existing = localStorage.getItem('lsc-accessibility-analytics') || '[]';
        const analyticsData = JSON.parse(existing);
        analyticsData.push(analytics);

        // Keep only last 100 entries to avoid storage bloat
        if (analyticsData.length > 100) {
          analyticsData.splice(0, analyticsData.length - 100);
        }

        localStorage.setItem('lsc-accessibility-analytics', JSON.stringify(analyticsData));
      } catch (_error: unknown) {
        // Silently fail analytics - don't break the app
        Sentry.captureMessage('Accessibility analytics tracking failed:', 'warning');
      }
    }

    // Call original update function
    originalUpdateSetting(key, value);
  }, [originalUpdateSetting, settings]);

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
    ...context,
    settings,
    updateSetting,
    ...settings,
    announceToScreenReader,
  };
}
