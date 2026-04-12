/**
 * API Sync Hook for Accessibility Settings
 * Handles synchronization between localStorage and backend API for authenticated users
 */

import { useEffect, useCallback, useRef } from 'react';
import type { AccessibilitySettings } from '../types/accessibility.types';
import { DEFAULT_SETTINGS } from '../config/defaults.config';
import { validateAndMergeSettings } from '../utils/cssApplicator';
import { getAccessToken } from '@/utils/tokenStore';
import { logger } from '@/utils/logger';
import { API_BASE as API_ROOT } from '@/api/types'

const API_BASE = `${API_ROOT}`;
const SYNC_DEBOUNCE_MS = 1000; // Wait 1s after last change before syncing

interface UseAccessibilitySyncProps {
  settings: AccessibilitySettings;
  isAuthenticated: boolean;
  userId?: string;
}

/**
 * Hook to sync accessibility settings with backend API
 *
 * Behavior:
 * - On mount (if authenticated): Load settings from API, merge with localStorage
 * - On settings change (if authenticated): Debounced PATCH to API
 * - On logout: Keep localStorage only
 * - On login: Merge localStorage with API (API takes precedence)
 */
export function useAccessibilitySync({
  settings,
  isAuthenticated,
  userId,
}: UseAccessibilitySyncProps) {
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isSyncingRef = useRef(false);
  const hasSyncedOnMountRef = useRef(false);
  const isFetchingRef = useRef(false);

  /**
   * Fetch settings from API
   */
  const fetchFromAPI = useCallback(async (): Promise<AccessibilitySettings | null> => {
    if (!userId) return null;

    try {
      const token = getAccessToken();
      if (!token) return null;
      const response = await fetch(`${API_BASE}/preferences`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        if (response.status === 404) {
          // No preferences yet, that's fine
          return null;
        }
        logger.error('Failed to fetch accessibility settings:', new Error(response.statusText));
        return null;
      }

      const data = await response.json();
      // Defensive check - ensure we got valid data
      if (!data || typeof data !== 'object') {
        return null;
      }
      const settings = (data as { accessibility_settings?: AccessibilitySettings }).accessibility_settings;
      // Return null if settings is not a valid object
      if (!settings || typeof settings !== 'object') {
        return null;
      }
      return settings;
    } catch (error: unknown) {
      logger.error('Error fetching accessibility settings:', error);
      return null;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, userId]);

  /**
   * Save settings to API (debounced)
   */
  const saveToAPI = useCallback(async (settingsToSave: AccessibilitySettings) => {
    if (!isAuthenticated || isSyncingRef.current) return;

    isSyncingRef.current = true;

    try {
      const token = getAccessToken();
      if (!token) return;
      const response = await fetch(`${API_BASE}/preferences/accessibility`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settingsToSave),
      });

      if (!response.ok) {
        logger.error('Failed to save accessibility settings:', new Error(response.statusText));
      }
    } catch (error: unknown) {
      logger.error('Error saving accessibility settings:', error);
    } finally {
      isSyncingRef.current = false;
    }
  }, [isAuthenticated]);

  /**
   * On mount: Load from API and merge with localStorage
   */
  useEffect(() => {
    if (!isAuthenticated || hasSyncedOnMountRef.current) return;

    const loadAndMerge = async () => {
      isFetchingRef.current = true;
      const apiSettings = await fetchFromAPI();
      isFetchingRef.current = false;

      if (apiSettings) {
        // API settings exist - merge with defaults
        const merged = validateAndMergeSettings(apiSettings, DEFAULT_SETTINGS);

        // Store merged settings back to localStorage
        try {
          localStorage.setItem('accessibility-settings', JSON.stringify(merged));
        } catch (error: unknown) {
          logger.error('Failed to save merged settings to localStorage:', error);
        }

        // Trigger reload by dispatching custom event
        window.dispatchEvent(new CustomEvent('accessibility-settings-synced', {
          detail: merged,
        }));
      }

      hasSyncedOnMountRef.current = true;
    };

    loadAndMerge();
  }, [isAuthenticated, fetchFromAPI]);

  /**
   * On settings change: Debounced save to API
   */
  useEffect(() => {
    if (!isAuthenticated || !hasSyncedOnMountRef.current || isFetchingRef.current) return;

    // Clear existing timeout
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }

    // Set new timeout
    syncTimeoutRef.current = setTimeout(() => {
      saveToAPI(settings);
    }, SYNC_DEBOUNCE_MS);

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [settings, isAuthenticated, saveToAPI]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, []);
}

/**
 * Hook to handle login preference merge
 * Call this after successful login to prompt user to sync settings
 */
export function useMergePreferencesOnLogin(
  onMergePrompt: (localSettings: AccessibilitySettings, apiSettings: AccessibilitySettings) => void
) {
  const checkAndPromptMerge = useCallback(async () => {
    // Get local settings
    const localSettingsStr = localStorage.getItem('accessibility-settings');
    if (!localSettingsStr) return; // No local settings, nothing to merge

    const localSettings = JSON.parse(localSettingsStr);

    // Check if local settings differ from defaults
    const hasCustomLocalSettings = Object.keys(localSettings).some(
      key => JSON.stringify(localSettings[key]) !== JSON.stringify(DEFAULT_SETTINGS[key as keyof AccessibilitySettings])
    );

    if (!hasCustomLocalSettings) return; // No custom settings, nothing to merge

    // Fetch API settings
    try {
      const token = getAccessToken();
      if (!token) return;
      const response = await fetch(`${API_BASE}/preferences`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        const apiSettings = ((data as { accessibility_settings?: AccessibilitySettings })?.accessibility_settings) || DEFAULT_SETTINGS;
        // Prompt user to choose
        onMergePrompt(localSettings, apiSettings);
      }
    } catch (error: unknown) {
      logger.error('Error checking preferences for merge:', error);
    }
  }, [onMergePrompt]);

  return checkAndPromptMerge;
}

/**
 * Save merged settings after user choice
 */
export async function saveMergedSettings(
  mergedSettings: AccessibilitySettings
): Promise<boolean> {
  try {
    const token = getAccessToken();
    if (!token) return false;
    const response = await fetch(`${API_BASE}/preferences/accessibility`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(mergedSettings),
    });

    if (!response.ok) {
      logger.error('Failed to save merged settings', new Error(response.statusText));
      return false;
    }

    // Update localStorage
    localStorage.setItem('accessibility-settings', JSON.stringify(mergedSettings));

    return true;
  } catch (error: unknown) {
    logger.error('Error saving merged settings:', error);
    return false;
  }
}