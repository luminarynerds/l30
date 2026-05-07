/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Theme/subject circulation velocity visualization.
 * Displays a bar chart of circulation metrics by theme.
 */

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { useThemeVelocity } from '@/hooks/useDashboardMetrics';

interface Props {
  days?: number;
}

const ThemeVelocityChart: React.FC<Props> = ({ days = 90 }) => {
  const { data: velocity, isLoading } = useThemeVelocity(days);

  // Color gradient for bars
  const colors = [
    '#3b82f6', // blue
    '#8b5cf6', // purple
    '#ec4899', // pink
    '#f59e0b', // amber
    '#10b981', // emerald
    '#ef4444', // red
    '#06b6d4', // cyan
    '#f97316', // orange
  ];

  const getColor = (index: number) => colors[index % colors.length] ?? '#6b7280';

  // Transform data for chart
  const chartData = (velocity?.metrics || []).map((metric) => ({
    theme: metric.theme.length > 20 ? metric.theme.substring(0, 20) + '\u2026' : metric.theme,
    checkouts: metric.checkout_count,
    utilization: Math.round(metric.utilization_rate),
    turnover: metric.turnover_ratio,
    velocity: metric.velocity_score,
  }));

  // Loading state
  if (isLoading) {
    return (
      <div className="h-80 flex items-center justify-center">
        <div className="motion-safe:animate-pulse text-lsc-dark/70 dark:text-lsc-cream/70">
          Loading chart data...
        </div>
      </div>
    );
  }

  // Empty state
  if (!chartData || chartData.length === 0) {
    return (
      <div className="h-80 flex items-center justify-center text-lsc-dark/70 dark:text-lsc-cream/70">
        No circulation data available
      </div>
    );
  }

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 20, right: 30, left: 0, bottom: 80 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
          <XAxis
            dataKey="theme"
            angle={-45}
            textAnchor="end"
            height={100}
            tick={{ fontSize: 12 }}
          />
          <YAxis
            label={{ value: 'Checkouts', angle: -90, position: 'insideLeft' }}
            tick={{ fontSize: 12 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              border: 'none',
              borderRadius: '8px',
              color: '#fff',
            }}
            formatter={(value, name) => {
              if (name === 'checkouts') return [value, 'Checkouts'];
              if (name === 'utilization') return [`${value}%`, 'Utilization'];
              if (name === 'turnover') return [typeof value === 'number' ? (value as number).toFixed(2) : value, 'Turnover'];
              if (name === 'velocity') return [typeof value === 'number' ? (value as number).toFixed(2) : value, 'Velocity Score'];
              return [value, name];
            }}
            cursor={{ fill: 'rgba(0, 0, 0, 0.1)' }}
          />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            formatter={(value) => {
              if (value === 'checkouts') return 'Checkouts';
              if (value === 'utilization') return 'Utilization %';
              if (value === 'turnover') return 'Turnover Ratio';
              if (value === 'velocity') return 'Velocity Score';
              return value;
            }}
          />
          <Bar dataKey="checkouts" fill="#3b82f6" name="checkouts" radius={[8, 8, 0, 0]}>
            {chartData.map((_, index) => (
              <Cell key={`cell-${index}`} fill={getColor(index)} opacity={0.8} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Legend info */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        {velocity?.metrics.map((metric) => (
          <div
            key={metric.theme}
            className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded"
          >
            <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
              {metric.theme.substring(0, 20)}
            </p>
            <div className="space-y-0.5 text-lsc-dark/70 dark:text-lsc-cream/70">
              <p>📊 {metric.checkout_count} checkouts</p>
              <p>📈 {metric.turnover_ratio.toFixed(2)}x turnover</p>
              <p>⚡ {Math.round(metric.utilization_rate)}% utilization</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ThemeVelocityChart;
