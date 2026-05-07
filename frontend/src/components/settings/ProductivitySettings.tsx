/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
'use client';

import { useState } from 'react';
import { usePreferences } from '../../contexts/PreferencesContext';
import { SettingsSection } from './SettingsSection';
import { SettingsToggle } from './SettingsToggle';
import { SaveBar } from './SaveBar';

export function ProductivitySettings() {
  const { preferences, updatePreferences } = usePreferences();
  const [draft, setDraft] = useState(preferences);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty =
    draft.enable_focus_timer !== preferences.enable_focus_timer ||
    draft.focus_timer_duration !== preferences.focus_timer_duration ||
    draft.break_duration !== preferences.break_duration ||
    draft.enable_break_reminders !== preferences.enable_break_reminders;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updatePreferences(draft);
      setDraft(draft);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(preferences);
  };

  return (
    <div className="space-y-6 pb-20">
      <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
        Productivity Settings
      </h2>

      <SettingsSection title="Focus Timer (Pomodoro)">
        <SettingsToggle
          label="Enable focus timer"
          description="Use Pomodoro technique to manage your work sessions"
          checked={draft.enable_focus_timer}
          onChange={(checked) =>
            setDraft({ ...draft, enable_focus_timer: checked })
          }
        />

        {draft.enable_focus_timer && (
          <div className="mt-6 ml-8 space-y-4 p-4 bg-earth-50 dark:bg-earth-700/30 rounded-lg border border-lsc-border dark:border-earth-700">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                Focus duration (minutes)
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={draft.focus_timer_duration}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    focus_timer_duration: parseInt(e.target.value) || 25,
                  })
                }
                className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg dark:bg-earth-700 dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light"
              />
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                Recommended: 25 minutes
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                Break duration (minutes)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={draft.break_duration}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    break_duration: parseInt(e.target.value) || 5,
                  })
                }
                className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg dark:bg-earth-700 dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light"
              />
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                Recommended: 5 minutes
              </p>
            </div>

            <SettingsToggle
              label="Show break reminders"
              description="Get notifications when your break time is over"
              checked={draft.enable_break_reminders}
              onChange={(checked) =>
                setDraft({ ...draft, enable_break_reminders: checked })
              }
            />
          </div>
        )}
      </SettingsSection>

      <div className="bg-lsc-white dark:bg-earth-800/30 border border-lsc-border dark:border-earth-600 rounded-lg p-4">
        <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">
          About the Focus Timer
        </h4>
        <p className="text-sm text-earth-800 dark:text-earth-200">
          The Pomodoro Technique breaks your work into focused 25-minute
          intervals separated by short breaks. After 4 sessions, take a longer
          break for sustained productivity.
        </p>
      </div>

      <SaveBar
        isDirty={isDirty}
        isSaving={isSaving}
        onSave={handleSave}
        onDiscard={handleDiscard}
      />
    </div>
  );
}
