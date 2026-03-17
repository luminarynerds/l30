/**
 * Library Operations Dashboard - Staff View
 * Real-time circulation metrics, overdue management, and operational alerts.
 * All data fetched live from database, nothing hardcoded.
 */

import React, { useState } from 'react';
import { AlertCircle, RefreshCw, Download, Activity } from 'lucide-react';
import { useDashboardWebSocket } from '@/hooks/useDashboardWebSocket';
import { useCompleteMetrics } from '@/hooks/useDashboardMetrics';
import DashboardMetrics from '@/components/staff/dashboard/DashboardMetrics';
import OverdueManagementPanel from '@/components/staff/dashboard/OverdueManagementPanel';
import PopularItemsRanking from '@/components/staff/dashboard/PopularItemsRanking';
import ThemeVelocityChart from '@/components/staff/dashboard/ThemeVelocityChart';
import HoldQueueStatus from '@/components/staff/dashboard/HoldQueueStatus';
import SystemAlertsPanel from '@/components/staff/dashboard/SystemAlertsPanel';
import EmotionalSupportPanel from '@/components/staff/dashboard/EmotionalSupportPanel';

/**
 * Main dashboard container page.
 * Displays all dashboard components in a responsive grid layout.
 */
const LibraryDashboardPage: React.FC = () => {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch complete metrics
  const { data: metrics, isLoading, isError, refetch } = useCompleteMetrics();

  // WebSocket for real-time updates
  const { isConnected } = useDashboardWebSocket({
    onMessage: (message) => {
      // Message handlers will auto-invalidate queries
      console.log('Dashboard update:', message);
    },
  });

  // Manual refresh handler
  const handleManualRefresh = async () => {
    await refetch();
    setRefreshKey((prev) => prev + 1);
  };

  // Export dashboard data
  const handleExport = () => {
    if (!metrics) return;

    const data = {
      timestamp: new Date().toISOString(),
      metrics,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dashboard-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Loading state
  if (isLoading && !metrics) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-earth-50 to-earth-100 dark:from-earth-900 dark:to-earth-800 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-8">
            <div className="h-12 bg-earth-200 dark:bg-earth-700 rounded w-1/3" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="h-40 bg-earth-200 dark:bg-earth-700 rounded" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-earth-50 to-earth-100 dark:from-earth-900 dark:to-earth-800 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 flex items-start gap-4">
            <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900 dark:text-red-100">
                Failed to load dashboard
              </h3>
              <p className="text-red-800 dark:text-red-200 mt-1">
                Please try refreshing the page or contact support.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-earth-50 to-earth-100 dark:from-earth-900 dark:to-earth-800 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
              Library Operations Dashboard
            </h1>
            <p className="text-earth-600 dark:text-earth-300 mt-2">
              Real-time circulation metrics and operational intelligence
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Live indicator */}
            <div className="flex items-center gap-2 px-3 py-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <Activity
                className={`h-4 w-4 ${
                  isConnected
                    ? 'text-green-600 dark:text-green-400 animate-pulse'
                    : 'text-earth-500 dark:text-earth-300'
                }`}
              />
              <span className="text-sm font-medium text-green-700 dark:text-green-300">
                {isConnected ? 'Live' : 'Offline'}
              </span>
            </div>

            {/* Refresh button */}
            <button
              onClick={handleManualRefresh}
              className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium transition-colors"
              aria-label="Refresh dashboard"
            >
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Export button */}
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-earth-600 hover:bg-earth-700 dark:bg-earth-700 dark:hover:bg-earth-600 text-white rounded-lg font-medium transition-colors"
              aria-label="Export dashboard data"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>

        {/* Main content grid */}
        <div className="space-y-8" key={refreshKey}>
          {/* KPI Cards */}
          {metrics && (
            <DashboardMetrics
              metrics={metrics.circulation_snapshot}
              health={metrics.collection_health}
              holds={metrics.holds_queue}
            />
          )}

          {/* Two-column section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Overdue Management */}
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg overflow-hidden">
              <div className="border-b border-earth-200 dark:border-earth-700 px-6 py-4">
                <h2 className="text-xl font-bold text-earth-900 dark:text-white">
                  Overdue Management
                </h2>
                <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                  {metrics?.overdue_count} items currently overdue
                </p>
              </div>
              <OverdueManagementPanel />
            </div>

            {/* Popular Items */}
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg overflow-hidden">
              <div className="border-b border-earth-200 dark:border-earth-700 px-6 py-4">
                <h2 className="text-xl font-bold text-earth-900 dark:text-white">
                  Popular Items (90 days)
                </h2>
                <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                  Top borrowing titles
                </p>
              </div>
              <PopularItemsRanking days={90} limit={10} />
            </div>
          </div>

          {/* Theme Velocity Chart */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg overflow-hidden">
            <div className="border-b border-earth-200 dark:border-earth-700 px-6 py-4">
              <h2 className="text-xl font-bold text-earth-900 dark:text-white">
                Theme Circulation Velocity
              </h2>
              <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                Checkout patterns by subject/theme (90 days)
              </p>
            </div>
            <div className="p-6">
              <ThemeVelocityChart days={90} />
            </div>
          </div>

          {/* Bottom section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Hold Queue */}
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg overflow-hidden">
              <div className="border-b border-earth-200 dark:border-earth-700 px-6 py-4">
                <h2 className="text-xl font-bold text-earth-900 dark:text-white">
                  Hold Queue Status
                </h2>
              </div>
              <HoldQueueStatus />
            </div>

            {/* System Alerts */}
            <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg overflow-hidden">
              <div className="border-b border-earth-200 dark:border-earth-700 px-6 py-4">
                <h2 className="text-xl font-bold text-earth-900 dark:text-white">
                  System Alerts
                </h2>
              </div>
              <SystemAlertsPanel />
            </div>
          </div>

          {/* Staff emotional support */}
          <EmotionalSupportPanel />

          {/* Footer info */}
          <div className="text-center text-sm text-earth-600 dark:text-earth-300">
            <p>
              Last updated: {metrics?.timestamp ? new Date(metrics.timestamp).toLocaleString() : 'N/A'}
            </p>
            <p className="mt-1">
              Dashboard refreshes automatically every minute • WebSocket connection{' '}
              <span className={isConnected ? 'text-green-600' : 'text-red-600'}>
                {isConnected ? 'active' : 'inactive'}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LibraryDashboardPage;
