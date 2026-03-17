import React, { useState, useEffect, useCallback } from 'react';
import { StaffLayout } from '../components/staff/StaffLayout';
import api from '@/lib/api-client';
import { API_BASE } from '@/api/types';
import {
  Activity,
  Database,
  Server,
  Wifi,
  Clock,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  XCircle,
  Zap,
  HardDrive,
  Radio,
} from 'lucide-react';
import { useTranslation } from '@/i18n'

/* ---------- Types ---------- */

interface DependencyCheck {
  status: string;
  response_time_ms?: number;
  error?: string;
  [key: string]: unknown;
}

interface SchedulerJob {
  id: string;
  name: string;
  next_run_time: string | null;
}

interface SchedulerCheck extends DependencyCheck {
  running?: boolean;
  job_count?: number;
  next_run_time?: string | null;
  jobs?: SchedulerJob[];
}

interface WebSocketEndpoint {
  active_connections?: number;
  unique_users?: number;
  total_messages_sent?: number;
  total_sessions?: number;
  disconnected_sessions?: number;
  total_queued_messages?: number;
  running?: boolean;
  channel_subscriptions?: Record<string, number>;
  status?: string;
  error?: string;
}

interface WebSocketsCheck extends DependencyCheck {
  patron?: WebSocketEndpoint;
  rfid?: WebSocketEndpoint;
}

interface DashboardResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  uptime_seconds: number;
  checks: {
    database: DependencyCheck;
    redis: DependencyCheck;
    scheduler: SchedulerCheck;
    websockets: WebSocketsCheck;
    cache?: DependencyCheck;
  };
}

/* ---------- Helpers ---------- */

function statusIcon(s: string) {
  const { t } = useTranslation()
  switch (s) {
    case 'healthy':
      return <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />;
    case 'degraded':
    case 'disabled':
      return <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />;
    case 'unhealthy':
    case 'error':
      return <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />;
    default:
      return <AlertCircle className="w-5 h-5 text-earth-500 dark:text-earth-300" />;
  }
}

function statusBadge(s: string) {
  const colors: Record<string, string> = {
    healthy: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    degraded: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
    disabled: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-earth-300',
    unhealthy: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
    error: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${colors[s] || colors.disabled}`}>
      {statusIcon(s)}
      {s.charAt(0).toUpperCase() + s.slice(1)}
    </span>
  );
}

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  parts.push(`${m}m`);
  return parts.join(' ');
}

function latencyColor(ms: number | undefined): string {
  if (ms === undefined) return 'text-earth-500 dark:text-earth-300';
  if (ms < 50) return 'text-green-600 dark:text-green-400';
  if (ms < 200) return 'text-yellow-600 dark:text-yellow-400';
  return 'text-red-600 dark:text-red-400';
}

/* ---------- Sub-components ---------- */

function MetricRow({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{label}</span>
      <div className="text-right">
        <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">{value}</span>
        {sub && <span className="block text-xs text-brand-dark/50 dark:text-brand-cream/70">{sub}</span>}
      </div>
    </div>
  );
}

function DependencyCard({
  title,
  icon: Icon,
  check,
  children,
}: {
  title: string;
  icon: React.ElementType;
  check: DependencyCheck;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 text-brand-accent" />
          <h3 className="font-semibold text-brand-dark dark:text-brand-cream">{title}</h3>
        </div>
        {statusBadge(check.status)}
      </div>
      {check.response_time_ms !== undefined && (
        <MetricRow
          label="Response time"
          value={<span className={latencyColor(check.response_time_ms)}>{check.response_time_ms} ms</span>}
        />
      )}
      {check.error && (
        <div className="mt-2 p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-xs text-red-700 dark:text-red-300 break-all">
          {check.error}
        </div>
      )}
      {children}
    </div>
  );
}

/* ---------- Main Page ---------- */

export default function AdminSystemHealthPage() {
  const { t } = useTranslation()
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    try {
      const resp = await api.get<DashboardResponse>(`${API_BASE}/health/dashboard`);
      setData(resp);
      setError(null);
      setLastRefreshed(new Date());
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load health data';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    if (autoRefresh) {
      const interval = setInterval(refresh, 15000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh, refresh]);

  const overallColor: Record<string, string> = {
    healthy: 'from-green-500 to-emerald-600',
    degraded: 'from-yellow-500 to-amber-600',
    unhealthy: 'from-red-500 to-rose-600',
  };

  return (
    <StaffLayout title="System Health">
      <div className="min-h-screen bg-white dark:bg-earth-900">
        {/* Header */}
        <div className={`bg-gradient-to-r ${data ? (overallColor[data.status] || overallColor.degraded) : 'from-gray-500 to-gray-600'} text-white`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3">
                  <Activity className="w-7 h-7" />
                  Dependency Health Dashboard
                </h1>
                {data && (
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-white/80">
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      Uptime: {formatUptime(data.uptime_seconds)}
                    </span>
                    <span>v{data.version}</span>
                    <span className="capitalize">{data.environment}</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={refresh}
                  disabled={loading}
                  className="p-2 rounded-lg bg-white dark:bg-earth-800/20 hover:bg-white/30 transition-colors disabled:opacity-50"
                  title="Refresh now"
                >
                  <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
                </button>
                <button
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${autoRefresh ? 'bg-white dark:bg-earth-800/30' : 'bg-white/10 hover:bg-white/20'}`}
                  title={autoRefresh ? 'Disable auto-refresh (15s)' : 'Enable auto-refresh (15s)'}
                >
                  {autoRefresh ? 'Auto: ON' : 'Auto: OFF'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-900 dark:text-red-100">{t('admin.adminSystemHealth.failedToLoadHealthData')}</p>
                <p className="text-sm text-red-800 dark:text-red-200 mt-1">{error}</p>
              </div>
            </div>
          )}

          {data && (
            <>
              {/* Overall Status Banner */}
              <div className="flex items-center gap-3 text-sm text-brand-dark/60 dark:text-brand-cream/70">
                {statusIcon(data.status)}
                <span>
                  Overall: <strong className="text-brand-dark dark:text-brand-cream">{data.status}</strong>
                </span>
                {lastRefreshed && (
                  <span className="ml-auto">
                    Last refreshed: {lastRefreshed.toLocaleTimeString()}
                  </span>
                )}
              </div>

              {/* Dependency Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* PostgreSQL */}
                <DependencyCard title="PostgreSQL" icon={Database} check={data.checks.database}>
                  {data.checks.database.version && (
                    <MetricRow label="Version" value={String(data.checks.database.version)} />
                  )}
                  {data.checks.database.pool_size !== undefined && (
                    <>
                      <MetricRow label="Pool size" value={String(data.checks.database.pool_size)} />
                      <MetricRow
                        label="Checked out"
                        value={String(data.checks.database.checked_out)}
                        sub={`of ${Number(data.checks.database.pool_size) + Number(data.checks.database.overflow || 0)} max`}
                      />
                      <MetricRow label="Checked in" value={String(data.checks.database.checked_in)} />
                    </>
                  )}
                  {data.checks.database.active_connections !== undefined && (
                    <MetricRow label="Active connections (server)" value={String(data.checks.database.active_connections)} />
                  )}
                </DependencyCard>

                {/* Redis */}
                <DependencyCard title="Redis" icon={Zap} check={data.checks.redis}>
                  {data.checks.redis.version && (
                    <MetricRow label="Version" value={String(data.checks.redis.version)} />
                  )}
                  {data.checks.redis.connected_clients !== undefined && (
                    <MetricRow label="Connected clients" value={String(data.checks.redis.connected_clients)} />
                  )}
                  {data.checks.redis.used_memory_human && (
                    <MetricRow label="Memory usage" value={String(data.checks.redis.used_memory_human)} />
                  )}
                  {data.checks.redis.uptime_days !== undefined && (
                    <MetricRow label="Uptime" value={`${data.checks.redis.uptime_days} days`} />
                  )}
                </DependencyCard>

                {/* APScheduler */}
                <DependencyCard title="APScheduler" icon={Clock} check={data.checks.scheduler}>
                  {(data.checks.scheduler as SchedulerCheck).running !== undefined && (
                    <MetricRow
                      label="Running"
                      value={(data.checks.scheduler as SchedulerCheck).running ? 'Yes' : 'No'}
                    />
                  )}
                  {(data.checks.scheduler as SchedulerCheck).job_count !== undefined && (
                    <MetricRow label="Registered jobs" value={String((data.checks.scheduler as SchedulerCheck).job_count)} />
                  )}
                  {(data.checks.scheduler as SchedulerCheck).next_run_time && (
                    <MetricRow
                      label="Next run"
                      value={new Date((data.checks.scheduler as SchedulerCheck).next_run_time!).toLocaleString()}
                    />
                  )}
                </DependencyCard>

                {/* WebSockets */}
                <DependencyCard title="WebSocket Managers" icon={Radio} check={data.checks.websockets}>
                  {(data.checks.websockets as WebSocketsCheck).patron && (
                    <div className="mt-2">
                      <p className="text-xs font-semibold text-brand-dark/50 dark:text-brand-cream/70 uppercase tracking-wider mb-1">Patron WS</p>
                      <MetricRow
                        label="Active connections"
                        value={String((data.checks.websockets as WebSocketsCheck).patron!.active_connections ?? 0)}
                      />
                      <MetricRow
                        label="Unique users"
                        value={String((data.checks.websockets as WebSocketsCheck).patron!.unique_users ?? 0)}
                      />
                      <MetricRow
                        label="Messages sent"
                        value={String((data.checks.websockets as WebSocketsCheck).patron!.total_messages_sent ?? 0)}
                      />
                    </div>
                  )}
                  {(data.checks.websockets as WebSocketsCheck).rfid && (
                    <div className="mt-3">
                      <p className="text-xs font-semibold text-brand-dark/50 dark:text-brand-cream/70 uppercase tracking-wider mb-1">RFID WS</p>
                      <MetricRow
                        label="Active connections"
                        value={String((data.checks.websockets as WebSocketsCheck).rfid!.active_connections ?? 0)}
                      />
                      <MetricRow
                        label="Sessions"
                        value={String((data.checks.websockets as WebSocketsCheck).rfid!.total_sessions ?? 0)}
                      />
                      <MetricRow
                        label="Queued messages"
                        value={String((data.checks.websockets as WebSocketsCheck).rfid!.total_queued_messages ?? 0)}
                      />
                    </div>
                  )}
                </DependencyCard>
              </div>

              {/* Cache Section */}
              {data.checks.cache && (
                <div>
                  <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                    <HardDrive className="w-5 h-5 text-brand-accent" />
                    Cache Status
                  </h2>
                  <div className="bg-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl p-5 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                      {statusBadge(data.checks.cache.status)}
                    </div>
                    {data.checks.cache.error && (
                      <div className="p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded text-xs text-red-700 dark:text-red-300">
                        {data.checks.cache.error}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Scheduler Jobs Table */}
              {(data.checks.scheduler as SchedulerCheck).jobs && (data.checks.scheduler as SchedulerCheck).jobs!.length > 0 && (
                <div>
                  <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-brand-accent" />
                    Scheduled Jobs ({(data.checks.scheduler as SchedulerCheck).jobs!.length})
                  </h2>
                  <div className="bg-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm" aria-label="Scheduled jobs">
                        <thead>
                          <tr className="border-b border-brand-border dark:border-earth-700 bg-brand-cream/30 dark:bg-earth-700/30">
                            <th scope="col" className="px-4 py-3 text-left font-semibold text-brand-dark dark:text-brand-cream">Job ID</th>
                            <th scope="col" className="px-4 py-3 text-left font-semibold text-brand-dark dark:text-brand-cream">Name</th>
                            <th scope="col" className="px-4 py-3 text-left font-semibold text-brand-dark dark:text-brand-cream">Next Run</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(data.checks.scheduler as SchedulerCheck).jobs!.map((job) => (
                            <tr key={job.id} className="border-b border-brand-border dark:border-earth-700 last:border-0 hover:bg-brand-cream/20 dark:hover:bg-earth-700/20 transition-colors">
                              <td className="px-4 py-2 font-mono text-xs text-brand-dark dark:text-brand-cream">{job.id}</td>
                              <td className="px-4 py-2 text-brand-dark dark:text-brand-cream">{job.name}</td>
                              <td className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70">
                                {job.next_run_time ? new Date(job.next_run_time).toLocaleString() : 'Paused'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* WebSocket Channel Subscriptions */}
              {(data.checks.websockets as WebSocketsCheck).patron?.channel_subscriptions &&
                Object.keys((data.checks.websockets as WebSocketsCheck).patron!.channel_subscriptions!).length > 0 && (
                <div>
                  <h2 className="text-xl font-bold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                    <Wifi className="w-5 h-5 text-brand-accent" />
                    WebSocket Channel Subscriptions
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                    {Object.entries((data.checks.websockets as WebSocketsCheck).patron!.channel_subscriptions!).map(([ch, count]) => (
                      <div key={ch} className="bg-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg p-3 text-center">
                        <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 uppercase tracking-wider">{ch}</p>
                        <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream mt-1">{count}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {loading && !data && (
            <div className="flex items-center justify-center h-64">
              <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
            </div>
          )}
      </div>
      </div>
    </StaffLayout>
  );
}