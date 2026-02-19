/**
 * Staff Analytics Dashboard - Social Sharing Metrics
 * Displays comprehensive sharing analytics with charts, metrics, and filters
 */

import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { format, subDays } from 'date-fns';
import clsx from 'clsx';
import { AlertCircle, TrendingUp, TrendingDown, Users, Share2, Calendar } from 'lucide-react';

import {
  getSharingDashboard,
  SharingDashboardResponse,
  getPlatformColor,
  getPlatformDisplayName,
  formatDate,
} from '../../api/sharing-analytics-api';
import LoadingSpinner from '../LoadingSpinner';

interface DateRange {
  label: string;
  days: number;
}

const DATE_RANGES: DateRange[] = [
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
  { label: 'Last 60 days', days: 60 },
  { label: 'Last 90 days', days: 90 },
  { label: 'Last 180 days', days: 180 },
  { label: 'Last year', days: 365 },
];

const SharingAnalyticsDashboard: React.FC = () => {
  const [selectedDays, setSelectedDays] = useState(30);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Detect system dark mode preference
  useEffect(() => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    // Use a microtask to avoid synchronous setState in effect
    Promise.resolve().then(() => {
      setIsDarkMode(prefersDark);
    });

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => setIsDarkMode(e.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // Fetch dashboard data
  const { data, isLoading, error, refetch } = useQuery<SharingDashboardResponse>({
    queryKey: ['sharing-analytics', selectedDays],
    queryFn: () => getSharingDashboard(selectedDays),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  const textColor = isDarkMode ? '#F3F4F6' : '#111827';
  const gridColor = isDarkMode ? '#374151' : '#E5E7EB';
  const cardBg = isDarkMode ? '#1F2937' : '#FFFFFF';
  const borderColor = isDarkMode ? '#374151' : '#E5E7EB';

  if (error) {
    return (
      <div className={clsx(
        'p-6 rounded-lg border-l-4',
        isDarkMode
          ? 'bg-red-900 border-red-500 text-red-100'
          : 'bg-red-50 border-red-500 text-red-900'
      )}>
        <div className="flex items-start">
          <AlertCircle className="w-5 h-5 mt-0.5 mr-3 flex-shrink-0" />
          <div>
            <h3 className="font-semibold text-sm">Error Loading Data</h3>
            <p className="text-sm mt-1 opacity-90">
              {error instanceof Error ? error.message : 'Failed to load sharing analytics'}
            </p>
            <button
              onClick={() => refetch()}
              className={clsx(
                'mt-3 px-3 py-2 text-xs font-medium rounded transition-colors',
                isDarkMode
                  ? 'bg-red-800 hover:bg-red-700'
                  : 'bg-red-200 hover:bg-red-300'
              )}
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading || !data) {
    return <LoadingSpinner />;
  }

  return (
    <div className="space-y-8">
      {/* Header with Title and Filters */}
      <div className="flex flex-col gap-6 md:gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className={clsx(
            'text-4xl md:text-5xl font-bold tracking-tight',
            isDarkMode ? 'text-white' : 'text-slate-900'
          )}>
            Social Sharing Analytics
          </h1>
          <p className={clsx(
            'text-base mt-2',
            isDarkMode ? 'text-slate-400' : 'text-slate-600'
          )}>
            Track and analyze social media sharing metrics across the library
          </p>
        </div>

        {/* Date Range Selector */}
        <div className="flex flex-wrap gap-2">
          {DATE_RANGES.map((range) => (
            <button
              key={range.days}
              onClick={() => setSelectedDays(range.days)}
              className={clsx(
                'px-4 py-2 text-xs font-semibold rounded-lg transition-all duration-200 transform hover:scale-105',
                selectedDays === range.days
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg'
                  : isDarkMode
                    ? 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              )}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Shares */}
        <MetricCard
          title="Total Shares"
          value={data.total_shares}
          icon={Share2}
          trend={data.shares_trend}
          isDarkMode={isDarkMode}
          gradient="from-blue-500 to-cyan-500"
        />

        {/* Unique Sharers */}
        <MetricCard
          title="Unique Sharers"
          value={data.unique_sharers}
          icon={Users}
          isDarkMode={isDarkMode}
          gradient="from-purple-500 to-pink-500"
        />

        {/* Avg Shares per User */}
        <MetricCard
          title="Avg Shares/User"
          value={data.avg_shares_per_user.toFixed(2)}
          icon={TrendingUp}
          isDarkMode={isDarkMode}
          gradient="from-green-500 to-emerald-500"
        />

        {/* Top Platform */}
        <div className={clsx(
          'p-6 rounded-xl border backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:scale-105 transform',
          isDarkMode
            ? 'bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700'
            : 'bg-gradient-to-br from-white to-slate-50 border-slate-200'
        )}>
          <p className={clsx(
            'text-xs font-semibold uppercase tracking-widest',
            isDarkMode ? 'text-slate-400' : 'text-slate-600'
          )}>
            Top Platform
          </p>
          <p className={clsx(
            'text-3xl font-bold mt-3',
            isDarkMode ? 'text-white' : 'text-slate-900'
          )}>
            {getPlatformDisplayName(data.top_platform)}
          </p>
          <p className={clsx(
            'text-sm mt-2 font-medium',
            isDarkMode ? 'text-slate-400' : 'text-slate-600'
          )}>
            {data.top_platform_percentage.toFixed(1)}% of total shares
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Share Trends Line Chart */}
        <div className={clsx(
          'lg:col-span-2 p-8 rounded-xl border backdrop-blur-sm transition-all duration-300 shadow-sm hover:shadow-md',
          isDarkMode
            ? 'bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700'
            : 'bg-gradient-to-br from-white to-slate-50 border-slate-200'
        )}>
          <h2 className={clsx(
            'text-xl font-bold mb-6',
            isDarkMode ? 'text-white' : 'text-slate-900'
          )}>
            Share Trends
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.share_trends}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={gridColor}
                opacity={0.3}
              />
              <XAxis
                dataKey="date"
                stroke={textColor}
                tickFormatter={(date) => formatDate(date)}
                tick={{ fontSize: 12 }}
              />
              <YAxis stroke={textColor} tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
                  border: `1px solid ${borderColor}`,
                  borderRadius: '0.5rem',
                  color: textColor,
                }}
                formatter={(value) => [value, 'Shares']}
                labelFormatter={(date) => `Date: ${formatDate(date)}`}
              />
              <Legend wrapperStyle={{ color: textColor }} />
              <Line
                type="monotone"
                dataKey="total_shares"
                stroke="#6366F1"
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
                name="Total Shares"
              />
              <Line
                type="monotone"
                dataKey="unique_sharers"
                stroke="#10B981"
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
                name="Unique Sharers"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Platform Breakdown Pie Chart */}
        <div className={clsx(
          'p-8 rounded-xl border backdrop-blur-sm transition-all duration-300 shadow-sm hover:shadow-md',
          isDarkMode
            ? 'bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700'
            : 'bg-gradient-to-br from-white to-slate-50 border-slate-200'
        )}>
          <h2 className={clsx(
            'text-xl font-bold mb-6',
            isDarkMode ? 'text-white' : 'text-slate-900'
          )}>
            Platform Breakdown
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data.platform_breakdown}
                dataKey="share_count"
                nameKey="platform"
                cx="50%"
                cy="50%"
                outerRadius={100}
                label={({ platform, percentage }) =>
                  `${getPlatformDisplayName(platform)} ${percentage.toFixed(0)}%`
                }
              >
                {data.platform_breakdown.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={getPlatformColor(entry.platform)}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: isDarkMode ? '#1F2937' : '#FFFFFF',
                  border: `1px solid ${borderColor}`,
                  borderRadius: '0.5rem',
                  color: textColor,
                }}
                formatter={(value) => [value, 'Shares']}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Shared Resources */}
      <div className={clsx(
        'p-8 rounded-xl border backdrop-blur-sm transition-all duration-300 shadow-sm hover:shadow-md',
        isDarkMode
          ? 'bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700'
          : 'bg-gradient-to-br from-white to-slate-50 border-slate-200'
      )}>
        <h2 className={clsx(
          'text-xl font-bold mb-6',
          isDarkMode ? 'text-white' : 'text-slate-900'
        )}>
          Top Shared Resources
        </h2>
        <div className="overflow-x-auto rounded-lg border" style={{ borderColor: isDarkMode ? '#4B5563' : '#E2E8F0' }}>
          <table className="w-full text-sm">
            <thead className={isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}>
              <tr>
                <th className={clsx(
                  'text-left py-4 px-6 font-semibold',
                  isDarkMode ? 'text-slate-200' : 'text-slate-700'
                )}>
                  Title
                </th>
                <th className={clsx(
                  'text-left py-4 px-6 font-semibold',
                  isDarkMode ? 'text-slate-200' : 'text-slate-700'
                )}>
                  Type
                </th>
                <th className={clsx(
                  'text-left py-4 px-6 font-semibold',
                  isDarkMode ? 'text-slate-200' : 'text-slate-700'
                )}>
                  Author
                </th>
                <th className={clsx(
                  'text-right py-4 px-6 font-semibold',
                  isDarkMode ? 'text-slate-200' : 'text-slate-700'
                )}>
                  Shares
                </th>
              </tr>
            </thead>
            <tbody>
              {data.top_shared_resources.map((resource, index) => (
                <tr
                  key={`${resource.resource_type}-${resource.resource_id}`}
                  className={clsx(
                    'transition-colors duration-150 hover:',
                    index % 2 === 0
                      ? isDarkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'
                      : isDarkMode ? 'bg-slate-900 hover:bg-slate-800' : 'bg-white hover:bg-slate-50',
                    'border-b',
                    isDarkMode ? 'border-slate-700' : 'border-slate-200'
                  )}
                >
                  <td className={clsx(
                    'py-4 px-6 font-medium',
                    isDarkMode ? 'text-slate-100' : 'text-slate-900'
                  )}>
                    {resource.title}
                  </td>
                  <td className={clsx(
                    'py-4 px-6',
                    isDarkMode ? 'text-slate-300' : 'text-slate-600'
                  )}>
                    <span className={clsx(
                      'px-3 py-1 rounded-full text-xs font-semibold',
                      isDarkMode
                        ? 'bg-slate-700 text-slate-200'
                        : 'bg-blue-100 text-blue-700'
                    )}>
                      {resource.resource_type}
                    </span>
                  </td>
                  <td className={clsx(
                    'py-4 px-6',
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  )}>
                    {resource.author || '—'}
                  </td>
                  <td className={clsx(
                    'py-4 px-6 text-right font-bold',
                    isDarkMode ? 'text-blue-400' : 'text-blue-600'
                  )}>
                    {resource.share_count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Sharers */}
      <div className={clsx(
        'p-8 rounded-xl border backdrop-blur-sm transition-all duration-300 shadow-sm hover:shadow-md',
        isDarkMode
          ? 'bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700'
          : 'bg-gradient-to-br from-white to-slate-50 border-slate-200'
      )}>
        <h2 className={clsx(
          'text-xl font-bold mb-6',
          isDarkMode ? 'text-white' : 'text-slate-900'
        )}>
          Top Active Sharers
        </h2>
        <div className="overflow-x-auto rounded-lg border" style={{ borderColor: isDarkMode ? '#4B5563' : '#E2E8F0' }}>
          <table className="w-full text-sm">
            <thead className={isDarkMode ? 'bg-slate-700' : 'bg-slate-100'}>
              <tr>
                <th className={clsx(
                  'text-left py-4 px-6 font-semibold',
                  isDarkMode ? 'text-slate-200' : 'text-slate-700'
                )}>
                  Name
                </th>
                <th className={clsx(
                  'text-left py-4 px-6 font-semibold',
                  isDarkMode ? 'text-slate-200' : 'text-slate-700'
                )}>
                  Email
                </th>
                <th className={clsx(
                  'text-left py-4 px-6 font-semibold',
                  isDarkMode ? 'text-slate-200' : 'text-slate-700'
                )}>
                  Favorite Platform
                </th>
                <th className={clsx(
                  'text-right py-4 px-6 font-semibold',
                  isDarkMode ? 'text-slate-200' : 'text-slate-700'
                )}>
                  Total Shares
                </th>
              </tr>
            </thead>
            <tbody>
              {data.top_sharers.map((sharer, index) => (
                <tr
                  key={sharer.user_id}
                  className={clsx(
                    'transition-colors duration-150 hover:',
                    index % 2 === 0
                      ? isDarkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-50 hover:bg-slate-100'
                      : isDarkMode ? 'bg-slate-900 hover:bg-slate-800' : 'bg-white hover:bg-slate-50',
                    'border-b',
                    isDarkMode ? 'border-slate-700' : 'border-slate-200'
                  )}
                >
                  <td className={clsx(
                    'py-4 px-6 font-medium',
                    isDarkMode ? 'text-slate-100' : 'text-slate-900'
                  )}>
                    {sharer.user_name}
                  </td>
                  <td className={clsx(
                    'py-4 px-6',
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  )}>
                    {sharer.email}
                  </td>
                  <td className={clsx(
                    'py-4 px-6',
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  )}>
                    {sharer.favorite_platform ? (
                      <span className={clsx(
                        'px-3 py-1 rounded-full text-xs font-semibold',
                        isDarkMode
                          ? 'bg-slate-700 text-slate-200'
                          : 'bg-purple-100 text-purple-700'
                      )}>
                        {getPlatformDisplayName(sharer.favorite_platform)}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className={clsx(
                    'py-4 px-6 text-right font-bold',
                    isDarkMode ? 'text-purple-400' : 'text-purple-600'
                  )}>
                    {sharer.total_shares}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Metadata Footer */}
      <div className={clsx(
        'py-4 px-6 rounded-lg text-xs font-medium',
        isDarkMode
          ? 'bg-slate-800 border border-slate-700 text-slate-400'
          : 'bg-slate-100 border border-slate-300 text-slate-600'
      )}>
        <span>Last updated: {new Date(data.metadata.generated_at).toLocaleString()} (UTC)</span>
        {data.metadata.cached && <span className="ml-3 opacity-75">• Cached data</span>}
      </div>
    </div>
  );
};

/**
 * Metric Card Component
 */
interface MetricCardProps {
  title: string;
  value: string | number;
  icon?: React.ComponentType<{ className?: string }>;
  trend?: {
    direction: 'up' | 'down' | 'stable';
    change_percentage: number;
  };
  isDarkMode: boolean;
  gradient?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  icon: Icon,
  trend,
  isDarkMode,
  gradient = 'from-slate-500 to-slate-600',
}) => {
  const getTrendColor = (direction: string) => {
    switch (direction) {
      case 'up':
        return isDarkMode ? 'text-green-400' : 'text-green-600';
      case 'down':
        return isDarkMode ? 'text-red-400' : 'text-red-600';
      default:
        return isDarkMode ? 'text-slate-400' : 'text-slate-600';
    }
  };

  const getTrendIcon = (direction: string) => {
    switch (direction) {
      case 'up':
        return <TrendingUp className="w-4 h-4" />;
      case 'down':
        return <TrendingDown className="w-4 h-4" />;
      default:
        return null;
    }
  };

  return (
    <div className={clsx(
      'p-6 rounded-xl border backdrop-blur-sm transition-all duration-300 transform hover:scale-105 hover:shadow-lg',
      isDarkMode
        ? 'bg-gradient-to-br from-slate-800 to-slate-900 border-slate-700'
        : 'bg-gradient-to-br from-white to-slate-50 border-slate-200'
    )}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className={clsx(
            'text-xs font-semibold uppercase tracking-widest',
            isDarkMode ? 'text-slate-400' : 'text-slate-600'
          )}>
            {title}
          </p>
          <p className={clsx(
            'text-3xl font-bold mt-3',
            isDarkMode ? 'text-white' : 'text-slate-900'
          )}>
            {typeof value === 'number' && value > 999
              ? `${(value / 1000).toFixed(1)}K`
              : value}
          </p>
          {trend && (
            <div className={clsx(
              'text-xs mt-3 flex items-center gap-1 font-semibold',
              getTrendColor(trend.direction)
            )}>
              {getTrendIcon(trend.direction)}
              <span>
                {trend.direction === 'stable' ? 'Stable' : ''}
                {trend.direction === 'up' && '+'}
                {trend.direction !== 'stable' && `${trend.change_percentage}%`}
              </span>
            </div>
          )}
        </div>
        {Icon && (
          <div className={clsx(
            'p-3 rounded-lg bg-gradient-to-br',
            gradient,
            'ml-4'
          )}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        )}
      </div>
    </div>
  );
};

export default SharingAnalyticsDashboard;
