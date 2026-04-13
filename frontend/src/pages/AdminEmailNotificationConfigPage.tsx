import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '@/lib/api-client';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import {
  Settings,
  Save,
  RefreshCw,
  Mail,
  ToggleRight,
  AlertCircle,
  Send,
  Eye,
  Clock,
  Bell,
} from 'lucide-react';
import { StaffLayout } from '../components/staff/StaffLayout'
import { useTranslation} from '@/i18n'
interface NotificationConfig {
  notifications_enabled: boolean;
  courtesy_notice_enabled: boolean;
  courtesy_notice_days_before: number;
  overdue_notice_enabled: boolean;
  overdue_notice_frequency_days: number;
  overdue_max_notices_before_suspension: number;
  hold_placed_notification_enabled: boolean;
  hold_ready_notification_enabled: boolean;
  hold_expiring_soon_notification_enabled: boolean;
  hold_expiring_soon_days: number;
  event_reminder_enabled: boolean;
  event_reminder_days_before: number;
  patron_default_email_notifications: boolean;
  patron_default_sms_notifications: boolean;
  test_email_address?: string;
}

interface NotificationTemplate {
  id: string;
  name: string;
  subject: string;
  preview: string;
  variables: string[];
}

interface AuditLog {
  id: number;
  action: string;
  changes: Record<string, { old: string | number | boolean; new: string | number | boolean }>;
  changed_by: string;
  changed_at: string;
}

// Sample notification templates
const NOTIFICATION_TEMPLATES: NotificationTemplate[] = [
  {
    id: 'courtesy_notice',
    name: 'Courtesy Notice',
    subject: 'Reminder: Item due on {due_date}',
    preview:
      'Dear {patron_name}, your item "{item_title}" is due on {due_date}. Please renew or return it on time.',
    variables: ['patron_name', 'item_title', 'due_date', 'library_name'],
  },
  {
    id: 'overdue_notice',
    name: 'Overdue Notice',
    subject: 'Your item is now overdue',
    preview:
      'Dear {patron_name}, your item "{item_title}" is now overdue. Please return or renew it immediately. Late fees may apply.',
    variables: ['patron_name', 'item_title', 'overdue_days', 'late_fee', 'library_name'],
  },
  {
    id: 'hold_placed',
    name: 'Hold Placed Confirmation',
    subject: 'Your hold for {item_title} has been placed',
    preview:
      'Dear {patron_name}, we have placed a hold on "{item_title}". You will be notified when it is ready for pickup.',
    variables: ['patron_name', 'item_title', 'position_in_queue', 'library_name'],
  },
  {
    id: 'hold_ready',
    name: 'Hold Ready for Pickup',
    subject: '{item_title} is ready for pickup',
    preview:
      'Dear {patron_name}, your hold "{item_title}" is ready for pickup at {branch_location}. Please pick it up within {hold_available_days} days.',
    variables: ['patron_name', 'item_title', 'branch_location', 'hold_available_days'],
  },
  {
    id: 'hold_expiring',
    name: 'Hold Expiring Soon',
    subject: 'Your hold expires soon',
    preview:
      'Dear {patron_name}, your hold "{item_title}" will expire in {days_remaining} days. Please pick it up soon.',
    variables: ['patron_name', 'item_title', 'days_remaining', 'branch_location'],
  },
  {
    id: 'event_reminder',
    name: 'Event Reminder',
    subject: 'Reminder: {event_title} is coming up',
    preview:
      'Dear {patron_name}, we wanted to remind you that "{event_title}" is scheduled for {event_date} at {branch_location}. We hope to see you there!',
    variables: ['patron_name', 'event_title', 'event_date', 'event_time', 'branch_location'],
  },
];

export default function AdminEmailNotificationConfigPage() {
  const { t } = useTranslation()
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { features: _features, loading: contextLoading, refetch } = useOrganizationFeatures();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [reason, setReason] = useState('');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [showAuditTrail, setShowAuditTrail] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<NotificationTemplate | null>(null);

  const [config, setConfig] = useState<NotificationConfig>({
    notifications_enabled: true,
    courtesy_notice_enabled: true,
    courtesy_notice_days_before: 3,
    overdue_notice_enabled: true,
    overdue_notice_frequency_days: 7,
    overdue_max_notices_before_suspension: 3,
    hold_placed_notification_enabled: true,
    hold_ready_notification_enabled: true,
    hold_expiring_soon_notification_enabled: true,
    hold_expiring_soon_days: 3,
    event_reminder_enabled: true,
    event_reminder_days_before: 7,
    patron_default_email_notifications: true,
    patron_default_sms_notifications: false,
    test_email_address: '',
  });

  useEffect(() => {
    loadConfiguration();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadConfiguration = async () => {
    try {
      setLoading(true);
      // In a real implementation, this would fetch from an actual endpoint
      // For now, we'll use the data already available from organization features
      const response = await api.get(`${API_BASE}/organization-features`);

      // Extract notification config from organization features if available
      if (response.configuration?.notification_settings) {
        setConfig((prev) => ({
          ...prev,
          ...response.configuration.notification_settings,
        }));
      }

      // Load audit logs
      await loadAuditLogs();
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      // Use default config on error
    } finally {
      setLoading(false);
    }
  };

  const loadAuditLogs = async () => {
    try {
      const response = await api.get(`${API_BASE}/admin/audit/staff-activity?page=1&page_size=10`);
      if (response && response.logs) {
        setAuditLogs(response.logs.map((log: { id: number; action?: string; activity_type?: string; changes?: Record<string, { old: string | number | boolean; new: string | number | boolean }>; details?: Record<string, { old: string | number | boolean; new: string | number | boolean }>; changed_by?: string; admin_email?: string; changed_at?: string; created_at?: string }) => ({
          id: log.id,
          action: log.action || log.activity_type || 'Configuration change',
          changes: log.changes || log.details || {},
          changed_by: log.changed_by || log.admin_email || 'Unknown',
          changed_at: log.changed_at || log.created_at || new Date().toISOString(),
        })));
      } else {
        setAuditLogs([]);
      }
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
      setAuditLogs([]);
    }
  };

  const handleConfigChange = (field: keyof NotificationConfig, value: string | number | boolean) => {
    setConfig((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleToggle = (field: keyof NotificationConfig) => {
    setConfig((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      // Strip test_email_address — it's a UI-only field for the "send test" button,
      // not part of the persisted notification settings.
      const { test_email_address: _testEmail, ...persistedConfig } = config;

      const payload = {
        configuration: {
          notification_settings: persistedConfig,
        },
        reason: reason || 'Admin update via email notification settings UI',
      };

      await api.patch(`${API_BASE}/organization-features`, payload);
      await refetch();
      await loadConfiguration();
      toast.success(t('admin.adminEmailNotificationConfig.emailNotificationSettingsUpdatedSuccessfully'));
      setReason('');
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminEmailNotificationConfig.failedToUpdateNotificationSettings'));
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!config.test_email_address) {
      toast.error(t('admin.adminEmailNotificationConfig.pleaseEnterATestEmail'));
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(config.test_email_address)) {
      toast.error(t('admin.adminEmailNotificationConfig.pleaseEnterAValidEmail'));
      return;
    }

    try {
      setTestingEmail(true);
      await api.post(`${API_BASE}/notifications/send-test`, {
        email: config.test_email_address,
        template_id: 'test_notification',
      });
      toast.success(t('toast.adminEmailNotificationConfig.testEmailSentToTestemailaddress', { testemailaddress: config.test_email_address }));
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminEmailNotificationConfig.failedToSendTestEmail'));
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setTestingEmail(false);
    }
  };

  if (contextLoading || loading) {
    return (
      <StaffLayout title="Email & Notification Configuration">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-yellow-600" />
        </div>
      </StaffLayout>
    );
  }

  return (
    <StaffLayout title="Email & Notification Configuration">
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Mail className="w-8 h-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            Email & Notification Configuration
          </h1>
        </div>

        {/* Global Status Banner */}
        <div
          className={`rounded-lg p-4 border flex items-start gap-3 ${
            config.notifications_enabled
              ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
              : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
          }`}
        >
          <AlertCircle
            className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
              config.notifications_enabled ? 'text-green-600' : 'text-red-600'
            }`}
          />
          <div className="flex-1">
            <p
              className={`text-sm font-medium ${
                config.notifications_enabled
                  ? 'text-green-800 dark:text-green-200'
                  : 'text-red-800 dark:text-red-200'
              }`}
            >
              {config.notifications_enabled
                ? 'Email notifications are currently ENABLED globally'
                : 'Email notifications are currently DISABLED globally'}
            </p>
            <p className="text-xs mt-1 text-earth-600 dark:text-earth-300">
              {config.notifications_enabled
                ? 'All configured notifications will be sent to patrons according to their preferences.'
                : 'No notifications will be sent until this setting is enabled. Individual notification types may also be disabled.'}
            </p>
          </div>
        </div>

        {/* Master Toggle */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ToggleRight className="w-6 h-6 text-yellow-600" />
              <div>
                <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
                  Enable Email Notifications Globally
                </h2>
                <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                  Master switch for all notification types
                </p>
              </div>
            </div>
            <button
              onClick={() => handleToggle('notifications_enabled')}
              className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors ${
                config.notifications_enabled
                  ? 'bg-yellow-600'
                  : 'bg-earth-300 dark:bg-earth-600'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  config.notifications_enabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Configuration Sections */}
        <div className="space-y-6">
          {/* Courtesy Notices */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
                  Courtesy Notices
                </h2>
              </div>
              <button
                onClick={() => handleToggle('courtesy_notice_enabled')}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                  config.courtesy_notice_enabled ? 'bg-yellow-600' : 'bg-earth-300 dark:bg-earth-600'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                    config.courtesy_notice_enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
              Send notifications to patrons before due dates
            </p>
            {config.courtesy_notice_enabled && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                    Days before due date to send notice
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={config.courtesy_notice_days_before}
                      onChange={(e) =>
                        handleConfigChange('courtesy_notice_days_before', parseInt(e.target.value))
                      }
                      className="w-24 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                    />
                    <span className="text-sm text-earth-600 dark:text-earth-300">days</span>
                  </div>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-2">
                    Example: Setting to 3 will send notices 3 days before items are due
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Overdue Notices */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
                  Overdue Notices
                </h2>
              </div>
              <button
                onClick={() => handleToggle('overdue_notice_enabled')}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                  config.overdue_notice_enabled ? 'bg-yellow-600' : 'bg-earth-300 dark:bg-earth-600'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                    config.overdue_notice_enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
              Send periodic notices for overdue items and manage suspension
            </p>
            {config.overdue_notice_enabled && (
              <div className="space-y-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                    Frequency of notices (days between)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={config.overdue_notice_frequency_days}
                      onChange={(e) =>
                        handleConfigChange('overdue_notice_frequency_days', parseInt(e.target.value))
                      }
                      className="w-24 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                    />
                    <span className="text-sm text-earth-600 dark:text-earth-300">days</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                    Max notices before suspension
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={config.overdue_max_notices_before_suspension}
                      onChange={(e) =>
                        handleConfigChange(
                          'overdue_max_notices_before_suspension',
                          parseInt(e.target.value)
                        )
                      }
                      className="w-24 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                    />
                    <span className="text-sm text-earth-600 dark:text-earth-300">notices</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Hold Notifications */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              <Clock className="w-5 h-5 text-purple-600" />
              <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
                Hold Notifications
              </h2>
            </div>
            <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
              Control when to notify patrons about their holds
            </p>

            <div className="space-y-4">
              {/* Hold Placed */}
              <div className="flex items-center justify-between p-4 bg-earth-50 dark:bg-earth-700/50 rounded-lg">
                <div>
                  <p className="font-medium text-earth-900 dark:text-white">
                    Notify when hold is placed
                  </p>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                    Confirm placement and position in queue
                  </p>
                </div>
                <button
                  onClick={() => handleToggle('hold_placed_notification_enabled')}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                    config.hold_placed_notification_enabled
                      ? 'bg-yellow-600'
                      : 'bg-earth-300 dark:bg-earth-600'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                      config.hold_placed_notification_enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Hold Ready */}
              <div className="flex items-center justify-between p-4 bg-earth-50 dark:bg-earth-700/50 rounded-lg">
                <div>
                  <p className="font-medium text-earth-900 dark:text-white">{t('admin.adminEmailNotificationConfig.notifyWhenHoldIsReady')}</p>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                    Alert patron that item is available for pickup
                  </p>
                </div>
                <button
                  onClick={() => handleToggle('hold_ready_notification_enabled')}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                    config.hold_ready_notification_enabled
                      ? 'bg-yellow-600'
                      : 'bg-earth-300 dark:bg-earth-600'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                      config.hold_ready_notification_enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Hold Expiring Soon */}
              <div className="flex items-center justify-between p-4 bg-earth-50 dark:bg-earth-700/50 rounded-lg">
                <div className="flex-1">
                  <p className="font-medium text-earth-900 dark:text-white">
                    Notify when hold is expiring
                  </p>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                    Remind patrons to pick up their holds before expiration
                  </p>
                </div>
                <button
                  onClick={() => handleToggle('hold_expiring_soon_notification_enabled')}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                    config.hold_expiring_soon_notification_enabled
                      ? 'bg-yellow-600'
                      : 'bg-earth-300 dark:bg-earth-600'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                      config.hold_expiring_soon_notification_enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {config.hold_expiring_soon_notification_enabled && (
                <div className="p-4 border border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                    Days before expiration to send notice
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="1"
                      max="14"
                      value={config.hold_expiring_soon_days}
                      onChange={(e) =>
                        handleConfigChange('hold_expiring_soon_days', parseInt(e.target.value))
                      }
                      className="w-24 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                    />
                    <span className="text-sm text-earth-600 dark:text-earth-300">days</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Event Reminders */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-green-600" />
                <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
                  Event Reminders
                </h2>
              </div>
              <button
                onClick={() => handleToggle('event_reminder_enabled')}
                className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                  config.event_reminder_enabled ? 'bg-yellow-600' : 'bg-earth-300 dark:bg-earth-600'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                    config.event_reminder_enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
              Send reminders for upcoming library events
            </p>
            {config.event_reminder_enabled && (
              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                  Days before event to send reminder
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={config.event_reminder_days_before}
                    onChange={(e) =>
                      handleConfigChange('event_reminder_days_before', parseInt(e.target.value))
                    }
                    className="w-24 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                  />
                  <span className="text-sm text-earth-600 dark:text-earth-300">days</span>
                </div>
              </div>
            )}
          </div>

          {/* Patron Default Preferences */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              <Settings className="w-5 h-5 text-indigo-600" />
              <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
                Patron Default Preferences
              </h2>
            </div>
            <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
              Default notification preferences for new patron accounts
            </p>

            <div className="space-y-4">
              {/* Email Notifications */}
              <div className="flex items-center justify-between p-4 bg-earth-50 dark:bg-earth-700/50 rounded-lg">
                <div>
                  <p className="font-medium text-earth-900 dark:text-white">Email Notifications</p>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                    Enable email by default for new patrons
                  </p>
                </div>
                <button
                  onClick={() => handleToggle('patron_default_email_notifications')}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                    config.patron_default_email_notifications
                      ? 'bg-yellow-600'
                      : 'bg-earth-300 dark:bg-earth-600'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                      config.patron_default_email_notifications ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* SMS Notifications */}
              <div className="flex items-center justify-between p-4 bg-earth-50 dark:bg-earth-700/50 rounded-lg">
                <div>
                  <p className="font-medium text-earth-900 dark:text-white">SMS Notifications</p>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                    Enable SMS by default for new patrons
                  </p>
                </div>
                <button
                  onClick={() => handleToggle('patron_default_sms_notifications')}
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                    config.patron_default_sms_notifications
                      ? 'bg-yellow-600'
                      : 'bg-earth-300 dark:bg-earth-600'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                      config.patron_default_sms_notifications ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Notification Templates Section */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <Eye className="w-5 h-5 text-orange-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Notification Templates
            </h2>
          </div>
          <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
            Preview of notification templates (read-only)
          </p>

          <div className="space-y-3">
            {NOTIFICATION_TEMPLATES.map((template) => (
              <button
                key={template.id}
                onClick={() => setSelectedTemplate(selectedTemplate?.id === template.id ? null : template)}
                className="w-full text-left p-4 border border-earth-200 dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700/50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-earth-900 dark:text-white">{template.name}</p>
                    <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                      Subject: {template.subject}
                    </p>
                  </div>
                  <span className="text-earth-600 dark:text-earth-300">
                    {selectedTemplate?.id === template.id ? '▼' : '▶'}
                  </span>
                </div>

                {selectedTemplate?.id === template.id && (
                  <div className="mt-4 pt-4 border-t border-earth-200 dark:border-earth-700 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-earth-600 dark:text-earth-300 uppercase mb-1">
                        Preview
                      </p>
                      <p className="text-sm text-earth-700 dark:text-earth-300 italic p-2 bg-earth-50 dark:bg-earth-700/50 rounded">
                        {template.preview}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-earth-600 dark:text-earth-300 uppercase mb-2">
                        Available Variables
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {template.variables.map((variable) => (
                          <span
                            key={variable}
                            className="px-2 py-1 text-xs bg-earth-100 dark:bg-earth-800 text-earth-800 dark:text-lsc-orange-light/80 rounded font-mono"
                          >
                            {'{' + variable + '}'}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Test Email Section */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <Send className="w-5 h-5 text-teal-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Send Test Email
            </h2>
          </div>
          <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
            Send a sample notification email to verify configuration
          </p>

          <div className="flex gap-3">
            <input
              type="email"
              value={config.test_email_address || ''}
              onChange={(e) => handleConfigChange('test_email_address', e.target.value)}
              placeholder={t('placeholder.adminEmailNotificationConfig.adminlibraryorg')}
              className="flex-1 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white placeholder-earth-500"
            />
            <button
              onClick={handleTestEmail}
              disabled={testingEmail || !config.notifications_enabled}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2 font-medium"
            >
              {testingEmail ? (
                <>
                  <RefreshCw className="w-4 h-4 motion-safe:animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Test Email
                </>
              )}
            </button>
          </div>
        </div>

        {/* Audit Trail Section */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6">
          <button
            onClick={() => setShowAuditTrail(!showAuditTrail)}
            className="w-full flex items-center justify-between"
          >
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">Audit Trail</h2>
            <span className="text-earth-600 dark:text-earth-300">{showAuditTrail ? '▼' : '▶'}</span>
          </button>

          {showAuditTrail && (
            <div className="mt-4 space-y-3 border-t border-earth-200 dark:border-earth-700 pt-4">
              {auditLogs.length === 0 ? (
                <p className="text-sm text-earth-600 dark:text-earth-300">{t('admin.adminEmailNotificationConfig.noAuditLogsAvailable')}</p>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-earth-900 dark:text-white">{log.action}</p>
                        <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                          By {log.changed_by} on {new Date(log.changed_at).toLocaleString()}
                        </p>
                        {Object.keys(log.changes).length > 0 && (
                          <div className="mt-2 space-y-1">
                            {Object.entries(log.changes).map(([field, change]) => (
                              <p key={field} className="text-xs text-earth-600 dark:text-earth-300">
                                <span className="font-mono">{field}</span>: {String(change.old)} →{' '}
                                {String(change.new)}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Reason & Save Section */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Reason for Changes (optional)
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('admin.adminEmailNotificationConfig.describeWhyYouReMaking')}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              rows={3}
            />
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-3 bg-earth-50 dark:bg-earth-700/50 rounded">
            <div>
              <p className="text-xs font-semibold text-earth-600 dark:text-earth-300 uppercase">
                Notifications
              </p>
              <p className="text-2xl font-bold text-earth-900 dark:text-white">
                {config.notifications_enabled ? 'ON' : 'OFF'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-earth-600 dark:text-earth-300 uppercase">
                Types Enabled
              </p>
              <p className="text-2xl font-bold text-earth-900 dark:text-white">
                {[
                  config.courtesy_notice_enabled,
                  config.overdue_notice_enabled,
                  config.hold_placed_notification_enabled,
                  config.hold_ready_notification_enabled,
                  config.hold_expiring_soon_notification_enabled,
                  config.event_reminder_enabled,
                ].filter(Boolean).length}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-earth-600 dark:text-earth-300 uppercase">
                Email Default
              </p>
              <p className="text-2xl font-bold text-earth-900 dark:text-white">
                {config.patron_default_email_notifications ? 'ON' : 'OFF'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-earth-600 dark:text-earth-300 uppercase">
                SMS Default
              </p>
              <p className="text-2xl font-bold text-earth-900 dark:text-white">
                {config.patron_default_sms_notifications ? 'ON' : 'OFF'}
              </p>
            </div>
          </div>

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
          >
            {saving ? (
              <RefreshCw className="w-5 h-5 motion-safe:animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            {saving ? 'Saving...' : 'Save Notification Settings'}
          </button>
        </div>
      </div>
    </StaffLayout>
  );
}