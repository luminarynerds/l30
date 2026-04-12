import { useState, useEffect } from 'react';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '@/lib/api-client';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import {
  ShieldCheck,
  Save,
  RefreshCw,
  Server,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { StaffLayout } from '../components/staff/StaffLayout'
import { useTranslation} from '@/i18n'
interface VirusScanConfig {
  virus_scan_enabled: boolean;
  virus_scan_fail_on_error: boolean;
  clamav_socket: string;
  clamav_host: string;
  clamav_port: number;
}

const DEFAULT_VIRUS_SCAN_CONFIG: VirusScanConfig = {
  virus_scan_enabled: true,
  virus_scan_fail_on_error: true,
  clamav_socket: '/var/run/clamav/clamd.sock',
  clamav_host: '',
  clamav_port: 3310,
};

export default function AdminVirusScanSettingsPage() {
  const { t } = useTranslation()
  const { features, loading: contextLoading, refetch } = useOrganizationFeatures();
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<VirusScanConfig>(DEFAULT_VIRUS_SCAN_CONFIG);

  useEffect(() => {
    if (features?.configuration) {
      const virusConfig = (features.configuration as Record<string, unknown>)?.virus_scan as VirusScanConfig | undefined;
      if (virusConfig) {
        setConfig({ ...DEFAULT_VIRUS_SCAN_CONFIG, ...virusConfig });
      }
    }
  }, [features]);

  const handleToggle = (field: keyof VirusScanConfig) => {
    setConfig(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleNumberChange = (field: keyof VirusScanConfig, value: string) => {
    const numValue = parseInt(value, 10);
    if (!isNaN(numValue)) {
      setConfig(prev => ({ ...prev, [field]: numValue }));
    }
  };

  const handleStringChange = (field: keyof VirusScanConfig, value: string) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        configuration: {
          ...(features?.configuration || {}),
          virus_scan: config,
        },
        reason: 'Admin update via virus scanning settings UI',
      };
      await api.patch(`${API_BASE}/organization-features`, payload);
      await refetch();
      toast.success(t('admin.adminVirusScanSettings.virusScanningSettingsUpdatedSuccessfully'));
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminVirusScanSettings.failedToUpdateVirusScanning'));
    } finally {
      setSaving(false);
    }
  };

  if (contextLoading || !features) {
    return (
      <StaffLayout title="Virus Scanning Settings">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-yellow-600" />
        </div>
      </StaffLayout>
    );
  }

  return (
    <StaffLayout title="Virus Scanning Settings">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <ShieldCheck className="w-8 h-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            Virus Scanning Settings
          </h1>
        </div>

        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex gap-3">
          <Info className="w-5 h-5 text-yellow-700 dark:text-yellow-300 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            Virus scanning protects against malicious file uploads. Files uploaded by patrons and staff
            are scanned using ClamAV before being accepted into the system.
          </p>
        </div>

        {/* Scanning Policy */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Scanning Policy
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between py-3">
              <div>
                <h3 className="font-medium text-earth-900 dark:text-white">Virus Scanning Enabled</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">{t('admin.adminVirusScanSettings.scanAllUploadedFilesFor')}</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('virus_scan_enabled')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.virus_scan_enabled ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  config.virus_scan_enabled ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <h3 className="font-medium text-earth-900 dark:text-white">Fail on Error</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">{t('admin.adminVirusScanSettings.rejectUploadsIfScannerIs')}</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('virus_scan_fail_on_error')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  config.virus_scan_fail_on_error ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                  config.virus_scan_fail_on_error ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>
          </div>

          {!config.virus_scan_fail_on_error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded p-3 flex gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 dark:text-red-300">
                With fail-on-error disabled, files will be accepted even if the virus scanner is unavailable.
                This improves availability but may allow unscanned files through.
              </p>
            </div>
          )}
        </div>

        {/* ClamAV Configuration */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Server className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              ClamAV Configuration
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Unix Socket Path
              </label>
              <input
                type="text"
                value={config.clamav_socket}
                onChange={(e) => handleStringChange('clamav_socket', e.target.value)}
                placeholder={t('placeholder.adminVirusScanSettings.varrunclamavclamdsock')}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white font-mono text-sm"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminVirusScanSettings.preferredConnectionMethodLeaveEmpty')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                TCP Host
              </label>
              <input
                type="text"
                value={config.clamav_host}
                onChange={(e) => handleStringChange('clamav_host', e.target.value)}
                placeholder={t('placeholder.adminVirusScanSettings.clamav')}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminVirusScanSettings.usedWhenSocketPathIs')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                TCP Port
              </label>
              <input
                type="number"
                min={1}
                max={65535}
                value={config.clamav_port}
                onChange={(e) => handleNumberChange('clamav_port', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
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
            {saving ? 'Saving...' : 'Save Virus Scanning Settings'}
          </button>
        </div>
      </div>
    </StaffLayout>
  );
}