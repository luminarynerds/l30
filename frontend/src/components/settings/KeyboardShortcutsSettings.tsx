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

const COMMON_SHORTCUTS = [
  { keys: 'Ctrl+K', action: 'Quick search' },
  { keys: 'Ctrl+S', action: 'Save' },
  { keys: 'Ctrl+Enter', action: 'Submit form' },
  { keys: 'Escape', action: 'Close modal' },
  { keys: 'Ctrl+/', action: 'Help' },
  { keys: 'Ctrl+Shift+P', action: 'Command palette' },
  { keys: 'Ctrl+L', action: 'Focus search bar' },
  { keys: 'Ctrl+B', action: 'Toggle sidebar' },
];

const CUSTOM_SHORTCUT_ACTIONS = [
  { id: 'search', label: 'Quick search' },
  { id: 'save', label: 'Save current form' },
  { id: 'submit', label: 'Submit current form' },
  { id: 'help', label: 'Open help' },
  { id: 'toggle_sidebar', label: 'Toggle sidebar' },
];

export function KeyboardShortcutsSettings() {
  const { preferences, updatePreferences } = usePreferences();
  const [draft, setDraft] = useState(preferences);
  const [isSaving, setIsSaving] = useState(false);
  const [recordingKey, setRecordingKey] = useState<string | null>(null);
  const [capturedKeys, setCapturedKeys] = useState<string[]>([]);

  const isDirty =
    draft.keyboard_shortcuts_enabled !== preferences.keyboard_shortcuts_enabled ||
    JSON.stringify(draft.action_shortcuts) !==
      JSON.stringify(preferences.action_shortcuts);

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
    setRecordingKey(null);
    setCapturedKeys([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!recordingKey) return;

    e.preventDefault();
    const keys: string[] = [];

    if (e.ctrlKey) keys.push('Ctrl');
    if (e.shiftKey) keys.push('Shift');
    if (e.altKey) keys.push('Alt');
    if (e.metaKey) keys.push('Meta');

    if (
      e.key !== 'Control' &&
      e.key !== 'Shift' &&
      e.key !== 'Alt' &&
      e.key !== 'Meta'
    ) {
      keys.push(e.key.length === 1 ? e.key.toUpperCase() : e.key);
    }

    if (keys.length > 0) {
      setCapturedKeys(keys);
    }
  };

  return (
    <div className="space-y-6 pb-20" onKeyDown={handleKeyDown}>
      <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
        Keyboard Shortcuts
      </h2>

      <SettingsSection>
        <SettingsToggle
          label="Enable keyboard shortcuts"
          description="Use keyboard shortcuts throughout the app for faster navigation"
          checked={draft.keyboard_shortcuts_enabled}
          onChange={(checked) =>
            setDraft({ ...draft, keyboard_shortcuts_enabled: checked })
          }
        />
      </SettingsSection>

      {draft.keyboard_shortcuts_enabled && (
        <>
          <SettingsSection
            title="Common Shortcuts"
            description="These shortcuts are always available"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {COMMON_SHORTCUTS.map((shortcut) => (
                <div
                  key={shortcut.keys}
                  className="flex items-center justify-between bg-earth-50 dark:bg-earth-700/30 rounded-lg p-4 border border-lsc-border dark:border-earth-700"
                >
                  <span className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">
                    {shortcut.action}
                  </span>
                  <kbd className="px-3 py-1 bg-earth-200 dark:bg-earth-600 text-lsc-dark dark:text-lsc-cream text-xs font-semibold rounded border border-lsc-border dark:border-earth-700">
                    {shortcut.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </SettingsSection>

          <SettingsSection
            title="Custom Shortcuts"
            description="Record custom keyboard shortcuts for your workflows"
          >
            <div className="space-y-3">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Record and save keys for frequently used actions.
              </p>

              <div className="space-y-2">
                {CUSTOM_SHORTCUT_ACTIONS.map((action) => (
                  <div
                    key={action.id}
                    className="flex items-center justify-between rounded-lg border border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-700/30 p-3"
                  >
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {action.label}
                    </span>
                    <kbd className="px-2 py-1 text-xs rounded bg-earth-200 dark:bg-earth-600 text-lsc-dark dark:text-lsc-cream">
                      {draft.action_shortcuts[action.id] || 'Not set'}
                    </kbd>
                  </div>
                ))}
              </div>

              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                Action to configure
              </label>
              <select
                value={recordingKey || ''}
                onChange={(e) => {
                  setRecordingKey(e.target.value || null);
                  setCapturedKeys([]);
                }}
                className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg dark:bg-earth-700 dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light"
              >
                <option value="">Select an action</option>
                {CUSTOM_SHORTCUT_ACTIONS.map((action) => (
                  <option key={action.id} value={action.id}>
                    {action.label}
                  </option>
                ))}
              </select>

              <button
                onClick={() => {
                  if (!recordingKey || capturedKeys.length === 0) return;
                  setDraft({
                    ...draft,
                    action_shortcuts: {
                      ...draft.action_shortcuts,
                      [recordingKey]: capturedKeys.join('+'),
                    },
                  });
                  setCapturedKeys([]);
                }}
                disabled={!recordingKey || capturedKeys.length === 0}
                className={`w-full px-4 py-3 rounded-lg font-medium transition-colors ${
                  !recordingKey || capturedKeys.length === 0
                    ? 'bg-earth-200 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
                    : 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                }`}
              >
                Save Captured Shortcut
              </button>

              {recordingKey && (
                <div className="bg-lsc-white dark:bg-earth-800/30 border-2 border-earth-400 rounded-lg p-6 text-center">
                  <p className="text-earth-800 dark:text-earth-200 font-medium mb-4">
                    Press keys to capture shortcut for{' '}
                    {CUSTOM_SHORTCUT_ACTIONS.find((action) => action.id === recordingKey)?.label}
                  </p>
                  {capturedKeys.length > 0 && (
                    <div className="flex items-center justify-center gap-2">
                      {capturedKeys.map((key, idx) => (
                        <span key={idx}>
                          <kbd className="px-3 py-2 bg-lsc-orange text-white font-semibold rounded border-2 border-earth-600">
                            {key}
                          </kbd>
                          {idx < capturedKeys.length - 1 && (
                            <span className="mx-2 text-lsc-orange dark:text-lsc-orange-light">+</span>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </SettingsSection>
        </>
      )}

      <SaveBar
        isDirty={isDirty}
        isSaving={isSaving}
        onSave={handleSave}
        onDiscard={handleDiscard}
      />
    </div>
  );
}
