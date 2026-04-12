import * as Sentry from "@sentry/browser"
import { useEffect, useState } from "react"
import { API_BASE } from '@/api/types';
import {
  Download,
  Plus,
  RefreshCw,
  Loader2,
  Mail,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Users,
  BookOpen,
  DollarSign,
  Library,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Eye,
  Archive,
  Send,
  X,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import api from "../../api/api";
import toast from "react-hot-toast";
import { useTranslation} from '@/i18n'
import { StaffLayout } from '../../components/staff/StaffLayout'

// ============ Types ============

interface BoardReport {
  id: number;
  title: string;
  description?: string;
  report_period_start: string;
  report_period_end: string;
  status: string;
  frequency: string;
  format_generated: string;
  file_powerpoint?: boolean;
  file_pdf?: boolean;
  email_sent: boolean;
  email_sent_at?: string;
  created_at: string;
  generated_at?: string;
  stats_snapshot?: ReportStats;
  key_metrics?: Record<string, unknown>;
  narrative_prompts?: NarrativePrompts;
  executive_summary?: string;
}

interface ReportStats {
  period: { start_date: string; end_date: string };
  circulation: {
    total_checkouts: number;
    completed_checkouts: number;
    active_checkouts: number;
    avg_checkout_duration_days: number;
  };
  financial: {
    total_revenue: number;
    revenue_by_type: Record<string, { total: number; count: number }>;
    outstanding_fines_count: number;
    outstanding_balance: number;
    daily_collection_count: number;
    payment_methods?: Record<string, unknown>;
    monthly_breakdown?: Array<{ month: string; amount: number }>;
  };
  patrons: {
    new_patrons: number;
    active_patrons: number;
    patrons_with_fines: number;
  };
  collection: {
    total_items: number;
    total_titles: number;
    checked_out_items: number;
    available_items: number;
    availability_rate: number;
  };
  holds: {
    new_holds: number;
    active_holds: number;
  };
  comparison?: {
    period: { start_date: string; end_date: string };
    circulation: {
      total_checkouts: number;
      completed_checkouts: number;
      active_checkouts: number;
      avg_checkout_duration_days: number;
    };
    financial: {
      total_revenue: number;
      outstanding_fines_count: number;
      outstanding_balance: number;
    };
    patrons: {
      new_patrons: number;
      active_patrons: number;
      patrons_with_fines: number;
    };
  };
  trends?: {
    checkout_change_percent?: number;
    revenue_change_percent?: number;
    patron_engagement_change_percent?: number;
  };
  narrative_prompts?: NarrativePrompts;
}

interface NarrativePrompts {
  circulation: string[];
  financial: string[];
  patrons: string[];
  general: string[];
}

// ============ Chart Colors ============

const CHART_COLORS = ["#1F4E79", "#E89B44", "#2E7D32", "#C41E3A", "#5C4F3D", "#1565C0"];

// ============ Main Component ============

export default function BoardReportsPage() {
  const { t } = useTranslation()
  const [reports, setReports] = useState<BoardReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showGenerator, setShowGenerator] = useState(false);
  const [previewData, setPreviewData] = useState<ReportStats | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailReportId, setEmailReportId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"dashboard" | "archive">("dashboard");
  const [skip, setSkip] = useState(0);
  const limit = 10;

  useEffect(() => {
    fetchReports();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip]);

  // Auto-load dashboard preview on mount
  useEffect(() => {
    loadDashboardPreview();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const response = await api.get(`${API_BASE}/board/reports?skip=${skip}&limit=${limit}`);
      setReports(response);
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('boardReports.failedToLoadReports'));
    } finally {
      setLoading(false);
    }
  };

  const loadDashboardPreview = async () => {
    try {
      setPreviewLoading(true);
      const response = await api.get(`${API_BASE}/board/reports/quick/monthly-report`);
      setPreviewData(response);
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setPreviewLoading(false);
    }
  };

  const generateMonthlyReport = async () => {
    try {
      setGenerating(true);
      await api.post(`${API_BASE}/board/reports/generate`, {
        start_date: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString(),
        end_date: new Date().toISOString(),
        include_comparison: true,
        export_format: "both",
      });
      toast.success(t('boardReports.monthlyReportGeneratedWithPowerpoint'));
      fetchReports();
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('boardReports.failedToGenerateMonthlyReport'));
    } finally {
      setGenerating(false);
    }
  };

  const viewReportStats = async (reportId: number) => {
    if (selectedReportId === reportId) {
      setSelectedReportId(null);
      return;
    }
    try {
      const response = await api.get(`${API_BASE}/board/reports/${reportId}/stats`);
      if (response.stats_snapshot) {
        setPreviewData(response.stats_snapshot);
        setSelectedReportId(reportId);
        setActiveTab("dashboard");
      }
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('boardReports.failedToLoadReportDetails'));
    }
  };

  const downloadFile = async (reportId: number, format: "powerpoint" | "pdf") => {
    try {
      const endpoint = format === "powerpoint"
        ? `${API_BASE}/board/reports/${reportId}/powerpoint`
        : `${API_BASE}/board/reports/${reportId}/pdf`;

      const response = await api.get(endpoint);
      const url = window.URL.createObjectURL(new Blob([response]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `board_report_${reportId}.${format === "powerpoint" ? "pptx" : "pdf"}`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success(t('toast.boardReports.formatpowerpointpowerpointpdfDownloaded', { formatpowerpointPowerPointPDF: format === "powerpoint" ? "PowerPoint" : "PDF" }));
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('toast.boardReports.failedToDownloadFormat', { format: format }));
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatPeriod = (start: string, end: string) => {
    return `${formatDate(start)} - ${formatDate(end)}`;
  };

  if (loading && reports.length === 0 && !previewData) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="motion-safe:animate-pulse space-y-4">
          <div className="h-8 bg-earth-200 dark:bg-earth-600 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 bg-earth-200 dark:bg-earth-600 rounded-lg"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-64 bg-earth-200 dark:bg-earth-600 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div></div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={generateMonthlyReport}
            disabled={generating}
            className="flex items-center gap-2 px-4 py-2 bg-lsc-primary text-white rounded-lg hover:bg-lsc-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                Generate Monthly Report
              </>
            )}
          </button>
          <button
            onClick={() => setShowGenerator(true)}
            className="flex items-center gap-2 px-4 py-2 bg-earth-200 dark:bg-earth-700 text-earth-900 dark:text-white rounded-lg hover:bg-earth-300 dark:hover:bg-earth-600 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Custom Range
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6 flex gap-1 bg-earth-100 dark:bg-earth-800 p-1 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab("dashboard")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "dashboard"
              ? "bg-white dark:bg-earth-700 text-lsc-dark dark:text-white shadow-sm"
              : "text-earth-600 dark:text-earth-300 hover:text-earth-900 dark:hover:text-white"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Dashboard
        </button>
        <button
          onClick={() => setActiveTab("archive")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "archive"
              ? "bg-white dark:bg-earth-700 text-lsc-dark dark:text-white shadow-sm"
              : "text-earth-600 dark:text-earth-300 hover:text-earth-900 dark:hover:text-white"
          }`}
        >
          <Archive className="w-4 h-4" />
          Report Archive
        </button>
      </div>

      {/* Dashboard Tab */}
      {activeTab === "dashboard" && (
        <>
          {previewLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-primary" />
              <span className="ml-3 text-earth-600 dark:text-earth-300">Loading dashboard data...</span>
            </div>
          ) : previewData ? (
            <>
              {/* Key Metrics Cards */}
              <KeyMetricsCards data={previewData} />

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <CirculationChart data={previewData} />
                <CollectionPieChart data={previewData} />
              </div>

              {/* Comparison & Financial Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <FinancialSummary data={previewData} />
                <PeriodComparison data={previewData} />
              </div>

              {/* Narrative Prompts */}
              <NarrativePromptsPanel data={previewData} />
            </>
          ) : (
            <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 rounded-lg">
              <BarChart3 className="w-12 h-12 text-earth-600 mx-auto mb-4" />
              <p className="text-earth-600 dark:text-earth-300 mb-4">
                Generate your first report to see the dashboard
              </p>
              <button
                onClick={generateMonthlyReport}
                disabled={generating}
                className="px-4 py-2 bg-lsc-primary text-white rounded-lg hover:bg-lsc-primary/90 disabled:opacity-50"
              >
                Generate First Report
              </button>
            </div>
          )}
        </>
      )}

      {/* Archive Tab */}
      {activeTab === "archive" && (
        <>
          {reports.length === 0 ? (
            <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 rounded-lg">
              <Archive className="w-12 h-12 text-earth-600 mx-auto mb-4" />
              <p className="text-earth-600 dark:text-earth-300 mb-4">{t('boardReports.noReportsArchivedYet')}</p>
              <button
                onClick={generateMonthlyReport}
                disabled={generating}
                className="px-4 py-2 bg-lsc-primary text-white rounded-lg hover:bg-lsc-primary/90 disabled:opacity-50"
              >
                Generate First Report
              </button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border border-earth-200 dark:border-earth-700">
                <table className="w-full">
                  <thead className="bg-earth-100 dark:bg-earth-800">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-earth-900 dark:text-white">Period</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-earth-900 dark:text-white">Status</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-earth-900 dark:text-white">Format</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-earth-900 dark:text-white">Email</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-earth-900 dark:text-white">Generated</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-earth-900 dark:text-white">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((report, idx) => (
                      <tr
                        key={report.id}
                        className={`border-t border-earth-200 dark:border-earth-700 ${
                          idx % 2 === 0 ? "bg-white dark:bg-earth-900" : "bg-earth-50 dark:bg-earth-800"
                        } ${selectedReportId === report.id ? "ring-2 ring-lsc-primary ring-inset" : ""}`}
                      >
                        <td className="px-4 py-3 text-sm text-earth-900 dark:text-white">
                          {formatPeriod(report.report_period_start, report.report_period_end)}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              report.status === "generated"
                                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                                : report.status === "sent"
                                  ? "bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-lsc-orange-light/80"
                                  : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            }`}
                          >
                            {report.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-earth-900 dark:text-white">
                          <div className="flex gap-1">
                            {report.file_powerpoint && (
                              <span className="px-2 py-1 bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-lsc-orange-light/80 rounded text-xs">
                                PPTX
                              </span>
                            )}
                            {report.file_pdf && (
                              <span className="px-2 py-1 bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 rounded text-xs">
                                PDF
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {report.email_sent ? (
                            <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 rounded text-xs">
                              Sent
                            </span>
                          ) : (
                            <span className="text-earth-600 text-xs">Not sent</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-earth-600 dark:text-earth-300">
                          {report.generated_at ? formatDate(report.generated_at) : "-"}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <div className="flex gap-1 flex-wrap">
                            <button
                              onClick={() => viewReportStats(report.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-earth-500 text-white rounded hover:bg-earth-600 transition-colors"
                              title="View report data"
                            >
                              <Eye className="w-3 h-3" />
                              View
                            </button>
                            {report.file_powerpoint && (
                              <button
                                onClick={() => downloadFile(report.id, "powerpoint")}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-earth-500 text-white rounded hover:bg-lsc-orange transition-colors"
                                title="Download PowerPoint"
                              >
                                <Download className="w-3 h-3" />
                                PPTX
                              </button>
                            )}
                            {report.file_pdf && (
                              <button
                                onClick={() => downloadFile(report.id, "pdf")}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                                title="Download PDF"
                              >
                                <Download className="w-3 h-3" />
                                PDF
                              </button>
                            )}
                            {(report.file_powerpoint || report.file_pdf) && (
                              <button
                                onClick={() => {
                                  setEmailReportId(report.id);
                                  setShowEmailModal(true);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                                title="Email to board"
                              >
                                <Mail className="w-3 h-3" />
                                Email
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="mt-6 flex justify-between items-center">
                <button
                  onClick={() => setSkip(Math.max(0, skip - limit))}
                  disabled={skip === 0}
                  className="px-4 py-2 bg-earth-200 dark:bg-earth-700 rounded disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  Previous
                </button>
                <span className="text-sm text-earth-600 dark:text-earth-300">
                  Showing {skip + 1}-{Math.min(skip + limit, skip + reports.length)} reports
                </span>
                <button
                  onClick={() => setSkip(skip + limit)}
                  disabled={reports.length < limit}
                  className="px-4 py-2 bg-earth-200 dark:bg-earth-700 rounded disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  Next
                </button>
              </div>
            </>
          )}
        </>
      )}

      {/* Generator Modal */}
      {showGenerator && (
        <BoardReportGeneratorForm
          onClose={() => setShowGenerator(false)}
          onSuccess={() => {
            setShowGenerator(false);
            setSkip(0);
            fetchReports();
            loadDashboardPreview();
          }}
        />
      )}

      {/* Email Modal */}
      {showEmailModal && emailReportId && (
        <EmailReportModal
          reportId={emailReportId}
          onClose={() => {
            setShowEmailModal(false);
            setEmailReportId(null);
          }}
          onSuccess={() => {
            setShowEmailModal(false);
            setEmailReportId(null);
            fetchReports();
          }}
        />
      )}
    </div>
  );
}

// ============ Key Metrics Cards ============

function KeyMetricsCards({ data }: { data: ReportStats }) {
  const metrics = [
    {
      label: "Total Checkouts",
      value: data.circulation.total_checkouts.toLocaleString(),
      icon: BookOpen,
      color: "text-lsc-orange dark:text-lsc-orange-light",
      bgColor: "bg-earth-50 dark:bg-earth-800/30",
      trend: data.trends?.checkout_change_percent,
    },
    {
      label: "Revenue",
      value: `$${data.financial.total_revenue.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
      icon: DollarSign,
      color: "text-green-600 dark:text-green-400",
      bgColor: "bg-green-50 dark:bg-green-900/30",
      trend: data.trends?.revenue_change_percent,
    },
    {
      label: "Active Patrons",
      value: data.patrons.active_patrons.toLocaleString(),
      icon: Users,
      color: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-50 dark:bg-amber-900/30",
      trend: data.trends?.patron_engagement_change_percent,
    },
    {
      label: "Collection Items",
      value: data.collection.total_items.toLocaleString(),
      icon: Library,
      color: "text-purple-600 dark:text-purple-400",
      bgColor: "bg-purple-50 dark:bg-purple-900/30",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className={`${metric.bgColor} rounded-lg p-4 border border-earth-200 dark:border-earth-700`}
        >
          <div className="flex items-center justify-between mb-2">
            <metric.icon className={`w-5 h-5 ${metric.color}`} />
            {metric.trend !== undefined && (
              <TrendBadge value={metric.trend} />
            )}
          </div>
          <p className="text-2xl font-bold text-earth-900 dark:text-white">{metric.value}</p>
          <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">{metric.label}</p>
        </div>
      ))}
    </div>
  );
}

// ============ Trend Badge ============

function TrendBadge({ value }: { value: number }) {
  const isPositive = value > 0;
  const Icon = isPositive ? TrendingUp : TrendingDown;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
        isPositive
          ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"
          : "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300"
      }`}
    >
      <Icon className="w-3 h-3" />
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}

// ============ Circulation Chart ============

function CirculationChart({ data }: { data: ReportStats }) {
  const chartData = [
    { name: "Checkouts", current: data.circulation.total_checkouts, previous: data.comparison?.circulation.total_checkouts || 0 },
    { name: "Completed", current: data.circulation.completed_checkouts, previous: data.comparison?.circulation.completed_checkouts || 0 },
    { name: "Active", current: data.circulation.active_checkouts, previous: data.comparison?.circulation.active_checkouts || 0 },
    { name: "Holds", current: data.holds.new_holds, previous: 0 },
  ];

  return (
    <div className="bg-white dark:bg-earth-900 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
      <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
        <BookOpen className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
        Circulation Metrics
      </h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--color-earth-50, #f9f7f4)",
              border: "1px solid var(--color-earth-200, #e5e0d8)",
              borderRadius: "8px",
            }}
          />
          <Legend />
          <Bar dataKey="current" name="Current Period" fill="#1F4E79" radius={[4, 4, 0, 0]} />
          {data.comparison && (
            <Bar dataKey="previous" name="Previous Period" fill="#E89B44" radius={[4, 4, 0, 0]} />
          )}
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-3 text-sm text-earth-600 dark:text-earth-300">
        Avg checkout duration: <span className="font-medium text-earth-900 dark:text-white">{data.circulation.avg_checkout_duration_days.toFixed(1)} days</span>
      </div>
    </div>
  );
}

// ============ Collection Pie Chart ============

function CollectionPieChart({ data }: { data: ReportStats }) {
  const chartData = [
    { name: "Available", value: data.collection.available_items },
    { name: "Checked Out", value: data.collection.checked_out_items },
    { name: "Other", value: Math.max(0, data.collection.total_items - data.collection.available_items - data.collection.checked_out_items) },
  ].filter(d => d.value > 0);

  return (
    <div className="bg-white dark:bg-earth-900 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
      <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
        <Library className="w-5 h-5 text-purple-600" />
        Collection Status
      </h3>
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={5}
            dataKey="value"
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            label={({ name, percent }: Record<string, any>) => `${name} ${(percent * 100).toFixed(0)}%`}
          >
            {chartData.map((_entry, index) => (
              <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]!} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div className="text-earth-600 dark:text-earth-300">
          Total Titles: <span className="font-medium text-earth-900 dark:text-white">{data.collection.total_titles.toLocaleString()}</span>
        </div>
        <div className="text-earth-600 dark:text-earth-300">
          Availability: <span className="font-medium text-earth-900 dark:text-white">{data.collection.availability_rate.toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );
}

// ============ Financial Summary ============

function FinancialSummary({ data }: { data: ReportStats }) {
  const revenueByType = data.financial.revenue_by_type || {};
  const chartData = Object.entries(revenueByType).map(([type, info]) => ({
    name: type.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
    value: info.total,
    count: info.count,
  }));

  return (
    <div className="bg-white dark:bg-earth-900 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
      <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
        <DollarSign className="w-5 h-5 text-green-600" />
        Financial Summary
      </h3>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
            <p className="text-xs text-green-700 dark:text-green-400">Total Revenue</p>
            <p className="text-xl font-bold text-green-800 dark:text-green-300">
              ${data.financial.total_revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3">
            <p className="text-xs text-red-700 dark:text-red-400">Outstanding Balance</p>
            <p className="text-xl font-bold text-red-800 dark:text-red-300">
              ${data.financial.outstanding_balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>

        <div className="bg-earth-50 dark:bg-earth-800 rounded-lg p-3">
          <p className="text-xs text-earth-600 dark:text-earth-300 mb-1">Outstanding Fines</p>
          <p className="text-lg font-bold text-earth-900 dark:text-white">
            {data.financial.outstanding_fines_count.toLocaleString()} accounts
          </p>
        </div>

        {chartData.length > 0 && (
          <div>
            <p className="text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">Revenue by Type</p>
            <div className="space-y-2">
              {chartData.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span className="text-earth-700 dark:text-earth-300">{item.name}</span>
                  </div>
                  <span className="font-medium text-earth-900 dark:text-white">
                    ${item.value.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============ Period Comparison ============

function PeriodComparison({ data }: { data: ReportStats }) {
  if (!data.comparison || !data.trends) {
    return (
      <div className="bg-white dark:bg-earth-900 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
        <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-amber-600" />
          Period Comparison
        </h3>
        <p className="text-sm text-earth-600 dark:text-earth-300 text-center py-8">
          No comparison data available. Generate a report with comparison enabled.
        </p>
      </div>
    );
  }

  const comparisons = [
    {
      label: "Checkouts",
      current: data.circulation.total_checkouts,
      previous: data.comparison.circulation.total_checkouts,
      change: data.trends.checkout_change_percent,
    },
    {
      label: "Revenue",
      current: data.financial.total_revenue,
      previous: data.comparison.financial.total_revenue,
      change: data.trends.revenue_change_percent,
      isCurrency: true,
    },
    {
      label: "Active Patrons",
      current: data.patrons.active_patrons,
      previous: data.comparison.patrons.active_patrons,
      change: data.trends.patron_engagement_change_percent,
    },
    {
      label: "New Patrons",
      current: data.patrons.new_patrons,
      previous: data.comparison.patrons.new_patrons,
    },
  ];

  return (
    <div className="bg-white dark:bg-earth-900 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
      <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
        <TrendingUp className="w-5 h-5 text-amber-600" />
        Period Comparison
      </h3>

      <div className="space-y-3">
        {comparisons.map((item) => {
          const formatVal = (v: number) =>
            item.isCurrency
              ? `$${v.toLocaleString(undefined, { minimumFractionDigits: 0 })}`
              : v.toLocaleString();

          return (
            <div key={item.label} className="flex items-center justify-between py-2 border-b border-earth-100 dark:border-earth-800 last:border-0">
              <div>
                <p className="text-sm font-medium text-earth-800 dark:text-earth-200">{item.label}</p>
                <div className="flex gap-3 text-xs text-earth-600 dark:text-earth-300 mt-0.5">
                  <span>Current: {formatVal(item.current)}</span>
                  <span>Previous: {formatVal(item.previous)}</span>
                </div>
              </div>
              {item.change !== undefined && <TrendBadge value={item.change} />}
            </div>
          );
        })}
      </div>

      <div className="mt-4 p-3 bg-earth-50 dark:bg-earth-800 rounded-lg text-xs text-earth-600 dark:text-earth-300">
        Comparison period: {new Date(data.comparison.period.start_date).toLocaleDateString()} - {new Date(data.comparison.period.end_date).toLocaleDateString()}
      </div>
    </div>
  );
}

// ============ Narrative Prompts Panel ============

function NarrativePromptsPanel({ data }: { data: ReportStats }) {
  const [expanded, setExpanded] = useState(true);
  const prompts = data.narrative_prompts;

  if (!prompts) return null;

  const categories = [
    { key: "circulation" as const, label: "Circulation", icon: BookOpen, color: "text-lsc-orange dark:text-lsc-orange-light" },
    { key: "financial" as const, label: "Financial", icon: DollarSign, color: "text-green-600" },
    { key: "patrons" as const, label: "Patrons", icon: Users, color: "text-amber-600" },
    { key: "general" as const, label: "General", icon: MessageSquare, color: "text-purple-600" },
  ];

  return (
    <div className="mt-6 bg-white dark:bg-earth-900 rounded-lg border border-earth-200 dark:border-earth-700">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-6 text-left"
      >
        <h3 className="text-lg font-semibold text-earth-900 dark:text-white flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-purple-600" />
          Discussion Prompts for Board
        </h3>
        {expanded ? (
          <ChevronUp className="w-5 h-5 text-earth-600" />
        ) : (
          <ChevronDown className="w-5 h-5 text-earth-600" />
        )}
      </button>

      {expanded && (
        <div className="px-6 pb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map(({ key, label, icon: Icon, color }) => {
            const items = prompts[key];
            if (!items || items.length === 0) return null;

            return (
              <div key={key} className="bg-earth-50 dark:bg-earth-800 rounded-lg p-4">
                <h4 className={`text-sm font-semibold ${color} mb-2 flex items-center gap-2`}>
                  <Icon className="w-4 h-4" />
                  {label}
                </h4>
                <ul className="space-y-2">
                  {items.map((prompt, idx) => (
                    <li key={idx} className="text-sm text-earth-700 dark:text-earth-300 leading-relaxed">
                      {prompt}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============ Email Report Modal ============

interface EmailModalProps {
  reportId: number;
  onClose: () => void;
  onSuccess: () => void;
}

function EmailReportModal({ reportId, onClose, onSuccess }: EmailModalProps) {
  const { t } = useTranslation();
  const [sending, setSending] = useState(false);
  const [emails, setEmails] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState("");

  const addEmail = () => {
    const trimmed = emailInput.trim();
    if (trimmed && !emails.includes(trimmed) && trimmed.includes("@")) {
      setEmails([...emails, trimmed]);
      setEmailInput("");
    }
  };

  const removeEmail = (email: string) => {
    setEmails(emails.filter((e) => e !== email));
  };

  const handleSend = async () => {
    if (emails.length === 0) {
      toast.error(t('boardReports.addAtLeastOneEmail'));
      return;
    }

    try {
      setSending(true);
      const response = await api.post(`${API_BASE}/board/reports/${reportId}/send-email`, emails);
      if (response.success) {
        toast.success(response.message);
        onSuccess();
      } else {
        toast.error(response.message || t('toast.boardReports.failedToSendEmails'));
      }
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('boardReports.failedToSendReportEmail'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-900 rounded-lg shadow-lg max-w-md w-full">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <Send className="w-5 h-5" />
              Email Report to Board
            </h2>
            <button onClick={onClose} className="text-earth-600 hover:text-earth-600 dark:text-earth-200">
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
            Send the report with PowerPoint and PDF attachments to board members.
          </p>

          <div className="mb-4">
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Recipient Emails
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addEmail();
                  }
                }}
                className="flex-1 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white text-sm"
                placeholder={t('placeholder.boardReports.boardmemberexamplecom')}
              />
              <button
                type="button"
                onClick={addEmail}
                className="px-3 py-2 bg-earth-300 dark:bg-earth-700 rounded-lg hover:bg-earth-400 dark:hover:bg-earth-600 text-sm"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {emails.map((email) => (
                <span
                  key={email}
                  className="px-2 py-1 bg-earth-100 dark:bg-earth-800 text-earth-800 dark:text-lsc-orange-light/80 rounded text-xs flex items-center gap-1"
                >
                  {email}
                  <button
                    type="button"
                    onClick={() => removeEmail(email)}
                    className="ml-1 hover:text-red-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-earth-700 dark:text-earth-300 hover:bg-earth-100 dark:hover:bg-earth-800 rounded-lg transition-colors text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleSend}
              disabled={sending || emails.length === 0}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 text-sm"
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send to {emails.length} Recipient{emails.length !== 1 ? "s" : ""}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============ Generator Form Component ============

interface GeneratorFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

function BoardReportGeneratorForm({ onClose, onSuccess }: GeneratorFormProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    end_date: new Date().toISOString().split("T")[0],
    include_comparison: true,
    export_format: "both",
    send_to_emails: [] as string[],
  });
  const [emailInput, setEmailInput] = useState("");

  const addEmail = () => {
    const trimmed = emailInput.trim();
    if (trimmed && !formData.send_to_emails.includes(trimmed) && trimmed.includes("@")) {
      setFormData({ ...formData, send_to_emails: [...formData.send_to_emails, trimmed] });
      setEmailInput("");
    }
  };

  const removeEmail = (email: string) => {
    setFormData({
      ...formData,
      send_to_emails: formData.send_to_emails.filter((e) => e !== email),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await api.post(`${API_BASE}/board/reports/generate`, {
        start_date: new Date(formData.start_date ?? '').toISOString(),
        end_date: new Date(formData.end_date ?? '').toISOString(),
        include_comparison: formData.include_comparison,
        export_format: formData.export_format,
        send_to_emails: formData.send_to_emails.length > 0 ? formData.send_to_emails : undefined,
      });
      toast.success(t('toast.boardReports.reportGeneratedSuccessfully'));
      onSuccess();
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('boardReports.failedToGenerateReport'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <StaffLayout title="Board Reports">
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white dark:bg-earth-900 rounded-lg shadow-lg max-w-md w-full my-8">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
              Generate Custom Report
            </h2>
            <button onClick={onClose} className="text-earth-600 hover:text-earth-600 dark:text-earth-200">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Export Format
              </label>
              <select
                value={formData.export_format}
                onChange={(e) => setFormData({ ...formData, export_format: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white text-sm"
              >
                <option value="both">PowerPoint & PDF</option>
                <option value="powerpoint">PowerPoint Only</option>
                <option value="pdf">PDF Only</option>
              </select>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.include_comparison}
                onChange={(e) => setFormData({ ...formData, include_comparison: e.target.checked })}
                className="w-4 h-4"
              />
              <span className="text-sm text-earth-700 dark:text-earth-300">
                Include comparison to previous period
              </span>
            </label>

            {/* Email Recipients */}
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Email to Board Members (optional)
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addEmail();
                    }
                  }}
                  className="flex-1 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white text-sm"
                  placeholder={t('placeholder.boardReports.boardmemberexamplecom')}
                />
                <button
                  type="button"
                  onClick={addEmail}
                  className="px-3 py-2 bg-earth-300 dark:bg-earth-700 rounded-lg hover:bg-earth-400 dark:hover:bg-earth-600 text-sm"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.send_to_emails.map((email) => (
                  <span
                    key={email}
                    className="px-2 py-1 bg-earth-100 dark:bg-earth-800 text-earth-800 dark:text-lsc-orange-light/80 rounded text-xs flex items-center gap-1"
                  >
                    {email}
                    <button type="button" onClick={() => removeEmail(email)} className="hover:text-red-600">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-earth-700 dark:text-earth-300 hover:bg-earth-100 dark:hover:bg-earth-800 rounded-lg transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-lsc-primary text-white rounded-lg hover:bg-lsc-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 text-sm"
              >
                {loading && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                Generate Report
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </StaffLayout>
  );
}