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

const NOTIFICATION_TYPES = [
  { id: 'alerts', label: 'Alerts', description: 'Important account and system alerts' },
  { id: 'reminders', label: 'Reminders', description: 'Due dates, holds, and scheduled reminders' },
  { id: 'updates', label: 'Product updates', description: 'Feature announcements and release notes' },
];

export function NotificationSettings() {
  const { preferences, updatePreferences } = usePreferences();
  const [draft, setDraft] = useState(preferences);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty =
    draft.email_digests_enabled !== preferences.email_digests_enabled ||
    draft.digest_frequency !== preferences.digest_frequency ||
    draft.quiet_hours_start !== preferences.quiet_hours_start ||
    draft.quiet_hours_end !== preferences.quiet_hours_end ||
    JSON.stringify(draft.notification_preferences) !==
      JSON.stringify(preferences.notification_preferences);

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
        Notifications
      </h2>

      <SettingsSection title="Email Digests">
        <SettingsToggle
          label="Email digests"
          description="Receive periodic email digests of activity and updates"
          checked={draft.email_digests_enabled}
          onChange={(checked) =>
            setDraft({ ...draft, email_digests_enabled: checked })
          }
        />

        {draft.email_digests_enabled && (
          <div className="mt-6 ml-8 p-4 bg-earth-50 dark:bg-earth-700/30 rounded-lg border border-lsc-border dark:border-earth-700">
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              Digest frequency
            </label>
            <select
              value={draft.digest_frequency}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  digest_frequency: e.target.value as
                    | 'daily'
                    | 'weekly'
                    | 'monthly',
                })
              }
              className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg dark:bg-earth-700 dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        )}
      </SettingsSection>

      <SettingsSection
        title="Notification Types"
        description="Choose the updates you want to receive"
      >
        <div className="space-y-3">
          {NOTIFICATION_TYPES.map((type) => {
            const isEnabled = (draft.notification_preferences[type.id] as { enabled?: boolean } | undefined)?.enabled ?? true;
            return (
              <div
                key={type.id}
                className="rounded-lg border border-lsc-border dark:border-earth-700 p-3"
              >
                <SettingsToggle
                  label={type.label}
                  description={type.description}
                  checked={isEnabled}
                  onChange={(checked) =>
                    setDraft({
                      ...draft,
                      notification_preferences: {
                        ...draft.notification_preferences,
                        [type.id]: {
                          ...(draft.notification_preferences[type.id] as Record<string, unknown> || {}),
                          enabled: checked,
                        },
                      },
                    })
                  }
                />
              </div>
            );
          })}
        </div>
      </SettingsSection>

      <div className="border-t border-lsc-border dark:border-earth-700 pt-6">
        <SettingsSection
          title="Quiet Hours"
          description="Pause notifications during your specified hours"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                Start time
              </label>
              <input
                type="time"
                value={draft.quiet_hours_start || ''}
                onChange={(e) => {
                  const value = e.target.value;
                  setDraft({
                    ...draft,
                    ...(value && { quiet_hours_start: value }),
                  });
                }}
                className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg dark:bg-earth-700 dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                End time
              </label>
              <input
                type="time"
                value={draft.quiet_hours_end || ''}
                onChange={(e) => {
                  const value = e.target.value;
                  setDraft({
                    ...draft,
                    ...(value && { quiet_hours_end: value }),
                  });
                }}
                className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg dark:bg-earth-700 dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light"
              />
            </div>
          </div>
          {draft.quiet_hours_start && draft.quiet_hours_end && (
            <div className="mt-4 p-3 bg-lsc-white dark:bg-earth-800/30 border border-lsc-border dark:border-earth-600 rounded-lg">
              <p className="text-sm text-earth-800 dark:text-earth-200">
                Notifications will be silenced from {draft.quiet_hours_start} to{' '}
                {draft.quiet_hours_end} daily.
              </p>
            </div>
          )}
        </SettingsSection>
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
