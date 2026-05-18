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

export function DisplaySettings() {
  const { preferences, updatePreferences } = usePreferences();
  const [draft, setDraft] = useState(preferences);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty =
    draft.theme !== preferences.theme ||
    draft.font_size !== preferences.font_size ||
    draft.dyslexia_font !== preferences.dyslexia_font ||
    draft.reduced_motion !== preferences.reduced_motion ||
    draft.high_contrast !== preferences.high_contrast ||
    draft.compact_mode !== preferences.compact_mode;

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
        Display & Theme
      </h2>

      <SettingsSection title="Theme">
        <select
          value={draft.theme}
          onChange={(e) =>
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setDraft({ ...draft, theme: e.target.value as any })
          }
          className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg dark:bg-earth-700 dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light"
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="system">System</option>
        </select>
      </SettingsSection>

      <SettingsSection title="Font Size">
        <div className="flex gap-3">
          {['small', 'medium', 'large'].map((size) => (
            <button
              key={size}
              onClick={() =>
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                setDraft({ ...draft, font_size: size as any })
              }
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                draft.font_size === size
                  ? 'bg-lsc-rose text-white'
                  : 'bg-earth-200 dark:bg-earth-700 text-earth-800 dark:text-earth-200 hover:bg-earth-300 dark:hover:bg-earth-600'
              }`}
            >
              {size.charAt(0).toUpperCase() + size.slice(1)}
            </button>
          ))}
        </div>
      </SettingsSection>

      <div className="border-t border-lsc-border dark:border-earth-700 pt-6">
        <SettingsSection
          title="Accessibility"
          description="Visual and interaction preferences"
        >
          <div className="space-y-3">
            <SettingsToggle
              label="Dyslexia-friendly font"
              description="Use Atkinson Hyperlegible for clearer letterforms"
              checked={draft.dyslexia_font}
              onChange={(checked) =>
                setDraft({ ...draft, dyslexia_font: checked })
              }
            />
            <SettingsToggle
              label="Reduce motion"
              description="Disable animations and transitions"
              checked={draft.reduced_motion}
              onChange={(checked) =>
                setDraft({ ...draft, reduced_motion: checked })
              }
            />
            <SettingsToggle
              label="High contrast mode"
              description="Increase contrast for better readability"
              checked={draft.high_contrast}
              onChange={(checked) =>
                setDraft({ ...draft, high_contrast: checked })
              }
            />
            <SettingsToggle
              label="Compact mode"
              description="Reduce padding and margins for more content density"
              checked={draft.compact_mode}
              onChange={(checked) =>
                setDraft({ ...draft, compact_mode: checked })
              }
            />
          </div>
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
