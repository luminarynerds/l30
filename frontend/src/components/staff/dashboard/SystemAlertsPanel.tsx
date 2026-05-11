/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-hooks/set-state-in-effect */
/**
 * System alerts display panel.
 * Shows operational alerts sorted by severity with dismissible state.
 */

import React, { useMemo } from 'react';
import { AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useSystemAlerts } from '@/hooks/useDashboardMetrics';
import { useTranslation} from '@/i18n'
import { usePersistedState } from '@/hooks/usePersistedState'

const SystemAlertsPanel: React.FC = () => {
  const { t } = useTranslation()
  const { data: alertsResponse, isLoading } = useSystemAlerts();
  const [dismissedList, setDismissedList] = usePersistedState<string[]>('dismissed_alerts', []);
  const dismissed = useMemo(() => new Set(dismissedList), [dismissedList]);

  const handleDismiss = (alertId: string) => {
    setDismissedList((prev) => prev.includes(alertId) ? prev : [...prev, alertId]);
  };

  // Filter out dismissed alerts
  const alerts = (alertsResponse?.alerts || []).filter((alert) => !dismissed.has(alert.id));

  // Sort by priority
  const priorityOrder = { critical: 0, warning: 1, info: 2 };
  const sortedAlerts = [...alerts].sort(
    (a, b) =>
      priorityOrder[a.priority as keyof typeof priorityOrder] -
      priorityOrder[b.priority as keyof typeof priorityOrder]
  );

  if (isLoading) {
    return (
      <div className="p-6 text-center">
        <div className="motion-safe:animate-pulse text-lsc-dark/70 dark:text-lsc-cream/70">
          Loading alerts...
        </div>
      </div>
    );
  }

  if (!alerts || alerts.length === 0) {
    return (
      <div className="p-6 text-center">
        <div className="flex items-center justify-center gap-2 text-status-success-600 dark:text-status-success-400 mb-2">
          <Info className="h-5 w-5" />
          <span className="font-medium">All systems operational</span>
        </div>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('components.staff.systemAlertsPanel.noAlertsAtThisTime')}</p>
      </div>
    );
  }

  const alertStyles = {
    critical: {
      bg: 'bg-status-danger-50 dark:bg-status-danger-900/20',
      border: 'border-status-danger-200 dark:border-status-danger-800',
      icon: <AlertCircle className="h-5 w-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0" />,
      badge: 'bg-status-danger-100 dark:bg-status-danger-900/40 text-status-danger-800 dark:text-status-danger-200',
    },
    warning: {
      bg: 'bg-status-warning-50 dark:bg-status-warning-900/20',
      border: 'border-status-warning-200 dark:border-status-warning-800',
      icon: <AlertTriangle className="h-5 w-5 text-status-warning-600 dark:text-status-warning-400 flex-shrink-0" />,
      badge: 'bg-status-warning-100 dark:bg-status-warning-900/40 text-status-warning-800 dark:text-status-warning-200',
    },
    info: {
      bg: 'bg-earth-50 dark:bg-earth-800/20',
      border: 'border-lsc-border dark:border-earth-700',
      icon: <Info className="h-5 w-5 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0" />,
      badge: 'bg-earth-100 dark:bg-earth-800/40 text-earth-800 dark:text-lsc-rose-light/80',
    },
  } as const;

  return (
    <div className="divide-y divide-earth-200 dark:divide-earth-700 max-h-96 overflow-y-auto">
      {sortedAlerts.map((alert) => {
        const style = alertStyles[alert.priority as keyof typeof alertStyles];

        return (
          <div
            key={alert.id}
            className={`${style.bg} ${style.border} border p-4 flex gap-3 items-start`}
          >
            {/* Icon */}
            {style.icon}

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start gap-2 mb-1">
                <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                  {alert.title}
                </h4>
                <span className={`${style.badge} text-xs font-semibold px-2 py-0.5 rounded whitespace-nowrap`}>
                  {alert.priority}
                </span>
              </div>

              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                {alert.message}
              </p>

              {/* Action link */}
              {alert.action_url && (
                <a
                  href={alert.action_url}
                  className="text-xs font-medium text-lsc-rose dark:text-lsc-rose-light hover:underline"
                >
                  Take action →
                </a>
              )}
            </div>

            {/* Dismiss button */}
            <button
              onClick={() => handleDismiss(alert.id)}
              className="text-earth-600 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-200 flex-shrink-0 mt-0.5"
              aria-label={t('aria.staff.dismissAlert')}
              title="Dismiss this alert"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}

      {/* Show count of dismissed alerts if any */}
      {dismissed.size > 0 && (
        <div className="px-4 py-2 bg-earth-50 dark:bg-earth-700/50 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
          {dismissed.size} alert{dismissed.size !== 1 ? 's' : ''} dismissed
          {' • '}
          <button
            onClick={() => {
              setDismissedList([]);
            }}
            className="text-lsc-rose dark:text-lsc-rose-light hover:underline"
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
};

export default SystemAlertsPanel;
