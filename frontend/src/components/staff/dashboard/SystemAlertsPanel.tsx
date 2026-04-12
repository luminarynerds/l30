/* eslint-disable react-hooks/set-state-in-effect */
/**
 * System alerts display panel.
 * Shows operational alerts sorted by severity with dismissible state.
 */

import React, { useState, useEffect } from 'react';
import { AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useSystemAlerts } from '@/hooks/useDashboardMetrics';
import { useTranslation} from '@/i18n'

const SystemAlertsPanel: React.FC = () => {
  const { t } = useTranslation()
  const { data: alertsResponse, isLoading } = useSystemAlerts();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  // Load dismissed alerts from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('dismissed_alerts');
    if (stored) {
      try {
        setDismissed(new Set(JSON.parse(stored)));
      } catch {
        // Ignore parse errors
      }
    }
  }, []);

  // Save dismissed alerts to localStorage
  const handleDismiss = (alertId: string) => {
    const updated = new Set(dismissed);
    updated.add(alertId);
    setDismissed(updated);
    localStorage.setItem('dismissed_alerts', JSON.stringify(Array.from(updated)));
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
        <div className="animate-pulse text-earth-600 dark:text-earth-300">
          Loading alerts...
        </div>
      </div>
    );
  }

  if (!alerts || alerts.length === 0) {
    return (
      <div className="p-6 text-center">
        <div className="flex items-center justify-center gap-2 text-green-600 dark:text-green-400 mb-2">
          <Info className="h-5 w-5" />
          <span className="font-medium">All systems operational</span>
        </div>
        <p className="text-sm text-earth-600 dark:text-earth-300">{t('components.staff.systemAlertsPanel.noAlertsAtThisTime')}</p>
      </div>
    );
  }

  const alertStyles = {
    critical: {
      bg: 'bg-red-50 dark:bg-red-900/20',
      border: 'border-red-200 dark:border-red-800',
      icon: <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0" />,
      badge: 'bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-200',
    },
    warning: {
      bg: 'bg-amber-50 dark:bg-amber-900/20',
      border: 'border-amber-200 dark:border-amber-800',
      icon: <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />,
      badge: 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200',
    },
    info: {
      bg: 'bg-earth-50 dark:bg-earth-800/20',
      border: 'border-earth-200 dark:border-earth-700',
      icon: <Info className="h-5 w-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" />,
      badge: 'bg-earth-100 dark:bg-earth-800/40 text-earth-800 dark:text-lsc-orange-light/80',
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
                <h4 className="font-semibold text-earth-900 dark:text-white">
                  {alert.title}
                </h4>
                <span className={`${style.badge} text-xs font-semibold px-2 py-0.5 rounded whitespace-nowrap`}>
                  {alert.priority}
                </span>
              </div>

              <p className="text-sm text-earth-700 dark:text-earth-300 mb-2">
                {alert.message}
              </p>

              {/* Action link */}
              {alert.action_url && (
                <a
                  href={alert.action_url}
                  className="text-xs font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline"
                >
                  Take action →
                </a>
              )}
            </div>

            {/* Dismiss button */}
            <button
              onClick={() => handleDismiss(alert.id)}
              className="text-earth-600 hover:text-earth-700 dark:text-earth-300 dark:hover:text-earth-200 flex-shrink-0 mt-0.5"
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
        <div className="px-4 py-2 bg-earth-50 dark:bg-earth-700/50 text-xs text-earth-600 dark:text-earth-300">
          {dismissed.size} alert{dismissed.size !== 1 ? 's' : ''} dismissed
          {' • '}
          <button
            onClick={() => {
              setDismissed(new Set());
              localStorage.removeItem('dismissed_alerts');
            }}
            className="text-lsc-orange dark:text-lsc-orange-light hover:underline"
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
};

export default SystemAlertsPanel;
