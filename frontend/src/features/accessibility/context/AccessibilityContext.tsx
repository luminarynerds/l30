/**
 * Accessibility Context
 * Pure state management for accessibility settings
 *
 * This context is focused solely on state management.
 * Side effects (persistence, CSS application) are handled by hooks.
 */

import React, {
  createContext,
  useState,
  useCallback,
  useMemo,
  ReactNode,
  useEffect,
} from "react";
import type {
  AccessibilitySettings,
  AccessibilityContextType,
  UpdateSetting,
} from '../types/accessibility.types';
import { DEFAULT_SETTINGS } from '../config/defaults.config';
import {
  useSettingsPersistence,
  loadSettingsFromStorage,
} from '../hooks/useSettingsPersistence';
import { useThemeApplication } from '../hooks/useThemeApplication';
import { logger } from '../../../lib/logger';

/**
 * Context for accessibility settings
 */
export const AccessibilityContext = createContext<
  AccessibilityContextType | undefined
>(undefined);

/**
 * Error boundary component for accessibility system failures
 */
function AccessibilityErrorBoundary({
  children,
  onError
}: {
  children: ReactNode;
  onError?: (error: Error) => void;
}) {
  const [hasError, setHasError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      // Only handle accessibility-related errors
      if (event.filename?.includes('accessibility') ||
          event.message?.includes('accessibility')) {
        logger.error('Accessibility system error:', event.error);
        setError(event.error || new Error(event.message));
        setHasError(true);
        onError?.(event.error || new Error(event.message));
      }
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, [onError]);

  if (hasError) {
    return (
      <div
        role="alert"
        className="fixed bottom-4 right-4 bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded-lg shadow-lg max-w-sm z-50"
        aria-live="assertive"
      >
        <div className="flex items-center">
          <div className="py-1">
            <strong className="font-bold">Accessibility Notice</strong>
            <div className="block sm:inline ml-2">
              Some accessibility features may not be available. Using default settings.
            </div>
          </div>
        </div>
        <button
          onClick={() => {
            setHasError(false);
            setError(null);
            window.location.reload(); // Force reload to reset state
          }}
          className="mt-2 bg-yellow-200 hover:bg-yellow-300 text-yellow-800 px-3 py-1 rounded text-sm font-medium transition-colors"
          aria-label="Reload page to restore accessibility features"
        >
          Reload Page
        </button>
      </div>
    );
  }

  return <>{children}</>;
}

/**
 * Props for AccessibilityProvider
 */
interface AccessibilityProviderProps {
  children: ReactNode;
}

/**
 * Provider component for accessibility settings
 *
 * This provider manages accessibility settings state and provides
 * functions to update or reset settings. It automatically:
 * - Loads settings from localStorage on mount
 * - Persists settings to localStorage on change
 * - Applies CSS classes and theme changes
 * - Syncs language with i18next
 *
 * @example
 * ```tsx
 * <AccessibilityProvider>
 *   <App />
 * </AccessibilityProvider>
 * ```
 */
export function AccessibilityProvider({
  children,
}: AccessibilityProviderProps) {
  const [error, setError] = useState<Error | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load initial settings from localStorage with error handling
  const [settings, setSettings] = useState<AccessibilitySettings>(() => {
    try {
      const loadedSettings = loadSettingsFromStorage();
      setIsInitialized(true);
      return loadedSettings;
    } catch (err) {
      logger.error('Failed to load accessibility settings:', err);
      setError(err as Error);
      setIsInitialized(true);
      return DEFAULT_SETTINGS; // Fallback to defaults
    }
  });

  /**
   * Update a single setting with error handling
   * Type-safe - ensures value matches setting key type
   */
  const updateSetting = useCallback<UpdateSetting>(
    (key, value) => {
      try {
        setSettings((prev) => ({
          ...prev,
          [key]: value,
        }));
        setError(null); // Clear any previous errors on successful update
      } catch (err) {
        logger.error(`Failed to update accessibility setting ${key}:`, err);
        setError(err as Error);
      }
    },
    []
  );

  /**
   * Reset all settings to defaults with error handling
   */
  const resetSettings = useCallback(() => {
    try {
      setSettings(DEFAULT_SETTINGS);
      setError(null);
      logger.info('Accessibility settings reset to defaults');
    } catch (err) {
      logger.error('Failed to reset accessibility settings:', err);
      setError(err as Error);
    }
  }, []);

  // Side effects handled by hooks with error boundaries
  try {
    useSettingsPersistence(settings); // Auto-save to localStorage
    useThemeApplication(settings); // Apply CSS classes and theme
  } catch (err) {
    logger.error('Accessibility side effects failed:', err);
    if (!error) setError(err as Error);
  }

  // Memoize context value to prevent unnecessary re-renders
  const contextValue = useMemo(
    () => ({
      settings,
      updateSetting,
      resetSettings,
    }),
    [settings, updateSetting, resetSettings]
  );

  return (
    <AccessibilityErrorBoundary onError={setError}>
      <AccessibilityContext.Provider value={contextValue}>
        {children}
        {error && (
          <div
            role="alert"
            className="fixed top-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg shadow-lg max-w-sm z-50"
            aria-live="assertive"
          >
            <div className="flex items-center">
              <div className="py-1">
                <strong className="font-bold">Accessibility Error</strong>
                <div className="block sm:inline ml-2">
                  Some features may not work correctly.
                </div>
              </div>
            </div>
          </div>
        )}
      </AccessibilityContext.Provider>
    </AccessibilityErrorBoundary>
  );
}
