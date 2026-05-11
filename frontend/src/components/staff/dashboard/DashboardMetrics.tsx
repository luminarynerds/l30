/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Dashboard KPI metric cards.
 * Displays top-level metrics in a responsive grid.
 */

import React from 'react';
import { CircleCheck, AlertTriangle, BookOpen, Clock, TrendingUp } from 'lucide-react'
import { CirculationSnapshot, HoldQueueStatus, CollectionHealthResponse } from '@/services/dashboardApi';

interface Props {
  metrics: CirculationSnapshot;
  health: CollectionHealthResponse;
  holds: HoldQueueStatus;
}

interface MetricCard {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'red' | 'amber' | 'purple';
  trend?: string;
}

const DashboardMetrics: React.FC<Props> = ({ metrics, health, holds }) => {
  const cards: MetricCard[] = [
    {
      title: 'Collection Health',
      value: `${health.overall_score}/100`,
      subtitle: health.status,
      icon: <CircleCheck className="h-6 w-6" />,
      color:
        health.overall_score >= 80
          ? 'green'
          : health.overall_score >= 60
            ? 'blue'
            : health.overall_score >= 40
              ? 'amber'
              : 'red',
    },
    {
      title: 'Total Items',
      value: metrics.active_checkouts + metrics.returned_total,
      subtitle: 'In collection',
      icon: <BookOpen className="h-6 w-6" />,
      color: 'blue',
    },
    {
      title: 'Active Checkouts',
      value: metrics.active_checkouts,
      subtitle: `${metrics.circulation_rate.toFixed(1)}% circulation rate`,
      icon: <TrendingUp className="h-6 w-6" />,
      color: 'green',
    },
    {
      title: 'Returned Today',
      value: metrics.returned_today,
      subtitle: `Checked out: ${metrics.checked_out_today}`,
      icon: <CircleCheck className="h-6 w-6" />,
      color: 'green',
    },
    {
      title: 'Overdue Items',
      value: metrics.overdue_items,
      subtitle:
        metrics.overdue_items > 10
          ? '⚠️ High - Action needed'
          : 'Within normal range',
      icon: <AlertTriangle className="h-6 w-6" />,
      color: metrics.overdue_items > 10 ? 'red' : 'amber',
    },
    {
      title: 'Active Holds',
      value: metrics.active_holds,
      subtitle:
        holds.queue_health === 'warning'
          ? 'Queue backup detected'
          : 'Healthy',
      icon: <Clock className="h-6 w-6" />,
      color: holds.queue_health === 'warning' ? 'amber' : 'blue',
    },
  ];

  const colorStyles = {
    blue: 'text-lsc-rose dark:text-lsc-rose-light bg-earth-50 dark:bg-earth-800/20',
    green: 'text-status-success-600 dark:text-status-success-400 bg-status-success-50 dark:bg-status-success-900/20',
    red: 'text-status-danger-600 dark:text-status-danger-400 bg-status-danger-50 dark:bg-status-danger-900/20',
    amber: 'text-status-warning-600 dark:text-status-warning-400 bg-status-warning-50 dark:bg-status-warning-900/20',
    purple: 'text-category-600 dark:text-category-400 bg-category-50 dark:bg-category-900/20',
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card) => (
        <div
          key={card.title}
          className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow p-4 hover:shadow-soft-md transition-shadow"
        >
          {/* Icon */}
          <div className={`${colorStyles[card.color]} p-3 rounded-lg w-fit mb-3`}>
            {card.icon}
          </div>

          {/* Title */}
          <h3 className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
            {card.title}
          </h3>

          {/* Value */}
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mt-2">
            {card.value}
          </p>

          {/* Subtitle */}
          {card.subtitle && (
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              {card.subtitle}
            </p>
          )}

          {/* Trend */}
          {card.trend && (
            <p className="text-xs text-status-success-600 dark:text-status-success-400 mt-2 font-medium">
              {card.trend}
            </p>
          )}
        </div>
      ))}
    </div>
  );
};

export default DashboardMetrics;
