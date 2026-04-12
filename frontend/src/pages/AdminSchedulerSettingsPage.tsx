import { useState, useEffect } from 'react';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '@/lib/api-client';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import {
  Clock,
  Save,
  RefreshCw,
  AlertCircle,
  Bell,
  RotateCcw,
  Info,
  Timer,
} from 'lucide-react';
import { StaffLayout } from '../components/staff/StaffLayout'
import { useTranslation} from '@/i18n'
interface SchedulerConfig {
  scheduler_enabled: boolean;
  scheduler_timezone: string;
  scheduler_job_store: string;
  scheduler_retry_enabled: boolean;
  scheduler_retry_max_attempts: number;
  scheduler_retry_initial_delay: number;
  scheduler_retry_max_delay: number;
  overdue_notice_interval_days: number;
  hold_expiry_days: number;
  job_alert_enabled: boolean;
  job_alert_email: string;
  job_alert_warning_threshold: number;
  job_alert_critical_threshold: number;
  job_log_retention_days: number;
}

const DEFAULT_SCHEDULER_CONFIG: SchedulerConfig = {
  scheduler_enabled: true,
  scheduler_timezone: 'UTC',
  scheduler_job_store: 'sqlalchemy',
  scheduler_retry_enabled: true,
  scheduler_retry_max_attempts: 3,
  scheduler_retry_initial_delay: 2.0,
  scheduler_retry_max_delay: 300.0,
  overdue_notice_interval_days: 7,
  hold_expiry_days: 7,
  job_alert_enabled: true,
  job_alert_email: '',
  job_alert_warning_threshold: 5.0,
  job_alert_critical_threshold: 15.0,
  job_log_retention_days: 90,
};

const TIMEZONE_OPTIONS = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu',
];

export default function AdminSchedulerSettingsPage() {
  const { t } = useTranslation()
  const { features, loading: contextLoading, refetch } = useOrganizationFeatures();
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<SchedulerConfig>(DEFAULT_SCHEDULER_CONFIG);

  useEffect(() => {
    if (features?.configuration) {
      const schedulerConfig = (features.configuration as Record<string, unknown>)?.scheduler as SchedulerConfig | undefined;
      if (schedulerConfig) {
        setConfig({ ...DEFAULT_SCHEDULER_CONFIG, ...schedulerConfig });
      }
    }
  }, [features]);

  const handleToggle = (field: keyof SchedulerConfig) => {
    setConfig(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleNumberChange = (field: keyof SchedulerConfig, value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      setConfig(prev => ({ ...prev, [field]: numValue }));
    }
  };

  const handleStringChange = (field: keyof SchedulerConfig, value: string) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        configuration: {
          ...(features?.configuration || {}),
          scheduler: config,
        },
        reason: 'Admin update via scheduler settings UI',
      };
      await api.patch(`${API_BASE}/organization-features`, payload);
      await refetch();
      toast.success(t('admin.adminSchedulerSettings.schedulerSettingsUpdatedSuccessfully'));
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminSchedulerSettings.failedToUpdateSchedulerSettings'));
    } finally {
      setSaving(false);
    }
  };

  if (contextLoading || !features) {
    return (
      <StaffLayout title="Scheduler Settings">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-yellow-600" />
        </div>
      </StaffLayout>
    );
  }

  return (
    <StaffLayout title="Scheduler Settings">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <Clock className="w-8 h-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            Scheduler Settings
          </h1>
        </div>

        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex gap-3">
          <Info className="w-5 h-5 text-yellow-700 dark:text-yellow-300 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            The scheduler handles automated tasks like overdue notices, hold expiration, fine calculations,
            and data cleanup. Changes here affect when and how these background jobs run.
          </p>
        </div>

        {/* General Scheduler */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Timer className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              General
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between py-3">
              <div>
                <h3 className="font-medium text-earth-900 dark:text-white">Scheduler Enabled</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">{t('admin.adminSchedulerSettings.enableOrDisableTheBackground')}</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('scheduler_enabled')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.scheduler_enabled ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  config.scheduler_enabled ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Timezone
              </label>
              <select
                value={config.scheduler_timezone}
                onChange={(e) => handleStringChange('scheduler_timezone', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              >
                {TIMEZONE_OPTIONS.map(tz => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Job Store
              </label>
              <select
                value={config.scheduler_job_store}
                onChange={(e) => handleStringChange('scheduler_job_store', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              >
                <option value="sqlalchemy">SQLAlchemy (Persistent)</option>
                <option value="memory">Memory (Non-persistent)</option>
              </select>
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSchedulerSettings.persistentStoreSurvivesRestarts')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Overdue Notice Interval (days)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={config.overdue_notice_interval_days}
                onChange={(e) => handleNumberChange('overdue_notice_interval_days', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Hold Expiry (days)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={config.hold_expiry_days}
                onChange={(e) => handleNumberChange('hold_expiry_days', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSchedulerSettings.daysBeforeUnclaimedHoldsExpire')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Job Log Retention (days)
              </label>
              <input
                type="number"
                min={7}
                max={365}
                value={config.job_log_retention_days}
                onChange={(e) => handleNumberChange('job_log_retention_days', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Retry Settings */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <RotateCcw className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Retry Policy
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between py-3">
              <div>
                <h3 className="font-medium text-earth-900 dark:text-white">Retry Enabled</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">{t('admin.adminSchedulerSettings.automaticallyRetryFailedJobs')}</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('scheduler_retry_enabled')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.scheduler_retry_enabled ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  config.scheduler_retry_enabled ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Max Retry Attempts
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={config.scheduler_retry_max_attempts}
                onChange={(e) => handleNumberChange('scheduler_retry_max_attempts', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Initial Delay (seconds)
              </label>
              <input
                type="number"
                min={0.5}
                max={60}
                step={0.5}
                value={config.scheduler_retry_initial_delay}
                onChange={(e) => handleNumberChange('scheduler_retry_initial_delay', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSchedulerSettings.waitTimeBeforeFirstRetry')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Max Delay (seconds)
              </label>
              <input
                type="number"
                min={10}
                max={3600}
                value={config.scheduler_retry_max_delay}
                onChange={(e) => handleNumberChange('scheduler_retry_max_delay', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSchedulerSettings.maximumWaitBetweenRetries')}</p>
            </div>
          </div>
        </div>

        {/* Job Alerting */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Job Alerting
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between py-3">
              <div>
                <h3 className="font-medium text-earth-900 dark:text-white">Alerts Enabled</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">{t('admin.adminSchedulerSettings.sendAlertsWhenJobsFail')}</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('job_alert_enabled')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.job_alert_enabled ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  config.job_alert_enabled ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Alert Email
              </label>
              <input
                type="email"
                value={config.job_alert_email}
                onChange={(e) => handleStringChange('job_alert_email', e.target.value)}
                placeholder={t('placeholder.adminSchedulerSettings.adminlibrarycom')}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSchedulerSettings.fallsBackToSystemFrom')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Warning Threshold (%)
              </label>
              <input
                type="number"
                min={1}
                max={50}
                step={0.5}
                value={config.job_alert_warning_threshold}
                onChange={(e) => handleNumberChange('job_alert_warning_threshold', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                <AlertCircle className="w-3 h-3 inline text-yellow-500" /> Alert when failure rate exceeds this
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Critical Threshold (%)
              </label>
              <input
                type="number"
                min={5}
                max={100}
                step={0.5}
                value={config.job_alert_critical_threshold}
                onChange={(e) => handleNumberChange('job_alert_critical_threshold', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                <AlertCircle className="w-3 h-3 inline text-red-500" /> Critical alert threshold
              </p>
            </div>
          </div>
        </div>

        {/* Save */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
          >
            {saving ? <RefreshCw className="w-5 h-5 motion-safe:animate-spin" /> : <Save className="w-5 h-5" />}
            {saving ? 'Saving...' : 'Save Scheduler Settings'}
          </button>
        </div>
      </div>
    </StaffLayout>
  );
}