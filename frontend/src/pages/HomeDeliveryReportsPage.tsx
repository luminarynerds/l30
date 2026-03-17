import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { StaffLayout } from '../components/staff/StaffLayout';
import {
  BarChart3,
  Users,
  Truck,
  Heart,
  Star,
  TrendingUp,
  TrendingDown,
  Download,
  RefreshCw,
  Loader2,
  Calendar,
  Clock,
  Package,
  CheckCircle,
  AlertTriangle,
  FileText,
  ChevronDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getHomeDeliverySummary,
  getDeliveryAnalytics,
  getVolunteerAnalytics,
  getServiceAnalytics,
  getDeliveryReports,
  getPatronReports,
  getVolunteerReports,
  getSatisfactionMetrics,
  getVolunteerRecognition,
  getApplicationPipeline,
  requestExport,
  HomeDeliveryDeliveryReport,
  HomeDeliveryPatronReport,
  HomeDeliveryVolunteerReport,
} from '../api/homeDeliveryApi';
import { useTranslation } from '@/i18n'

type Tab = 'overview' | 'deliveries' | 'patrons' | 'volunteers' | 'satisfaction' | 'export';

function StatCard({
  label,
  value,
  sub,
  icon,
  color = 'text-brand-dark dark:text-brand-cream',
  trend,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  color?: string;
  trend?: { direction: 'up' | 'down'; value: string };
}) {
  const { t } = useTranslation()
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
      <div className="flex items-start justify-between mb-2">
        <div className="p-2 bg-brand-cream dark:bg-earth-700/50 rounded-lg">{icon}</div>
        {trend && (
          <div className={`flex items-center gap-1 text-xs font-medium ${trend.direction === 'up' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            {trend.direction === 'up' ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            {trend.value}
          </div>
        )}
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{label}</p>
      {sub && <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-0.5">{sub}</p>}
    </div>
  );
}

function ProgressBar({ value, max, color = 'bg-brand-accent' }: { value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-brand-border dark:bg-earth-700 rounded-full h-2">
        <div className={`${color} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-brand-dark/60 dark:text-brand-cream/70 w-8 text-right">{pct}%</span>
    </div>
  );
}

function RatingBar({ rating, count, total }: { rating: number; count: number; total: number }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2 text-sm">
      <div className="flex items-center gap-1 w-12">
        {Array.from({ length: rating }).map((_, i) => (
          <Star key={i} className="w-3 h-3 text-yellow-500 fill-yellow-500" />
        ))}
      </div>
      <div className="flex-1 bg-brand-border dark:bg-earth-700 rounded-full h-1.5">
        <div className="bg-yellow-500 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-brand-dark/60 dark:text-brand-cream/70 w-10 text-right">{count}</span>
    </div>
  );
}

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function HomeDeliveryReportsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [analyticsStart, setAnalyticsStart] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [analyticsEnd, setAnalyticsEnd] = useState(new Date().toISOString().split('T')[0]);

  // Export form
  const [exportType, setExportType] = useState<'deliveries' | 'patrons' | 'volunteers' | 'hours' | 'feedback'>('deliveries');
  const [exportFormat, setExportFormat] = useState<'csv' | 'json' | 'xlsx'>('csv');
  const [exportStart, setExportStart] = useState('');
  const [exportEnd, setExportEnd] = useState('');

  // Queries
  const { data: summary, isLoading: summaryLoading, refetch: refetchAll } = useQuery({
    queryKey: ['home-delivery-summary'],
    queryFn: getHomeDeliverySummary,
    enabled: !!token,
  });

  const { data: serviceAnalytics, isLoading: serviceLoading } = useQuery({
    queryKey: ['home-delivery-service-analytics', analyticsStart, analyticsEnd],
    queryFn: () => getServiceAnalytics({ start_date: analyticsStart, end_date: analyticsEnd }),
    enabled: !!token && activeTab === 'overview',
  });

  const { data: deliveryReports, isLoading: deliveryReportsLoading } = useQuery({
    queryKey: ['home-delivery-delivery-reports'],
    queryFn: () => getDeliveryReports({ period_type: 'month', periods: 6 }),
    enabled: !!token && activeTab === 'deliveries',
  });

  const { data: patronReports, isLoading: patronReportsLoading } = useQuery({
    queryKey: ['home-delivery-patron-reports'],
    queryFn: () => getPatronReports({ limit: 50 }),
    enabled: !!token && activeTab === 'patrons',
  });

  const { data: volunteerReports, isLoading: volunteerReportsLoading } = useQuery({
    queryKey: ['home-delivery-volunteer-reports'],
    queryFn: () => getVolunteerReports({ limit: 50 }),
    enabled: !!token && activeTab === 'volunteers',
  });

  const { data: satisfactionData, isLoading: satisfactionLoading } = useQuery({
    queryKey: ['home-delivery-satisfaction-metrics'],
    queryFn: getSatisfactionMetrics,
    enabled: !!token && activeTab === 'satisfaction',
  });

  const { data: volunteerRecognition } = useQuery({
    queryKey: ['home-delivery-volunteer-recognition'],
    queryFn: getVolunteerRecognition,
    enabled: !!token && activeTab === 'volunteers',
  });

  const { data: applicationPipeline } = useQuery({
    queryKey: ['home-delivery-application-pipeline'],
    queryFn: getApplicationPipeline,
    enabled: !!token && activeTab === 'overview',
  });

  const { data: deliveryAnalytics } = useQuery({
    queryKey: ['home-delivery-delivery-analytics', analyticsStart, analyticsEnd],
    queryFn: () => getDeliveryAnalytics({ start_date: analyticsStart, end_date: analyticsEnd }),
    enabled: !!token && activeTab === 'deliveries',
  });

  const exportMutation = useMutation({
    mutationFn: () => requestExport({
      report_type: exportType,
      format: exportFormat,
      ...(exportStart ? { start_date: exportStart } : {}),
      ...(exportEnd ? { end_date: exportEnd } : {}),
    }),
    onSuccess: (data) => {
      if (data.download_url) {
        window.open(data.download_url, '_blank');
        toast.success(t('homeDeliveryReports.exportStartedDownloadLinkOpened'));
      } else {
        toast.success(`Export requested (ID: ${data.export_id}) — check back shortly`);
      }
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
      </div>
    );
  }

  if (!user || user.role === 'PATRON') return <></>;

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'deliveries', label: 'Deliveries', icon: <Truck className="w-4 h-4" /> },
    { id: 'patrons', label: 'Patron Stats', icon: <Users className="w-4 h-4" /> },
    { id: 'volunteers', label: 'Volunteers', icon: <Heart className="w-4 h-4" /> },
    { id: 'satisfaction', label: 'Satisfaction', icon: <Star className="w-4 h-4" /> },
    { id: 'export', label: 'Export Data', icon: <Download className="w-4 h-4" /> },
  ];

  return (
    <StaffLayout title="Service Reports">
      <div>
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
                <BarChart3 className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
              </div>
              <div>
                <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                  Service Reports
                </h1>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  Analytics, statistics, and data exports for home delivery services
                </p>
              </div>
            </div>
            <button
              onClick={() => refetchAll()}
              className="flex items-center gap-2 px-3 py-2 text-sm bg-brand-cream dark:bg-earth-800 hover:bg-brand-border dark:hover:bg-earth-700 text-brand-dark dark:text-brand-cream rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {/* Quick summary */}
          {!summaryLoading && summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                label="Active Patrons"
                value={summary.active_enrolled_patrons}
                icon={<Users className="w-5 h-5 text-brand-accent" />}
              />
              <StatCard
                label="Deliveries This Month"
                value={summary.total_deliveries_this_month}
                icon={<Truck className="w-5 h-5 text-green-500" />}
              />
              <StatCard
                label="Volunteer Hours (MTD)"
                value={`${summary.total_volunteer_hours_this_month}h`}
                icon={<Clock className="w-5 h-5 text-earth-500" />}
              />
              <StatCard
                label="Avg Rating"
                value={summary.average_delivery_rating?.toFixed(1) ?? 'N/A'}
                sub={summary.average_delivery_rating ? '/ 5.0' : undefined}
                icon={<Star className="w-5 h-5 text-yellow-500" />}
              />
            </div>
          )}

          {/* Tabs */}
          <div className="border-b border-brand-border dark:border-earth-700">
            <nav className="flex gap-4 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 pb-3 px-1 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-brand-accent text-brand-accent dark:text-brand-accent-light'
                      : 'border-transparent text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-cream'
                  }`}
                >
                  {tab.icon}
                  <span className="font-medium">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Date range selector */}
              <div className="flex items-center gap-3 flex-wrap">
                <label className="text-sm font-medium text-brand-dark dark:text-brand-cream">Period:</label>
                <input
                  type="date"
                  value={analyticsStart}
                  onChange={(e) => setAnalyticsStart(e.target.value)}
                  className="px-3 py-2 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                />
                <span className="text-brand-dark/50 dark:text-brand-cream/70">to</span>
                <input
                  type="date"
                  value={analyticsEnd}
                  onChange={(e) => setAnalyticsEnd(e.target.value)}
                  className="px-3 py-2 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                />
              </div>

              {serviceLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
                </div>
              ) : serviceAnalytics ? (
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Delivery metrics */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                      <Truck className="w-4 h-4 text-brand-accent" />
                      Delivery Metrics
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Total Deliveries</span>
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {serviceAnalytics.delivery_analytics.total_deliveries}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Success Rate</span>
                        <span className="font-medium text-green-600 dark:text-green-400">
                          {serviceAnalytics.delivery_analytics.success_rate?.toFixed(1)}%
                        </span>
                      </div>
                      <div className="text-sm">
                        <div className="flex justify-between mb-1">
                          <span className="text-brand-dark/70 dark:text-brand-cream/70">Successful</span>
                          <span className="text-green-600 dark:text-green-400">
                            {serviceAnalytics.delivery_analytics.successful_deliveries}
                          </span>
                        </div>
                        <ProgressBar
                          value={serviceAnalytics.delivery_analytics.successful_deliveries}
                          max={serviceAnalytics.delivery_analytics.total_deliveries}
                          color="bg-green-500"
                        />
                      </div>
                      <div className="text-sm">
                        <div className="flex justify-between mb-1">
                          <span className="text-brand-dark/70 dark:text-brand-cream/70">Failed</span>
                          <span className="text-red-600 dark:text-red-400">
                            {serviceAnalytics.delivery_analytics.failed_deliveries}
                          </span>
                        </div>
                        <ProgressBar
                          value={serviceAnalytics.delivery_analytics.failed_deliveries}
                          max={serviceAnalytics.delivery_analytics.total_deliveries}
                          color="bg-red-500"
                        />
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Items Delivered</span>
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {serviceAnalytics.delivery_analytics.total_items_delivered}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Avg Items / Delivery</span>
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {serviceAnalytics.delivery_analytics.average_items_per_delivery?.toFixed(1)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Unique Patrons Served</span>
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {serviceAnalytics.delivery_analytics.unique_patrons_served}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Volunteer metrics */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                      <Heart className="w-4 h-4 text-brand-accent" />
                      Volunteer Metrics
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Active Volunteers</span>
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {serviceAnalytics.volunteer_analytics.total_active_volunteers}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Total Hours</span>
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {serviceAnalytics.volunteer_analytics.total_hours_logged}h
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Avg Hours / Volunteer</span>
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {serviceAnalytics.volunteer_analytics.average_hours_per_volunteer?.toFixed(1)}h
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Avg Deliveries / Volunteer</span>
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {serviceAnalytics.volunteer_analytics.average_deliveries_per_volunteer?.toFixed(1)}
                        </span>
                      </div>
                      {Object.keys(serviceAnalytics.volunteer_analytics.hours_by_activity_type).length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-brand-dark/60 dark:text-brand-cream/70 mb-2">Hours by Activity</p>
                          {Object.entries(serviceAnalytics.volunteer_analytics.hours_by_activity_type).map(([type, hours]) => (
                            <div key={type} className="flex justify-between text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                              <span className="capitalize">{type.replace(/_/g, ' ')}</span>
                              <span>{hours}h</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Patron metrics */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                      <Users className="w-4 h-4 text-brand-accent" />
                      Patron Metrics
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Active Patrons</span>
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {serviceAnalytics.patron_metrics.active_patrons}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Paused</span>
                        <span className="font-medium text-yellow-600 dark:text-yellow-400">
                          {serviceAnalytics.patron_metrics.paused_patrons}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">New Enrollments (Period)</span>
                        <span className="font-medium text-green-600 dark:text-green-400">
                          +{serviceAnalytics.patron_metrics.new_enrollments_in_period}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Application pipeline */}
                  {applicationPipeline && (
                    <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                      <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-brand-accent" />
                        Application Pipeline
                      </h3>
                      <div className="space-y-2">
                        {Object.entries(applicationPipeline.by_status).map(([status, count]) => (
                          <div key={status} className="flex justify-between text-sm">
                            <span className="text-brand-dark/70 dark:text-brand-cream/70 capitalize">
                              {status.replace(/_/g, ' ')}
                            </span>
                            <span className="font-medium text-brand-dark dark:text-brand-cream">{count}</span>
                          </div>
                        ))}
                        {applicationPipeline.average_processing_days !== undefined && (
                          <div className="pt-2 border-t border-brand-border dark:border-earth-700 flex justify-between text-sm">
                            <span className="text-brand-dark/70 dark:text-brand-cream/70">Avg Processing Time</span>
                            <span className="font-medium text-brand-dark dark:text-brand-cream">
                              {applicationPipeline.average_processing_days?.toFixed(1)} days
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Deliveries Tab */}
          {activeTab === 'deliveries' && (
            <div className="space-y-6">
              {/* Delivery analytics by date range */}
              {deliveryAnalytics && (
                <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Delivery Analytics</h3>
                    <div className="flex items-center gap-2">
                      <input
                        type="date"
                        value={analyticsStart}
                        onChange={(e) => setAnalyticsStart(e.target.value)}
                        className="px-2 py-1 bg-brand-cream dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded text-xs text-brand-dark dark:text-brand-cream"
                      />
                      <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70">to</span>
                      <input
                        type="date"
                        value={analyticsEnd}
                        onChange={(e) => setAnalyticsEnd(e.target.value)}
                        className="px-2 py-1 bg-brand-cream dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded text-xs text-brand-dark dark:text-brand-cream"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div className="text-center p-3 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
                      <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{deliveryAnalytics.total_deliveries}</p>
                      <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Total</p>
                    </div>
                    <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <p className="text-2xl font-bold text-green-700 dark:text-green-400">{deliveryAnalytics.success_rate?.toFixed(0)}%</p>
                      <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Success Rate</p>
                    </div>
                    <div className="text-center p-3 bg-earth-50 dark:bg-earth-800/20 rounded-lg">
                      <p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">{deliveryAnalytics.total_items_delivered}</p>
                      <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Items Delivered</p>
                    </div>
                    <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                      <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-400">
                        {deliveryAnalytics.average_rating?.toFixed(1) ?? 'N/A'}
                      </p>
                      <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Avg Rating</p>
                    </div>
                  </div>

                  {/* Status breakdown */}
                  {Object.keys(deliveryAnalytics.deliveries_by_status).length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">By Status</h4>
                      <div className="space-y-1.5">
                        {Object.entries(deliveryAnalytics.deliveries_by_status).map(([status, count]) => (
                          <div key={status} className="flex items-center gap-2 text-sm">
                            <span className="w-28 text-brand-dark/70 dark:text-brand-cream/70 capitalize">{status.replace(/_/g, ' ')}</span>
                            <div className="flex-1 bg-brand-border dark:bg-earth-700 rounded h-2">
                              <div
                                className="bg-brand-accent h-2 rounded"
                                style={{ width: `${deliveryAnalytics.total_deliveries > 0 ? (count / deliveryAnalytics.total_deliveries) * 100 : 0}%` }}
                              />
                            </div>
                            <span className="w-8 text-right text-brand-dark/60 dark:text-brand-cream/70">{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Monthly delivery reports */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
                <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Monthly Delivery History</h3>
                </div>
                {deliveryReportsLoading ? (
                  <div className="flex items-center justify-center py-6">
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin text-brand-accent" />
                  </div>
                ) : deliveryReports && deliveryReports.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left border-b border-brand-border dark:border-earth-700 bg-brand-cream/50 dark:bg-earth-700/50">
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Period</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Total</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Completed</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Failed</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Items</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Avg Rating</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Success</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {deliveryReports.map((report) => (
                          <tr key={report.period} className="hover:bg-brand-cream/30 dark:hover:bg-earth-700/30">
                            <td className="px-4 py-2 font-medium text-brand-dark dark:text-brand-cream">{report.period}</td>
                            <td className="px-4 py-2 text-brand-dark/80 dark:text-brand-cream/80">{report.total_deliveries}</td>
                            <td className="px-4 py-2 text-green-600 dark:text-green-400">{report.completed_deliveries}</td>
                            <td className="px-4 py-2 text-red-600 dark:text-red-400">{report.failed_deliveries}</td>
                            <td className="px-4 py-2 text-brand-dark/80 dark:text-brand-cream/80">{report.total_items_delivered}</td>
                            <td className="px-4 py-2">
                              {report.average_rating ? (
                                <span className="flex items-center gap-1">
                                  <Star className="w-3.5 h-3.5 text-yellow-500" />
                                  {report.average_rating.toFixed(1)}
                                </span>
                              ) : '—'}
                            </td>
                            <td className="px-4 py-2">
                              <ProgressBar
                                value={report.completed_deliveries}
                                max={report.total_deliveries}
                                color="bg-green-500"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-6 text-brand-dark/70 dark:text-brand-cream/80">{t('homeDeliveryReports.noDeliveryReportData')}</div>
                )}
              </div>
            </div>
          )}

          {/* Patron Stats Tab */}
          {activeTab === 'patrons' && (
            <div className="space-y-4">
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
                <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Patron Service Statistics</h3>
                </div>
                {patronReportsLoading ? (
                  <div className="flex items-center justify-center py-6">
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin text-brand-accent" />
                  </div>
                ) : patronReports && patronReports.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left border-b border-brand-border dark:border-earth-700 bg-brand-cream/50 dark:bg-earth-700/50">
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Patron</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Status</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Enrolled</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Total Deliveries</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Items Delivered</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Avg Rating</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Next Delivery</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {patronReports.map((patron) => (
                          <tr key={patron.patron_id} className="hover:bg-brand-cream/30 dark:hover:bg-earth-700/30">
                            <td className="px-4 py-3">
                              <p className="font-medium text-brand-dark dark:text-brand-cream">{patron.patron_name}</p>
                              <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">{patron.patron_library_card}</p>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                                patron.enrollment_status === 'active'
                                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                  : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                              }`}>
                                {patron.enrollment_status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-brand-dark/70 dark:text-brand-cream/70">
                              {formatDate(patron.enrolled_at)}
                            </td>
                            <td className="px-4 py-3 text-brand-dark/80 dark:text-brand-cream/80">
                              {patron.total_deliveries}
                            </td>
                            <td className="px-4 py-3 text-brand-dark/80 dark:text-brand-cream/80">
                              {patron.total_items_delivered}
                              <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70 ml-1">
                                ({patron.average_items_per_delivery?.toFixed(1)} avg)
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              {patron.average_rating ? (
                                <span className="flex items-center gap-1">
                                  <Star className="w-3.5 h-3.5 text-yellow-500" />
                                  {patron.average_rating.toFixed(1)}
                                </span>
                              ) : '—'}
                            </td>
                            <td className="px-4 py-3 text-brand-dark/70 dark:text-brand-cream/70">
                              {patron.next_scheduled_delivery ? formatDate(patron.next_scheduled_delivery) : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-6 text-brand-dark/70 dark:text-brand-cream/80">{t('homeDeliveryReports.noPatronDataAvailable')}</div>
                )}
              </div>
            </div>
          )}

          {/* Volunteers Tab */}
          {activeTab === 'volunteers' && (
            <div className="space-y-6">
              {/* Top volunteers */}
              {volunteerRecognition && (
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">{t('homeDeliveryReports.topVolunteersByHours')}</h3>
                    <div className="space-y-3">
                      {volunteerRecognition.top_by_hours.slice(0, 5).map((v, i) => (
                        <div key={v.volunteer_id} className="flex items-center gap-3">
                          <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                            i === 0 ? 'bg-yellow-500' : i === 1 ? 'bg-earth-400' : i === 2 ? 'bg-amber-700' : 'bg-brand-accent'
                          }`}>
                            {i + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-brand-dark dark:text-brand-cream truncate">{v.name}</p>
                            <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 capitalize">{v.recognition_level}</p>
                          </div>
                          <span className="text-sm font-bold text-brand-accent">{v.hours}h</span>
                        </div>
                      ))}
                      {volunteerRecognition.top_by_hours.length === 0 && (
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 text-center py-3">No data available</p>
                      )}
                    </div>
                  </div>
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">{t('homeDeliveryReports.topVolunteersByDeliveries')}</h3>
                    <div className="space-y-3">
                      {volunteerRecognition.top_by_deliveries.slice(0, 5).map((v, i) => (
                        <div key={v.volunteer_id} className="flex items-center gap-3">
                          <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                            i === 0 ? 'bg-yellow-500' : i === 1 ? 'bg-earth-400' : i === 2 ? 'bg-amber-700' : 'bg-brand-accent'
                          }`}>
                            {i + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-brand-dark dark:text-brand-cream truncate">{v.name}</p>
                            <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 capitalize">{v.recognition_level}</p>
                          </div>
                          <span className="text-sm font-bold text-brand-accent">{v.deliveries}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Recognition levels */}
              {volunteerRecognition && (
                <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">Recognition Levels Distribution</h3>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    {Object.entries(volunteerRecognition.recognition_levels).map(([level, count]) => (
                      <div key={level} className="text-center p-3 bg-brand-cream dark:bg-earth-700/50 rounded-lg">
                        <p className="text-xl font-bold text-brand-dark dark:text-brand-cream">{count}</p>
                        <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 capitalize">{level}</p>
                      </div>
                    ))}
                  </div>
                  {volunteerRecognition.recent_milestones.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">Recent Milestones</h4>
                      <div className="space-y-2">
                        {volunteerRecognition.recent_milestones.slice(0, 5).map((milestone) => (
                          <div key={`${milestone.volunteer_id}-${milestone.milestone}`} className="flex items-center gap-2 text-sm">
                            <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                            <span className="font-medium text-brand-dark dark:text-brand-cream">{milestone.volunteer_name}</span>
                            <span className="text-brand-dark/70 dark:text-brand-cream/70">{milestone.milestone}</span>
                            <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70">({milestone.total_hours}h)</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Volunteer reports table */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
                <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">All Volunteer Stats</h3>
                </div>
                {volunteerReportsLoading ? (
                  <div className="flex items-center justify-center py-6">
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin text-brand-accent" />
                  </div>
                ) : volunteerReports && volunteerReports.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left border-b border-brand-border dark:border-earth-700 bg-brand-cream/50 dark:bg-earth-700/50">
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Volunteer</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Status</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Deliveries</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Hours</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Patrons</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Avg Rating</th>
                          <th className="px-4 py-3 font-medium text-brand-dark/70 dark:text-brand-cream/70">Recognition</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {volunteerReports.map((v) => (
                          <tr key={v.volunteer_id} className="hover:bg-brand-cream/30 dark:hover:bg-earth-700/30">
                            <td className="px-4 py-3 font-medium text-brand-dark dark:text-brand-cream">{v.volunteer_name}</td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                                v.volunteer_status === 'active'
                                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                  : 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300'
                              }`}>
                                {v.volunteer_status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-brand-dark/80 dark:text-brand-cream/80">{v.total_deliveries}</td>
                            <td className="px-4 py-3 text-brand-dark/80 dark:text-brand-cream/80">{v.total_hours}h</td>
                            <td className="px-4 py-3 text-brand-dark/80 dark:text-brand-cream/80">{v.assigned_patrons_count}</td>
                            <td className="px-4 py-3">
                              {v.average_rating ? (
                                <span className="flex items-center gap-1">
                                  <Star className="w-3.5 h-3.5 text-yellow-500" />
                                  {v.average_rating.toFixed(1)}
                                </span>
                              ) : '—'}
                            </td>
                            <td className="px-4 py-3 capitalize text-brand-dark/70 dark:text-brand-cream/70">
                              {v.recognition_level}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-6 text-brand-dark/70 dark:text-brand-cream/80">No volunteer data</div>
                )}
              </div>
            </div>
          )}

          {/* Satisfaction Tab */}
          {activeTab === 'satisfaction' && (
            <div className="space-y-6">
              {satisfactionLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
                </div>
              ) : satisfactionData ? (
                <>
                  {/* Overall ratings */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { label: 'Overall Rating', value: satisfactionData.overall_ratings.overall, icon: <Star className="w-5 h-5 text-yellow-500" /> },
                      { label: 'Item Satisfaction', value: satisfactionData.overall_ratings.item_satisfaction, icon: <Package className="w-5 h-5 text-earth-500" /> },
                      { label: 'Volunteer Rating', value: satisfactionData.overall_ratings.volunteer_rating, icon: <Heart className="w-5 h-5 text-red-500" /> },
                      { label: 'Timeliness', value: satisfactionData.overall_ratings.timeliness_rating, icon: <Clock className="w-5 h-5 text-green-500" /> },
                    ].map((metric) => (
                      <div key={metric.label} className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4 text-center">
                        <div className="flex justify-center mb-2">{metric.icon}</div>
                        <p className="text-3xl font-bold text-brand-dark dark:text-brand-cream">
                          {metric.value?.toFixed(1) ?? 'N/A'}
                        </p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{metric.label}</p>
                        {metric.value && <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">/ 5.0</p>}
                      </div>
                    ))}
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Rating distribution */}
                    <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                      <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">Rating Distribution</h3>
                      <div className="space-y-2">
                        {[5, 4, 3, 2, 1].map((star) => (
                          <RatingBar
                            key={star}
                            rating={star}
                            count={satisfactionData.rating_distribution[star] ?? 0}
                            total={satisfactionData.overall_ratings.total_responses}
                          />
                        ))}
                      </div>
                      <div className="mt-3 pt-3 border-t border-brand-border dark:border-earth-700 flex justify-between text-sm">
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">Total Responses</span>
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {satisfactionData.overall_ratings.total_responses}
                        </span>
                      </div>
                      {satisfactionData.would_recommend_rate !== undefined && (
                        <div className="flex justify-between text-sm mt-1">
                          <span className="text-brand-dark/70 dark:text-brand-cream/70">Would Recommend</span>
                          <span className="font-medium text-green-600 dark:text-green-400">
                            {satisfactionData.would_recommend_rate?.toFixed(0)}%
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Monthly trend */}
                    {satisfactionData.monthly_trend.length > 0 && (
                      <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                        <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">Monthly Trend</h3>
                        <div className="space-y-2">
                          {satisfactionData.monthly_trend.map((month) => (
                            <div key={month.period} className="flex items-center gap-3 text-sm">
                              <span className="w-16 text-brand-dark/70 dark:text-brand-cream/70 text-xs">{month.period}</span>
                              {month.average_rating ? (
                                <>
                                  <div className="flex-1 bg-brand-border dark:bg-earth-700 rounded-full h-2">
                                    <div
                                      className="bg-yellow-500 h-2 rounded-full"
                                      style={{ width: `${(month.average_rating / 5) * 100}%` }}
                                    />
                                  </div>
                                  <span className="w-8 text-right font-medium text-brand-dark dark:text-brand-cream">
                                    {month.average_rating.toFixed(1)}
                                  </span>
                                </>
                              ) : (
                                <span className="text-brand-dark/50 dark:text-brand-cream/70">No data</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Follow-up stats */}
                  <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-yellow-500" />
                      Follow-up Status
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                        <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-400">
                          {satisfactionData.follow_up_stats.pending_follow_up}
                        </p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Pending Follow-up</p>
                      </div>
                      <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                        <p className="text-2xl font-bold text-green-700 dark:text-green-400">
                          {satisfactionData.follow_up_stats.completed_follow_up}
                        </p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Completed Follow-up</p>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/80">{t('homeDeliveryReports.noSatisfactionDataAvailable')}</div>
              )}
            </div>
          )}

          {/* Export Tab */}
          {activeTab === 'export' && (
            <div className="max-w-2xl space-y-6">
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4">Export Report Data</h3>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-6">
                  Download home delivery service data in your preferred format for external analysis or record-keeping.
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Report Type</label>
                    <select
                      value={exportType}
                      onChange={(e) => setExportType(e.target.value as typeof exportType)}
                      className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                    >
                      <option value="deliveries">Deliveries</option>
                      <option value="patrons">Patron Records</option>
                      <option value="volunteers">Volunteer Data</option>
                      <option value="hours">Volunteer Hours</option>
                      <option value="feedback">Patron Feedback</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Format</label>
                    <div className="flex gap-3">
                      {(['csv', 'xlsx', 'json'] as const).map((fmt) => (
                        <label key={fmt} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            value={fmt}
                            checked={exportFormat === fmt}
                            onChange={() => setExportFormat(fmt)}
                            className="text-brand-accent"
                          />
                          <span className="text-sm text-brand-dark dark:text-brand-cream uppercase">{fmt}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Start Date (optional)</label>
                      <input
                        type="date"
                        value={exportStart}
                        onChange={(e) => setExportStart(e.target.value)}
                        className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">End Date (optional)</label>
                      <input
                        type="date"
                        value={exportEnd}
                        onChange={(e) => setExportEnd(e.target.value)}
                        className="w-full px-3 py-2 bg-brand-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg text-sm text-earth-800 dark:text-brand-accent-light">
                    <strong>Privacy Note:</strong> Exported data contains personally identifiable information. Handle securely and in accordance with library privacy policies.
                  </div>

                  <button
                    onClick={() => exportMutation.mutate()}
                    disabled={exportMutation.isPending}
                    className="flex items-center gap-2 px-6 py-2.5 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium"
                  >
                    {exportMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    Export {exportType.charAt(0).toUpperCase() + exportType.slice(1)} as {exportFormat.toUpperCase()}
                  </button>
                </div>
              </div>
            </div>
          )}
      </div>
    </StaffLayout>
  );
}
