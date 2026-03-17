import * as Sentry from "@sentry/browser"
/**
 * Admin Monitoring Dashboard Component
 *
 * Displays real-time alerts for:
 * - Privacy change patterns (bulk changes, rapid toggles)
 * - Moderation queue status and overdue items
 * - System health metrics (database, API performance, errors)
 *
 * Features:
 * - Color-coded severity indicators (red/yellow/green)
 * - Live status updates
 * - Alert acknowledgment and management
 * - Historical trend charts
 * - Threshold configuration
 */

import React, { useEffect, useState } from 'react';
import { API_BASE } from '@/api/types';
import {
  CheckCircle,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Download,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useTranslation } from '@/i18n'

const SEVERITY_COLORS = {
  low: '#ffc107',        // Yellow
  medium: '#ff9800',     // Orange
  high: '#f44336',       // Red
  critical: '#b71c1c',   // Dark Red
};

const SEVERITY_BG_COLORS = {
  low: 'rgba(255, 193, 7, 0.15)',
  medium: 'rgba(255, 152, 0, 0.15)',
  high: 'rgba(244, 67, 54, 0.15)',
  critical: 'rgba(183, 28, 28, 0.15)',
};

const SEVERITY_ICONS: Record<string, React.ReactNode> = {
  low: <AlertTriangle className="w-4 h-4" style={{ color: SEVERITY_COLORS.low }} />,
  medium: <AlertTriangle className="w-4 h-4" style={{ color: SEVERITY_COLORS.medium }} />,
  high: <XCircle className="w-4 h-4" style={{ color: SEVERITY_COLORS.high }} />,
  critical: <XCircle className="w-4 h-4" style={{ color: SEVERITY_COLORS.critical }} />,
};

interface PrivacyAlert {
  id: number;
  user_id: number;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  change_count: number;
  time_window_minutes: number;
  resource_type: string;
  detected_at: string;
  is_acknowledged: boolean;
}

interface ModerationAlert {
  id: number;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  pending_count: number;
  overdue_count: number;
  oldest_item_age_hours: number;
  average_turnaround_hours: number;
  detected_at: string;
  is_acknowledged: boolean;
}

interface SystemHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  status_reason: string;
  share_events_last_hour: number;
  share_events_last_24h: number;
  db_connection_active: number;
  db_connection_idle: number;
  db_slow_queries: number;
  db_query_avg_time_ms: number;
  error_count_last_hour: number;
  error_count_last_24h: number;
  error_rate_percent: number;
  api_response_p50_ms: number;
  api_response_p95_ms: number;
  api_response_p99_ms: number;
  cache_hit_rate_percent: number;
  created_at: string;
}

type TabId = 'privacy' | 'moderation' | 'health';

export const MonitoringDashboard: React.FC = () => {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabId>('privacy');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Privacy alerts
  const [privacyAlerts, setPrivacyAlerts] = useState<PrivacyAlert[]>([]);
  const [privacySummary, setPrivacySummary] = useState({
    total: 0,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  });

  // Moderation alerts
  const [moderationStatus, setModerationStatus] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    total_processed: 0,
    average_turnaround_hours: 0,
    oldest_pending_hours: 0,
    alerts: [] as ModerationAlert[],
  });

  // System health
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [healthTrend, setHealthTrend] = useState<SystemHealth[]>([]);

  // Dialog states
  const [selectedAlert, setSelectedAlert] = useState<PrivacyAlert | null>(null);
  const [acknowledgeDialog, setAcknowledgeDialog] = useState(false);
  const [acknowledgeNotes, setAcknowledgeNotes] = useState('');

  // Status colors
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return '#4caf50';
      case 'degraded':
        return '#ff9800';
      case 'unhealthy':
        return '#f44336';
      default:
        return '#9e9e9e';
    }
  };

  const fetchData = async () => {
    try {
      setRefreshing(true);

      // Fetch privacy alerts
      const privacyRes = await fetch(`${API_BASE}/admin/monitoring/privacy-alerts`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (privacyRes.ok) {
        const data = await privacyRes.json();
        setPrivacyAlerts(data.alerts);
        setPrivacySummary({
          total: data.total_alerts,
          critical: data.critical_alerts,
          high: data.high_alerts,
          medium: data.medium_alerts,
          low: data.low_alerts,
        });
      }

      // Fetch moderation status
      const modRes = await fetch(`${API_BASE}/admin/monitoring/moderation-queue-status`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (modRes.ok) {
        const data = await modRes.json();
        setModerationStatus(data);
      }

      // Fetch system health
      const healthRes = await fetch(`${API_BASE}/admin/monitoring/system-health`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
      });
      if (healthRes.ok) {
        const data = await healthRes.json();
        setSystemHealth(data.current);
        setHealthTrend(data.trend_24h || []);
      }

      setLoading(false);
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      setLoading(false);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const handleAcknowledge = async () => {
    if (!selectedAlert) return;

    try {
      const res = await fetch(
        `${API_BASE}/admin/monitoring/privacy-alerts/${selectedAlert.id}/acknowledge`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ notes: acknowledgeNotes }),
        }
      );

      if (res.ok) {
        setAcknowledgeDialog(false);
        setAcknowledgeNotes('');
        fetchData();
      }
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    }
  };

  const AlertSeverityBadge = ({ severity }: { severity: string }) => (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold"
      style={{
        backgroundColor: SEVERITY_BG_COLORS[severity as keyof typeof SEVERITY_BG_COLORS],
        color: SEVERITY_COLORS[severity as keyof typeof SEVERITY_COLORS],
      }}
    >
      {SEVERITY_ICONS[severity]}
      {severity.toUpperCase()}
    </span>
  );

  const tabs: { id: TabId; label: string }[] = [
    { id: 'privacy', label: 'Privacy Alerts' },
    { id: 'moderation', label: 'Moderation Queue' },
    { id: 'health', label: 'System Health' },
  ];

  const PrivacyAlertsTab = () => (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm">
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">Total Alerts</p>
          <p className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">{privacySummary.total}</p>
        </div>
        <div className="rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm" style={{ backgroundColor: SEVERITY_BG_COLORS.critical }}>
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">Critical</p>
          <p className="text-2xl font-semibold" style={{ color: SEVERITY_COLORS.critical }}>{privacySummary.critical}</p>
        </div>
        <div className="rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm" style={{ backgroundColor: SEVERITY_BG_COLORS.high }}>
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">High</p>
          <p className="text-2xl font-semibold" style={{ color: SEVERITY_COLORS.high }}>{privacySummary.high}</p>
        </div>
        <div className="rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm" style={{ backgroundColor: SEVERITY_BG_COLORS.medium }}>
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">Medium</p>
          <p className="text-2xl font-semibold" style={{ color: SEVERITY_COLORS.medium }}>{privacySummary.medium}</p>
        </div>
      </div>

      {/* Alerts Table */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 shadow-soft-sm">
        <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700">
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Recent Privacy Alerts</h3>
        </div>
        <div className="p-4">
          {privacyAlerts.length === 0 ? (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 border border-green-200 dark:border-green-800">
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
              <span>{t('components.admin.monitoringDashboard.noPrivacyAlertsDetected')}</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-brand-border dark:border-earth-700">
                    <th className="px-3 py-2 font-semibold text-earth-600 dark:text-earth-400">Severity</th>
                    <th className="px-3 py-2 font-semibold text-earth-600 dark:text-earth-400">User ID</th>
                    <th className="px-3 py-2 font-semibold text-earth-600 dark:text-earth-400">Type</th>
                    <th className="px-3 py-2 font-semibold text-earth-600 dark:text-earth-400">Changes</th>
                    <th className="px-3 py-2 font-semibold text-earth-600 dark:text-earth-400">Resource Type</th>
                    <th className="px-3 py-2 font-semibold text-earth-600 dark:text-earth-400">Detected</th>
                    <th className="px-3 py-2 font-semibold text-earth-600 dark:text-earth-400">Status</th>
                    <th className="px-3 py-2 font-semibold text-earth-600 dark:text-earth-400">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {privacyAlerts.map((alert) => (
                    <tr key={alert.id} className="border-b border-brand-border dark:border-earth-700 last:border-b-0">
                      <td className="px-3 py-2">
                        <AlertSeverityBadge severity={alert.severity} />
                      </td>
                      <td className="px-3 py-2 text-brand-dark dark:text-brand-cream">{alert.user_id}</td>
                      <td className="px-3 py-2 text-brand-dark dark:text-brand-cream">{alert.alert_type}</td>
                      <td className="px-3 py-2 text-brand-dark dark:text-brand-cream">{alert.change_count}</td>
                      <td className="px-3 py-2 text-brand-dark dark:text-brand-cream">{alert.resource_type}</td>
                      <td className="px-3 py-2 text-brand-dark dark:text-brand-cream">
                        {new Date(alert.detected_at).toLocaleString()}
                      </td>
                      <td className="px-3 py-2">
                        {alert.is_acknowledged ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400">
                            Acknowledged
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <button
                          className="px-3 py-1 text-xs font-medium rounded border border-brand-accent text-brand-accent hover:bg-brand-accent hover:text-white dark:border-brand-accent-light dark:text-brand-accent-light dark:hover:bg-brand-accent-light dark:hover:text-earth-900 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-brand-accent"
                          onClick={() => {
                            setSelectedAlert(alert);
                            setAcknowledgeDialog(true);
                          }}
                          disabled={alert.is_acknowledged}
                        >
                          Acknowledge
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const ModerationTab = () => (
    <div className="space-y-4">
      {/* Queue Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm bg-amber-400/10">
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">Pending Reviews</p>
          <p className="text-2xl font-semibold text-amber-400">{moderationStatus.pending}</p>
        </div>
        <div className="rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm bg-sage-400/10">
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">Approved</p>
          <p className="text-2xl font-semibold text-sage-400">{moderationStatus.approved}</p>
        </div>
        <div className="rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm bg-forest-500/10">
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">Rejected</p>
          <p className="text-2xl font-semibold text-forest-500">{moderationStatus.rejected}</p>
        </div>
        <div className="rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm bg-forest-600/10">
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">Avg Turnaround (hrs)</p>
          <p className="text-2xl font-semibold text-forest-600">{moderationStatus.average_turnaround_hours.toFixed(1)}</p>
        </div>
      </div>

      {/* Oldest Pending Warning */}
      {moderationStatus.oldest_pending_hours > 24 && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800">
          <XCircle className="w-5 h-5 flex-shrink-0" />
          <span>
            Oldest pending review is {moderationStatus.oldest_pending_hours} hours old.
            Immediate attention required!
          </span>
        </div>
      )}

      {/* Queue Distribution Chart */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 shadow-soft-sm">
        <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700">
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Queue Distribution</h3>
        </div>
        <div className="p-4">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={[
                {
                  name: 'Items',
                  pending: moderationStatus.pending,
                  approved: moderationStatus.approved,
                  rejected: moderationStatus.rejected,
                },
              ]}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="pending" fill="#ff9800" />
              <Bar dataKey="approved" fill="#4caf50" />
              <Bar dataKey="rejected" fill="#f44336" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Active Alerts */}
      {moderationStatus.alerts.length > 0 && (
        <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 shadow-soft-sm">
          <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700">
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Active Moderation Alerts</h3>
          </div>
          <div className="p-4 space-y-2">
            {moderationStatus.alerts.map((alert) => (
              <div
                key={alert.id}
                className="p-3 rounded-lg border border-brand-border dark:border-earth-700"
                style={{ backgroundColor: SEVERITY_BG_COLORS[alert.severity] }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <AlertSeverityBadge severity={alert.severity} />
                      <span className="text-sm font-semibold text-brand-dark dark:text-brand-cream">{alert.alert_type}</span>
                    </div>
                    <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">
                      {alert.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const SystemHealthTab = () => (
    <div className="space-y-4">
      {/* Health Status Card */}
      {systemHealth && (
        <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 shadow-soft-sm p-4">
          <div className="flex items-center gap-4">
            <div
              className="w-[60px] h-[60px] rounded-full flex items-center justify-center text-white flex-shrink-0"
              style={{ backgroundColor: getStatusColor(systemHealth.status) }}
            >
              {systemHealth.status === 'healthy' && <CheckCircle className="w-7 h-7" />}
              {systemHealth.status === 'degraded' && <AlertTriangle className="w-7 h-7" />}
              {systemHealth.status === 'unhealthy' && <XCircle className="w-7 h-7" />}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
                System Status: {systemHealth.status.toUpperCase()}
              </h3>
              <p className="text-sm text-earth-600 dark:text-earth-400">
                {systemHealth.status_reason}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm">
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">Share Events (1hr)</p>
          <p className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">
            {systemHealth?.share_events_last_hour || 0}
          </p>
        </div>
        <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm">
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">Share Events (24hr)</p>
          <p className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">
            {systemHealth?.share_events_last_24h || 0}
          </p>
        </div>
        <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm">
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">DB Connections</p>
          <p className="text-sm text-brand-dark dark:text-brand-cream">
            Active: {systemHealth?.db_connection_active || 0}
          </p>
          <p className="text-sm text-brand-dark dark:text-brand-cream">
            Idle: {systemHealth?.db_connection_idle || 0}
          </p>
        </div>
        <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 p-4 shadow-soft-sm">
          <p className="text-sm text-earth-600 dark:text-earth-400 mb-1">Error Rate</p>
          <p className="text-2xl font-semibold text-red-400">
            {systemHealth?.error_rate_percent.toFixed(2)}%
          </p>
        </div>
      </div>

      {/* Performance Metrics Chart */}
      {systemHealth && (
        <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 shadow-soft-sm">
          <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700">
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">{t('components.admin.monitoringDashboard.apiResponseTimePercentiles')}</h3>
          </div>
          <div className="p-4">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={[
                  {
                    name: 'Response Time',
                    p50: systemHealth.api_response_p50_ms,
                    p95: systemHealth.api_response_p95_ms,
                    p99: systemHealth.api_response_p99_ms,
                  },
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis label={{ value: 'ms', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="p50" fill="#4caf50" />
                <Bar dataKey="p95" fill="#ff9800" />
                <Bar dataKey="p99" fill="#f44336" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Trend Chart */}
      {healthTrend.length > 0 && (
        <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 shadow-soft-sm">
          <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700">
            <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">24-Hour Health Trend</h3>
          </div>
          <div className="p-4">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={healthTrend.slice(-24)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="created_at" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="error_count_last_hour"
                  stroke="#f44336"
                  name="Errors/hr"
                />
                <Line
                  type="monotone"
                  dataKey="share_events_last_hour"
                  stroke="#4caf50"
                  name="Share Events/hr"
                />
                <Line
                  type="monotone"
                  dataKey="cache_hit_rate_percent"
                  stroke="#2196f3"
                  name="Cache Hit %"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto py-8 flex justify-center">
        <div className="w-8 h-8 border-4 border-brand-border dark:border-earth-600 border-t-brand-accent dark:border-t-brand-accent-light rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-brand-dark dark:text-brand-cream">Monitoring Dashboard</h1>
        <div className="flex items-center gap-2">
          <button
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-brand-border dark:border-earth-600 text-brand-dark dark:text-brand-cream bg-brand-white dark:bg-earth-800 hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={fetchData}
            disabled={refreshing}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <button className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-brand-border dark:border-earth-600 text-brand-dark dark:text-brand-cream bg-brand-white dark:bg-earth-800 hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors">
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 shadow-soft-sm">
        {/* Tab Buttons */}
        <div className="flex border-b border-brand-border dark:border-earth-700">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`px-5 py-3 text-sm font-medium transition-colors relative ${
                activeTab === tab.id
                  ? 'text-brand-accent dark:text-brand-accent-light'
                  : 'text-earth-600 dark:text-earth-400 hover:text-brand-dark dark:hover:text-brand-cream hover:bg-earth-50 dark:hover:bg-earth-700/50'
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-accent dark:bg-brand-accent-light" />
              )}
            </button>
          ))}
        </div>

        {/* Tab Panels */}
        <div className="p-4">
          {activeTab === 'privacy' && <PrivacyAlertsTab />}
          {activeTab === 'moderation' && <ModerationTab />}
          {activeTab === 'health' && <SystemHealthTab />}
        </div>
      </div>

      {/* Acknowledge Dialog */}
      {acknowledgeDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 dark:bg-black/70"
            onClick={() => setAcknowledgeDialog(false)}
          />
          {/* Dialog */}
          <div className="relative z-10 bg-brand-white dark:bg-earth-800 rounded-lg shadow-soft-xl border border-brand-border dark:border-earth-700 w-full max-w-md mx-4">
            <div className="px-6 py-4 border-b border-brand-border dark:border-earth-700">
              <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Acknowledge Alert</h2>
            </div>
            <div className="px-6 py-4">
              <label htmlFor="acknowledge-notes" className="block text-sm font-medium text-earth-600 dark:text-earth-400 mb-2">
                Notes
              </label>
              <textarea
                id="acknowledge-notes"
                autoFocus
                className="w-full px-3 py-2 text-sm border border-brand-border dark:border-earth-600 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent dark:focus:ring-brand-accent-light focus:border-transparent transition-all resize-none"
                rows={4}
                value={acknowledgeNotes}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setAcknowledgeNotes(e.target.value)}
                placeholder={t('components.admin.monitoringDashboard.addNotesAboutThisAcknowledgment')}
              />
            </div>
            <div className="px-6 py-4 border-t border-brand-border dark:border-earth-700 flex justify-end gap-2">
              <button
                className="px-4 py-2 text-sm font-medium rounded-lg text-earth-600 dark:text-earth-400 hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors"
                onClick={() => setAcknowledgeDialog(false)}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 text-sm font-medium rounded-lg bg-brand-accent text-white hover:bg-brand-accent/90 dark:bg-brand-accent-light dark:text-earth-900 dark:hover:bg-brand-accent-light/90 transition-colors"
                onClick={handleAcknowledge}
              >
                Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MonitoringDashboard;