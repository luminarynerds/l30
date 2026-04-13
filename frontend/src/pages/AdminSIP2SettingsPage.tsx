import { useState, useEffect } from 'react';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '@/lib/api-client';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import {
  Monitor,
  Save,
  RefreshCw,
  Shield,
  Wifi,
  Server,
  Info,
  Settings,
} from 'lucide-react';
import { StaffLayout } from '../components/staff/StaffLayout'
import { useTranslation} from '@/i18n'
interface SIP2Config {
  sip2_enabled: boolean;
  sip2_host: string;
  sip2_port: number;
  sip2_institution_id: string;
  sip2_library_name: string;
  sip2_require_checksum: boolean;
  sip2_require_login: boolean;
  sip2_use_tls: boolean;
  sip2_tls_cert: string;
  sip2_tls_key: string;
  sip2_connection_timeout: number;
  sip2_max_connections: number;
}

const DEFAULT_SIP2_CONFIG: SIP2Config = {
  sip2_enabled: false,
  sip2_host: '127.0.0.1',
  sip2_port: 6001,
  sip2_institution_id: 'LSC',
  sip2_library_name: 'L/30 Community Library',
  sip2_require_checksum: true,
  sip2_require_login: true,
  sip2_use_tls: true,
  sip2_tls_cert: '',
  sip2_tls_key: '',
  sip2_connection_timeout: 300,
  sip2_max_connections: 100,
};

export default function AdminSIP2SettingsPage() {
  const { t } = useTranslation()
  const { features, loading: contextLoading, refetch } = useOrganizationFeatures();
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<SIP2Config>(DEFAULT_SIP2_CONFIG);

  useEffect(() => {
    if (features?.configuration) {
      const sip2Config = (features.configuration as Record<string, unknown>)?.sip2 as SIP2Config | undefined;
      if (sip2Config) {
        setConfig({ ...DEFAULT_SIP2_CONFIG, ...sip2Config });
      }
    }
  }, [features]);

  const handleToggle = (field: keyof SIP2Config) => {
    setConfig(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleNumberChange = (field: keyof SIP2Config, value: string) => {
    const numValue = parseInt(value, 10);
    if (!isNaN(numValue)) {
      setConfig(prev => ({ ...prev, [field]: numValue }));
    }
  };

  const handleStringChange = (field: keyof SIP2Config, value: string) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        configuration: {
          ...(features?.configuration || {}),
          sip2: config,
        },
        reason: 'Admin update via SIP2 settings UI',
      };
      await api.patch(`${API_BASE}/organization-features`, payload);
      await refetch();
      toast.success(t('admin.adminSIP2Settings.sipSettingsUpdatedSuccessfully'));
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminSIP2Settings.failedToUpdateSip2Settings'));
    } finally {
      setSaving(false);
    }
  };

  if (contextLoading || !features) {
    return (
      <StaffLayout title="SIP2 Self-Checkout Settings">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-yellow-600" />
        </div>
      </StaffLayout>
    );
  }

  return (
    <StaffLayout title="SIP2 Self-Checkout Settings">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <Monitor className="w-8 h-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            SIP2 Self-Checkout Settings
          </h1>
        </div>

        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex gap-3">
          <Info className="w-5 h-5 text-yellow-700 dark:text-yellow-300 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            SIP2 (Standard Interchange Protocol) enables communication between self-checkout kiosks and the library system.
            Configure connection details, security requirements, and capacity limits for kiosk integration.
          </p>
        </div>

        {/* Connection Settings */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Wifi className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Connection
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between py-3 md:col-span-2">
              <div>
                <h3 className="font-medium text-earth-900 dark:text-white">SIP2 Enabled</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">{t('admin.adminSIP2Settings.enableTheSipServerFor')}</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('sip2_enabled')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.sip2_enabled ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  config.sip2_enabled ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Host
              </label>
              <input
                type="text"
                value={config.sip2_host}
                onChange={(e) => handleStringChange('sip2_host', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Port
              </label>
              <input
                type="number"
                min={1}
                max={65535}
                value={config.sip2_port}
                onChange={(e) => handleNumberChange('sip2_port', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Institution ID
              </label>
              <input
                type="text"
                value={config.sip2_institution_id}
                onChange={(e) => handleStringChange('sip2_institution_id', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Library Name
              </label>
              <input
                type="text"
                value={config.sip2_library_name}
                onChange={(e) => handleStringChange('sip2_library_name', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Capacity */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Server className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Capacity
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Connection Timeout (seconds)
              </label>
              <input
                type="number"
                min={30}
                max={3600}
                value={config.sip2_connection_timeout}
                onChange={(e) => handleNumberChange('sip2_connection_timeout', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSIP2Settings.idleTimeoutBeforeDisconnectingKiosk')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Max Connections
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                value={config.sip2_max_connections}
                onChange={(e) => handleNumberChange('sip2_max_connections', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSIP2Settings.maximumSimultaneousKioskConnections')}</p>
            </div>
          </div>
        </div>

        {/* Security */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Security
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center justify-between py-3">
              <div>
                <h3 className="font-medium text-earth-900 dark:text-white">Require Login</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">Kiosks must authenticate</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('sip2_require_login')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.sip2_require_login ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  config.sip2_require_login ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <h3 className="font-medium text-earth-900 dark:text-white">Require Checksum</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">Validate message integrity</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('sip2_require_checksum')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.sip2_require_checksum ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  config.sip2_require_checksum ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <h3 className="font-medium text-earth-900 dark:text-white">Use TLS</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">Encrypt kiosk connections</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('sip2_use_tls')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.sip2_use_tls ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  config.sip2_use_tls ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>
          </div>

          {config.sip2_use_tls && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-earth-200 dark:border-earth-700">
              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  TLS Certificate Path
                </label>
                <input
                  type="text"
                  value={config.sip2_tls_cert}
                  onChange={(e) => handleStringChange('sip2_tls_cert', e.target.value)}
                  placeholder={t('placeholder.adminSIP2Settings.etcsslcertssip2crt')}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  TLS Key Path
                </label>
                <input
                  type="text"
                  value={config.sip2_tls_key}
                  onChange={(e) => handleStringChange('sip2_tls_key', e.target.value)}
                  placeholder={t('placeholder.adminSIP2Settings.etcsslprivatesip2key')}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                />
              </div>
            </div>
          )}
        </div>

        {/* Status Summary */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Settings className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Configuration Summary
            </h2>
          </div>
          <div className="bg-earth-50 dark:bg-earth-700/50 rounded-lg p-4 text-sm text-earth-700 dark:text-earth-300 space-y-2">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${config.sip2_enabled ? 'bg-green-500' : 'bg-red-500'}`} />
              <span>SIP2 Server: <strong>{config.sip2_enabled ? 'Enabled' : 'Disabled'}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-earth-500" />
              <span>Endpoint: <strong>{config.sip2_host}:{config.sip2_port}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${config.sip2_use_tls ? 'bg-green-500' : 'bg-yellow-500'}`} />
              <span>Encryption: <strong>{config.sip2_use_tls ? 'TLS Enabled' : 'Unencrypted'}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-earth-500" />
              <span>Max Kiosks: <strong>{config.sip2_max_connections}</strong></span>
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
            {saving ? 'Saving...' : 'Save SIP2 Settings'}
          </button>
        </div>
      </div>
    </StaffLayout>
  );
}