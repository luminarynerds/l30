/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Hold queue status and analytics.
 * Displays hold metrics and queue health.
 */

import React from 'react';
import { AlertTriangle, Clock, CheckCircle2 } from 'lucide-react';
import { useHoldQueueStatus } from '@/hooks/useDashboardMetrics';

const HoldQueueStatus: React.FC = () => {
  const { data: holds, isLoading } = useHoldQueueStatus();

  if (isLoading) {
    return (
      <div className="p-6 text-center">
        <div className="motion-safe:animate-pulse text-lsc-dark/70 dark:text-lsc-cream/70">
          Loading hold queue data...
        </div>
      </div>
    );
  }

  if (!holds) {
    return (
      <div className="p-6 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
        Failed to load hold queue data
      </div>
    );
  }

  const metrics = [
    {
      label: 'Total Pending',
      value: holds.total_pending,
      icon: <Clock className="h-5 w-5" />,
      color: 'blue',
    },
    {
      label: 'Ready for Pickup',
      value: holds.ready_for_pickup,
      icon: <CheckCircle2 className="h-5 w-5" />,
      color: 'green',
    },
    {
      label: 'Expiring Soon',
      value: holds.expiring_soon_count,
      icon: <AlertTriangle className="h-5 w-5" />,
      color: holds.expiring_soon_count > 0 ? 'amber' : 'slate',
    },
  ];

  const colorMap = {
    blue: 'text-lsc-rose dark:text-lsc-rose-light bg-earth-50 dark:bg-earth-800/20',
    green: 'text-status-success-600 dark:text-status-success-400 bg-status-success-50 dark:bg-status-success-900/20',
    amber: 'text-status-warning-600 dark:text-status-warning-400 bg-status-warning-50 dark:bg-status-warning-900/20',
    red: 'text-status-danger-600 dark:text-status-danger-400 bg-status-danger-50 dark:bg-status-danger-900/20',
    slate: 'text-lsc-dark/70 dark:text-lsc-cream/70 bg-earth-50 dark:bg-earth-700/50',
  } as const;

  const isWarning = holds.longest_wait_days >= 14 || holds.total_pending >= 20;

  return (
    <div className="p-6 space-y-6">
      {/* Alert if needed */}
      {isWarning && (
        <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-lg p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-status-warning-600 dark:text-status-warning-400 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-serif font-semibold text-status-warning-900 dark:text-status-warning-100">
              Queue Backup Detected
            </h4>
            <p className="text-sm text-status-warning-800 dark:text-status-warning-200 mt-1">
              {holds.longest_wait_days >= 14
                ? `Longest wait: ${holds.longest_wait_days} days. Consider increasing collection investment in high-demand items.`
                : `${holds.total_pending} items pending. Monitor queue growth.`}
            </p>
          </div>
        </div>
      )}

      {/* Main metrics grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className={`${colorMap[metric.color as keyof typeof colorMap]} p-4 rounded-lg`}
          >
            <div className="flex items-center gap-3 mb-2">
              {metric.icon}
              <span className="text-sm font-medium">{metric.label}</span>
            </div>
            <p className="text-3xl font-bold">{metric.value}</p>
          </div>
        ))}
      </div>

      {/* Wait time metrics */}
      <div className="border-t border-lsc-border dark:border-earth-700 pt-6 space-y-3">
        <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Wait Time Statistics</h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-earth-50 dark:bg-earth-700/50 rounded-lg">
            <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide">
              Average Wait
            </p>
            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mt-2">
              {holds.average_wait_days.toFixed(1)}
            </p>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">days</p>
          </div>

          <div className="p-4 bg-earth-50 dark:bg-earth-700/50 rounded-lg">
            <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide">
              Longest Wait
            </p>
            <p className={`text-2xl font-bold mt-2 ${
              holds.longest_wait_days > 14
                ? 'text-status-danger-600 dark:text-status-danger-400'
                : 'text-lsc-dark dark:text-lsc-cream'
            }`}>
              {holds.longest_wait_days}
            </p>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">days</p>
          </div>
        </div>
      </div>

      {/* Queue health indicator */}
      <div className="border-t border-lsc-border dark:border-earth-700 pt-6">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
            Queue Health
          </span>
          <div className="flex items-center gap-2">
            <div
              className={`h-3 w-3 rounded-full ${
                isWarning ? 'bg-status-warning-500 motion-safe:animate-pulse' : 'bg-status-success-500'
              }`}
            />
            <span
              className={`text-sm font-semibold ${
                isWarning
                  ? 'text-status-warning-600 dark:text-status-warning-400'
                  : 'text-status-success-600 dark:text-status-success-400'
              }`}
            >
              {isWarning ? 'Warning' : 'Healthy'}
            </span>
          </div>
        </div>

        {/* Health bar */}
        <div className="mt-3 h-2 bg-earth-200 dark:bg-earth-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              isWarning
                ? 'bg-gradient-to-r from-status-warning-400 to-red-500 w-3/4'
                : 'bg-gradient-to-r from-green-400 to-emerald-500 w-full'
            }`}
          />
        </div>

        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
          {holds.total_pending} holds pending across {holds.total_pending > 0 ? 'multiple' : 'no'} items
        </p>
      </div>
    </div>
  );
};

export default HoldQueueStatus;
