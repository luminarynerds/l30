/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { usePreferences } from '../contexts/PreferencesContext';
import { useCallback } from 'react';

interface DashboardWidget {
  id: string;
  type: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  settings: Record<string, unknown>;
}

export function useDashboardLayout() {
  const { preferences, updatePreferences } = usePreferences();

  const getLayout = useCallback((): DashboardWidget[] => {
    return (preferences.dashboard_layout.widgets as DashboardWidget[] | undefined) || [];
  }, [preferences.dashboard_layout]);

  const updateLayout = useCallback(async (widgets: DashboardWidget[]) => {
    await updatePreferences({
      dashboard_layout: { widgets },
    });
  }, [updatePreferences]);

  const addWidget = useCallback(async (widget: DashboardWidget) => {
    const currentLayout = getLayout();
    await updateLayout([...currentLayout, widget]);
  }, [getLayout, updateLayout]);

  const removeWidget = useCallback(async (widgetId: string) => {
    const currentLayout = getLayout();
    const filtered = currentLayout.filter(w => w.id !== widgetId);
    await updateLayout(filtered);
  }, [getLayout, updateLayout]);

  const reorderWidgets = useCallback(async (widgets: DashboardWidget[]) => {
    await updateLayout(widgets);
  }, [updateLayout]);

  return {
    layout: getLayout(),
    updateLayout,
    addWidget,
    removeWidget,
    reorderWidgets,
  };
}
