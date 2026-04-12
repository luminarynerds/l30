/* eslint-disable react-hooks/set-state-in-effect */
/**
 * Admin Recommendations Management Page
 *
 * Allows admin to:
 * - Configure recommendation system settings
 * - Manage similarity algorithms and their weights
 * - View recommendation performance statistics
 * - Clear caches and rebuild indexes
 */

import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Sparkles,
  Settings,
  BarChart3,
  Sliders,
  RefreshCw,
  Save,
  Trash2,
  AlertCircle,
  Info,
  TrendingUp,
  Users,
  MousePointerClick,
  BookOpen,
  Database,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'

import { useAuth } from '../contexts/AuthContext'
import {
  getRecommendationSettings,
  updateRecommendationSettings,
  getSimilarityAlgorithms,
  updateSimilarityAlgorithm,
  getRecommendationStats,
  clearRecommendationCache,
  rebuildRecommendationIndex,
  getStrategyDisplayName,
  getStrategyDescription,
  type RecommendationSettings,
  type SimilarityAlgorithm,
  type RecommendationStats,
  type SimilarityStrategy,
} from '../api/recommendations-api'
import { useTranslation} from '@/i18n'
import { StaffLayout } from '../components/staff/StaffLayout'

type TabType = 'settings' | 'algorithms' | 'statistics'

// Default settings for when API is not available
const DEFAULT_SETTINGS: RecommendationSettings = {
  id: 1,
  enabled: true,
  default_strategy: 'mixed',
  default_count: 6,
  max_count: 12,
  cache_ttl_minutes: 60,
  include_indie_books: true,
  include_events: false,
  weight_subject: 0.35,
  weight_author: 0.25,
  weight_type: 0.15,
  weight_popularity: 0.15,
  weight_recency: 0.10,
  min_similarity_score: 0.3,
  exclude_mature_content: false,
  personalization_enabled: true,
  updated_at: new Date().toISOString(),
  updated_by: null,
}

// Default algorithms for when API is not available
const DEFAULT_ALGORITHMS: SimilarityAlgorithm[] = [
  {
    id: 'subject',
    name: 'Subject-Based Matching',
    description: 'Matches items with similar subjects, topics, and categories',
    enabled: true,
    weight: 0.35,
    parameters: { min_overlap: 2, boost_exact_match: true },
  },
  {
    id: 'author',
    name: 'Author Matching',
    description: 'Recommends other works by the same author or similar authors',
    enabled: true,
    weight: 0.25,
    parameters: { include_similar_authors: false },
  },
  {
    id: 'type',
    name: 'Format/Type Matching',
    description: 'Suggests items of the same format (book, audiobook, DVD, etc.)',
    enabled: true,
    weight: 0.15,
    parameters: {},
  },
  {
    id: 'collaborative',
    name: 'Collaborative Filtering',
    description: 'Based on borrowing patterns of users with similar interests',
    enabled: false,
    weight: 0.0,
    parameters: { min_common_items: 3, similarity_threshold: 0.5 },
  },
  {
    id: 'content_based',
    name: 'Content Analysis',
    description: 'Uses text analysis to find semantically similar items',
    enabled: false,
    weight: 0.0,
    parameters: { use_embeddings: false, model: 'tfidf' },
  },
]

// Default stats for when API is not available
const DEFAULT_STATS: RecommendationStats = {
  total_recommendations_served: 0,
  unique_users_served: 0,
  click_through_rate: 0,
  average_items_shown: 0,
  most_recommended_items: [],
  algorithm_performance: [],
  recommendations_by_source: [],
  daily_stats: [],
}

export default function AdminRecommendationsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabType>('settings')
  const [localSettings, setLocalSettings] = useState<RecommendationSettings>(DEFAULT_SETTINGS)
  const [localAlgorithms, setLocalAlgorithms] = useState<SimilarityAlgorithm[]>(DEFAULT_ALGORITHMS)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [expandedSections, setExpandedSections] = useState<string[]>(['general', 'weights'])

  // Redirect non-admin users
  useEffect(() => {
    if (!user || !['admin', 'super_admin', 'staff'].includes(user.role)) {
      navigate('/')
    }
  }, [user, navigate])

  // Fetch settings
  const { data: settings, isLoading: settingsLoading, error: settingsError } = useQuery({
    queryKey: ['recommendation-settings'],
    queryFn: getRecommendationSettings,
    enabled: activeTab === 'settings',
    retry: false,
  })

  // Fetch algorithms
  const { data: algorithms, isLoading: algorithmsLoading, error: algorithmsError } = useQuery({
    queryKey: ['similarity-algorithms'],
    queryFn: getSimilarityAlgorithms,
    enabled: activeTab === 'algorithms',
    retry: false,
  })

  // Fetch statistics
  const { data: stats, isLoading: statsLoading, error: statsError } = useQuery({
    queryKey: ['recommendation-stats'],
    queryFn: () => getRecommendationStats(30),
    enabled: activeTab === 'statistics',
    retry: false,
  })

  // Update local state when data is fetched
  useEffect(() => {
    if (settings) {
      setLocalSettings(settings)
    }
  }, [settings])

  useEffect(() => {
    if (algorithms) {
      setLocalAlgorithms(algorithms)
    }
  }, [algorithms])

  // Mutations
  const updateSettingsMutation = useMutation({
    mutationFn: updateRecommendationSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recommendation-settings'] })
      setHasUnsavedChanges(false)
      toast.success(t('toast.adminRecommendations.settingsSavedSuccessfully'))
    },
    onError: () => {
      toast.error(t('admin.adminRecommendations.failedToSaveSettings'))
    },
  })

  const updateAlgorithmMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<SimilarityAlgorithm> }) =>
      updateSimilarityAlgorithm(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['similarity-algorithms'] })
      toast.success(t('toast.adminRecommendations.algorithmUpdated'))
    },
    onError: () => {
      toast.error(t('admin.adminRecommendations.failedToUpdateAlgorithm'))
    },
  })

  const clearCacheMutation = useMutation({
    mutationFn: clearRecommendationCache,
    onSuccess: (data) => {
      toast.success(data.message || t('toast.adminRecommendations.cacheClearedSuccessfully'))
    },
    onError: () => {
      toast.error(t('admin.adminRecommendations.failedToClearCache'))
    },
  })

  const rebuildIndexMutation = useMutation({
    mutationFn: rebuildRecommendationIndex,
    onSuccess: (data) => {
      toast.success(data.message || t('toast.adminRecommendations.indexRebuildStarted'))
    },
    onError: () => {
      toast.error(t('admin.adminRecommendations.failedToStartIndexRebuild'))
    },
  })

  const handleSettingChange = <K extends keyof RecommendationSettings>(
    key: K,
    value: RecommendationSettings[K]
  ) => {
    setLocalSettings((prev) => ({ ...prev, [key]: value }))
    setHasUnsavedChanges(true)
  }

  const handleAlgorithmChange = (algorithmId: string, updates: Partial<SimilarityAlgorithm>) => {
    setLocalAlgorithms((prev) =>
      prev.map((alg) => (alg.id === algorithmId ? { ...alg, ...updates } : alg))
    )
  }

  const saveAlgorithmChanges = (algorithm: SimilarityAlgorithm) => {
    updateAlgorithmMutation.mutate({ id: algorithm.id, updates: algorithm })
  }

  const toggleSection = (section: string) => {
    setExpandedSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]
    )
  }

  const tabs = [
    { id: 'settings' as TabType, label: 'Settings', icon: Settings },
    { id: 'algorithms' as TabType, label: 'Algorithms', icon: Sliders },
    { id: 'statistics' as TabType, label: 'Statistics', icon: BarChart3 },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-earth-900 dark:text-white flex items-center gap-3">
          <Sparkles className="h-8 w-8 text-lsc-orange" />
          Recommendations Management
        </h1>
        <p className="mt-2 text-earth-600 dark:text-earth-300">
          Configure similarity algorithms, recommendation settings, and view performance metrics.
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-earth-200 dark:border-earth-700 mb-6">
        <nav className="flex gap-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-lsc-orange text-lsc-orange'
                  : 'border-transparent text-earth-600 hover:text-earth-700 dark:text-earth-300 dark:hover:text-earth-200'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <SettingsTab
          settings={localSettings}
          isLoading={settingsLoading}
          hasError={!!settingsError}
          hasUnsavedChanges={hasUnsavedChanges}
          expandedSections={expandedSections}
          onToggleSection={toggleSection}
          onSettingChange={handleSettingChange}
          onSave={() => updateSettingsMutation.mutate(localSettings)}
          onClearCache={() => clearCacheMutation.mutate()}
          onRebuildIndex={() => rebuildIndexMutation.mutate()}
          isSaving={updateSettingsMutation.isPending}
          isClearingCache={clearCacheMutation.isPending}
          isRebuildingIndex={rebuildIndexMutation.isPending}
        />
      )}

      {/* Algorithms Tab */}
      {activeTab === 'algorithms' && (
        <AlgorithmsTab
          algorithms={localAlgorithms}
          isLoading={algorithmsLoading}
          hasError={!!algorithmsError}
          onAlgorithmChange={handleAlgorithmChange}
          onSave={saveAlgorithmChanges}
          isSaving={updateAlgorithmMutation.isPending}
        />
      )}

      {/* Statistics Tab */}
      {activeTab === 'statistics' && (
        <StatisticsTab
          stats={stats || DEFAULT_STATS}
          isLoading={statsLoading}
          hasError={!!statsError}
        />
      )}
    </div>
  )
}

// ============ SETTINGS TAB ============

interface SettingsTabProps {
  settings: RecommendationSettings
  isLoading: boolean
  hasError: boolean
  hasUnsavedChanges: boolean
  expandedSections: string[]
  onToggleSection: (section: string) => void
  onSettingChange: <K extends keyof RecommendationSettings>(
    key: K,
    value: RecommendationSettings[K]
  ) => void
  onSave: () => void
  onClearCache: () => void
  onRebuildIndex: () => void
  isSaving: boolean
  isClearingCache: boolean
  isRebuildingIndex: boolean
}

function SettingsTab({
  settings,
  isLoading,
  hasError,
  hasUnsavedChanges,
  expandedSections,
  onToggleSection,
  onSettingChange,
  onSave,
  onClearCache,
  onRebuildIndex,
  isSaving,
  isClearingCache,
  isRebuildingIndex,
}: SettingsTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 text-lsc-orange motion-safe:animate-spin" />
      </div>
    )
  }

  const strategies: SimilarityStrategy[] = ['mixed', 'subject', 'author', 'type', 'collaborative', 'content_based']

  return (
    <div className="space-y-6">
      {hasError && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex items-start gap-3">
          <Info className="h-5 w-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-yellow-800 dark:text-yellow-200 font-medium">Using Default Settings</p>
            <p className="text-yellow-700 dark:text-yellow-300 text-sm mt-1">
              The recommendations API endpoint is not available. Showing default configuration values.
              Changes made here will be saved when the API becomes available.
            </p>
          </div>
        </div>
      )}

      {/* General Settings Section */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
        <button
          onClick={() => onToggleSection('general')}
          className="w-full px-6 py-4 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <Settings className="h-5 w-5 text-earth-600 dark:text-earth-300" />
            <span className="font-semibold text-earth-900 dark:text-white">General Settings</span>
          </div>
          {expandedSections.includes('general') ? (
            <ChevronUp className="h-5 w-5 text-earth-600 dark:text-earth-300" />
          ) : (
            <ChevronDown className="h-5 w-5 text-earth-600 dark:text-earth-300" />
          )}
        </button>

        {expandedSections.includes('general') && (
          <div className="px-6 pb-6 border-t border-earth-200 dark:border-earth-700 pt-4 space-y-4">
            {/* Enable Recommendations */}
            <div className="flex items-center justify-between">
              <div>
                <label className="font-medium text-earth-900 dark:text-white">
                  Enable Recommendations
                </label>
                <p className="text-sm text-earth-600 dark:text-earth-300">
                  Show similar items and personalized suggestions throughout the site
                </p>
              </div>
              <button
                onClick={() => onSettingChange('enabled', !settings.enabled)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.enabled ? 'bg-lsc-orange' : 'bg-earth-300 dark:bg-earth-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                    settings.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Default Strategy */}
            <div>
              <label className="block font-medium text-earth-900 dark:text-white mb-1">
                Default Strategy
              </label>
              <select
                value={settings.default_strategy}
                onChange={(e) => onSettingChange('default_strategy', e.target.value as SimilarityStrategy)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              >
                {strategies.map((strategy) => (
                  <option key={strategy} value={strategy}>
                    {getStrategyDisplayName(strategy)}
                  </option>
                ))}
              </select>
              <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                {getStrategyDescription(settings.default_strategy)}
              </p>
            </div>

            {/* Default Count */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-earth-900 dark:text-white mb-1">
                  Default Count
                </label>
                <input
                  type="number"
                  min={1}
                  max={settings.max_count}
                  value={settings.default_count}
                  onChange={(e) => onSettingChange('default_count', parseInt(e.target.value) || 6)}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-medium text-earth-900 dark:text-white mb-1">
                  Maximum Count
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={settings.max_count}
                  onChange={(e) => onSettingChange('max_count', parseInt(e.target.value) || 12)}
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                />
              </div>
            </div>

            {/* Cache TTL */}
            <div>
              <label className="block font-medium text-earth-900 dark:text-white mb-1">
                Cache Duration (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={1440}
                value={settings.cache_ttl_minutes}
                onChange={(e) => onSettingChange('cache_ttl_minutes', parseInt(e.target.value) || 60)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              />
              <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                How long to cache recommendation results before recalculating
              </p>
            </div>

            {/* Include Options */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="include-indie"
                  checked={settings.include_indie_books}
                  onChange={(e) => onSettingChange('include_indie_books', e.target.checked)}
                  className="h-4 w-4 text-lsc-orange border-earth-300 dark:border-earth-500 rounded focus:ring-lsc-orange"
                />
                <label htmlFor="include-indie" className="text-earth-900 dark:text-white">
                  Include Indie Author books in recommendations
                </label>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="include-events"
                  checked={settings.include_events}
                  onChange={(e) => onSettingChange('include_events', e.target.checked)}
                  className="h-4 w-4 text-lsc-orange border-earth-300 dark:border-earth-500 rounded focus:ring-lsc-orange"
                />
                <label htmlFor="include-events" className="text-earth-900 dark:text-white">
                  Include related events in recommendations
                </label>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="personalization"
                  checked={settings.personalization_enabled}
                  onChange={(e) => onSettingChange('personalization_enabled', e.target.checked)}
                  className="h-4 w-4 text-lsc-orange border-earth-300 dark:border-earth-500 rounded focus:ring-lsc-orange"
                />
                <label htmlFor="personalization" className="text-earth-900 dark:text-white">
                  Enable personalization based on user history
                </label>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="exclude-mature"
                  checked={settings.exclude_mature_content}
                  onChange={(e) => onSettingChange('exclude_mature_content', e.target.checked)}
                  className="h-4 w-4 text-lsc-orange border-earth-300 dark:border-earth-500 rounded focus:ring-lsc-orange"
                />
                <label htmlFor="exclude-mature" className="text-earth-900 dark:text-white">
                  Exclude mature content by default
                </label>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Algorithm Weights Section */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
        <button
          onClick={() => onToggleSection('weights')}
          className="w-full px-6 py-4 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <Sliders className="h-5 w-5 text-earth-600 dark:text-earth-300" />
            <span className="font-semibold text-earth-900 dark:text-white">Algorithm Weights</span>
          </div>
          {expandedSections.includes('weights') ? (
            <ChevronUp className="h-5 w-5 text-earth-600 dark:text-earth-300" />
          ) : (
            <ChevronDown className="h-5 w-5 text-earth-600 dark:text-earth-300" />
          )}
        </button>

        {expandedSections.includes('weights') && (
          <div className="px-6 pb-6 border-t border-earth-200 dark:border-earth-700 pt-4 space-y-4">
            <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
              Adjust how much each factor contributes to similarity scoring. Weights should sum to 1.0.
            </p>

            <WeightSlider
              label="Subject Match"
              value={settings.weight_subject}
              onChange={(v) => onSettingChange('weight_subject', v)}
            />
            <WeightSlider
              label="Author Match"
              value={settings.weight_author}
              onChange={(v) => onSettingChange('weight_author', v)}
            />
            <WeightSlider
              label="Format/Type Match"
              value={settings.weight_type}
              onChange={(v) => onSettingChange('weight_type', v)}
            />
            <WeightSlider
              label="Popularity"
              value={settings.weight_popularity}
              onChange={(v) => onSettingChange('weight_popularity', v)}
            />
            <WeightSlider
              label="Recency"
              value={settings.weight_recency}
              onChange={(v) => onSettingChange('weight_recency', v)}
            />

            <div className="pt-4 border-t border-earth-200 dark:border-earth-700">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-earth-700 dark:text-earth-300">Total Weight:</span>
                <span
                  className={`text-sm font-bold ${
                    Math.abs(
                      settings.weight_subject +
                        settings.weight_author +
                        settings.weight_type +
                        settings.weight_popularity +
                        settings.weight_recency -
                        1
                    ) < 0.01
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}
                >
                  {(
                    settings.weight_subject +
                    settings.weight_author +
                    settings.weight_type +
                    settings.weight_popularity +
                    settings.weight_recency
                  ).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Minimum Similarity Score */}
            <div className="pt-4">
              <label className="block font-medium text-earth-900 dark:text-white mb-1">
                Minimum Similarity Score: {settings.min_similarity_score.toFixed(2)}
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.min_similarity_score}
                onChange={(e) => onSettingChange('min_similarity_score', parseFloat(e.target.value))}
                className="w-full"
              />
              <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                Items below this threshold won't be shown as recommendations
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Actions Section */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
        <button
          onClick={() => onToggleSection('actions')}
          className="w-full px-6 py-4 flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-3">
            <Database className="h-5 w-5 text-earth-600 dark:text-earth-300" />
            <span className="font-semibold text-earth-900 dark:text-white">Cache & Index Management</span>
          </div>
          {expandedSections.includes('actions') ? (
            <ChevronUp className="h-5 w-5 text-earth-600 dark:text-earth-300" />
          ) : (
            <ChevronDown className="h-5 w-5 text-earth-600 dark:text-earth-300" />
          )}
        </button>

        {expandedSections.includes('actions') && (
          <div className="px-6 pb-6 border-t border-earth-200 dark:border-earth-700 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-earth-50 dark:bg-earth-700/50 rounded-lg p-4">
                <h4 className="font-medium text-earth-900 dark:text-white mb-2">Clear Cache</h4>
                <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
                  Remove all cached recommendations. New requests will be recalculated.
                </p>
                <button
                  onClick={onClearCache}
                  disabled={isClearingCache}
                  className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white font-medium rounded-lg flex items-center gap-2 disabled:opacity-50"
                >
                  {isClearingCache ? (
                    <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  Clear Cache
                </button>
              </div>

              <div className="bg-earth-50 dark:bg-earth-700/50 rounded-lg p-4">
                <h4 className="font-medium text-earth-900 dark:text-white mb-2">Rebuild Index</h4>
                <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
                  Rebuild the similarity index. This may take several minutes.
                </p>
                <button
                  onClick={onRebuildIndex}
                  disabled={isRebuildingIndex}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-lg flex items-center gap-2 disabled:opacity-50"
                >
                  {isRebuildingIndex ? (
                    <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  Rebuild Index
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Save Button */}
      <div className="flex justify-end gap-4">
        {hasUnsavedChanges && (
          <span className="flex items-center text-yellow-600 dark:text-yellow-400 text-sm">
            <AlertCircle className="h-4 w-4 mr-1" />
            You have unsaved changes
          </span>
        )}
        <button
          onClick={onSave}
          disabled={isSaving || !hasUnsavedChanges}
          className="px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-lg flex items-center gap-2 disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="h-4 w-4 motion-safe:animate-spin" /> : <Save className="h-4 w-4" />}
          Save Settings
        </button>
      </div>
    </div>
  )
}

// ============ WEIGHT SLIDER COMPONENT ============

interface WeightSliderProps {
  label: string
  value: number
  onChange: (value: number) => void
}

function WeightSlider({ label, value, onChange }: WeightSliderProps): React.ReactElement {
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <label className="text-sm font-medium text-earth-700 dark:text-earth-300">{label}</label>
        <span className="text-sm text-earth-600 dark:text-earth-300">{(value * 100).toFixed(0)}%</span>
      </div>
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full"
      />
    </div>
  )
}

// ============ ALGORITHMS TAB ============

interface AlgorithmsTabProps {
  algorithms: SimilarityAlgorithm[]
  isLoading: boolean
  hasError: boolean
  onAlgorithmChange: (id: string, updates: Partial<SimilarityAlgorithm>) => void
  onSave: (algorithm: SimilarityAlgorithm) => void
  isSaving: boolean
}

function AlgorithmsTab({
  algorithms,
  isLoading,
  hasError,
  onAlgorithmChange,
  onSave,
  isSaving,
}: AlgorithmsTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 text-lsc-orange motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {hasError && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 flex items-start gap-3">
          <Info className="h-5 w-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-yellow-800 dark:text-yellow-200 font-medium">Using Default Algorithms</p>
            <p className="text-yellow-700 dark:text-yellow-300 text-sm mt-1">
              The algorithms API endpoint is not available. Showing default configuration.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {algorithms.map((algorithm) => (
          <div
            key={algorithm.id}
            className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-lg ${
                    algorithm.enabled
                      ? 'bg-green-100 dark:bg-green-900/30'
                      : 'bg-earth-100 dark:bg-earth-700'
                  }`}
                >
                  <Sliders
                    className={`h-5 w-5 ${
                      algorithm.enabled
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-earth-600 dark:text-earth-300'
                    }`}
                  />
                </div>
                <div>
                  <h3 className="font-medium text-earth-900 dark:text-white">{algorithm.name}</h3>
                  <p className="text-sm text-earth-600 dark:text-earth-300">{algorithm.description}</p>
                </div>
              </div>
              <button
                onClick={() => onAlgorithmChange(algorithm.id, { enabled: !algorithm.enabled })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  algorithm.enabled ? 'bg-green-500' : 'bg-earth-300 dark:bg-earth-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-earth-800 transition-transform ${
                    algorithm.enabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {algorithm.enabled && (
              <div className="space-y-3 pt-4 border-t border-earth-200 dark:border-earth-700">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-sm font-medium text-earth-700 dark:text-earth-300">
                      Weight
                    </label>
                    <span className="text-sm text-earth-600 dark:text-earth-300">
                      {(algorithm.weight * 100).toFixed(0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={algorithm.weight}
                    onChange={(e) =>
                      onAlgorithmChange(algorithm.id, { weight: parseFloat(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>

                <button
                  onClick={() => onSave(algorithm)}
                  disabled={isSaving}
                  className="w-full px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 motion-safe:animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Changes
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ============ STATISTICS TAB ============

interface StatisticsTabProps {
  stats: RecommendationStats
  isLoading: boolean
  hasError: boolean
}

function StatisticsTab({ stats, isLoading, hasError }: StatisticsTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 text-lsc-orange motion-safe:animate-spin" />
      </div>
    )
  }

  if (hasError) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-earth-300 dark:text-earth-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-earth-900 dark:text-white">Statistics Not Available</h3>
        <p className="mt-2 text-earth-600 dark:text-earth-300">
          The statistics API endpoint is not available. Statistics will be shown when the recommendation
          system is fully configured.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Recommendations Served"
          value={stats.total_recommendations_served.toLocaleString()}
          icon={Sparkles}
          color="orange"
        />
        <StatCard
          title="Unique Users"
          value={stats.unique_users_served.toLocaleString()}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Click-Through Rate"
          value={`${(stats.click_through_rate * 100).toFixed(1)}%`}
          icon={MousePointerClick}
          color="green"
        />
        <StatCard
          title="Avg Items Shown"
          value={stats.average_items_shown.toFixed(1)}
          icon={BookOpen}
          color="purple"
        />
      </div>

      {/* Algorithm Performance */}
      {stats.algorithm_performance.length > 0 && (
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
          <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-lsc-orange" />
            Algorithm Performance
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-earth-200 dark:border-earth-700">
                  <th className="text-left py-2 text-sm font-medium text-earth-600 dark:text-earth-300">
                    Algorithm
                  </th>
                  <th className="text-right py-2 text-sm font-medium text-earth-600 dark:text-earth-300">
                    Recommendations
                  </th>
                  <th className="text-right py-2 text-sm font-medium text-earth-600 dark:text-earth-300">
                    CTR
                  </th>
                  <th className="text-right py-2 text-sm font-medium text-earth-600 dark:text-earth-300">
                    Avg Position
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.algorithm_performance.map((perf) => (
                  <tr
                    key={perf.algorithm}
                    className="border-b border-earth-100 dark:border-earth-700/50"
                  >
                    <td className="py-3 text-earth-900 dark:text-white">{perf.algorithm}</td>
                    <td className="py-3 text-right text-earth-600 dark:text-earth-300">
                      {perf.recommendations_count.toLocaleString()}
                    </td>
                    <td className="py-3 text-right text-earth-600 dark:text-earth-300">
                      {(perf.click_through_rate * 100).toFixed(1)}%
                    </td>
                    <td className="py-3 text-right text-earth-600 dark:text-earth-300">
                      {perf.avg_position.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Most Recommended Items */}
      {stats.most_recommended_items.length > 0 && (
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
          <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-lsc-orange" />
            Most Recommended Items
          </h3>
          <div className="space-y-3">
            {stats.most_recommended_items.slice(0, 10).map((item, index) => (
              <div
                key={item.item_id}
                className="flex items-center justify-between p-3 bg-earth-50 dark:bg-earth-700/50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-earth-600 dark:text-earth-300 w-6">
                    {index + 1}
                  </span>
                  <span className="font-medium text-earth-900 dark:text-white">{item.title}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm text-earth-600 dark:text-earth-300">
                    {item.times_recommended} recs
                  </p>
                  <p className="text-xs text-earth-600 dark:text-earth-300">
                    {(item.ctr * 100).toFixed(1)}% CTR
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {stats.total_recommendations_served === 0 && (
        <div className="text-center py-12">
          <BarChart3 className="h-12 w-12 text-earth-300 dark:text-earth-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-earth-900 dark:text-white">No Statistics Yet</h3>
          <p className="mt-2 text-earth-600 dark:text-earth-300">
            Statistics will appear here once the recommendation system starts serving recommendations.
          </p>
        </div>
      )}
    </div>
  )
}

// ============ STAT CARD COMPONENT ============

interface StatCardProps {
  title: string
  value: string
  icon: React.ElementType
  color: 'orange' | 'blue' | 'green' | 'purple'
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps): React.ReactElement {
  const colorClasses = {
    orange: 'bg-orange-50 dark:bg-orange-900/20 text-lsc-orange',
    blue: 'bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light',
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  }

  return (

    <StaffLayout title="Recommendations">    <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-earth-600 dark:text-earth-300">{title}</p>
          <p className="text-2xl font-bold text-earth-900 dark:text-white">{value}</p>
        </div>
      </div>
    </div>
  </StaffLayout>
  )
}
