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

export function KeyboardShortcutsSettings() {
  const { preferences, updatePreferences } = usePreferences();
  const [draft, setDraft] = useState(preferences);
  const [isSaving, setIsSaving] = useState(false);
  const [recordingKey, setRecordingKey] = useState<string | null>(null);
  const [capturedKeys, setCapturedKeys] = useState<string[]>([]);

  const isDirty =
    draft.keyboard_shortcuts_enabled !==
    preferences.keyboard_shortcuts_enabled;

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
      <h2 className="text-2xl font-bold text-earth-900 dark:text-white">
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
                  className="flex items-center justify-between bg-earth-50 dark:bg-earth-700/30 rounded-lg p-4 border border-earth-200 dark:border-earth-600"
                >
                  <span className="text-earth-700 dark:text-earth-300 text-sm">
                    {shortcut.action}
                  </span>
                  <kbd className="px-3 py-1 bg-earth-200 dark:bg-earth-600 text-earth-900 dark:text-white text-xs font-semibold rounded border border-earth-300 dark:border-earth-500">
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
              <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4">
                <p className="text-sm text-yellow-800 dark:text-yellow-100">
                  This feature requires backend implementation to save custom
                  shortcuts.
                </p>
              </div>

              <button
                onClick={() => setRecordingKey(recordingKey ? null : 'new')}
                className={`w-full px-4 py-3 rounded-lg font-medium transition-colors ${
                  recordingKey
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-earth-200 dark:bg-earth-700 text-earth-900 dark:text-white hover:bg-earth-300 dark:hover:bg-earth-600'
                }`}
              >
                {recordingKey
                  ? 'Stop Recording'
                  : 'Record New Shortcut'}
              </button>

              {recordingKey && (
                <div className="bg-blue-50 dark:bg-blue-900/30 border-2 border-blue-400 rounded-lg p-6 text-center">
                  <p className="text-blue-800 dark:text-blue-100 font-medium mb-4">
                    Press keys to capture shortcut...
                  </p>
                  {capturedKeys.length > 0 && (
                    <div className="flex items-center justify-center gap-2">
                      {capturedKeys.map((key, idx) => (
                        <span key={idx}>
                          <kbd className="px-3 py-2 bg-blue-600 text-white font-semibold rounded border-2 border-blue-700">
                            {key}
                          </kbd>
                          {idx < capturedKeys.length - 1 && (
                            <span className="mx-2 text-blue-600">+</span>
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
