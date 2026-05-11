/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
'use client';

import { useState } from 'react';
import { useDashboardLayout } from '../../hooks/useDashboardLayout';
import { SettingsSection } from './SettingsSection';
import { SaveBar } from './SaveBar';

const WIDGET_DEFAULTS = { position: { x: 0, y: 0 }, size: { width: 1, height: 1 }, settings: {} } as const;

const LAYOUT_PRESETS = {
  focused: [
    { id: 'my-tasks', type: 'My Tasks', ...WIDGET_DEFAULTS },
    { id: 'notifications', type: 'Notifications', ...WIDGET_DEFAULTS },
    { id: 'quick-actions', type: 'Quick Actions', ...WIDGET_DEFAULTS },
  ],
  analytics: [
    { id: 'kpis', type: 'KPI Snapshot', ...WIDGET_DEFAULTS },
    { id: 'reports', type: 'Reports', ...WIDGET_DEFAULTS },
    { id: 'activity-feed', type: 'Activity Feed', ...WIDGET_DEFAULTS },
  ],
};

export function DashboardLayoutSettings() {
  const { layout, updateLayout } = useDashboardLayout();
  const [draft, setDraft] = useState(layout);
  const [isSaving, setIsSaving] = useState(false);

  const isDirty = JSON.stringify(draft) !== JSON.stringify(layout);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (updateLayout) {
        await updateLayout(draft);
        setDraft(draft);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    setDraft(layout);
  };

  const handleRemoveWidget = (widgetId: string) => {
    setDraft((prev: { id: string; type: string; position: { x: number; y: number }; size: { width: number; height: number }; settings: Record<string, unknown> }[]) => prev.filter((w) => w.id !== widgetId));
  };

  const handleReorderWidget = (fromIndex: number, toIndex: number) => {
    const newLayout = [...draft];
    const [item] = newLayout.splice(fromIndex, 1);
    if (item) newLayout.splice(toIndex, 0, item);
    setDraft(newLayout);
  };

  return (
    <div className="space-y-6 pb-20">
      <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
        Dashboard Layout
      </h2>

      <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-600 rounded-lg p-4">
        <p className="text-earth-800 dark:text-earth-200 text-sm">
          Manage your dashboard widgets here. Reorder them by dragging or remove
          widgets you don't use.
        </p>
      </div>

      <SettingsSection title="Your Widgets">
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDraft([...LAYOUT_PRESETS.focused])}
            className="px-3 py-2 text-sm rounded border border-lsc-border dark:border-earth-700 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700"
          >
            Apply Focused preset
          </button>
          <button
            type="button"
            onClick={() => setDraft([...LAYOUT_PRESETS.analytics])}
            className="px-3 py-2 text-sm rounded border border-lsc-border dark:border-earth-700 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700"
          >
            Apply Analytics preset
          </button>
          <button
            type="button"
            onClick={() => setDraft([])}
            className="px-3 py-2 text-sm rounded border border-status-danger-300 dark:border-status-danger-700 text-status-danger-700 dark:text-status-danger-300 hover:bg-status-danger-50 dark:bg-status-danger-900/20 dark:hover:bg-status-danger-900/20"
          >
            Clear layout
          </button>
        </div>

        {draft.length === 0 ? (
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 py-8 text-center">
            No widgets configured yet. Visit your dashboard to add widgets.
          </p>
        ) : (
          <div className="space-y-3">
            {draft.map((widget: { id: string; type?: string; name?: string; position: { x: number; y: number }; size: { width: number; height: number }; settings: Record<string, unknown> }, index: number) => (
              <div
                key={widget.id}
                className="flex items-center justify-between bg-earth-50 dark:bg-earth-700 border border-lsc-border dark:border-earth-700 rounded-lg p-4 hover:bg-earth-100 dark:hover:bg-earth-600 transition-colors group"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="text-lsc-dark/70 dark:text-lsc-cream/70">
                    <svg
                      className="w-5 h-5 cursor-grab group-active:cursor-grabbing"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {widget.type || widget.name || 'Widget'}
                    </h4>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      ID: {widget.id}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {index > 0 && (
                      <button
                        onClick={() => handleReorderWidget(index, index - 1)}
                        className="p-2 text-earth-600 hover:text-lsc-dark dark:text-earth-300 dark:hover:text-lsc-cream rounded hover:bg-earth-200 dark:bg-earth-600 dark:hover:bg-earth-600 transition-colors"
                        title="Move up"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                    )}
                    {index < draft.length - 1 && (
                      <button
                        onClick={() => handleReorderWidget(index, index + 1)}
                        className="p-2 text-earth-600 hover:text-lsc-dark dark:text-earth-300 dark:hover:text-lsc-cream rounded hover:bg-earth-200 dark:bg-earth-600 dark:hover:bg-earth-600 transition-colors"
                        title="Move down"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleRemoveWidget(widget.id)}
                  className="ml-4 px-3 py-1 text-sm bg-status-danger-100 dark:bg-status-danger-900 text-status-danger-700 dark:text-status-danger-100 rounded hover:bg-status-danger-200 dark:hover:bg-status-danger-800 transition-colors"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </SettingsSection>

      <SaveBar
        isDirty={isDirty}
        isSaving={isSaving}
        onSave={handleSave}
        onDiscard={handleDiscard}
      />
    </div>
  );
}
