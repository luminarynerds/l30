import { useState, useEffect } from 'react';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import api from '@/lib/api-client';
import toast from 'react-hot-toast';
import {
  Search,
  Save,
  RefreshCw,
  Database,
  Zap,
  Info,
} from 'lucide-react';
import { StaffLayout } from '../components/staff/StaffLayout'
import { useTranslation} from '@/i18n'
interface SearchEngineConfig {
  search_engine: string;
  elasticsearch_url: string;
  elasticsearch_index_prefix: string;
  elasticsearch_enabled: boolean;
  embedding_api_url: string;
  embedding_model: string;
  embedding_dimension: number;
}

const DEFAULT_SEARCH_ENGINE_CONFIG: SearchEngineConfig = {
  search_engine: 'postgres',
  elasticsearch_url: '',
  elasticsearch_index_prefix: 'lsc_',
  elasticsearch_enabled: false,
  embedding_api_url: 'https://api.openai.com/v1/embeddings',
  embedding_model: 'text-embedding-3-small',
  embedding_dimension: 1536,
};

export default function AdminSearchEngineSettingsPage() {
  const { t } = useTranslation()
  const { features, loading: contextLoading, refetch } = useOrganizationFeatures();
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<SearchEngineConfig>(DEFAULT_SEARCH_ENGINE_CONFIG);

  useEffect(() => {
    if (features?.configuration) {
      const searchConfig = (features.configuration as Record<string, unknown>)?.search_engine as SearchEngineConfig | undefined;
      if (searchConfig) {
        setConfig({ ...DEFAULT_SEARCH_ENGINE_CONFIG, ...searchConfig });
      }
    }
  }, [features]);

  const handleToggle = (field: keyof SearchEngineConfig) => {
    setConfig(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleNumberChange = (field: keyof SearchEngineConfig, value: string) => {
    const numValue = parseInt(value, 10);
    if (!isNaN(numValue)) {
      setConfig(prev => ({ ...prev, [field]: numValue }));
    }
  };

  const handleStringChange = (field: keyof SearchEngineConfig, value: string) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        configuration: {
          ...(features?.configuration || {}),
          search_engine: config,
        },
        reason: 'Admin update via search engine settings UI',
      };
      await api.patch('/api/v1/organization-features', payload);
      await refetch();
      toast.success(t('admin.adminSearchEngineSettings.searchEngineSettingsUpdatedSuccessfully'));
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || t('toast.adminSearchEngineSettings.failedToUpdateSearchEngine'));
    } finally {
      setSaving(false);
    }
  };

  if (contextLoading || !features) {
    return (
      <StaffLayout title="Search Engine Settings">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-yellow-600" />
        </div>
      </StaffLayout>
    );
  }

  return (
    <StaffLayout title="Search Engine Settings">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-3 mb-6">
          <Search className="w-8 h-8 text-yellow-600" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            Search Engine Settings
          </h1>
        </div>

        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex gap-3">
          <Info className="w-5 h-5 text-yellow-700 dark:text-yellow-300 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            Configure the search backend for the catalog. PostgreSQL full-text search is the default and requires no
            additional infrastructure. Elasticsearch provides advanced features like fuzzy matching and faceted search.
          </p>
        </div>

        {/* Search Backend */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Search Backend
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Search Engine
              </label>
              <select
                value={config.search_engine}
                onChange={(e) => handleStringChange('search_engine', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              >
                <option value="postgres">{t('admin.adminSearchEngineSettings.postgresqlFullTextSearchDefault')}</option>
                <option value="elasticsearch">Elasticsearch</option>
              </select>
            </div>

            {config.search_engine === 'elasticsearch' && (
              <>
                <div className="flex items-center justify-between py-3 md:col-span-2">
                  <div>
                    <h3 className="font-medium text-earth-900 dark:text-white">Elasticsearch Enabled</h3>
                    <p className="text-sm text-earth-600 dark:text-earth-300">{t('admin.adminSearchEngineSettings.activateElasticsearchIndexingAndQueries')}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggle('elasticsearch_enabled')}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      config.elasticsearch_enabled ? 'bg-yellow-600' : 'bg-earth-200 dark:bg-earth-700'
                    }`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                      config.elasticsearch_enabled ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                    Elasticsearch URL
                  </label>
                  <input
                    type="text"
                    value={config.elasticsearch_url}
                    onChange={(e) => handleStringChange('elasticsearch_url', e.target.value)}
                    placeholder={t('placeholder.adminSearchEngineSettings.httpelasticsearch9200')}
                    className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                    Index Prefix
                  </label>
                  <input
                    type="text"
                    value={config.elasticsearch_index_prefix}
                    onChange={(e) => handleStringChange('elasticsearch_index_prefix', e.target.value)}
                    placeholder={t('placeholder.adminSearchEngineSettings.lsc')}
                    className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                  />
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSearchEngineSettings.prefixForAllElasticsearchIndex')}</p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Embedding Configuration */}
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Embedding Configuration
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Embedding API URL
              </label>
              <input
                type="text"
                value={config.embedding_api_url}
                onChange={(e) => handleStringChange('embedding_api_url', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white font-mono text-sm"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSearchEngineSettings.openaiCompatibleEndpointWorksWith')}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Embedding Model
              </label>
              <input
                type="text"
                value={config.embedding_model}
                onChange={(e) => handleStringChange('embedding_model', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Embedding Dimension
              </label>
              <input
                type="number"
                min={64}
                max={4096}
                value={config.embedding_dimension}
                onChange={(e) => handleNumberChange('embedding_dimension', e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSearchEngineSettings.mustMatchTheModelS')}</p>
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
            {saving ? 'Saving...' : 'Save Search Engine Settings'}
          </button>
        </div>
      </div>
    </StaffLayout>
  );
}
