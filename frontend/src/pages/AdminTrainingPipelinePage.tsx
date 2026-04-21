import { useState, useEffect, useCallback } from 'react'
import {
  Brain, BarChart3, ClipboardCheck, Settings,
  RefreshCw,
} from 'lucide-react'
import { AdminShell } from '../components/shells'
import {
  getTrainingStats, getPipelineStats,
  getReadiness,
} from '../api/training-pipeline-api'
import type {
  TrainingStats, PipelineStats,
  ReadinessResult,
} from '../api/training-pipeline-api'
import { DashboardTab } from '../components/training-pipeline/DashboardTab'
import { ReviewQueueTab } from '../components/training-pipeline/ReviewQueueTab'
import { SettingsTab } from '../components/training-pipeline/SettingsTab'

// ── Main Page ───────────────────────────────────────────

type Tab = 'dashboard' | 'review' | 'settings'

export default function AdminTrainingPipelinePage() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [training, setTraining] = useState<TrainingStats | null>(null)
  const [pipeline, setPipeline] = useState<PipelineStats | null>(null)
  const [readiness, setReadiness] = useState<Record<string, ReadinessResult>>({})
  const [loading, setLoading] = useState(true)

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    try {
      const [t, p] = await Promise.all([getTrainingStats(), getPipelineStats()])
      setTraining(t)
      setPipeline(p)

      // Load readiness for each known persona
      const domains = Object.keys(t.by_persona)
      const readinessResults: Record<string, ReadinessResult> = {}
      for (const d of domains) {
        try {
          readinessResults[d] = await getReadiness(d)
        } catch { /* skip */ }
      }
      setReadiness(readinessResults)
    } catch (e) {
      console.error('Failed to load dashboard', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadDashboard() }, [loadDashboard])

  const tabs: { key: Tab; label: string; icon: React.ElementType }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { key: 'review', label: 'Review Queue', icon: ClipboardCheck },
    { key: 'settings', label: 'Settings', icon: Settings },
  ]

  return (
    <AdminShell
      title="Training Pipeline"
      subtitle="Manage AI training data: review, score, and export for fine-tuning"
      icon={<Brain className="w-7 h-7 text-lsc-orange" />}
      actions={
        <button onClick={loadDashboard} disabled={loading}
          className="px-3 py-2 text-sm border border-lsc-border dark:border-earth-700 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 flex items-center gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      }
      maxWidth="max-w-6xl"
    >
      <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-1 bg-lsc-cream/50 dark:bg-earth-900/50 rounded-xl p-1">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              tab === t.key
                ? 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream shadow-sm'
                : 'text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream'
            }`}>
            <t.icon className="w-4 h-4" /> {t.label}
            {t.key === 'review' && training && training.pending_review > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-xs bg-amber-500 text-white rounded-full">{training.pending_review}</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'dashboard' && <DashboardTab training={training} pipeline={pipeline} readiness={readiness} loading={loading} />}
      {tab === 'review' && <ReviewQueueTab onRefresh={loadDashboard} />}
      {tab === 'settings' && <SettingsTab />}
      </div>
    </AdminShell>
  )
}
