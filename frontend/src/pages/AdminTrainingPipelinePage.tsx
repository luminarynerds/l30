import { useState, useEffect, useCallback } from 'react'
import {
  Brain, BarChart3, ClipboardCheck, Settings, Loader,
  Check, X, AlertTriangle, Download, Play, Trash2,
  ChevronDown, ChevronUp, RefreshCw, Shield, Database,
  TrendingUp, Users, FileText, Zap, Clock, Eye,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import {
  getTrainingStats, getPipelineStats, getReviewQueue,
  approveExample, rejectExample, overrideExample,
  getReadiness, getRetentionStats, triggerBatchProcessing,
  triggerRetentionCleanup, exportTrainingData,
} from '../api/training-pipeline-api'
import type {
  TrainingStats, PipelineStats, TrainingExample,
  ReadinessResult, RetentionStats,
} from '../api/training-pipeline-api'

// ── Helpers ─────────────────────────────────────────────

type Tab = 'dashboard' | 'review' | 'settings'

function StatCard({ label, value, icon: Icon, sublabel, color }: {
  label: string; value: string | number; icon: React.ElementType; sublabel?: string; color?: string
}) {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">{label}</p>
          <p className={`text-2xl font-bold mt-1 ${color || 'text-lsc-dark dark:text-lsc-cream'}`}>{value}</p>
          {sublabel && <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 mt-0.5">{sublabel}</p>}
        </div>
        <div className="w-10 h-10 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}

function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  const color = pct >= 100 ? 'bg-green-500' : pct >= 50 ? 'bg-lsc-orange' : 'bg-amber-500'
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{label}</span>
        <span className="font-medium text-lsc-dark dark:text-lsc-cream">{value.toLocaleString()} / {max.toLocaleString()}</span>
      </div>
      <div className="w-full h-2.5 bg-gray-200 dark:bg-earth-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">{pct.toFixed(1)}% ready</p>
    </div>
  )
}

function BucketBadge({ bucket }: { bucket: string }) {
  const styles: Record<string, string> = {
    approved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    review: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[bucket] || 'bg-gray-100 text-gray-800'}`}>
      {bucket}
    </span>
  )
}

function ScoreBar({ score }: { score: number }) {
  const color = score >= 80 ? 'bg-green-500' : score >= 40 ? 'bg-amber-500' : 'bg-red-500'
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 bg-gray-200 dark:bg-earth-700 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs font-medium text-lsc-dark dark:text-lsc-cream">{score}</span>
    </div>
  )
}

// ── Dashboard Tab ───────────────────────────────────────

function DashboardTab({ training, pipeline, readiness, loading }: {
  training: TrainingStats | null; pipeline: PipelineStats | null; readiness: Record<string, ReadinessResult>; loading: boolean
}) {
  if (loading) return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin text-lsc-orange" /></div>
  if (!training || !pipeline) return null

  const domains = Object.keys(training.by_persona)
  const sources = Object.entries(training.by_source)

  return (
    <div className="space-y-6">
      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Examples" value={training.total_examples} icon={Database} />
        <StatCard label="Pending Review" value={training.pending_review} icon={ClipboardCheck}
          color={training.pending_review > 0 ? 'text-amber-600 dark:text-amber-400' : undefined} />
        <StatCard label="Avg Quality" value={`${training.average_quality_score}`} icon={TrendingUp}
          sublabel="out of 100" />
        <StatCard label="Knowledge Entries" value={pipeline.total_entries} icon={FileText} />
      </div>

      {/* Per-persona breakdown */}
      {domains.length > 0 && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <Users className="w-4 h-4" /> Per-Persona Breakdown
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-lsc-dark/60 dark:text-lsc-cream/60 border-b border-lsc-border dark:border-earth-700">
                  <th className="pb-2 pr-4">Persona</th>
                  <th className="pb-2 pr-4 text-right">Approved</th>
                  <th className="pb-2 pr-4 text-right">Review</th>
                  <th className="pb-2 pr-4 text-right">Rejected</th>
                  <th className="pb-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {domains.map(domain => {
                  const d = training.by_persona[domain]
                  return (
                    <tr key={domain} className="border-b border-lsc-border/50 dark:border-earth-700/50">
                      <td className="py-2 pr-4 font-medium text-lsc-dark dark:text-lsc-cream capitalize">{domain}</td>
                      <td className="py-2 pr-4 text-right text-green-600 dark:text-green-400">{d.approved}</td>
                      <td className="py-2 pr-4 text-right text-amber-600 dark:text-amber-400">{d.review}</td>
                      <td className="py-2 pr-4 text-right text-red-600 dark:text-red-400">{d.rejected}</td>
                      <td className="py-2 text-right font-medium text-lsc-dark dark:text-lsc-cream">{d.total}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Readiness meters */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Zap className="w-4 h-4" /> Fine-Tuning Readiness
        </h3>
        {Object.keys(readiness).length === 0 ? (
          <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50">No persona data yet. Process a batch to see readiness.</p>
        ) : (
          <div className="space-y-4">
            {Object.entries(readiness).map(([domain, r]) => (
              <div key={domain}>
                <ProgressBar value={r.approved_count} max={r.threshold} label={domain} />
                {!r.source_diversity.compliant && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Source diversity violation: {r.source_diversity.violations.join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Source breakdown */}
      {sources.length > 0 && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4" /> Source Breakdown
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {sources.map(([source, count]) => (
              <div key={source} className="text-center p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                <p className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">{count}</p>
                <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 capitalize">{source.replace(/_/g, ' ')}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Review Queue Tab ────────────────────────────────────

function ReviewQueueTab({ onRefresh }: { onRefresh: () => void }) {
  const [examples, setExamples] = useState<TrainingExample[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [actionLoading, setActionLoading] = useState<number | null>(null)
  const [overrideId, setOverrideId] = useState<number | null>(null)
  const [overrideReason, setOverrideReason] = useState('')
  const [overrideBucket, setOverrideBucket] = useState('approved')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getReviewQueue(page, 20)
      setExamples(data)
    } catch (e) {
      console.error('Failed to load review queue', e)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { void load() }, [load])

  async function handleAction(id: number, action: 'approve' | 'reject') {
    setActionLoading(id)
    try {
      if (action === 'approve') await approveExample(id)
      else await rejectExample(id)
      setExamples(prev => prev.filter(e => e.id !== id))
      onRefresh()
    } catch (e) {
      console.error(`Failed to ${action} example`, e)
    } finally {
      setActionLoading(null)
    }
  }

  async function handleOverride(id: number) {
    if (!overrideReason.trim()) return
    setActionLoading(id)
    try {
      await overrideExample(id, overrideBucket, overrideReason)
      setExamples(prev => prev.filter(e => e.id !== id))
      setOverrideId(null)
      setOverrideReason('')
      onRefresh()
    } catch (e) {
      console.error('Failed to override', e)
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin text-lsc-orange" /></div>

  if (examples.length === 0) {
    return (
      <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
        <ClipboardCheck className="w-12 h-12 text-green-500 mx-auto mb-3" />
        <p className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">Review queue is empty</p>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">All training examples have been reviewed.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">{examples.length} examples pending review</p>
        <div className="flex gap-2">
          <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1}
            className="px-3 py-1 text-sm rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-40 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50">
            Prev
          </button>
          <span className="px-3 py-1 text-sm text-lsc-dark/60 dark:text-lsc-cream/60">Page {page}</span>
          <button onClick={() => setPage(page + 1)} disabled={examples.length < 20}
            className="px-3 py-1 text-sm rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-40 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50">
            Next
          </button>
        </div>
      </div>

      {examples.map(ex => (
        <div key={ex.id} className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
          <div className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <BucketBadge bucket={ex.bucket} />
                  <ScoreBar score={ex.quality_score} />
                  <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 capitalize">{ex.source_type.replace(/_/g, ' ')}</span>
                  {ex.persona_domain && <span className="text-xs px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded capitalize">{ex.persona_domain}</span>}
                </div>
                <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">{ex.instruction}</p>
                <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 truncate mt-0.5">{ex.response}</p>
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <button onClick={() => handleAction(ex.id, 'approve')} disabled={actionLoading === ex.id}
                  className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20" title="Approve">
                  <Check className="w-4 h-4" />
                </button>
                <button onClick={() => handleAction(ex.id, 'reject')} disabled={actionLoading === ex.id}
                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20" title="Reject">
                  <X className="w-4 h-4" />
                </button>
                <button onClick={() => setExpandedId(expandedId === ex.id ? null : ex.id)}
                  className="p-1.5 rounded-lg text-lsc-dark/60 dark:text-lsc-cream/60 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50" title="Details">
                  {expandedId === ex.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {expandedId === ex.id && (
            <div className="border-t border-lsc-border dark:border-earth-700 p-4 bg-lsc-cream/30 dark:bg-earth-900/30 space-y-3">
              <div>
                <p className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 mb-1">Question</p>
                <p className="text-sm text-lsc-dark dark:text-lsc-cream">{ex.instruction}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 mb-1">Answer</p>
                <p className="text-sm text-lsc-dark dark:text-lsc-cream">{ex.response}</p>
              </div>
              {ex.quality_breakdown && (
                <div>
                  <p className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 mb-1">Quality Breakdown</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(ex.quality_breakdown).map(([k, v]) => (
                      <span key={k} className="text-xs px-2 py-1 bg-lsc-white dark:bg-earth-800 rounded border border-lsc-border dark:border-earth-700 capitalize">
                        {k}: {v}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="pt-2 border-t border-lsc-border/50 dark:border-earth-700/50">
                {overrideId === ex.id ? (
                  <div className="flex items-end gap-2">
                    <select value={overrideBucket} onChange={e => setOverrideBucket(e.target.value)}
                      className="text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream px-2 py-1.5">
                      <option value="approved">Approved</option>
                      <option value="review">Review</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    <input value={overrideReason} onChange={e => setOverrideReason(e.target.value)} placeholder="Reason for override..."
                      className="flex-1 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream px-3 py-1.5" />
                    <button onClick={() => handleOverride(ex.id)} disabled={!overrideReason.trim() || actionLoading === ex.id}
                      className="px-3 py-1.5 text-sm bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-40">
                      Override
                    </button>
                    <button onClick={() => { setOverrideId(null); setOverrideReason('') }}
                      className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-700 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50">
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setOverrideId(ex.id)}
                    className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-orange">
                    Override bucket assignment...
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// ── Settings Tab ────────────────────────────────────────

function SettingsTab() {
  const [retention, setRetention] = useState<RetentionStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionMsg, setActionMsg] = useState('')
  const [exportDomain, setExportDomain] = useState('shared')
  const [batchDomain, setBatchDomain] = useState('')

  useEffect(() => {
    getRetentionStats().then(setRetention).catch(console.error).finally(() => setLoading(false))
  }, [])

  async function handleBatchProcess() {
    setActionMsg('Processing...')
    try {
      await triggerBatchProcessing(batchDomain || undefined)
      setActionMsg('Batch processing queued.')
    } catch { setActionMsg('Failed to start batch processing.') }
    setTimeout(() => setActionMsg(''), 3000)
  }

  async function handleRetentionCleanup() {
    setActionMsg('Running cleanup...')
    try {
      await triggerRetentionCleanup()
      setActionMsg('Retention cleanup queued.')
    } catch { setActionMsg('Cleanup failed.') }
    setTimeout(() => setActionMsg(''), 3000)
  }

  async function handleExport() {
    setActionMsg('Exporting...')
    try {
      const result = await exportTrainingData(exportDomain)
      const blob = new Blob([result.jsonl], { type: 'application/jsonl' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `training-${exportDomain}-${result.example_count}examples.jsonl`
      a.click()
      URL.revokeObjectURL(url)
      setActionMsg(`Exported ${result.example_count} examples.`)
    } catch { setActionMsg('Export failed.') }
    setTimeout(() => setActionMsg(''), 3000)
  }

  if (loading) return <div className="flex justify-center py-12"><Loader className="w-6 h-6 animate-spin text-lsc-orange" /></div>

  return (
    <div className="space-y-6">
      {actionMsg && (
        <div className="px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 text-sm rounded-lg">
          {actionMsg}
        </div>
      )}

      {/* Retention stats */}
      {retention && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <Shield className="w-4 h-4" /> Data Retention
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/60">Total Entries</p>
              <p className="font-bold text-lsc-dark dark:text-lsc-cream">{retention.total_entries}</p>
            </div>
            <div>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/60">Patron Interactions</p>
              <p className="font-bold text-lsc-dark dark:text-lsc-cream">{retention.patron_interaction_entries}</p>
            </div>
            <div>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/60">Expired</p>
              <p className="font-bold text-amber-600 dark:text-amber-400">{retention.expired_entries}</p>
            </div>
            <div>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/60">Retention Period</p>
              <p className="font-bold text-lsc-dark dark:text-lsc-cream">{retention.retention_months} months</p>
            </div>
          </div>
          <button onClick={handleRetentionCleanup}
            className="mt-4 px-4 py-2 text-sm bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 rounded-lg hover:bg-amber-200 dark:hover:bg-amber-900/50 flex items-center gap-2">
            <Trash2 className="w-4 h-4" /> Run Retention Cleanup
          </button>
        </div>
      )}

      {/* Batch processing */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Play className="w-4 h-4" /> Batch Processing
        </h3>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-3">
          Process unprocessed knowledge entries into scored training examples.
        </p>
        <div className="flex items-end gap-3">
          <div>
            <label className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 block mb-1">Persona (optional)</label>
            <input value={batchDomain} onChange={e => setBatchDomain(e.target.value)} placeholder="e.g. shared, reference"
              className="text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream px-3 py-2 w-48" />
          </div>
          <button onClick={handleBatchProcess}
            className="px-4 py-2 text-sm bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 flex items-center gap-2">
            <Zap className="w-4 h-4" /> Process Batch
          </button>
        </div>
      </div>

      {/* Export */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Download className="w-4 h-4" /> Export Training Data
        </h3>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-3">
          Download approved training examples as JSONL for fine-tuning.
        </p>
        <div className="flex items-end gap-3">
          <div>
            <label className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 block mb-1">Persona Domain</label>
            <input value={exportDomain} onChange={e => setExportDomain(e.target.value)}
              className="text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream px-3 py-2 w-48" />
          </div>
          <button onClick={handleExport}
            className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2">
            <Download className="w-4 h-4" /> Export JSONL
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main Page ───────────────────────────────────────────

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
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
            <Brain className="w-7 h-7 text-lsc-orange" /> Training Pipeline
          </h1>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
            Manage AI training data: review, score, and export for fine-tuning
          </p>
        </div>
        <button onClick={loadDashboard} disabled={loading}
          className="px-3 py-2 text-sm border border-lsc-border dark:border-earth-700 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 flex items-center gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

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
  )
}
