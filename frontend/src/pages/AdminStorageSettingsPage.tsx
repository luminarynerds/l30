import { useState, useEffect } from 'react';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '@/lib/api-client';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import {
  HardDrive,
  Save,
  RefreshCw,
  Cloud,
  FolderOpen,
  Info,
} from 'lucide-react';
import { StaffLayout } from '../components/staff/StaffLayout'
import { useTranslation} from '@/i18n'
interface StorageConfig {
  storage_backend: string;
  storage_local_path: string;
  s3_bucket: string;
  s3_region: string;
  s3_endpoint_url: string;
}

const DEFAULT_STORAGE_CONFIG: StorageConfig = {
  storage_backend: 'local',
  storage_local_path: '/app/uploads',
  s3_bucket: '',
  s3_region: 'us-east-1',
  s3_endpoint_url: '',
};

const S3_REGIONS = [
  'us-east-1',
  'us-east-2',
  'us-west-1',
  'us-west-2',
  'eu-west-1',
  'eu-central-1',
  'ap-southeast-1',
  'ap-northeast-1',
];

export default function AdminStorageSettingsPage() {
  const { t } = useTranslation()
  const { features, loading: contextLoading, refetch } = useOrganizationFeatures();
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<StorageConfig>(DEFAULT_STORAGE_CONFIG);

  useEffect(() => {
    if (features?.configuration) {
      const storageConfig = (features.configuration as Record<string, unknown>)?.storage as StorageConfig | undefined;
      if (storageConfig) {
        setConfig({ ...DEFAULT_STORAGE_CONFIG, ...storageConfig });
      }
    }
  }, [features]);

  const handleStringChange = (field: keyof StorageConfig, value: string) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        configuration: {
          ...(features?.configuration || {}),
          storage: config,
        },
        reason: 'Admin update via storage settings UI',
      };
      await api.patch(`${API_BASE}/organization-features`, payload);
      await refetch();
      toast.success(t('admin.adminStorageSettings.storageSettingsUpdatedSuccessfully'));
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminStorageSettings.failedToUpdateStorageSettings'));
    } finally {
      setSaving(false);
    }
  };

  if (contextLoading || !features) {
    return (
      <StaffLayout title="Storage Settings">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-yellow-600" />
        </div>
      </StaffLayout>
    );
  }

  return (
    <StaffLayout title="Storage Settings">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <HardDrive className="w-8 h-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            Storage Settings
          </h1>
        </div>

        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex gap-3">
          <Info className="w-5 h-5 text-yellow-700 dark:text-yellow-300 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            Configure where uploaded files (patron documents, cover images, digital assets) are stored.
            Local storage works for single-server deployments. S3 is required for horizontal scaling.
          </p>
        </div>

        {/* Storage Backend */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <FolderOpen className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Storage Backend
            </h2>
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Backend Type
            </label>
            <select
              value={config.storage_backend}
              onChange={(e) => handleStringChange('storage_backend', e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            >
              <option value="local">Local Filesystem</option>
              <option value="s3">{t('admin.adminStorageSettings.amazonSSCompatible')}</option>
            </select>
          </div>
        </div>

        {/* Local Storage */}
        {config.storage_backend === 'local' && (
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
            <div className="flex items-center gap-2 mb-4">
              <FolderOpen className="w-5 h-5 text-yellow-600" />
              <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
                Local Storage
              </h2>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Upload Directory
              </label>
              <input
                type="text"
                value={config.storage_local_path}
                onChange={(e) => handleStringChange('storage_local_path', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white font-mono text-sm"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminStorageSettings.absolutePathWhereUploadedFiles')}</p>
            </div>

            <div className="bg-earth-50 dark:bg-earth-700/50 rounded-lg p-4 text-sm text-earth-700 dark:text-earth-300">
              <p>Local storage is suitable for single-server deployments. For multi-server or
              containerized deployments, use S3-compatible storage to ensure files are accessible from all instances.</p>
            </div>
          </div>
        )}

        {/* S3 Storage */}
        {config.storage_backend === 's3' && (
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
            <div className="flex items-center gap-2 mb-4">
              <Cloud className="w-5 h-5 text-yellow-600" />
              <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
                S3 Configuration
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  Bucket Name
                </label>
                <input
                  type="text"
                  value={config.s3_bucket}
                  onChange={(e) => handleStringChange('s3_bucket', e.target.value)}
                  placeholder={t('placeholder.adminStorageSettings.lsclibraryuploads')}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  Region
                </label>
                <select
                  value={config.s3_region}
                  onChange={(e) => handleStringChange('s3_region', e.target.value)}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                >
                  {S3_REGIONS.map(region => (
                    <option key={region} value={region}>{region}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                  Custom Endpoint URL (optional)
                </label>
                <input
                  type="text"
                  value={config.s3_endpoint_url}
                  onChange={(e) => handleStringChange('s3_endpoint_url', e.target.value)}
                  placeholder={t('placeholder.adminStorageSettings.httpss3customprovidercom')}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                />
                <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminStorageSettings.forSCompatibleServicesMinio')}</p>
              </div>
            </div>
          </div>
        )}

        {/* Save */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
          >
            {saving ? <RefreshCw className="w-5 h-5 motion-safe:animate-spin" /> : <Save className="w-5 h-5" />}
            {saving ? 'Saving...' : 'Save Storage Settings'}
          </button>
        </div>
      </div>
    </StaffLayout>
  );
}