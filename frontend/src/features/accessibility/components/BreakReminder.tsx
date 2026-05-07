/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@sentry/browser"
/**
 * Break Reminder Component
 *
 * Gently reminds neurodivergent users to take breaks during hyperfocus.
 * Respects user accessibility preferences for motion, sound, and focus mode.
 *
 * Features:
 * - Configurable interval reminders
 * - Snooze functionality
 * - Respects reduceMotion setting (no animations)
 * - Respects quietMode setting (no sounds)
 * - Only shows during focusMode when enabled
 * - Gentle, non-intrusive toast notifications
 *
 * @module BreakReminder
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Coffee, X, Clock } from 'lucide-react';
import { useAccessibility } from '../hooks/useAccessibility';
import { clsx } from '../../../utils/helpers';
import { t } from '@/i18n'

/**
 * Props for BreakReminder component
 */
export interface BreakReminderProps {
  /** Whether break reminders are enabled (from settings) */
  enabled: boolean;

  /** Interval between break reminders in minutes */
  intervalMinutes?: number;

  /** Callback when user takes a break */
  onBreakTaken?: () => void;

  /** Callback when user snoozes reminder */
  onSnooze?: (snoozeMinutes: number) => void;
}

/**
 * Break Reminder Component
 *
 * Shows gentle periodic reminders to take breaks during extended use.
 * Designed with neurodivergent users in mind, particularly those who
 * experience hyperfocus and may forget to take breaks.
 *
 * @example
 * ```tsx
 * <BreakReminder
 *   enabled={settings.breakReminders}
 *   intervalMinutes={settings.breakIntervalMinutes}
 * />
 * ```
 */
export function BreakReminder({
  enabled,
  intervalMinutes = 30,
  onBreakTaken,
  onSnooze,
}: BreakReminderProps) {
  const { settings } = useAccessibility();
  const [isVisible, setIsVisible] = useState(false);
  const [nextBreakTime, setNextBreakTime] = useState<Date | null>(null);
  const [sessionDurationText, setSessionDurationText] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startTimeRef = useRef<Date>(new Date());

  /**
   * Schedule the next break reminder
   */
  const scheduleNextBreak = useCallback((delayMinutes: number) => {
    // Clear any existing timer
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    const delayMs = delayMinutes * 60 * 1000;
    const breakTime = new Date(Date.now() + delayMs);
    setNextBreakTime(breakTime);

    timerRef.current = setTimeout(() => {
      // Only show if not in quiet mode, or if focus mode is enabled
      const shouldShow = !settings.quietMode || settings.focusMode;

      if (shouldShow) {
        setIsVisible(true);
        // Compute session duration from ref in callback context (not during render)
        const diff = Date.now() - startTimeRef.current.getTime();
        const mins = Math.floor(diff / 60000);
        if (mins < 60) {
          setSessionDurationText(`${mins} minute${mins !== 1 ? 's' : ''}`);
        } else {
          const hrs = Math.floor(mins / 60);
          const rem = mins % 60;
          setSessionDurationText(rem > 0 ? `${hrs} hour${hrs !== 1 ? 's' : ''} and ${rem} minute${rem !== 1 ? 's' : ''}` : `${hrs} hour${hrs !== 1 ? 's' : ''}`);
        }

        // Play subtle sound if not in quiet mode
        if (!settings.quietMode && typeof Audio !== 'undefined') {
          try {
            // Use a gentle notification sound (would need to add audio file)
            // const audio = new Audio('/sounds/gentle-chime.mp3');
            // audio.volume = 0.3;
            // audio.play();
          } catch (_err: unknown) {
            // Silently fail if audio not supported
            Sentry.captureMessage('Could not play break reminder sound:', 'warning');
          }
        }
      }
    }, delayMs);
  }, [settings.quietMode, settings.focusMode]);

  /**
   * Initialize break reminder timer on mount
   */
  useEffect(() => {
    if (!enabled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- cleanup on disable
      setIsVisible(false);
      setNextBreakTime(null);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      return;
    }

    // Schedule first break
    scheduleNextBreak(intervalMinutes);

    // Cleanup on unmount
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [enabled, intervalMinutes, scheduleNextBreak]);

  /**
   * Handle taking a break
   */
  const handleTakeBreak = useCallback(() => {
    setIsVisible(false);
    onBreakTaken?.();

    // Schedule next break
    scheduleNextBreak(intervalMinutes);
  }, [intervalMinutes, onBreakTaken, scheduleNextBreak]);

  /**
   * Handle snoozing the reminder
   */
  const handleSnooze = useCallback((snoozeMinutes: number) => {
    setIsVisible(false);
    onSnooze?.(snoozeMinutes);

    // Schedule reminder again after snooze period
    scheduleNextBreak(snoozeMinutes);
  }, [onSnooze, scheduleNextBreak]);

  /**
   * Handle dismissing the reminder
   */
  const handleDismiss = useCallback(() => {
    setIsVisible(false);

    // Schedule next break at regular interval
    scheduleNextBreak(intervalMinutes);
  }, [intervalMinutes, scheduleNextBreak]);

  /**
   * Calculate time until next break for display
   */
  const getTimeUntilBreak = (): string => {
    if (!nextBreakTime) return '';

    const now = new Date();
    const diff = nextBreakTime.getTime() - now.getTime();
    const minutes = Math.max(0, Math.floor(diff / 60000));

    if (minutes === 0) return 'Now';
    if (minutes === 1) return '1 minute';
    return `${minutes} minutes`;
  };


  if (!enabled) return null;

  return (
    <>
      {/* Status indicator (optional, shows next break time) */}
      {nextBreakTime && settings.showSessionTime && !isVisible && (
        <div
          className="fixed bottom-4 right-4 z-40 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 bg-lsc-white/80 dark:bg-earth-800/80 backdrop-blur-sm px-3 py-1.5 rounded-full border border-lsc-border/50 dark:border-earth-700/50"
          role="status"
          aria-live="off"
        >
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3" aria-hidden="true" />
            <span>Next break: {getTimeUntilBreak()}</span>
          </div>
        </div>
      )}

      {/* Break reminder notification */}
      {isVisible && (
        <div
          role="alert"
          aria-live="polite"
          className={clsx(
            'fixed bottom-20 left-1/2 -translate-x-1/2 z-50',
            'max-w-md w-full mx-4',
            'bg-lsc-white dark:bg-earth-800',
            'border-2 border-lsc-orange dark:border-lsc-orange-light',
            'rounded-xl shadow-lg',
            'p-6',
            // Respect reduceMotion setting
            !settings.reduceMotion && 'animate-slide-up'
          )}
        >
          {/* Close button */}
          <button
            onClick={handleDismiss}
            className="absolute top-3 right-3 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream transition-colors"
            aria-label={t('aria.accessibility.dismissBreakReminder')}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          {/* Icon and title */}
          <div className="flex items-start gap-4 mb-4">
            <div className="flex-shrink-0 w-12 h-12 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-full flex items-center justify-center">
              <Coffee className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            </div>
            <div className="flex-1 pt-1">
              <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
                Time for a break?
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                You've been focused for {sessionDurationText}. Taking short breaks helps maintain focus and well-being.
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={handleTakeBreak}
              className={clsx(
                'flex-1 px-4 py-2.5 bg-lsc-orange text-white rounded-xl font-medium',
                'hover:bg-lsc-orange/90 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2',
                'transition-colors'
              )}
            >
              Take a break
            </button>

            <div className="flex gap-2 flex-1">
              <button
                onClick={() => handleSnooze(5)}
                className={clsx(
                  'flex-1 px-3 py-2.5 bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-xl text-sm font-medium',
                  'hover:bg-lsc-cream/80 dark:hover:bg-earth-600 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2',
                  'transition-colors'
                )}
                aria-label={t('aria.accessibility.snoozeFor5Minutes')}
              >
                5 min
              </button>

              <button
                onClick={() => handleSnooze(10)}
                className={clsx(
                  'flex-1 px-3 py-2.5 bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-xl text-sm font-medium',
                  'hover:bg-lsc-cream/80 dark:hover:bg-earth-600 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2',
                  'transition-colors'
                )}
                aria-label={t('aria.accessibility.snoozeFor10Minutes')}
              >
                10 min
              </button>
            </div>
          </div>

          {/* Gentle reminder text */}
          <p className="mt-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 text-center">
            Stand, stretch, look away from the screen, or grab some water
          </p>
        </div>
      )}
    </>
  );
}

export default BreakReminder;
