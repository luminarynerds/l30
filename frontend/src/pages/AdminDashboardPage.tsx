import * as Sentry from "@sentry/browser"
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '@/lib/api-client';
import { StaffLayout } from '../components/staff/StaffLayout';
import {
  ToggleRight,
  Palette,
  Mail,
  Wallet,
  Target,
  Settings,
  Activity,
  Users,
  Database,
  AlertCircle,
  CheckCircle,
  Clock,
  TrendingUp,
  RefreshCw,
  Lightbulb,
  FileText,
  AlertTriangle,
  Server,
  HardDrive,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { StatCard } from '@/components/ui/StatCard';
import { StatGrid } from '@/components/ui/StatGrid';
import { useTranslation } from '@/i18n'

interface ConfigCard {
  id: string;
  title: string;
  icon: React.ReactNode;
  stats: string;
  color: string;
  description: string;
  link?: string;
}

interface AuditLogEntry {
  id: number;
  admin_id?: number;
  admin_email?: string;
  action: string;
  target_user_email?: string;
  old_value?: string;
  new_value?: string;
  reason?: string;
  created_at: string;
  target_user_id?: number;
}

interface SystemHealthStatus {
  name: string;
  status: 'healthy' | 'degraded' | 'error';
  lastChecked: string;
  message?: string;
}

export default function AdminDashboardPage() {
  const { t } = useTranslation()
  const { user } = useAuth();
  const { features, loading: featuresLoading } = useOrganizationFeatures();
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [recentLogs, setRecentLogs] = useState<AuditLogEntry[]>([]);
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);
  const [systemHealth, setSystemHealth] = useState<SystemHealthStatus[]>([]);

  // Fetch recent audit logs
  const fetchRecentLogs = useCallback(async () => {
    try {
      const response = await api.get<{ logs: AuditLogEntry[] }>(
        '/api/v1/audit/admin?page=1&page_size=10&days_back=1'
      );
      if (response && response.logs) {
        setRecentLogs(response.logs);
      }
    } catch (error: unknown) {
      if (import.meta.env.DEV) {
        Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      }
      // Show empty state if API fails
      setRecentLogs([]);
    }
  }, []);

  // Check system health using real health endpoints
  const checkSystemHealth = useCallback(async () => {
    const now = new Date().toISOString();
    const healthChecks: SystemHealthStatus[] = [];

    try {
      const readiness = await api.get('/api/v1/health/ready');
      const checks = readiness.checks || {};

      healthChecks.push({
        name: 'PostgreSQL',
        status: checks.database?.status === 'healthy' ? 'healthy' : 'error',
        lastChecked: now,
        message: checks.database?.status === 'healthy'
          ? `Connected (${checks.database?.response_time_ms ?? '?'} ms)`
          : (checks.database?.error || 'Unavailable'),
      });

      healthChecks.push({
        name: 'Redis',
        status: checks.redis?.status === 'healthy' ? 'healthy' : 'degraded',
        lastChecked: now,
        message: checks.redis?.status === 'healthy'
          ? `Connected (${checks.redis?.response_time_ms ?? '?'} ms)`
          : (checks.redis?.error || 'Unavailable'),
      });

      healthChecks.push({
        name: 'APScheduler',
        status: checks.scheduler?.status === 'healthy' ? 'healthy'
          : checks.scheduler?.status === 'disabled' ? 'degraded' : 'error',
        lastChecked: now,
        message: checks.scheduler?.status === 'healthy'
          ? `Running (${checks.scheduler?.job_count ?? 0} jobs)`
          : (checks.scheduler?.message || checks.scheduler?.error || 'Not running'),
      });

      healthChecks.push({
        name: 'WebSockets',
        status: checks.websockets?.status === 'healthy' ? 'healthy' : 'degraded',
        lastChecked: now,
        message: checks.websockets?.status === 'healthy'
          ? `Patron: ${checks.websockets?.patron?.active_connections ?? 0} conn, RFID: ${checks.websockets?.rfid?.active_connections ?? 0} conn`
          : 'Degraded',
      });

      healthChecks.push({
        name: 'Feature Flag Sync',
        status: features ? 'healthy' : 'degraded',
        lastChecked: now,
        message: features ? 'Synchronized' : 'Unable to load features',
      });
    } catch {
      // Health endpoint itself failed
      healthChecks.push(
        { name: 'API Responsiveness', status: 'error', lastChecked: now, message: 'Health check failed' },
        { name: 'PostgreSQL', status: 'error', lastChecked: now, message: 'Unable to verify' },
        { name: 'Redis', status: 'error', lastChecked: now, message: 'Unable to verify' },
        { name: 'APScheduler', status: 'error', lastChecked: now, message: 'Unable to verify' },
        { name: 'WebSockets', status: 'error', lastChecked: now, message: 'Unable to verify' },
        { name: 'Feature Flag Sync', status: features ? 'healthy' : 'degraded', lastChecked: now, message: features ? 'Synchronized' : 'Unable to load features' },
      );
    }

    setSystemHealth(healthChecks);
  }, [features]);

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      await Promise.all([fetchRecentLogs(), checkSystemHealth()]);
      setLoading(false);
    };

    loadDashboard();

    if (autoRefresh) {
      const interval = setInterval(loadDashboard, 30000); // Refresh every 30 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh, fetchRecentLogs, checkSystemHealth]);

  if (loading || featuresLoading) {
    return (
      <StaffLayout title="Admin Dashboard">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      </StaffLayout>
    );
  }

  // Calculate stats
  const featureFlagsEnabled = features
    ? Object.keys(features)
        .filter((key) => key.endsWith('_enabled'))
        .filter((key) => (features as Record<string, unknown>)[key] === true).length
    : 0;

  const personalizedCount =
    (features?.enabled_themes?.length || 0) +
    (features?.enabled_fonts?.length || 0) +
    (features?.enabled_focus_modes?.length || 0);

  const quickStats = [
    {
      label: 'Total Configurations',
      value: Object.keys(features || {}).length,
      icon: Settings,
      color: 'blue' as const,
    },
    {
      label: 'Recently Modified (24h)',
      value: recentLogs.filter((log) => isWithinLast24Hours(log.created_at)).length,
      icon: Clock,
      color: 'green' as const,
    },
    {
      label: 'Admin Users',
      value: '1+',
      icon: Users,
      color: 'purple' as const,
    },
    {
      label: 'System Status',
      value: 'Healthy',
      icon: Activity,
      color: 'green' as const,
    },
  ];

  const configCards: ConfigCard[] = [
    {
      id: 'features',
      title: 'Feature Flags',
      icon: <ToggleRight className="w-6 h-6" />,
      stats: `${featureFlagsEnabled} of 11 enabled`,
      color: 'from-blue-500 to-blue-600',
      description: t('admin.adminDashboard.enableDisableSystemFeatures'),
      link: '/admin/features',
    },
    {
      id: 'personalization',
      title: 'Personalization',
      icon: <Palette className="w-6 h-6" />,
      stats: `${personalizedCount} items configured`,
      color: 'from-purple-500 to-purple-600',
      description: t('admin.adminDashboard.themesFontsAndFocusModes'),
      link: '/admin/personalization',
    },
    {
      id: 'financial',
      title: 'Financial Config',
      icon: <Wallet className="w-6 h-6" />,
      stats: 'Active',
      color: 'from-green-500 to-green-600',
      description: t('admin.adminDashboard.finePoliciesAndPaymentSettings'),
      link: '/admin/financial-config',
    },
    {
      id: 'email',
      title: 'Email & Notifications',
      icon: <Mail className="w-6 h-6" />,
      stats: features?.email_notifications_enabled ? 'Enabled' : 'Disabled',
      color: 'from-yellow-500 to-yellow-600',
      description: t('admin.adminDashboard.emailAndNotificationSettings'),
      link: '/admin/email-notifications',
    },
    {
      id: 'limits',
      title: 'System Limits',
      icon: <Target className="w-6 h-6" />,
      stats: `${features?.max_holds_per_patron || 0} holds, ${features?.max_checkouts_per_patron || 0} checkouts`,
      color: 'from-red-500 to-red-600',
      description: t('admin.adminDashboard.coppaAgeAndResourceLimits'),
      link: '/admin/system-limits',
    },
    {
      id: 'settings',
      title: 'Site Settings',
      icon: <Settings className="w-6 h-6" />,
      stats: 'Configured',
      color: 'from-indigo-500 to-indigo-600',
      description: 'General site configuration',
      link: '/admin/site-settings',
    },
  ];

  const quickNavItems = [
    { label: 'Feature Flags', icon: <ToggleRight className="w-5 h-5" />, link: '/admin/features', description: 'Manage feature toggles' },
    { label: 'Personalization', icon: <Palette className="w-5 h-5" />, link: '/admin/personalization', description: t('admin.adminDashboard.configureThemesAndFonts') },
    { label: 'Financial Config', icon: <Wallet className="w-5 h-5" />, link: '/admin/financial-config', description: 'Fine policies' },
    { label: 'Email Settings', icon: <Mail className="w-5 h-5" />, link: '/admin/email-notifications', description: 'Notification settings' },
    { label: 'System Limits', icon: <Target className="w-5 h-5" />, link: '/admin/system-limits', description: 'Resource thresholds' },
    { label: 'Site Settings', icon: <Settings className="w-5 h-5" />, link: '/admin/site-settings', description: 'General configuration' },
  ];

  return (
    <StaffLayout title="Admin Dashboard">
      <div className="min-h-screen bg-white dark:bg-earth-900">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-brand-accent/10 to-brand-accent/5 dark:from-earth-800 dark:to-earth-700 border-b border-brand-border dark:border-earth-700 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold text-brand-dark dark:text-brand-cream mb-2">
                  Welcome, {user?.first_name || 'Admin'}
                </h1>
                <p className="text-brand-dark/70 dark:text-brand-cream/70 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Last login: {user?.created_at ? formatDate(new Date()) : 'Just now'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setAutoRefresh(!autoRefresh);
                    toast.success(autoRefresh ? 'Auto-refresh disabled' : 'Auto-refresh enabled');
                  }}
                  className={`p-2 rounded-lg transition-colors ${
                    autoRefresh
                      ? 'bg-brand-accent text-white'
                      : 'bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream'
                  }`}
                  title={autoRefresh ? 'Disable auto-refresh' : 'Enable auto-refresh'}
                >
                  <RefreshCw className={`w-5 h-5 ${autoRefresh ? 'motion-safe:animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* System Status Indicator */}
            <div className="mt-4 flex items-center gap-2">
              <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2">
                <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span className="text-sm font-medium text-green-700 dark:text-green-300">System Status: Operational</span>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Quick Stats Row */}
          <StatGrid columns={4}>
            {quickStats.map((stat) => (
              <StatCard
                key={stat.label}
                title={stat.label}
                value={stat.value}
                icon={stat.icon}
                color={stat.color}
              />
            ))}
          </StatGrid>

          {/* Configuration Overview Cards (3 columns, responsive) */}
          <div>
            <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-4">Configuration Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {configCards.map((card) => (
                <div
                  key={card.id}
                  className="group relative overflow-hidden rounded-lg border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 hover:shadow-lg dark:hover:shadow-earth-700/50 transition-all cursor-pointer"
                  onClick={() => card.link && window.location.href(card.link)} tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() => card.link && window.location.href(card.link))(); } }}
                >
                  {/* Gradient background */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${card.color} opacity-0 group-hover:opacity-5 dark:opacity-10 dark:group-hover:opacity-20 transition-opacity`} />

                  <div className="relative p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className={`bg-gradient-to-br ${card.color} p-2 rounded-lg text-white`}>{card.icon}</div>
                    </div>
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-1">{card.title}</h3>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-2">{card.description}</p>
                    <p className="text-lg font-bold text-brand-accent">{card.stats}</p>
                  </div>

                  {card.link && (
                    <a
                      href={card.link}
                      className="absolute inset-0 opacity-0"
                      onClick={(e) => {
                        e.preventDefault();
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recent Changes Log */}
          <div>
            <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-4">Recent Changes Log</h2>
            <div className="bg-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm" aria-label="Recent changes log">
                  <thead>
                    <tr className="border-b border-brand-border dark:border-earth-700 bg-brand-cream/30 dark:bg-earth-700/30">
                      <th scope="col" className="px-4 py-3 text-left font-semibold text-brand-dark dark:text-brand-cream">Timestamp</th>
                      <th scope="col" className="px-4 py-3 text-left font-semibold text-brand-dark dark:text-brand-cream">Admin</th>
                      <th className="px-4 py-3 text-left font-semibold text-brand-dark dark:text-brand-cream">Configuration Changed</th>
                      <th className="px-4 py-3 text-left font-semibold text-brand-dark dark:text-brand-cream">Change</th>
                      <th className="px-4 py-3 text-center font-semibold text-brand-dark dark:text-brand-cream">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentLogs.length > 0 ? (
                      recentLogs.map((log) => (
                        <React.Fragment key={log.id}>
                          <tr className="border-b border-brand-border dark:border-earth-700 hover:bg-brand-cream/20 dark:hover:bg-earth-700/20 transition-colors">
                            <td className="px-4 py-3 text-brand-dark dark:text-brand-cream">
                              {new Date(log.created_at).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-brand-dark dark:text-brand-cream">{log.admin_email || 'System'}</td>
                            <td className="px-4 py-3 text-brand-dark dark:text-brand-cream">{log.action}</td>
                            <td className="px-4 py-3">
                              <span className="inline-block bg-earth-50 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light px-2 py-1 rounded text-xs">
                                {log.old_value && log.new_value ? `${log.old_value} → ${log.new_value}` : 'Modified'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                onClick={() => setExpandedLogId(expandedLogId === log.id ? null : log.id)}
                                className="text-brand-accent hover:text-brand-accent/70 font-medium"
                              >
                                {expandedLogId === log.id ? 'Hide' : 'Details'}
                              </button>
                            </td>
                          </tr>
                          {expandedLogId === log.id && (
                            <tr className="border-b border-brand-border dark:border-earth-700 bg-brand-cream/10 dark:bg-earth-700/10">
                              <td colSpan={5} className="px-4 py-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <p className="font-semibold text-brand-dark dark:text-brand-cream mb-1">Details</p>
                                    <p className="text-brand-dark/70 dark:text-brand-cream/70">
                                      Action: <span className="font-mono">{log.action}</span>
                                    </p>
                                    {log.target_user_email && (
                                      <p className="text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                                        Target User: <span className="font-mono">{log.target_user_email}</span>
                                      </p>
                                    )}
                                  </div>
                                  {log.reason && (
                                    <div>
                                      <p className="font-semibold text-brand-dark dark:text-brand-cream mb-1">Reason</p>
                                      <p className="text-brand-dark/70 dark:text-brand-cream/70">{log.reason}</p>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-brand-dark/70 dark:text-brand-cream/70">
                          No recent changes
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Quick Navigation Grid */}
          <div>
            <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-4">Quick Navigation</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {quickNavItems.map((item) => (
                <a
                  key={item.label}
                  href={item.link}
                  className="group p-4 bg-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg hover:border-brand-accent dark:hover:border-brand-accent hover:shadow-md dark:hover:shadow-orange-500/10 transition-all"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="text-brand-accent group-hover:scale-110 transition-transform">{item.icon}</div>
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream">{item.label}</h3>
                  </div>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{item.description}</p>
                </a>
              ))}
            </div>
          </div>

          {/* System Health Section */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream">System Health</h2>
              <a
                href="/admin/system-health"
                className="text-sm font-medium text-brand-accent hover:text-brand-accent/70 transition-colors"
              >
                View full dashboard &rarr;
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {systemHealth.map((health) => (
                <div
                  key={health.name}
                  className="p-4 bg-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-brand-dark dark:text-brand-cream">{health.name}</p>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">{health.message}</p>
                      <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-2">
                        Last checked: {new Date(health.lastChecked).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      {health.status === 'healthy' && (
                        <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                      )}
                      {health.status === 'degraded' && (
                        <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
                      )}
                      {health.status === 'error' && <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Helpful Tips Banner */}
          <div className="bg-gradient-to-r from-blue-50 to-blue-50/50 dark:from-blue-900/20 dark:to-blue-900/10 border border-earth-200 dark:border-earth-700 rounded-lg p-6">
            <div className="flex gap-4">
              <Lightbulb className="w-6 h-6 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-earth-900 dark:text-earth-200 mb-2">Quick Tips</h3>
                <ul className="space-y-1 text-sm text-earth-800 dark:text-brand-accent-light/80">
                  <li>- Regularly review audit logs to track configuration changes</li>
                  <li>- Enable feature flags gradually to test new functionality</li>
                  <li>- Configure personalization options to match your library's branding</li>
                  <li>- Monitor system health to ensure optimal performance</li>
                  <li>
                    - Visit{' '}
                    <a href="/help" className="underline hover:no-underline">
                      Admin Documentation
                    </a>{' '}
                    for detailed guides
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Critical Configurations Check */}
          {!features?.email_notifications_enabled && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-yellow-900 dark:text-yellow-100">Unconfigured: Email Notifications</p>
                <p className="text-sm text-yellow-800 dark:text-yellow-200 mt-1">
                  Email notifications are currently disabled. Consider enabling them for better user communication.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </StaffLayout>
  );
}

// Helper functions
function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isWithinLast24Hours(dateString: string): boolean {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const hours = diffMs / (1000 * 60 * 60);
  return hours < 24;
}

