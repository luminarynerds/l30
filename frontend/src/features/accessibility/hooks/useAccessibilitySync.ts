/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * API Sync Hook for Accessibility Settings
 * Handles synchronization between local state and backend API for authenticated users
 */

import { useEffect, useCallback, useRef } from 'react';
import type { AccessibilitySettings } from '../types/accessibility.types';
import { DEFAULT_SETTINGS } from '../config/defaults.config';
import { validateAndMergeSettings } from '../utils/cssApplicator';
import { fetchApi } from '@/lib/api-client';
import { getAccessToken } from '@/utils/tokenStore';
import { logger } from '@/utils/logger';

const SYNC_DEBOUNCE_MS = 1000; // Wait 1s after last change before syncing

interface UseAccessibilitySyncProps {
  settings: AccessibilitySettings;
  isAuthenticated: boolean;
  userId?: string;
}

/** Map API snake_case response to frontend AccessibilitySettings fields.
 * Only maps fields with clean 1:1 correspondence (booleans).
 * font_size, theme, and focus_mode have different value enums between systems. */
function mapApiToSettings(data: Record<string, unknown>): Partial<AccessibilitySettings> {
  const mapped: Partial<AccessibilitySettings> = {};
  if (typeof data.dyslexia_font === 'boolean') mapped.dyslexiaFont = data.dyslexia_font;
  if (typeof data.reduced_motion === 'boolean') mapped.reduceMotion = data.reduced_motion;
  if (typeof data.high_contrast === 'boolean') mapped.highContrast = data.high_contrast;
  return mapped;
}

/** Map frontend AccessibilitySettings to API snake_case fields.
 * Only syncs fields with clean 1:1 correspondence (booleans). */
function mapSettingsToApi(settings: AccessibilitySettings): Record<string, unknown> {
  return {
    dyslexia_font: settings.dyslexiaFont,
    reduced_motion: settings.reduceMotion,
    high_contrast: settings.highContrast,
  };
}

/**
 * Hook to sync accessibility settings with backend API
 *
 * Behavior:
 * - On mount (if authenticated): Load settings from API, merge with current
 * - On settings change (if authenticated): Debounced PUT to API
 * - On logout: Keep local state only
 * - On login: Merge local with API (API takes precedence)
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
  const fetchFromAPI = useCallback(async (): Promise<Partial<AccessibilitySettings> | null> => {
    if (!userId) return null;

    try {
      const token = getAccessToken();
      if (!token) return null;
      const data = await fetchApi<Record<string, unknown>>('/learning/preferences', { token }).catch(() => ({})) as Record<string, unknown>;

      if (!data || typeof data !== 'object') return null;
      const mapped = mapApiToSettings(data);
      return Object.keys(mapped).length > 0 ? mapped : null;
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
      await fetchApi('/learning/preferences', {
        method: 'PUT',
        token,
        body: mapSettingsToApi(settingsToSave),
      });
    } catch (error: unknown) {
      logger.error('Error saving accessibility settings:', error);
    } finally {
      isSyncingRef.current = false;
    }
  }, [isAuthenticated]);

  /**
   * On mount: Load from API and merge with current settings
   */
  useEffect(() => {
    if (!isAuthenticated || hasSyncedOnMountRef.current) return;

    const loadAndMerge = async () => {
      isFetchingRef.current = true;
      const apiSettings = await fetchFromAPI();
      isFetchingRef.current = false;

      if (apiSettings) {
        // API settings exist - merge with defaults
        const merged = validateAndMergeSettings(
          { ...DEFAULT_SETTINGS, ...apiSettings } as AccessibilitySettings,
          DEFAULT_SETTINGS
        );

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
      const data = await fetchApi<Record<string, unknown>>('/learning/preferences', { token }).catch(() => ({})) as Record<string, unknown>;
      const apiPartial = data ? mapApiToSettings(data) : {};
      const apiSettings = { ...DEFAULT_SETTINGS, ...apiPartial } as AccessibilitySettings;
      // Prompt user to choose
      onMergePrompt(localSettings, apiSettings);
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
    await fetchApi('/learning/preferences', {
      method: 'PUT',
      token,
      body: mapSettingsToApi(mergedSettings),
    });

    return true;
  } catch (error: unknown) {
    logger.error('Error saving merged settings:', error);
    return false;
  }
}
