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
    // Check if dark mode is enabled via HTML class
    const htmlElement = document.documentElement;
    const hasDarkClass = htmlElement.classList.contains('dark');
    setIsDarkMode(hasDarkClass);

    // Watch for changes
    const observer = new MutationObserver(() => {
      setIsDarkMode(htmlElement.classList.contains('dark'));
    });

    observer.observe(htmlElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // Fetch dashboard data
  const { data, isLoading, error, refetch } = useQuery<SharingDashboardResponse>({
    queryKey: ['sharing-analytics', selectedDays],
    queryFn: () => getSharingDashboard(selectedDays),
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  const textColor = isDarkMode ? '#FFF4E6' : '#1F2937';
  const gridColor = isDarkMode ? '#523F2F' : '#E5E7EB';
  const cardBg = isDarkMode ? '#1F1915' : '#FFFFFF';
  const borderColor = isDarkMode ? '#523F2F' : '#E5E7EB';

  if (error) {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
        <div className="flex items-start gap-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-sm text-red-900 dark:text-red-200">Error Loading Data</h3>
            <p className="text-sm mt-1 text-red-800 dark:text-red-300">
              {error instanceof Error ? error.message : 'Failed to load sharing analytics'}
            </p>
            <button
              onClick={() => refetch()}
              className="mt-3 px-3 py-2 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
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
    <div className="space-y-6">
      {/* Header with Title and Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Social Sharing Analytics
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
            Track and analyze social media sharing metrics across the library
          </p>
        </div>

        {/* Date Range Selector */}
        <div className="flex items-center gap-2 p-1 bg-lsc-cream dark:bg-earth-800 rounded-xl w-fit">
          {DATE_RANGES.map((range) => (
            <button
              key={range.days}
              onClick={() => setSelectedDays(range.days)}
              className={clsx(
                'px-4 py-2 text-xs font-semibold rounded-lg transition-colors',
                selectedDays === range.days
                  ? 'bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream shadow-sm'
                  : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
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
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <p className="text-xs font-semibold uppercase tracking-widest text-lsc-dark/60 dark:text-lsc-cream/60">
            Top Platform
          </p>
          <p className="text-2xl font-bold mt-2 text-lsc-dark dark:text-lsc-cream">
            {getPlatformDisplayName(data.top_platform)}
          </p>
          <p className="text-sm mt-2 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
            {data.top_platform_percentage.toFixed(1)}% of total shares
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Share Trends Line Chart */}
        <div className="lg:col-span-2 bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
          <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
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
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
          <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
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
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          Top Shared Resources
        </h2>
        <div className="overflow-x-auto rounded-lg border border-lsc-border dark:border-earth-700">
          <table className="w-full text-sm">
            <thead className="bg-lsc-cream dark:bg-earth-700">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-lsc-dark dark:text-lsc-cream">
                  Title
                </th>
                <th className="text-left py-3 px-4 font-semibold text-lsc-dark dark:text-lsc-cream">
                  Type
                </th>
                <th className="text-left py-3 px-4 font-semibold text-lsc-dark dark:text-lsc-cream">
                  Author
                </th>
                <th className="text-right py-3 px-4 font-semibold text-lsc-dark dark:text-lsc-cream">
                  Shares
                </th>
              </tr>
            </thead>
            <tbody>
              {data.top_shared_resources.map((resource, index) => (
                <tr
                  key={`${resource.resource_type}-${resource.resource_id}`}
                  className={clsx(
                    'transition-colors duration-150 border-b border-lsc-border dark:border-earth-700',
                    index % 2 === 0
                      ? 'bg-lsc-white dark:bg-earth-800'
                      : 'bg-lsc-cream/50 dark:bg-earth-700/50'
                  )}
                >
                  <td className="py-3 px-4 font-medium text-lsc-dark dark:text-lsc-cream">
                    {resource.title}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-1 rounded-full text-xs font-semibold bg-lsc-orange/10 text-lsc-orange dark:bg-lsc-orange/20">
                      {resource.resource_type}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-lsc-dark/70 dark:text-lsc-cream/70">
                    {resource.author || '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-lsc-orange dark:text-lsc-orange-light">
                    {resource.share_count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Sharers */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          Top Active Sharers
        </h2>
        <div className="overflow-x-auto rounded-lg border border-lsc-border dark:border-earth-700">
          <table className="w-full text-sm">
            <thead className="bg-lsc-cream dark:bg-earth-700">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-lsc-dark dark:text-lsc-cream">
                  Name
                </th>
                <th className="text-left py-3 px-4 font-semibold text-lsc-dark dark:text-lsc-cream">
                  Email
                </th>
                <th className="text-left py-3 px-4 font-semibold text-lsc-dark dark:text-lsc-cream">
                  Favorite Platform
                </th>
                <th className="text-right py-3 px-4 font-semibold text-lsc-dark dark:text-lsc-cream">
                  Total Shares
                </th>
              </tr>
            </thead>
            <tbody>
              {data.top_sharers.map((sharer, index) => (
                <tr
                  key={sharer.user_id}
                  className={clsx(
                    'transition-colors duration-150 border-b border-lsc-border dark:border-earth-700',
                    index % 2 === 0
                      ? 'bg-lsc-white dark:bg-earth-800'
                      : 'bg-lsc-cream/50 dark:bg-earth-700/50'
                  )}
                >
                  <td className="py-3 px-4 font-medium text-lsc-dark dark:text-lsc-cream">
                    {sharer.user_name}
                  </td>
                  <td className="py-3 px-4 text-lsc-dark/70 dark:text-lsc-cream/70">
                    {sharer.email}
                  </td>
                  <td className="py-3 px-4">
                    {sharer.favorite_platform ? (
                      <span className="px-2 py-1 rounded-full text-xs font-semibold bg-lsc-orange/10 text-lsc-orange dark:bg-lsc-orange/20">
                        {getPlatformDisplayName(sharer.favorite_platform)}
                      </span>
                    ) : (
                      <span className="text-lsc-dark/50 dark:text-lsc-cream/50">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-lsc-orange dark:text-lsc-orange-light">
                    {sharer.total_shares}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Metadata Footer */}
      <div className="bg-lsc-cream/50 dark:bg-earth-700/50 border border-lsc-border dark:border-earth-700 rounded-lg py-3 px-4 text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60">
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
        return isDarkMode ? 'text-lsc-cream/60' : 'text-lsc-dark/60';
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
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-lsc-dark/60 dark:text-lsc-cream/60">
            {title}
          </p>
          <p className="text-2xl font-bold mt-2 text-lsc-dark dark:text-lsc-cream">
            {typeof value === 'number' && value > 999
              ? `${(value / 1000).toFixed(1)}K`
              : value}
          </p>
          {trend && (
            <div className={clsx(
              'text-xs mt-2 flex items-center gap-1 font-semibold',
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
          <div className="p-2 rounded-lg bg-lsc-orange/10 dark:bg-lsc-orange/20 ml-3">
            <Icon className="w-5 h-5 text-lsc-orange" />
          </div>
        )}
      </div>
    </div>
  );
};

export default SharingAnalyticsDashboard;
