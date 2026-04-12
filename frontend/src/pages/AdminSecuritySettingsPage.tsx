import { useState, useEffect } from 'react';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '@/lib/api-client';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import {
  Shield,
  Save,
  RefreshCw,
  Lock,
  Key,
  AlertTriangle,
  Info,
  UserX,
} from 'lucide-react';
import { StaffLayout } from '../components/staff/StaffLayout'
import { useTranslation} from '@/i18n'
interface SecurityConfig {
  access_token_expire_minutes: number;
  refresh_token_expire_days: number;
  max_login_attempts: number;
  lockout_duration_minutes: number;
  password_min_length: number;
  token_blacklist_fail_closed: boolean;
}

const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  access_token_expire_minutes: 15,
  refresh_token_expire_days: 3,
  max_login_attempts: 5,
  lockout_duration_minutes: 15,
  password_min_length: 10,
  token_blacklist_fail_closed: false,
};

export default function AdminSecuritySettingsPage() {
  const { t } = useTranslation()
  const { features, loading: contextLoading, refetch } = useOrganizationFeatures();
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<SecurityConfig>(DEFAULT_SECURITY_CONFIG);

  useEffect(() => {
    if (features?.configuration) {
      const securityConfig = (features.configuration as Record<string, unknown>)?.security as SecurityConfig | undefined;
      if (securityConfig) {
        setConfig({ ...DEFAULT_SECURITY_CONFIG, ...securityConfig });
      }
    }
  }, [features]);

  const handleToggle = (field: keyof SecurityConfig) => {
    setConfig(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleNumberChange = (field: keyof SecurityConfig, value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      setConfig(prev => ({ ...prev, [field]: numValue }));
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        configuration: {
          ...(features?.configuration || {}),
          security: config,
        },
        reason: 'Admin update via security settings UI',
      };
      await api.patch(`${API_BASE}/organization-features`, payload);
      await refetch();
      toast.success(t('admin.adminSecuritySettings.securitySettingsUpdatedSuccessfully'));
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminSecuritySettings.failedToUpdateSecuritySettings'));
    } finally {
      setSaving(false);
    }
  };

  if (contextLoading || !features) {
    return (
      <StaffLayout title="Security Settings">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-yellow-600" />
        </div>
      </StaffLayout>
    );
  }

  return (
    <StaffLayout title="Security Settings">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <Shield className="w-8 h-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            Security Settings
          </h1>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800 dark:text-red-200">
            These settings control authentication and account security. Incorrect values can lock
            out users or weaken security. Changes take effect immediately for new sessions.
          </p>
        </div>

        {/* Token Settings */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Key className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Token Configuration
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Access Token Expiry (minutes)
              </label>
              <input
                type="number"
                min={5}
                max={1440}
                value={config.access_token_expire_minutes}
                onChange={(e) => handleNumberChange('access_token_expire_minutes', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSecuritySettings.howLongBeforeAnAccess')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Refresh Token Expiry (days)
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={config.refresh_token_expire_days}
                onChange={(e) => handleNumberChange('refresh_token_expire_days', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSecuritySettings.howLongAUserStays')}</p>
            </div>

            <div className="flex items-center justify-between py-3 md:col-span-2">
              <div>
                <h3 className="font-medium text-earth-900 dark:text-white">Token Blacklist Fail-Closed</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">
                  When Redis is unavailable: <strong>ON</strong> = reject tokens (more secure, may cause outages);
                  <strong> OFF</strong> = allow tokens through (more available)
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('token_blacklist_fail_closed')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.token_blacklist_fail_closed ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  config.token_blacklist_fail_closed ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>
          </div>
        </div>

        {/* Account Lockout */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <UserX className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Account Lockout
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Max Login Attempts
              </label>
              <input
                type="number"
                min={3}
                max={20}
                value={config.max_login_attempts}
                onChange={(e) => handleNumberChange('max_login_attempts', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSecuritySettings.failedAttemptsBeforeLockout')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Lockout Duration (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={1440}
                value={config.lockout_duration_minutes}
                onChange={(e) => handleNumberChange('lockout_duration_minutes', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSecuritySettings.howLongAccountsAreLocked')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Minimum Password Length
              </label>
              <input
                type="number"
                min={8}
                max={128}
                value={config.password_min_length}
                onChange={(e) => handleNumberChange('password_min_length', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSecuritySettings.minimumCharactersRequiredForPasswords')}</p>
            </div>
          </div>
        </div>

        {/* Password Policy Info */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Password Policy Summary
            </h2>
          </div>
          <div className="bg-earth-50 dark:bg-earth-700/50 rounded-lg p-4 text-sm text-earth-700 dark:text-earth-300 space-y-2">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-yellow-600" />
              <span>Minimum length: <strong>{config.password_min_length}</strong> characters</span>
            </div>
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-yellow-600" />
              <span>Account locks after <strong>{config.max_login_attempts}</strong> failed attempts for <strong>{config.lockout_duration_minutes}</strong> minutes</span>
            </div>
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-yellow-600" />
              <span>Sessions expire after <strong>{config.access_token_expire_minutes}</strong> minutes of inactivity</span>
            </div>
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-yellow-600" />
              <span>{t('admin.adminSecuritySettings.usersMustReLoginAfter')} <strong>{config.refresh_token_expire_days}</strong> days</span>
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
            {saving ? 'Saving...' : 'Save Security Settings'}
          </button>
        </div>
      </div>
    </StaffLayout>
  );
}