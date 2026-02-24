import { useEffect, useState } from "react";
import { Download, Plus, RefreshCw, Loader2 } from "lucide-react";
import api from "../../api/api";
import toast from "react-hot-toast";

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
}

export default function BoardReportsPage() {
  const [reports, setReports] = useState<BoardReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showGenerator, setShowGenerator] = useState(false);
  const [skip, setSkip] = useState(0);
  const limit = 10;

  useEffect(() => {
    fetchReports();
  }, [skip]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/api/v1/board/reports?skip=${skip}&limit=${limit}`);
      setReports(response);
    } catch (error: unknown) {
      console.error("Failed to fetch reports:", error);
      toast.error("Failed to load reports");
    } finally {
      setLoading(false);
    }
  };

  const generateMonthlyReport = async () => {
    try {
      setGenerating(true);
      const response = await api.get("/api/v1/board/reports/quick/monthly-report");
      toast.success("Monthly report generated successfully!");
      fetchReports();
      setShowGenerator(false);
    } catch (error: unknown) {
      console.error("Failed to generate report:", error);
      toast.error("Failed to generate monthly report");
    } finally {
      setGenerating(false);
    }
  };

  const downloadFile = async (reportId: number, format: "powerpoint" | "pdf") => {
    try {
      const endpoint = format === "powerpoint"
        ? `/api/v1/board/reports/${reportId}/powerpoint`
        : `/api/v1/board/reports/${reportId}/pdf`;

      const response = await api.get(endpoint, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([response]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `board_report_${reportId}.${format === "powerpoint" ? "pptx" : "pdf"}`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      toast.success(`${format === "powerpoint" ? "PowerPoint" : "PDF"} downloaded`);
    } catch (error: unknown) {
      console.error(`Failed to download ${format}:`, error);
      toast.error(`Failed to download ${format}`);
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

  if (loading && reports.length === 0) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="motion-safe:animate-pulse space-y-4">
          <div className="h-8 bg-earth-200 dark:bg-earth-600 rounded w-1/3"></div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-earth-200 dark:bg-earth-600 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">Board Reports</h1>
        <p className="text-earth-600 dark:text-earth-200 mt-2">
          Eliminate report compilation stress in LSC.
        </p>
        <ul className="mt-4 space-y-1 text-sm text-earth-700 dark:text-earth-300 list-disc list-inside">
          <li>Pre-built report templates for every need</li>
          <li>Scheduled auto-generation</li>
          <li>Email delivery to stakeholders</li>
          <li>Board report one-click generation</li>
          <li>State report auto-fill</li>
          <li>Grant reporting data ready</li>
          <li>No manual counting ever</li>
          <li>Trust the numbers</li>
          <li>Spend time on service, not spreadsheets</li>
        </ul>
        <p className="text-earth-700 dark:text-earth-300 mt-3 font-medium">
          Reports should take minutes, not hours.
        </p>
      </div>

      {/* Action Buttons */}
      <div className="mb-6 flex flex-wrap gap-3">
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
          Custom Date Range
        </button>
      </div>

      {/* Reports Table */}
      {reports.length === 0 ? (
        <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 rounded-lg">
          <p className="text-earth-600 dark:text-earth-400 mb-4">No reports generated yet</p>
          <button
            onClick={generateMonthlyReport}
            disabled={generating}
            className="px-4 py-2 bg-lsc-primary text-white rounded-lg hover:bg-lsc-primary/90 disabled:opacity-50"
          >
            Generate First Report
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-earth-200 dark:border-earth-700">
          <table className="w-full">
            <thead className="bg-earth-100 dark:bg-earth-800">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-earth-900 dark:text-white">Period</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-earth-900 dark:text-white">Status</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-earth-900 dark:text-white">Format</th>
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
                  }`}
                >
                  <td className="px-4 py-3 text-sm text-earth-900 dark:text-white">
                    {formatPeriod(report.report_period_start, report.report_period_end)}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        report.status === "generated"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                          : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                      }`}
                    >
                      {report.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-earth-900 dark:text-white">
                    <div className="flex gap-1">
                      {report.file_powerpoint && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded text-xs">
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
                  <td className="px-4 py-3 text-sm text-earth-600 dark:text-earth-400">
                    {report.generated_at ? formatDate(report.generated_at) : "-"}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex gap-2">
                      {report.file_powerpoint && (
                        <button
                          onClick={() => downloadFile(report.id, "powerpoint")}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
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
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {reports.length > 0 && (
        <div className="mt-6 flex justify-between items-center">
          <button
            onClick={() => setSkip(Math.max(0, skip - limit))}
            disabled={skip === 0}
            className="px-4 py-2 bg-earth-200 dark:bg-earth-700 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-earth-600 dark:text-earth-400">
            Showing {skip + 1}-{Math.min(skip + limit, skip + reports.length)} reports
          </span>
          <button
            onClick={() => setSkip(skip + limit)}
            disabled={reports.length < limit}
            className="px-4 py-2 bg-earth-200 dark:bg-earth-700 rounded disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

      {/* Generator Modal */}
      {showGenerator && (
        <BoardReportGeneratorForm
          onClose={() => setShowGenerator(false)}
          onSuccess={() => {
            setShowGenerator(false);
            setSkip(0);
            fetchReports();
          }}
        />
      )}
    </div>
  );
}

// Generator Form Component
interface GeneratorFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

function BoardReportGeneratorForm({ onClose, onSuccess }: GeneratorFormProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    end_date: new Date().toISOString().split("T")[0],
    include_comparison: true,
    export_format: "both",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await api.post("/api/v1/board/reports/generate", {
        start_date: new Date(formData.start_date).toISOString(),
        end_date: new Date(formData.end_date).toISOString(),
        include_comparison: formData.include_comparison,
        export_format: formData.export_format,
      });
      toast.success("Report generated successfully!");
      onSuccess();
    } catch (error: unknown) {
      console.error("Failed to generate report:", error);
      toast.error("Failed to generate report");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-900 rounded-lg shadow-lg max-w-md w-full">
        <div className="p-6">
          <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Generate Custom Report
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white"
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
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                Export Format
              </label>
              <select
                value={formData.export_format}
                onChange={(e) => setFormData({ ...formData, export_format: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white"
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

            <div className="flex gap-2 justify-end pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-earth-700 dark:text-earth-300 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-lsc-primary text-white rounded-lg hover:bg-lsc-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                Generate Report
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
