/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useRef } from "react";
import { useAccessibility } from "./useAccessibility";

interface AnalyticsEvent {
  setting: string;
  value: string;
  timestamp: string;
}

const DEBOUNCE_MS = 1000;

export function useAccessibilityAnalytics() {
  const { settings } = useAccessibility();
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const trackSettingChange = useCallback(
    (setting: string, value: string | boolean | number) => {
      if (settings.anonymousMode) return;

      if (timers.current[setting]) {
        clearTimeout(timers.current[setting]);
      }

      timers.current[setting] = setTimeout(() => {
        const event: AnalyticsEvent = {
          setting,
          value: String(value),
          timestamp: new Date().toISOString(),
        };

        fetch("/api/v1/accessibility-analytics/event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(event),
        }).catch(() => {});

        delete timers.current[setting];
      }, DEBOUNCE_MS);
    },
    [settings.anonymousMode]
  );

  return { trackSettingChange };
}
