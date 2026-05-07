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

const WORKFLOW_TEMPLATES = [
  { id: 'morning_triage', label: 'Morning triage checklist' },
  { id: 'cataloging', label: 'Cataloging workflow' },
  { id: 'circulation', label: 'Circulation fast-path' },
  { id: 'research', label: 'Research assistance sequence' },
];

export function WorkflowSettings() {
  const { preferences, updatePreferences } = usePreferences();
  const [draft, setDraft] = useState(preferences);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty =
    draft.default_list_view !== preferences.default_list_view ||
    draft.auto_expand_details !== preferences.auto_expand_details ||
    draft.focus_mode !== preferences.focus_mode ||
    JSON.stringify(draft.workflow_templates) !==
      JSON.stringify(preferences.workflow_templates);

  const toggleTemplate = (templateId: string) => {
    const currentTemplates = Array.isArray(draft.workflow_templates)
      ? draft.workflow_templates
      : [];

    if ((currentTemplates as string[]).includes(templateId)) {
      setDraft({
        ...draft,
        workflow_templates: (currentTemplates as string[]).filter((id: string) => id !== templateId),
      });
      return;
    }

    setDraft({
      ...draft,
      workflow_templates: [...currentTemplates, templateId],
    });
  };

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
        Workflow Preferences
      </h2>

      <SettingsSection title="Default List View">
        <div className="flex flex-col sm:flex-row gap-3">
          {(['grid', 'list', 'card'] as const).map((view) => (
            <button
              key={view}
              onClick={() =>
                setDraft({ ...draft, default_list_view: view })
              }
              className={`flex-1 px-4 py-3 rounded-lg font-medium transition-all border-2 ${
                draft.default_list_view === view
                  ? 'border-lsc-orange bg-lsc-white dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light/80'
                  : 'border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-700/30 text-lsc-dark/70 dark:text-lsc-cream/70 hover:border-lsc-border dark:hover:border-earth-500'
              }`}
            >
              {view === 'grid' && '⊞'} {view === 'list' && '≡'}{' '}
              {view === 'card' && '▬'}{' '}
              {view.charAt(0).toUpperCase() + view.slice(1)}
            </button>
          ))}
        </div>
        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-3">
          Choose how items are displayed in list views by default.
        </p>
      </SettingsSection>

      <SettingsSection title="Detail Expansion">
        <SettingsToggle
          label="Auto-expand item details"
          description="Automatically show item details when selecting an item"
          checked={draft.auto_expand_details}
          onChange={(checked) =>
            setDraft({ ...draft, auto_expand_details: checked })
          }
        />
      </SettingsSection>

      <SettingsSection title="Focus Mode">
        <select
          value={draft.focus_mode}
          onChange={(e) =>
            setDraft({
              ...draft,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              focus_mode: e.target.value as any,
            })
          }
          className="w-full px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg dark:bg-earth-700 dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light"
        >
          <option value="balanced">
            Balanced - Show all features (recommended)
          </option>
          <option value="quick_scan">
            Quick Scan - Minimize distractions, essential actions only
          </option>
          <option value="deep_dive">
            Deep Dive - Show everything, including advanced options
          </option>
        </select>
        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-3">
          {draft.focus_mode === 'balanced' &&
            'Shows all features and actions. Good for most users.'}
          {draft.focus_mode === 'quick_scan' &&
            'Hides less common features to reduce decision fatigue.'}
          {draft.focus_mode === 'deep_dive' &&
            'Displays advanced options and all available features.'}
        </p>
      </SettingsSection>

      <SettingsSection
        title="Workflow Templates"
        description="Enable templates you want quick access to"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {WORKFLOW_TEMPLATES.map((template) => {
            const enabled = (draft.workflow_templates || []).includes(template.id);
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => toggleTemplate(template.id)}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  enabled
                    ? 'border-earth-400 bg-lsc-white dark:bg-earth-800/30'
                    : 'border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-700/30'
                }`}
              >
                <p className="font-medium text-lsc-dark dark:text-lsc-cream">{template.label}</p>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  {enabled ? 'Enabled' : 'Disabled'}
                </p>
              </button>
            );
          })}
        </div>
      </SettingsSection>

      <div className="space-y-3 p-4 bg-earth-50 dark:bg-earth-700/30 rounded-lg border border-lsc-border dark:border-earth-700">
        <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">
          Workflow Management
        </h4>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          Additional workflow features such as saved filters, custom templates,
          and quick access shortcuts can be configured from the Dashboard or
          relevant feature pages.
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
