import { useState, useEffect } from 'react';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '@/lib/api-client';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import {
  Mail,
  Save,
  RefreshCw,
  Key,
  Globe,
  Info,
  Send,
} from 'lucide-react';
import { StaffLayout } from '../components/staff/StaffLayout'
import { useTranslation} from '@/i18n'
interface MailchimpConfig {
  mailchimp_api_key: string;
  mailchimp_server_prefix: string;
  mailchimp_list_id: string;
  email_domain: string;
  sendgrid_api_key: string;
  from_email: string;
  email_daily_send_cap: number;
  email_dedup_window_hours: number;
  email_alert_threshold: number;
}

const DEFAULT_MAILCHIMP_CONFIG: MailchimpConfig = {
  mailchimp_api_key: '',
  mailchimp_server_prefix: '',
  mailchimp_list_id: '',
  email_domain: 'l30.org',
  sendgrid_api_key: '',
  from_email: 'noreply@l30.org',
  email_daily_send_cap: 500,
  email_dedup_window_hours: 24,
  email_alert_threshold: 100,
};

export default function AdminMailchimpSettingsPage() {
  const { t } = useTranslation()
  const { features, loading: contextLoading, refetch } = useOrganizationFeatures();
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<MailchimpConfig>(DEFAULT_MAILCHIMP_CONFIG);

  useEffect(() => {
    if (features?.configuration) {
      const emailConfig = (features.configuration as Record<string, unknown>)?.email_marketing as MailchimpConfig | undefined;
      if (emailConfig) {
        setConfig({ ...DEFAULT_MAILCHIMP_CONFIG, ...emailConfig });
      }
    }
  }, [features]);

  const handleNumberChange = (field: keyof MailchimpConfig, value: string) => {
    const numValue = parseInt(value, 10);
    if (!isNaN(numValue)) {
      setConfig(prev => ({ ...prev, [field]: numValue }));
    }
  };

  const handleStringChange = (field: keyof MailchimpConfig, value: string) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        configuration: {
          ...(features?.configuration || {}),
          email_marketing: config,
        },
        reason: 'Admin update via email marketing settings UI',
      };
      await api.patch(`${API_BASE}/organization-features`, payload);
      await refetch();
      toast.success(t('admin.adminMailchimpSettings.emailMarketingSettingsUpdatedSuccessfully'));
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminMailchimpSettings.failedToUpdateEmailMarketing'));
    } finally {
      setSaving(false);
    }
  };

  if (contextLoading || !features) {
    return (
      <StaffLayout title="Email Marketing Settings">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-yellow-600" />
        </div>
      </StaffLayout>
    );
  }

  return (
    <StaffLayout title="Email Marketing Settings">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <Mail className="w-8 h-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            Email Marketing Settings
          </h1>
        </div>

        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex gap-3">
          <Info className="w-5 h-5 text-yellow-700 dark:text-yellow-300 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            Configure Mailchimp integration for newsletter campaigns and SendGrid for transactional emails.
            API keys are stored securely and never displayed in full after saving.
          </p>
        </div>

        {/* Mailchimp */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Send className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Mailchimp Integration
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                API Key
              </label>
              <input
                type="password"
                value={config.mailchimp_api_key}
                onChange={(e) => handleStringChange('mailchimp_api_key', e.target.value)}
                placeholder={t('admin.adminMailchimpSettings.enterMailchimpApiKey')}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Server Prefix
              </label>
              <input
                type="text"
                value={config.mailchimp_server_prefix}
                onChange={(e) => handleStringChange('mailchimp_server_prefix', e.target.value)}
                placeholder={t('placeholder.adminMailchimpSettings.us1')}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminMailchimpSettings.foundInYourMailchimpApi')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Audience/List ID
              </label>
              <input
                type="text"
                value={config.mailchimp_list_id}
                onChange={(e) => handleStringChange('mailchimp_list_id', e.target.value)}
                placeholder={t('placeholder.adminMailchimpSettings.abc123def4')}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminMailchimpSettings.defaultAudienceForNewsletterSubscriptions')}</p>
            </div>
          </div>
        </div>

        {/* SendGrid / Transactional Email */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Key className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Transactional Email (SendGrid)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                SendGrid API Key
              </label>
              <input
                type="password"
                value={config.sendgrid_api_key}
                onChange={(e) => handleStringChange('sendgrid_api_key', e.target.value)}
                placeholder={t('placeholder.adminMailchimpSettings.sg')}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                From Email
              </label>
              <input
                type="email"
                value={config.from_email}
                onChange={(e) => handleStringChange('from_email', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Email Domain
              </label>
              <input
                type="text"
                value={config.email_domain}
                onChange={(e) => handleStringChange('email_domain', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Email Safeguards */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Globe className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Email Safeguards
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Daily Send Cap
              </label>
              <input
                type="number"
                min={10}
                max={10000}
                value={config.email_daily_send_cap}
                onChange={(e) => handleNumberChange('email_daily_send_cap', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminMailchimpSettings.maxEmailsPerDayTo')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Dedup Window (hours)
              </label>
              <input
                type="number"
                min={1}
                max={168}
                value={config.email_dedup_window_hours}
                onChange={(e) => handleNumberChange('email_dedup_window_hours', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminMailchimpSettings.suppressDuplicateEmailsWithinThis')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Alert Threshold (per hour)
              </label>
              <input
                type="number"
                min={10}
                max={5000}
                value={config.email_alert_threshold}
                onChange={(e) => handleNumberChange('email_alert_threshold', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminMailchimpSettings.alertAfterThisManyEmails')}</p>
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
            {saving ? 'Saving...' : 'Save Email Marketing Settings'}
          </button>
        </div>
      </div>
    </StaffLayout>
  );
}