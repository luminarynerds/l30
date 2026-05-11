/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Library Operations Dashboard - Staff View
 * Real-time circulation metrics, overdue management, and operational alerts.
 * All data fetched live from database, nothing hardcoded.
 */

import React, { useState } from 'react';
import { AlertCircle, RefreshCw, Download, Activity, Settings, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { useDashboardWebSocket } from '@/hooks/useDashboardWebSocket';
import { useCompleteMetrics } from '@/hooks/useDashboardMetrics';
import { useDashboardTiles, TileId } from '@/hooks/useDashboardTiles';
import DashboardMetrics from '@/components/staff/dashboard/DashboardMetrics';
import DashboardSection from '@/components/staff/dashboard/DashboardSection';
import OverdueManagementPanel from '@/components/staff/dashboard/OverdueManagementPanel';
import PopularItemsRanking from '@/components/staff/dashboard/PopularItemsRanking';
import ThemeVelocityChart from '@/components/staff/dashboard/ThemeVelocityChart';
import HoldQueueStatus from '@/components/staff/dashboard/HoldQueueStatus';
import SystemAlertsPanel from '@/components/staff/dashboard/SystemAlertsPanel';
import EmotionalSupportPanel from '@/components/staff/dashboard/EmotionalSupportPanel';
import { t } from '@/i18n'

/**
 * Main dashboard container page.
 * Displays all dashboard components in a responsive grid layout.
 */
const LibraryDashboardPage: React.FC = () => {
  const [_autoRefresh, _setAutoRefresh] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch complete metrics
  const { data: metrics, isLoading, isError, refetch } = useCompleteMetrics();

  // WebSocket for real-time updates
  const { isConnected } = useDashboardWebSocket({
    onMessage: (message) => {
      // Message handlers will auto-invalidate queries
      void message;
    },
  });

  const { isVisible, hideTile, showTile, customizableTiles, hiddenTiles, resetToDefaults } = useDashboardTiles();
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  const toggleSectionCollapse = (id: string) => {
    setCollapsedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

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
          <div className="motion-safe:animate-pulse space-y-8">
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
          <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-6 flex items-start gap-4">
            <AlertCircle className="h-6 w-6 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-serif font-semibold text-status-danger-900 dark:text-status-danger-100">
                Failed to load dashboard
              </h3>
              <p className="text-status-danger-800 dark:text-status-danger-200 mt-1">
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
            <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Library Operations Dashboard
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
              Real-time circulation metrics and operational intelligence
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Customize button */}
            <div className="relative">
              <button
                onClick={() => setCustomizeOpen(!customizeOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-earth-100 hover:bg-earth-200 dark:bg-earth-700 dark:hover:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70 rounded-xl font-medium transition-colors"
                aria-label={t('aria.libraryDashboard.customizeDashboard')}
                aria-expanded={customizeOpen}
              >
                <Settings className="h-4 w-4" />
                <span className="hidden sm:inline">Customize</span>
              </button>

              {customizeOpen && (
                <>
                  {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setCustomizeOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 w-72 bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 z-40 p-4">
                    <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
                      Show/Hide Tiles
                    </h3>
                    <div className="space-y-2">
                      {customizableTiles.map((tile) => {
                        const isHidden = hiddenTiles.includes(tile.id);
                        return (
                          <button
                            key={tile.id}
                            onClick={() => isHidden ? showTile(tile.id as TileId) : hideTile(tile.id as TileId)}
                            className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-earth-50 dark:hover:bg-earth-700 transition-colors"
                          >
                            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              {tile.label}
                            </span>
                            {isHidden ? (
                              <EyeOff className="h-4 w-4 text-earth-600" />
                            ) : (
                              <Eye className="h-4 w-4 text-status-success-600 dark:text-status-success-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {hiddenTiles.length > 0 && (
                      <button
                        onClick={() => { resetToDefaults(); setCustomizeOpen(false); }}
                        className="w-full flex items-center justify-center gap-2 mt-3 pt-3 border-t border-lsc-border dark:border-earth-700 text-sm text-lsc-rose hover:text-lsc-rose/80 font-medium"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset to defaults
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Live indicator */}
            <div className="flex items-center gap-2 px-3 py-2 bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-xl">
              <Activity
                className={`h-4 w-4 ${
                  isConnected
                    ? 'text-status-success-600 dark:text-status-success-400 motion-safe:animate-pulse'
                    : 'text-lsc-dark/70 dark:text-lsc-cream/70'
                }`}
              />
              <span className="text-sm font-medium text-status-success-700 dark:text-status-success-300">
                {isConnected ? 'Live' : 'Offline'}
              </span>
            </div>

            {/* Refresh button */}
            <button
              onClick={handleManualRefresh}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl font-medium transition-colors"
              aria-label={t('aria.analyticsDashboard.refreshDashboard')}
            >
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Export button */}
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2 bg-earth-600 hover:bg-earth-700 dark:bg-earth-700 dark:hover:bg-earth-600 text-white rounded-xl font-medium transition-colors"
              aria-label={t('aria.libraryDashboard.exportDashboardData')}
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>

        {/* Main content grid */}
        <div className="space-y-8" key={refreshKey}>
          {/* KPI Cards — always visible */}
          {metrics && (
            <DashboardMetrics
              metrics={metrics.circulation_snapshot}
              health={metrics.collection_health}
              holds={metrics.holds_queue}
            />
          )}

          {/* Two-column: Overdue + Popular */}
          {(isVisible('overdue_mgmt') || isVisible('popular_items')) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {isVisible('overdue_mgmt') && (
                <DashboardSection
                  id="overdue_mgmt"
                  title="Overdue Management"
                  collapsed={!!collapsedSections['overdue_mgmt']}
                  onToggleCollapse={toggleSectionCollapse}
                  onHide={(id) => hideTile(id as TileId)}
                >
                  <div className="-m-6">
                    <div className="px-6 py-2">
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {metrics?.overdue_count} items currently overdue
                      </p>
                    </div>
                    <OverdueManagementPanel />
                  </div>
                </DashboardSection>
              )}

              {isVisible('popular_items') && (
                <DashboardSection
                  id="popular_items"
                  title="Popular Items (90 days)"
                  collapsed={!!collapsedSections['popular_items']}
                  onToggleCollapse={toggleSectionCollapse}
                  onHide={(id) => hideTile(id as TileId)}
                >
                  <div className="-m-6">
                    <PopularItemsRanking days={90} limit={10} />
                  </div>
                </DashboardSection>
              )}
            </div>
          )}

          {/* Theme Velocity */}
          {isVisible('theme_velocity') && (
            <DashboardSection
              id="theme_velocity"
              title="Theme Circulation Velocity"
              collapsed={!!collapsedSections['theme_velocity']}
              onToggleCollapse={toggleSectionCollapse}
              onHide={(id) => hideTile(id as TileId)}
            >
              <ThemeVelocityChart days={90} />
            </DashboardSection>
          )}

          {/* Two-column: Hold Queue + System Alerts */}
          {(isVisible('hold_queue') || isVisible('system_alerts')) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {isVisible('hold_queue') && (
                <DashboardSection
                  id="hold_queue"
                  title="Hold Queue Status"
                  collapsed={!!collapsedSections['hold_queue']}
                  onToggleCollapse={toggleSectionCollapse}
                  onHide={(id) => hideTile(id as TileId)}
                >
                  <div className="-m-6">
                    <HoldQueueStatus />
                  </div>
                </DashboardSection>
              )}

              {isVisible('system_alerts') && (
                <DashboardSection
                  id="system_alerts"
                  title="System Alerts"
                  collapsed={!!collapsedSections['system_alerts']}
                  onToggleCollapse={toggleSectionCollapse}
                  onHide={(id) => hideTile(id as TileId)}
                >
                  <div className="-m-6">
                    <SystemAlertsPanel />
                  </div>
                </DashboardSection>
              )}
            </div>
          )}

          {/* Staff Wellness */}
          {isVisible('emotional_support') && (
            <DashboardSection
              id="emotional_support"
              title="Staff Wellness"
              collapsed={!!collapsedSections['emotional_support']}
              onToggleCollapse={toggleSectionCollapse}
              onHide={(id) => hideTile(id as TileId)}
              transparent
            >
              <EmotionalSupportPanel />
            </DashboardSection>
          )}

          {/* Footer info */}
          <div className="text-center text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            <p>
              Last updated: {metrics?.timestamp ? new Date(metrics.timestamp).toLocaleString() : 'N/A'}
            </p>
            <p className="mt-1">
              Dashboard refreshes automatically every minute • WebSocket connection{' '}
              <span className={isConnected ? 'text-status-success-600' : 'text-status-danger-600'}>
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
