import * as Sentry from "@sentry/browser"
import { useEffect, useState } from "react";
import { DestructiveActionDialog } from "@/components/dialogs/DestructiveActionDialog";
import { Plus, Edit2, Trash2, Clock, Loader2 } from "lucide-react";
import api from "../../api/api";
import toast from "react-hot-toast";
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'

interface ReportSchedule {
  id: number;
  name: string;
  is_active: boolean;
  frequency: string;
  day_of_month?: number;
  day_of_week?: number;
  time_of_day?: string;
  template_id?: number;
  recipient_user_ids?: number[];
  recipient_emails?: string[];
  report_format: string;
  include_comparison: boolean;
  last_run_at?: string;
  next_run_at?: string;
  last_status?: string;
}

const frequencyLabels = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  annually: "Annually",
};

const _dayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export default function BoardReportSchedulesPage() {
  const { t } = useTranslation()
  const [schedules, setSchedules] = useState<ReportSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  useEffect(() => {
    fetchSchedules();
  }, []);

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      const response = await api.get(`${API_BASE}/board/reports/schedules`);
      setSchedules(response);
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('boardReportSchedules.failedToLoadSchedules'));
    } finally {
      setLoading(false);
    }
  };

  const deleteSchedule = (id: number) => {
    setPendingDeleteId(id);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteSchedule = async () => {
    if (pendingDeleteId === null) return;
    try {
      setDeleting(pendingDeleteId);
      await api.delete(`${API_BASE}/board/reports/schedules/${pendingDeleteId}`);
      toast.success("Schedule deleted");
      fetchSchedules();
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('boardReportSchedules.failedToDeleteSchedule'));
    } finally {
      setDeleting(null);
      setShowDeleteConfirm(false);
      setPendingDeleteId(null);
    }
  };

  const formatScheduleDescription = (schedule: ReportSchedule): string => {
    let desc = `${frequencyLabels[schedule.frequency as keyof typeof frequencyLabels]}`;

    if (schedule.frequency === "monthly" && schedule.day_of_month) {
      desc += ` on the ${schedule.day_of_month}th`;
    } else if (schedule.frequency === "quarterly" && schedule.day_of_month) {
      desc += ` on the ${schedule.day_of_month}th`;
    }

    if (schedule.time_of_day) {
      desc += ` at ${schedule.time_of_day}`;
    }

    return desc;
  };

  if (loading) {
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
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            Report Schedules
          </h1>
          <p className="text-earth-600 dark:text-earth-200 mt-2">
            Configure automatic board report generation on a recurring schedule.
          </p>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-lsc-primary text-white rounded-lg hover:bg-lsc-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Schedule
        </button>
      </div>

      {/* Schedules List */}
      {schedules.length === 0 ? (
        <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 rounded-lg">
          <Clock className="w-12 h-12 text-earth-500 dark:text-earth-300 mx-auto mb-4" />
          <p className="text-earth-600 dark:text-earth-300 mb-4">No schedules configured</p>
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-lsc-primary text-white rounded-lg hover:bg-lsc-primary/90"
          >
            Create First Schedule
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {schedules.map((schedule) => (
            <div
              key={schedule.id}
              className="bg-white dark:bg-earth-900 rounded-lg border border-earth-200 dark:border-earth-700 p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                    {schedule.name}
                  </h3>
                  <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                    {formatScheduleDescription(schedule)}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    schedule.is_active
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                  }`}
                >
                  {schedule.is_active ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                <div>
                  <p className="text-earth-600 dark:text-earth-300">Format</p>
                  <p className="font-medium text-earth-900 dark:text-white">
                    {schedule.report_format === "both"
                      ? "PowerPoint & PDF"
                      : schedule.report_format === "powerpoint"
                        ? "PowerPoint"
                        : "PDF"}
                  </p>
                </div>
                <div>
                  <p className="text-earth-600 dark:text-earth-300">Recipients</p>
                  <p className="font-medium text-earth-900 dark:text-white">
                    {(schedule.recipient_emails?.length || 0) +
                      (schedule.recipient_user_ids?.length || 0)}{" "}
                    member{(schedule.recipient_emails?.length || 0) + (schedule.recipient_user_ids?.length || 0) !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>

              {schedule.last_run_at && (
                <div className="mb-4 text-xs text-earth-600 dark:text-earth-300">
                  Last run: {new Date(schedule.last_run_at).toLocaleDateString()}
                  {schedule.last_status && ` (${schedule.last_status})`}
                </div>
              )}

              {schedule.next_run_at && (
                <div className="mb-4 text-xs text-earth-600 dark:text-earth-300">
                  Next run: {new Date(schedule.next_run_at).toLocaleDateString()}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditingId(schedule.id);
                    setShowForm(true);
                  }}
                  className="flex items-center gap-1 px-3 py-2 text-sm bg-earth-500 text-white rounded hover:bg-lsc-orange transition-colors"
                >
                  <Edit2 className="w-3 h-3" />
                  Edit
                </button>
                <button
                  onClick={() => deleteSchedule(schedule.id)}
                  disabled={deleting === schedule.id}
                  className="flex items-center gap-1 px-3 py-2 text-sm bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50 transition-colors"
                >
                  {deleting === schedule.id ? (
                    <Loader2 className="w-3 h-3 motion-safe:animate-spin" />
                  ) : (
                    <Trash2 className="w-3 h-3" />
                  )}
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <ScheduleFormModal
          scheduleId={editingId}
          onClose={() => {
            setShowForm(false);
            setEditingId(null);
          }}
          onSuccess={() => {
            setShowForm(false);
            setEditingId(null);
            fetchSchedules();
          }}
        />
      )}
    </div>
  );
}

interface ScheduleFormModalProps {
  scheduleId: number | null;
  onClose: () => void;
  onSuccess: () => void;
}

function ScheduleFormModal({ scheduleId, onClose, onSuccess }: ScheduleFormModalProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    is_active: true,
    frequency: "monthly",
    day_of_month: 1,
    time_of_day: "09:00",
    recipient_emails: [],
    report_format: "both",
    include_comparison: true,
  });
  const [emailInput, setEmailInput] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const confirmDeleteSchedule = async () => {
    if (pendingDeleteId === null) return;
    setDeleting(pendingDeleteId);
    setPendingDeleteId(null);
    setShowDeleteConfirm(false);
    setDeleting(null);
  };

  useEffect(() => {
    if (scheduleId) {
      fetchSchedule();
    }
  }, [scheduleId]);

  const fetchSchedule = async () => {
    try {
      const response = await api.get(`${API_BASE}/board/reports/schedules/${scheduleId}`);
      setFormData(response);
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('boardReportSchedules.failedToLoadSchedule'));
    }
  };

  const addEmail = () => {
    if (emailInput && !formData.recipient_emails.includes(emailInput)) {
      setFormData({
        ...formData,
        recipient_emails: [...formData.recipient_emails, emailInput],
      });
      setEmailInput("");
    }
  };

  const removeEmail = (email: string) => {
    setFormData({
      ...formData,
      recipient_emails: formData.recipient_emails.filter((e) => e !== email),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);

      if (scheduleId) {
        await api.put(`${API_BASE}/board/reports/schedules/${scheduleId}`, formData);
        toast.success("Schedule updated");
      } else {
        await api.post(`${API_BASE}/board/reports/schedules`, formData);
        toast.success("Schedule created");
      }

      onSuccess();
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      toast.error(t('boardReportSchedules.failedToSaveSchedule'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white dark:bg-earth-900 rounded-lg shadow-lg max-w-md w-full my-8">
        <div className="p-6">
          <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            {scheduleId ? "Edit Schedule" : "New Schedule"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Schedule Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Frequency *
              </label>
              <select
                value={formData.frequency}
                onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white"
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="annually">Annually</option>
              </select>
            </div>

            {(formData.frequency === "monthly" || formData.frequency === "quarterly") && (
              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  Day of Month (1-31)
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={formData.day_of_month}
                  onChange={(e) =>
                    setFormData({ ...formData, day_of_month: parseInt(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Time of Day
              </label>
              <input
                type="time"
                value={formData.time_of_day}
                onChange={(e) => setFormData({ ...formData, time_of_day: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Report Format
              </label>
              <select
                value={formData.report_format}
                onChange={(e) => setFormData({ ...formData, report_format: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white"
              >
                <option value="both">PowerPoint & PDF</option>
                <option value="powerpoint">PowerPoint Only</option>
                <option value="pdf">PDF Only</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Recipient Emails
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addEmail())}
                  className="flex-1 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-800 text-earth-900 dark:text-white"
                  placeholder="Enter email address"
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
                {formData.recipient_emails.map((email) => (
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
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.include_comparison}
                onChange={(e) =>
                  setFormData({ ...formData, include_comparison: e.target.checked })
                }
                className="w-4 h-4"
              />
              <span className="text-sm text-earth-700 dark:text-earth-300">
                Include comparison to previous period
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4"
              />
              <span className="text-sm text-earth-700 dark:text-earth-300">Active</span>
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
                {scheduleId ? "Update" : "Create"} Schedule
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

      <DestructiveActionDialog
        isOpen={showDeleteConfirm}
        title="Delete Schedule"
        message="Are you sure you want to delete this schedule? This action cannot be undone."
        isLoading={deleting !== null}
        onConfirm={confirmDeleteSchedule}
        onCancel={() => { setShowDeleteConfirm(false); setPendingDeleteId(null); }}
      />
    </>
  );
}