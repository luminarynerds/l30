/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@sentry/browser"
/**
 * Library Stats Overview - Quick situational awareness for staff
 * Displays key metrics without digging: today's activity, holds, trends, etc.
 */

import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Users,
  BookOpen,
  Zap,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  dashboardApi,
  ComparisonStats,
  TrendingItemsResponse,
  BusiestHour,
  ActivePatronsData,
} from '@/services/dashboardApi';
import { useTranslation } from '@/i18n'

const LibraryStatsOverview: React.FC = () => {
  const { t } = useTranslation()
  const [comparison, setComparison] = useState<ComparisonStats | null>(null);
  const [trending, setTrending] = useState<TrendingItemsResponse | null>(null);
  const [busiest, setBusiest] = useState<BusiestHour | null>(null);
  const [activePatrons, setActivePatrons] = useState<ActivePatronsData | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [comparisonData, trendingData, busiestData, patronsData] =
        await Promise.all([
          dashboardApi.getComparisonStats(),
          dashboardApi.getTrendingItems(8),
          dashboardApi.getBusiestHour(),
          dashboardApi.getActivePatrons(),
        ]);

      setComparison(comparisonData);
      setTrending(trendingData);
      setBusiest(busiestData);
      setActivePatrons(patronsData);
      setLastUpdated(new Date());
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('components.staff.libraryStatsOverview.failedToLoadLibraryStats'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formatTrendPercent = (percent: number): React.ReactNode => {
    const isPositive = percent >= 0;
    return (
      <span
        className={`flex items-center gap-1 ${
          isPositive ? 'text-status-success-600 dark:text-status-success-400' : 'text-status-danger-600 dark:text-status-danger-400'
        }`}
      >
        {isPositive ? (
          <TrendingUp className="h-4 w-4" />
        ) : (
          <TrendingDown className="h-4 w-4" />
        )}
        {Math.abs(percent).toFixed(1)}%
      </span>
    );
  };

  const getHourFormat = (hour: number): string => {
    // Convert UTC hour from backend to local time
    const utcDate = new Date();
    utcDate.setUTCHours(hour, 0, 0, 0);
    const localHour = utcDate.getHours();
    const ampm = localHour >= 12 ? 'PM' : 'AM';
    const displayHour = localHour % 12 || 12;
    return `${displayHour}:00 ${ampm}`;
  };

  const formatMinutesUntil = (minutes: number): string => {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    const days = Math.floor(hours / 24);
    const remainHours = hours % 24;
    return remainHours > 0 ? `${days}d ${remainHours}h` : `${days}d`;
  };

  if (isLoading && !comparison) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 motion-safe:animate-spin text-lsc-rose dark:text-lsc-rose-light" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with refresh */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Library Status at a Glance
          </h2>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            Instant situational awareness for the entire team
          </p>
        </div>
        <button
          onClick={fetchData}
          disabled={isLoading}
          className="flex items-center gap-2 px-3 py-2 text-lsc-rose dark:text-lsc-rose-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-lg transition-colors disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${isLoading ? 'motion-safe:animate-spin' : ''}`}
          />
        </button>
      </div>

      {/* Today's Activity Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Checkouts Comparison */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              Today's Checkouts
            </h3>
            <BookOpen className="h-5 w-5 text-lsc-rose dark:text-lsc-rose-light" />
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            {comparison?.checkouts_today || 0}
          </p>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Last week:
              </span>
              <span className="font-medium">{comparison?.checkouts_last_week}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Last year:
              </span>
              <span className="font-medium">{comparison?.checkouts_last_year}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-lsc-border dark:border-earth-700">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                vs last week:
              </span>
              {formatTrendPercent(comparison?.checkout_trend_percent || 0)}
            </div>
          </div>
        </div>

        {/* Returns Comparison */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              Today's Returns
            </h3>
            <BookOpen className="h-5 w-5 text-lsc-rose dark:text-lsc-rose-light" />
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            {comparison?.returns_today || 0}
          </p>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Last week:
              </span>
              <span className="font-medium">{comparison?.returns_last_week}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Last year:
              </span>
              <span className="font-medium">{comparison?.returns_last_year}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-lsc-border dark:border-earth-700">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                vs last week:
              </span>
              {formatTrendPercent(comparison?.return_trend_percent || 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Operational Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Busiest Hour */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              Busiest Hour
            </h3>
            <Zap
              className={`h-5 w-5 ${
                busiest?.is_peak_now
                  ? 'text-status-danger-600 dark:text-status-danger-400'
                  : 'text-status-warning-600 dark:text-status-warning-400'
              }`}
            />
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            {getHourFormat(busiest?.hour || 0)}
          </p>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Activity:
              </span>
              <span className="font-medium">{busiest?.activity_count} events</span>
            </div>
            {busiest?.is_peak_now && (
              <div className="mt-2 p-2 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded text-status-danger-800 dark:text-status-danger-200 text-xs font-medium">
                PEAK ACTIVITY NOW
              </div>
            )}
            {busiest?.upcoming_peak_in_minutes && (
              <div className="mt-2 p-2 bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded text-status-warning-800 dark:text-status-warning-200 text-xs font-medium">
                Peak in {formatMinutesUntil(busiest.upcoming_peak_in_minutes)} (at {getHourFormat(busiest.hour)})
              </div>
            )}
          </div>
        </div>

        {/* Active Patrons */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              Active Patrons
            </h3>
            <Users className="h-5 w-5 text-status-success-600 dark:text-status-success-400" />
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            {activePatrons?.active_today || 0}
          </p>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                This hour:
              </span>
              <span className="font-medium">{activePatrons?.active_this_hour}</span>
            </div>
            {activePatrons?.peak_hour_expected && (
              <div className="flex items-center justify-between">
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  Peak hour:
                </span>
                <span className="font-medium">
                  {getHourFormat(activePatrons.peak_hour_expected)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Trending Now */}
      {trending && trending.items.length > 0 && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-lsc-rose dark:text-lsc-rose-light" />
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              Trending Now (This Week)
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {trending.items.slice(0, 4).map((item) => (
              <div
                key={item.item_id}
                className="p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-lg border border-lsc-rose/20 dark:border-lsc-rose/30"
              >
                <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream line-clamp-2" title={item.title}>
                  {item.title}
                </p>
                {item.author && (
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 line-clamp-1" title={item.author ? `by ${item.author}` : undefined}>
                    by {item.author}
                  </p>
                )}
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                    {item.checkout_count_week} checkouts
                  </span>
                  {item.hold_count > 0 && (
                    <span className="px-2 py-0.5 bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-200 rounded font-medium">
                      {item.hold_count} holds
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Last Updated */}
      {lastUpdated && (
        <div className="text-center text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
          Updated {lastUpdated.toLocaleTimeString()}
        </div>
      )}
    </div>
  );
};

export default LibraryStatsOverview;
