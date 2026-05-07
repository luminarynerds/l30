/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Haptic Feedback Hook
 *
 * Provides haptic feedback on mobile devices using the Vibration API.
 * Useful for confirming actions, errors, and interactions for users
 * who benefit from tactile feedback.
 */

import { useCallback, useMemo } from 'react';

/**
 * Vibration patterns for different feedback types
 * Numbers represent milliseconds of vibration/pause alternating
 */
const VIBRATION_PATTERNS = {
  // Quick tap for button presses and selections
  tap: [10],

  // Double tap for toggle actions
  doubleTap: [10, 50, 10],

  // Success pattern - gentle ascending
  success: [10, 30, 20, 30, 30],

  // Error pattern - strong buzz
  error: [50, 30, 50],

  // Warning pattern - attention-getting
  warning: [30, 50, 30, 50, 30],

  // Notification - subtle alert
  notification: [15, 40, 15],

  // Long press feedback
  longPress: [5, 5, 5, 5, 30],

  // Selection change
  selection: [5],

  // Form submission
  submit: [20, 40, 40],

  // Navigation
  navigation: [8],

  // Undo action
  undo: [10, 20, 10, 20, 10],

  // Timer/reminder
  timer: [50, 100, 50, 100, 50, 100],

  // Gentle pulse for background events
  pulse: [5, 50, 5],
} as const;

type VibrationPattern = keyof typeof VIBRATION_PATTERNS;

interface UseHapticFeedbackOptions {
  /** Enable/disable haptic feedback globally */
  enabled?: boolean;
  /** Intensity multiplier (0-1) - affects duration */
  intensity?: number;
}

interface HapticFeedback {
  /** Whether haptic feedback is supported */
  isSupported: boolean;
  /** Trigger a predefined vibration pattern */
  vibrate: (pattern: VibrationPattern) => void;
  /** Trigger a custom vibration pattern */
  vibrateCustom: (pattern: number | number[]) => void;
  /** Stop any ongoing vibration */
  stop: () => void;
  /** Check if device supports haptic feedback */
  checkSupport: () => boolean;
}

/**
 * Check if the Vibration API is supported
 */
function isVibrationSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'navigator' in window &&
    'vibrate' in navigator
  );
}

/**
 * Hook for haptic feedback
 *
 * @example
 * const { vibrate, isSupported } = useHapticFeedback();
 *
 * const handleClick = () => {
 *   vibrate('tap');
 *   // ... do something
 * };
 *
 * const handleError = () => {
 *   vibrate('error');
 *   // ... show error
 * };
 */
export function useHapticFeedback(
  options: UseHapticFeedbackOptions = {}
): HapticFeedback {
  const { enabled = true, intensity = 1 } = options;

  const isSupported = useMemo(() => isVibrationSupported(), []);

  /**
   * Apply intensity multiplier to pattern
   */
  const applyIntensity = useCallback(
    (pattern: number[]): number[] => {
      if (intensity === 1) return pattern;
      return pattern.map((duration) => Math.round(duration * intensity));
    },
    [intensity]
  );

  /**
   * Trigger a predefined vibration pattern
   */
  const vibrate = useCallback(
    (pattern: VibrationPattern) => {
      if (!enabled || !isSupported) return;

      try {
        const vibrationPattern = VIBRATION_PATTERNS[pattern];
        const adjustedPattern = applyIntensity([...vibrationPattern]);
        navigator.vibrate(adjustedPattern);
      } catch (error: unknown) {
        // Silently fail - vibration is non-essential
        console.debug('Haptic feedback failed:', error);
      }
    },
    [enabled, isSupported, applyIntensity]
  );

  /**
   * Trigger a custom vibration pattern
   */
  const vibrateCustom = useCallback(
    (pattern: number | number[]) => {
      if (!enabled || !isSupported) return;

      try {
        const patternArray = Array.isArray(pattern) ? pattern : [pattern];
        const adjustedPattern = applyIntensity(patternArray);
        navigator.vibrate(adjustedPattern);
      } catch (error: unknown) {
        console.debug('Haptic feedback failed:', error);
      }
    },
    [enabled, isSupported, applyIntensity]
  );

  /**
   * Stop any ongoing vibration
   */
  const stop = useCallback(() => {
    if (!isSupported) return;

    try {
      navigator.vibrate(0);
    } catch (error: unknown) {
      console.debug('Failed to stop vibration:', error);
    }
  }, [isSupported]);

  /**
   * Check support (useful for conditional rendering)
   */
  const checkSupport = useCallback(() => isVibrationSupported(), []);

  return {
    isSupported,
    vibrate,
    vibrateCustom,
    stop,
    checkSupport,
  };
}

/**
 * Pre-configured haptic feedback functions for common use cases
 */
export const hapticPatterns = {
  /** Call on button click/tap */
  onTap: () => {
    if (isVibrationSupported()) navigator.vibrate(VIBRATION_PATTERNS.tap);
  },

  /** Call on successful action */
  onSuccess: () => {
    if (isVibrationSupported()) navigator.vibrate([...VIBRATION_PATTERNS.success]);
  },

  /** Call on error */
  onError: () => {
    if (isVibrationSupported()) navigator.vibrate([...VIBRATION_PATTERNS.error]);
  },

  /** Call on warning */
  onWarning: () => {
    if (isVibrationSupported()) navigator.vibrate([...VIBRATION_PATTERNS.warning]);
  },

  /** Call on selection change */
  onSelect: () => {
    if (isVibrationSupported()) navigator.vibrate(VIBRATION_PATTERNS.selection);
  },

  /** Call on navigation */
  onNavigate: () => {
    if (isVibrationSupported()) navigator.vibrate(VIBRATION_PATTERNS.navigation);
  },

  /** Stop all vibration */
  stop: () => {
    if (isVibrationSupported()) navigator.vibrate(0);
  },
};

export type { VibrationPattern, UseHapticFeedbackOptions };
export default useHapticFeedback;
