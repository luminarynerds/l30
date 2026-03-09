'use client';

import { useState 
import { useTranslation } from '@/i18n'} from 'react';
import { usePreferences } from '../../contexts/PreferencesContext';
import { useAccessibility } from '../../features/accessibility/hooks/useAccessibility';
import { SettingsSection } from './SettingsSection';
import { SettingsToggle } from './SettingsToggle';
import { SaveBar } from './SaveBar';
import type { FontSize } from '../../features/accessibility/types/accessibility.types';

const FONT_SIZE_OPTIONS: { label: string; value: FontSize }[] = [
  { label: 'Small', value: 'normal' },
  { label: 'Medium', value: 'large' },
  { label: 'Large', value: 'xlarge' },
];

export function DisplaySettings() {
  const { t } = useTranslation()
  const { preferences, updatePreferences } = usePreferences();
  const { settings: a11ySettings, updateSetting } = useAccessibility();
  const [draft, setDraft] = useState(preferences);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty =
    draft.theme !== preferences.theme ||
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
      <h2 className="text-2xl font-bold text-earth-900 dark:text-white">
        Display & Theme
      </h2>

      <SettingsSection title="Theme">
        <select
          value={draft.theme}
          onChange={(e) =>
            setDraft({ ...draft, theme: e.target.value as any })
          }
          className="w-full px-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg dark:bg-earth-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="system">System</option>
        </select>
      </SettingsSection>

      <SettingsSection title="Font Size">
        <div className="flex gap-3">
          {FONT_SIZE_OPTIONS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => updateSetting('fontSize', value)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                a11ySettings.fontSize === value
                  ? 'bg-blue-600 text-white'
                  : 'bg-earth-200 dark:bg-earth-700 text-earth-800 dark:text-earth-200 hover:bg-earth-300 dark:hover:bg-earth-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </SettingsSection>

      <div className="border-t border-earth-200 dark:border-earth-700 pt-6">
        <SettingsSection
          title="Accessibility"
          description="Visual and interaction preferences"
        >
          <div className="space-y-3">
            <SettingsToggle
              label="Dyslexia-friendly font"
              description="Use OpenDyslexic font for easier reading"
              checked={a11ySettings.dyslexiaFont}
              onChange={(checked) => updateSetting('dyslexiaFont', checked)}
            />
            <SettingsToggle
              label="Reduce motion"
              description="Disable animations and transitions"
              checked={a11ySettings.reduceMotion}
              onChange={(checked) => updateSetting('reduceMotion', checked)}
            />
            <SettingsToggle
              label="High contrast mode"
              description="Increase contrast for better readability"
              checked={a11ySettings.highContrast}
              onChange={(checked) => updateSetting('highContrast', checked)}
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
