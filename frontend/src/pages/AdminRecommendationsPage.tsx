/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Sparkles,
  Settings,
  BarChart3,
  Sliders,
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
  type RecommendationSettings,
  type SimilarityAlgorithm,
} from '../api/recommendations-api'
import { useTranslation} from '@/i18n'
import { SettingsTab } from '../components/recommendations/SettingsTab'
import { AlgorithmsTab } from '../components/recommendations/AlgorithmsTab'
import { StatisticsTab } from '../components/recommendations/StatisticsTab'
import { DEFAULT_SETTINGS, DEFAULT_ALGORITHMS, DEFAULT_STATS } from '../components/recommendations/recommendations-data'
import { AdminShell } from '../components/shells/AdminShell'

type TabType = 'settings' | 'algorithms' | 'statistics'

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
      <AdminShell title="Recommendations Settings">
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
  
      </AdminShell>
    )
}
