/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react';
import { CULTURE_SUGGESTIONS } from '../config/defaults.config';
import { useAccessibility } from '../hooks/useAccessibility';
import type { AccessibilitySettings } from '../types/accessibility.types';

const DISMISSED_KEY = 'a11y-culture-suggestion-dismissed';

export function CultureSuggestionBanner() {
  const { updateSetting } = useAccessibility();
  const [suggestion, setSuggestion] = useState<{ message: string; settings: Partial<AccessibilitySettings> } | null>(null);

  useEffect(() => {
    if (localStorage.getItem(DISMISSED_KEY)) return;
    const lang = navigator.language.split('-')[0];
    const match = CULTURE_SUGGESTIONS[lang];
    if (match) setSuggestion(match);
  }, []);

  if (!suggestion) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, 'true');
    setSuggestion(null);
  };

  const apply = () => {
    const entries = Object.entries(suggestion.settings) as Array<[keyof AccessibilitySettings, AccessibilitySettings[keyof AccessibilitySettings]]>;
    for (const [key, value] of entries) {
      (updateSetting as (k: string, v: unknown) => void)(key, value);
    }
    dismiss();
  };

  return (
    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mb-3 flex items-center justify-between gap-3">
      <p className="text-sm text-blue-800 dark:text-blue-200">{suggestion.message}</p>
      <div className="flex gap-2 shrink-0">
        <button
          onClick={apply}
          className="px-3 py-1 text-sm font-medium rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          Apply
        </button>
        <button
          onClick={dismiss}
          className="px-3 py-1 text-sm font-medium rounded border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-800/40"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
