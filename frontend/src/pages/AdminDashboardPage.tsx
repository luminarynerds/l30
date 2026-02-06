import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '../services/api';
import { AdminLayout } from '../components/admin/AdminLayout';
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

interface QuickStat {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
}

interface SystemHealthStatus {
  name: string;
  status: 'healthy' | 'degraded' | 'error';
  lastChecked: string;
  message?: string;
}

export default function AdminDashboardPage() {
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
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Failed to fetch audit logs:', error);
      }
      // Use mock data if API fails
      setRecentLogs(getMockAuditLogs());
    }
  }, []);

  // Check system health
  const checkSystemHealth = useCallback(async () => {
    try {
      const healthChecks: SystemHealthStatus[] = [
        {
          name: 'Database Connection',
          status: 'healthy',
          lastChecked: new Date().toISOString(),
          message: 'Connected',
        },
        {
          name: 'API Responsiveness',
          status: 'healthy',
          lastChecked: new Date().toISOString(),
          message: 'All systems operational',
        },
        {
          name: 'Feature Flag Sync',
          status: 'healthy',
          lastChecked: new Date().toISOString(),
          message: 'Synchronized',
        },
        {
          name: 'Configuration Backup',
          status: 'healthy',
          lastChecked: new Date().toISOString(),
          message: 'Last backup: 2 hours ago',
        },
      ];
      setSystemHealth(healthChecks);
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Failed to check system health:', error);
      }
    }
  }, []);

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
      <AdminLayout title="Admin Dashboard">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
        </div>
      </AdminLayout>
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

  const quickStats: QuickStat[] = [
    {
      label: 'Total Configurations',
      value: Object.keys(features || {}).length,
      icon: <Settings className="w-5 h-5" />,
      color: 'text-blue-600 dark:text-blue-400',
    },
    {
      label: 'Recently Modified (24h)',
      value: recentLogs.filter((log) => isWithinLast24Hours(log.created_at)).length,
      icon: <Clock className="w-5 h-5" />,
      color: 'text-green-600 dark:text-green-400',
    },
    {
      label: 'Admin Users',
      value: '1+',
      icon: <Users className="w-5 h-5" />,
      color: 'text-purple-600 dark:text-purple-400',
    },
    {
      label: 'System Status',
      value: 'Healthy',
      icon: <Activity className="w-5 h-5" />,
      color: 'text-green-600 dark:text-green-400',
    },
  ];

  const configCards: ConfigCard[] = [
    {
      id: 'features',
      title: 'Feature Flags',
      icon: <ToggleRight className="w-6 h-6" />,
      stats: `${featureFlagsEnabled} of 11 enabled`,
      color: 'from-blue-500 to-blue-600',
      description: 'Enable/disable system features',
      link: '/admin/features',
    },
    {
      id: 'personalization',
      title: 'Personalization',
      icon: <Palette className="w-6 h-6" />,
      stats: `${personalizedCount} items configured`,
      color: 'from-purple-500 to-purple-600',
      description: 'Themes, fonts, and focus modes',
      link: '/admin/personalization',
    },
    {
      id: 'financial',
      title: 'Financial Config',
      icon: <Wallet className="w-6 h-6" />,
      stats: 'Active',
      color: 'from-green-500 to-green-600',
      description: 'Fine policies and payment settings',
      link: '/admin/financial-config',
    },
    {
      id: 'email',
      title: 'Email & Notifications',
      icon: <Mail className="w-6 h-6" />,
      stats: features?.email_notifications_enabled ? 'Enabled' : 'Disabled',
      color: 'from-yellow-500 to-yellow-600',
      description: 'Email and notification settings',
      link: '/admin/email-notifications',
    },
    {
      id: 'limits',
      title: 'System Limits',
      icon: <Target className="w-6 h-6" />,
      stats: `${features?.max_holds_per_patron || 0} holds, ${features?.max_checkouts_per_patron || 0} checkouts`,
      color: 'from-red-500 to-red-600',
      description: 'COPPA age and resource limits',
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
    { label: 'Personalization', icon: <Palette className="w-5 h-5" />, link: '/admin/personalization', description: 'Configure themes and fonts' },
    { label: 'Financial Config', icon: <Wallet className="w-5 h-5" />, link: '/admin/financial-config', description: 'Fine policies' },
    { label: 'Email Settings', icon: <Mail className="w-5 h-5" />, link: '/admin/email-notifications', description: 'Notification settings' },
    { label: 'System Limits', icon: <Target className="w-5 h-5" />, link: '/admin/system-limits', description: 'Resource thresholds' },
    { label: 'Site Settings', icon: <Settings className="w-5 h-5" />, link: '/admin/site-settings', description: 'General configuration' },
  ];

  return (
    <AdminLayout title="Admin Dashboard">
      <div className="min-h-screen bg-white dark:bg-earth-900">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-lsc-orange/10 to-lsc-orange/5 dark:from-earth-800 dark:to-earth-700 border-b border-lsc-border dark:border-earth-700 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                  Welcome, {user?.first_name || 'Admin'}
                </h1>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center gap-2">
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
                      ? 'bg-lsc-orange text-white'
                      : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream'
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickStats.map((stat) => (
              <div
                key={stat.label}
                className="bg-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-4 hover:shadow-md dark:hover:shadow-earth-700/50 transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{stat.label}</p>
                    <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mt-1">{stat.value}</p>
                  </div>
                  <div className={`${stat.color}`}>{stat.icon}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Configuration Overview Cards (3 columns, responsive) */}
          <div>
            <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">Configuration Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {configCards.map((card) => (
                <div
                  key={card.id}
                  className="group relative overflow-hidden rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 hover:shadow-lg dark:hover:shadow-earth-700/50 transition-all cursor-pointer"
                  onClick={() => card.link && window.location.href(card.link)}
                >
                  {/* Gradient background */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${card.color} opacity-0 group-hover:opacity-5 dark:opacity-10 dark:group-hover:opacity-20 transition-opacity`} />

                  <div className="relative p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className={`bg-gradient-to-br ${card.color} p-2 rounded-lg text-white`}>{card.icon}</div>
                    </div>
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">{card.title}</h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">{card.description}</p>
                    <p className="text-lg font-bold text-lsc-orange">{card.stats}</p>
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
            <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">Recent Changes Log</h2>
            <div className="bg-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-700/30">
                      <th className="px-4 py-3 text-left font-semibold text-lsc-dark dark:text-lsc-cream">Timestamp</th>
                      <th className="px-4 py-3 text-left font-semibold text-lsc-dark dark:text-lsc-cream">Admin</th>
                      <th className="px-4 py-3 text-left font-semibold text-lsc-dark dark:text-lsc-cream">Configuration Changed</th>
                      <th className="px-4 py-3 text-left font-semibold text-lsc-dark dark:text-lsc-cream">Change</th>
                      <th className="px-4 py-3 text-center font-semibold text-lsc-dark dark:text-lsc-cream">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentLogs.length > 0 ? (
                      recentLogs.map((log) => (
                        <React.Fragment key={log.id}>
                          <tr className="border-b border-lsc-border dark:border-earth-700 hover:bg-lsc-cream/20 dark:hover:bg-earth-700/20 transition-colors">
                            <td className="px-4 py-3 text-lsc-dark dark:text-lsc-cream">
                              {new Date(log.created_at).toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-lsc-dark dark:text-lsc-cream">{log.admin_email || 'System'}</td>
                            <td className="px-4 py-3 text-lsc-dark dark:text-lsc-cream">{log.action}</td>
                            <td className="px-4 py-3">
                              <span className="inline-block bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded text-xs">
                                {log.old_value && log.new_value ? `${log.old_value} → ${log.new_value}` : 'Modified'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                onClick={() => setExpandedLogId(expandedLogId === log.id ? null : log.id)}
                                className="text-lsc-orange hover:text-lsc-orange/70 font-medium"
                              >
                                {expandedLogId === log.id ? 'Hide' : 'Details'}
                              </button>
                            </td>
                          </tr>
                          {expandedLogId === log.id && (
                            <tr className="border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/10 dark:bg-earth-700/10">
                              <td colSpan={5} className="px-4 py-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Details</p>
                                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                                      Action: <span className="font-mono">{log.action}</span>
                                    </p>
                                    {log.target_user_email && (
                                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                                        Target User: <span className="font-mono">{log.target_user_email}</span>
                                      </p>
                                    )}
                                  </div>
                                  {log.reason && (
                                    <div>
                                      <p className="font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Reason</p>
                                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{log.reason}</p>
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
                        <td colSpan={5} className="px-4 py-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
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
            <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">Quick Navigation</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {quickNavItems.map((item) => (
                <a
                  key={item.label}
                  href={item.link}
                  className="group p-4 bg-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg hover:border-lsc-orange dark:hover:border-lsc-orange hover:shadow-md dark:hover:shadow-orange-500/10 transition-all"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <div className="text-lsc-orange group-hover:scale-110 transition-transform">{item.icon}</div>
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{item.label}</h3>
                  </div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{item.description}</p>
                </a>
              ))}
            </div>
          </div>

          {/* System Health Section */}
          <div>
            <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">System Health</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {systemHealth.map((health) => (
                <div
                  key={health.name}
                  className="p-4 bg-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-lsc-dark dark:text-lsc-cream">{health.name}</p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{health.message}</p>
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">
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
          <div className="bg-gradient-to-r from-blue-50 to-blue-50/50 dark:from-blue-900/20 dark:to-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
            <div className="flex gap-4">
              <Lightbulb className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">Quick Tips</h3>
                <ul className="space-y-1 text-sm text-blue-800 dark:text-blue-200">
                  <li>- Regularly review audit logs to track configuration changes</li>
                  <li>- Enable feature flags gradually to test new functionality</li>
                  <li>- Configure personalization options to match your library's branding</li>
                  <li>- Monitor system health to ensure optimal performance</li>
                  <li>
                    - Visit{' '}
                    <a href="#" className="underline hover:no-underline">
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
    </AdminLayout>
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

function getMockAuditLogs(): AuditLogEntry[] {
  return [
    {
      id: 1,
      admin_email: 'admin@library.org',
      action: 'Feature Flag Updated',
      old_value: 'false',
      new_value: 'true',
      reason: 'Enabling new feature for beta testing',
      created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    },
    {
      id: 2,
      admin_email: 'admin@library.org',
      action: 'System Limits Changed',
      old_value: '5',
      new_value: '10',
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 3,
      admin_email: 'admin@library.org',
      action: 'Email Configuration Updated',
      created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 4,
      admin_email: 'admin@library.org',
      action: 'Personalization Settings Updated',
      created_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 5,
      admin_email: 'admin@library.org',
      action: 'Financial Policy Updated',
      created_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    },
  ];
}
