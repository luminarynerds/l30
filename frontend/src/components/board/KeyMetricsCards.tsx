/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { BookOpen, DollarSign, Users, Library } from "lucide-react";
import { TrendBadge } from "./TrendBadge";
import type { ReportStats } from "./BoardReportTypes";

export function KeyMetricsCards({ data }: { data: ReportStats }) {
  const metrics = [
    {
      label: "Total Checkouts",
      value: data.circulation.total_checkouts.toLocaleString(),
      icon: BookOpen,
      color: "text-lsc-orange dark:text-lsc-orange-light",
      bgColor: "bg-earth-50 dark:bg-earth-800/30",
      trend: data.trends?.checkout_change_percent,
    },
    {
      label: "Revenue",
      value: `$${data.financial.total_revenue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
      icon: DollarSign,
      color: "text-green-600 dark:text-green-400",
      bgColor: "bg-green-50 dark:bg-green-900/30",
      trend: data.trends?.revenue_change_percent,
    },
    {
      label: "Active Patrons",
      value: data.patrons.active_patrons.toLocaleString(),
      icon: Users,
      color: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-50 dark:bg-amber-900/30",
      trend: data.trends?.patron_engagement_change_percent,
    },
    {
      label: "Collection Items",
      value: data.collection.total_items.toLocaleString(),
      icon: Library,
      color: "text-purple-600 dark:text-purple-400",
      bgColor: "bg-purple-50 dark:bg-purple-900/30",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className={`${metric.bgColor} rounded-lg p-4 border border-lsc-border dark:border-earth-700`}
        >
          <div className="flex items-center justify-between mb-2">
            <metric.icon className={`w-5 h-5 ${metric.color}`} />
            {metric.trend !== undefined && (
              <TrendBadge value={metric.trend} />
            )}
          </div>
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{metric.value}</p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{metric.label}</p>
        </div>
      ))}
    </div>
  );
}
