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
    <div className={clsx(
      'space-y-6 p-6 rounded-lg',
      isDarkMode ? 'bg-earth-900' : 'bg-earth-50'
    )}>
      {/* Header with Title and Filters */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className={clsx(
            'text-3xl font-bold',
            isDarkMode ? 'text-white' : 'text-earth-900'
          )}>
            Social Sharing Analytics
          </h1>
          <p className={clsx(
            'text-sm mt-1',
            isDarkMode ? 'text-earth-400' : 'text-earth-600'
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
                'px-3 py-2 text-xs font-medium rounded transition-colors',
                selectedDays === range.days
                  ? isDarkMode
                    ? 'bg-indigo-600 text-white'
                    : 'bg-indigo-600 text-white'
                  : isDarkMode
                    ? 'bg-earth-700 text-earth-300 hover:bg-earth-600'
                    : 'bg-earth-200 text-earth-700 hover:bg-earth-300'
              )}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Shares */}
        <MetricCard
          title="Total Shares"
          value={data.total_shares}
          icon={Share2}
          trend={data.shares_trend}
          isDarkMode={isDarkMode}
        />

        {/* Unique Sharers */}
        <MetricCard
          title="Unique Sharers"
          value={data.unique_sharers}
          icon={Users}
          isDarkMode={isDarkMode}
        />

        {/* Avg Shares per User */}
        <MetricCard
          title="Avg Shares/User"
          value={data.avg_shares_per_user.toFixed(2)}
          icon={TrendingUp}
          isDarkMode={isDarkMode}
        />

        {/* Top Platform */}
        <div className={clsx(
          'p-4 rounded-lg border',
          isDarkMode
            ? 'bg-earth-800 border-earth-700'
            : 'bg-white border-earth-200'
        )}>
          <p className={clsx(
            'text-xs font-medium uppercase tracking-wide',
            isDarkMode ? 'text-earth-400' : 'text-earth-600'
          )}>
            Top Platform
          </p>
          <p className={clsx(
            'text-2xl font-bold mt-2',
            isDarkMode ? 'text-white' : 'text-earth-900'
          )}>
            {getPlatformDisplayName(data.top_platform)}
          </p>
          <p className={clsx(
            'text-sm mt-1',
            isDarkMode ? 'text-earth-400' : 'text-earth-600'
          )}>
            {data.top_platform_percentage.toFixed(1)}% of total shares
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Share Trends Line Chart */}
        <div className={clsx(
          'lg:col-span-2 p-6 rounded-lg border',
          isDarkMode
            ? 'bg-earth-800 border-earth-700'
            : 'bg-white border-earth-200'
        )}>
          <h2 className={clsx(
            'text-lg font-semibold mb-4',
            isDarkMode ? 'text-white' : 'text-earth-900'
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
          'p-6 rounded-lg border',
          isDarkMode
            ? 'bg-earth-800 border-earth-700'
            : 'bg-white border-earth-200'
        )}>
          <h2 className={clsx(
            'text-lg font-semibold mb-4',
            isDarkMode ? 'text-white' : 'text-earth-900'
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
        'p-6 rounded-lg border',
        isDarkMode
          ? 'bg-earth-800 border-earth-700'
          : 'bg-white border-earth-200'
      )}>
        <h2 className={clsx(
          'text-lg font-semibold mb-4',
          isDarkMode ? 'text-white' : 'text-earth-900'
        )}>
          Top Shared Resources
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={clsx(
                'border-b',
                isDarkMode ? 'border-earth-700' : 'border-earth-200'
              )}>
                <th className={clsx(
                  'text-left py-3 px-4 font-medium',
                  isDarkMode ? 'text-earth-300' : 'text-earth-600'
                )}>
                  Title
                </th>
                <th className={clsx(
                  'text-left py-3 px-4 font-medium',
                  isDarkMode ? 'text-earth-300' : 'text-earth-600'
                )}>
                  Type
                </th>
                <th className={clsx(
                  'text-left py-3 px-4 font-medium',
                  isDarkMode ? 'text-earth-300' : 'text-earth-600'
                )}>
                  Author
                </th>
                <th className={clsx(
                  'text-right py-3 px-4 font-medium',
                  isDarkMode ? 'text-earth-300' : 'text-earth-600'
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
                    index !== data.top_shared_resources.length - 1 && 'border-b',
                    isDarkMode ? 'border-earth-700' : 'border-earth-200'
                  )}
                >
                  <td className={clsx(
                    'py-3 px-4',
                    isDarkMode ? 'text-earth-300' : 'text-earth-900'
                  )}>
                    {resource.title}
                  </td>
                  <td className={clsx(
                    'py-3 px-4',
                    isDarkMode ? 'text-earth-400' : 'text-earth-600'
                  )}>
                    <span className={clsx(
                      'px-2 py-1 rounded text-xs font-medium',
                      isDarkMode
                        ? 'bg-earth-700 text-earth-300'
                        : 'bg-earth-100 text-earth-700'
                    )}>
                      {resource.resource_type}
                    </span>
                  </td>
                  <td className={clsx(
                    'py-3 px-4',
                    isDarkMode ? 'text-earth-400' : 'text-earth-600'
                  )}>
                    {resource.author || '-'}
                  </td>
                  <td className={clsx(
                    'py-3 px-4 text-right font-semibold',
                    isDarkMode ? 'text-indigo-400' : 'text-indigo-600'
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
        'p-6 rounded-lg border',
        isDarkMode
          ? 'bg-earth-800 border-earth-700'
          : 'bg-white border-earth-200'
      )}>
        <h2 className={clsx(
          'text-lg font-semibold mb-4',
          isDarkMode ? 'text-white' : 'text-earth-900'
        )}>
          Top Active Sharers
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={clsx(
                'border-b',
                isDarkMode ? 'border-earth-700' : 'border-earth-200'
              )}>
                <th className={clsx(
                  'text-left py-3 px-4 font-medium',
                  isDarkMode ? 'text-earth-300' : 'text-earth-600'
                )}>
                  Name
                </th>
                <th className={clsx(
                  'text-left py-3 px-4 font-medium',
                  isDarkMode ? 'text-earth-300' : 'text-earth-600'
                )}>
                  Email
                </th>
                <th className={clsx(
                  'text-left py-3 px-4 font-medium',
                  isDarkMode ? 'text-earth-300' : 'text-earth-600'
                )}>
                  Favorite Platform
                </th>
                <th className={clsx(
                  'text-right py-3 px-4 font-medium',
                  isDarkMode ? 'text-earth-300' : 'text-earth-600'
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
                    index !== data.top_sharers.length - 1 && 'border-b',
                    isDarkMode ? 'border-earth-700' : 'border-earth-200'
                  )}
                >
                  <td className={clsx(
                    'py-3 px-4',
                    isDarkMode ? 'text-earth-300' : 'text-earth-900'
                  )}>
                    {sharer.user_name}
                  </td>
                  <td className={clsx(
                    'py-3 px-4',
                    isDarkMode ? 'text-earth-400' : 'text-earth-600'
                  )}>
                    {sharer.email}
                  </td>
                  <td className={clsx(
                    'py-3 px-4',
                    isDarkMode ? 'text-earth-400' : 'text-earth-600'
                  )}>
                    {sharer.favorite_platform
                      ? getPlatformDisplayName(sharer.favorite_platform)
                      : '-'}
                  </td>
                  <td className={clsx(
                    'py-3 px-4 text-right font-semibold',
                    isDarkMode ? 'text-indigo-400' : 'text-indigo-600'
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
        'py-4 px-4 rounded text-xs',
        isDarkMode
          ? 'bg-earth-800 border border-earth-700 text-earth-400'
          : 'bg-earth-100 border border-earth-200 text-earth-600'
      )}>
        <p>
          Data updated: {new Date(data.metadata.generated_at).toLocaleString()} (UTC)
          {data.metadata.cached && ' - Cached'}
        </p>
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
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  icon: Icon,
  trend,
  isDarkMode,
}) => {
  const getTrendColor = (direction: string) => {
    switch (direction) {
      case 'up':
        return isDarkMode ? 'text-green-400' : 'text-green-600';
      case 'down':
        return isDarkMode ? 'text-red-400' : 'text-red-600';
      default:
        return isDarkMode ? 'text-earth-400' : 'text-earth-600';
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
      'p-4 rounded-lg border',
      isDarkMode
        ? 'bg-earth-800 border-earth-700'
        : 'bg-white border-earth-200'
    )}>
      <div className="flex items-start justify-between">
        <div>
          <p className={clsx(
            'text-xs font-medium uppercase tracking-wide',
            isDarkMode ? 'text-earth-400' : 'text-earth-600'
          )}>
            {title}
          </p>
          <p className={clsx(
            'text-2xl font-bold mt-2',
            isDarkMode ? 'text-white' : 'text-earth-900'
          )}>
            {typeof value === 'number' && value > 999
              ? `${(value / 1000).toFixed(1)}K`
              : value}
          </p>
          {trend && (
            <div className={clsx(
              'text-xs mt-2 flex items-center gap-1',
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
          <Icon className={clsx(
            'w-8 h-8',
            isDarkMode ? 'text-earth-700' : 'text-earth-200'
          )} />
        )}
      </div>
    </div>
  );
};

export default SharingAnalyticsDashboard;
