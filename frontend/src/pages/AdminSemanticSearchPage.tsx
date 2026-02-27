import { useEffect, useState, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Brain,
  Database,
  Zap,
  RefreshCw,
  Play,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  BarChart3,
  Clock,
  Users,
  Gem,
  Settings,
  ArrowRight,
  TrendingUp,
  Activity,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { PageShell } from '../components/shells'
import {
  getSemanticHealth,
  getEmbeddingStats,
  type EmbeddingHealthResponse,
  type EmbeddingStatsResponse,
} from '../api/domains/catalog/semantic-search-api'
import { fetchApi } from '@/lib/api-client'

// ==================== Types ====================

interface EmbeddingProgress {
  entity_type: string
  status: 'not_started' | 'running' | 'completed' | 'failed'
  progress: {
    total_count: number
    embedded_count: number
    failed_count: number
    progress_percent: number
    started_at: string | null
    completed_at: string | null
  } | null
}

interface GenerationRequest {
  entity_types: string[]
  batch_size: number
  skip_existing: boolean
}

// ==================== Entity Type Config ====================

const ENTITY_TYPES = [
  {
    id: 'catalog_item_combined',
    label: 'Combined Item Embedding',
    description: 'Title + author + description + subjects — best for semantic search',
    recommended: true,
  },
  {
    id: 'catalog_item_title',
    label: 'Title-Only Embedding',
    description: 'Faster to generate, used for autocomplete',
    recommended: false,
  },
  {
    id: 'gutenberg_combined',
    label: 'Gutenberg Combined',
    description: 'Embeddings for Project Gutenberg public domain books',
    recommended: true,
  },
]

// ==================== API helpers ====================

async function getEmbeddingProgress(entityType: string): Promise<EmbeddingProgress> {
  return fetchApi<EmbeddingProgress>(`/search/embeddings/progress/${encodeURIComponent(entityType)}`)
}

async function triggerEmbeddingGeneration(request: GenerationRequest): Promise<{ message: string; entity_types: string[]; status: string }> {
  return fetchApi('/search/embeddings/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    timeoutMs: 60000,
  })
}

async function triggerGemRecalculation(params: { source_collection?: string; batch_size?: number }): Promise<{ message: string; status: string }> {
  return fetchApi('/search/hidden-gems/recalculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    timeoutMs: 60000,
  })
}

async function triggerAuthorEmbeddingRebuild(params: { batch_size?: number }): Promise<{ message: string; status: string }> {
  return fetchApi('/search/author-embeddings/rebuild', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    timeoutMs: 60000,
  })
}

// ==================== Progress Bar ====================

function ProgressBar({ percent, color = 'bg-indigo-500' }: { percent: number; color?: string }) {
  return (
    <div className="w-full bg-earth-100 dark:bg-earth-700 rounded-full h-2 overflow-hidden">
      <div
        className={`h-2 rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
      />
    </div>
  )
}

// ==================== Stat Card ====================

function StatCard({
  label,
  value,
  subValue,
  color = 'text-earth-900 dark:text-earth-100',
  bg = 'bg-earth-50 dark:bg-earth-700/50',
}: {
  label: string
  value: string | number
  subValue?: string
  color?: string
  bg?: string
}) {
  return (
    <div className={`${bg} rounded-xl p-4 text-center`}>
      <p className={`text-2xl font-bold tabular-nums ${color}`}>{value}</p>
      <p className="text-xs text-earth-600 dark:text-earth-300 mt-0.5">{label}</p>
      {subValue && <p className="text-xs text-earth-500 dark:text-earth-300 mt-1">{subValue}</p>}
    </div>
  )
}

// ==================== Accordion Section ====================

function AccordionSection({
  id,
  title,
  icon,
  badge,
  expanded,
  onToggle,
  children,
}: {
  id: string
  title: string
  icon: React.ReactNode
  badge?: React.ReactNode
  expanded: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow">
      <button
        onClick={onToggle}
        className="w-full px-6 py-4 flex items-center justify-between text-left"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-3">
          {icon}
          <span className="font-semibold text-lsc-dark dark:text-lsc-cream">{title}</span>
          {badge}
        </div>
        {expanded ? (
          <ChevronUp className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
        ) : (
          <ChevronDown className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
        )}
      </button>

      {expanded && (
        <div className="px-6 pb-6 border-t border-lsc-border dark:border-earth-700 pt-4">
          {children}
        </div>
      )}
    </div>
  )
}

// ==================== Entity Progress Card ====================

function EntityProgressCard({ entityType }: { entityType: typeof ENTITY_TYPES[number] }) {
  const { data: progress, isLoading } = useQuery({
    queryKey: ['embedding-progress', entityType.id],
    queryFn: () => getEmbeddingProgress(entityType.id),
    refetchInterval: (data) =>
      data?.state?.data?.status === 'running' ? 3000 : 30000,
  })

  const statusBadge = () => {
    if (!progress || progress.status === 'not_started') {
      return (
        <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 text-xs rounded-full">
          Not started
        </span>
      )
    }
    if (progress.status === 'running') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs rounded-full">
          <Loader2 className="w-3 h-3 animate-spin" />
          Running
        </span>
      )
    }
    if (progress.status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs rounded-full">
          <CheckCircle className="w-3 h-3" />
          Completed
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs rounded-full">
        <XCircle className="w-3 h-3" />
        Failed
      </span>
    )
  }

  return (
    <div className="border border-earth-200 dark:border-earth-700 rounded-xl p-4">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-earth-900 dark:text-earth-100">
              {entityType.label}
            </h3>
            {entityType.recommended && (
              <span className="px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-xs rounded">
                Recommended
              </span>
            )}
          </div>
          <p className="text-xs text-earth-600 dark:text-earth-300 mt-0.5">{entityType.description}</p>
        </div>
        <div className="flex-shrink-0 ml-3">{isLoading ? <Loader2 className="w-4 h-4 animate-spin text-earth-500 dark:text-earth-300" /> : statusBadge()}</div>
      </div>

      {progress?.progress && (
        <div className="space-y-2">
          <ProgressBar
            percent={progress.progress.progress_percent}
            color={progress.status === 'failed' ? 'bg-red-500' : 'bg-indigo-500'}
          />
          <div className="flex items-center justify-between text-xs text-earth-600 dark:text-earth-300 tabular-nums">
            <span>
              {progress.progress.embedded_count.toLocaleString()} / {progress.progress.total_count.toLocaleString()} embedded
            </span>
            <span>{progress.progress.progress_percent.toFixed(1)}%</span>
          </div>
          {progress.progress.failed_count > 0 && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {progress.progress.failed_count} failed
            </p>
          )}
          {progress.progress.completed_at && (
            <p className="text-xs text-earth-500 dark:text-earth-300">
              Completed: {new Date(progress.progress.completed_at).toLocaleString()}
            </p>
          )}
        </div>
      )}

      {!progress?.progress && !isLoading && (
        <p className="text-xs text-earth-500 dark:text-earth-300 mt-1">
          No embedding data yet. Run generation to get started.
        </p>
      )}
    </div>
  )
}

// ==================== Main Admin Page ====================

export default function AdminSemanticSearchPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [expandedSections, setExpandedSections] = useState<string[]>(['health', 'stats', 'generation'])
  const [selectedEntityTypes, setSelectedEntityTypes] = useState<string[]>(['catalog_item_combined', 'gutenberg_combined'])
  const [batchSize, setBatchSize] = useState(100)
  const [skipExisting, setSkipExisting] = useState(true)
  const [gemSource, setGemSource] = useState('')
  const [authorBatchSize, setAuthorBatchSize] = useState(100)

  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      navigate('/')
    }
  }, [user, navigate])

  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    }
  }, [])

  const { data: health, isLoading: healthLoading, refetch: refetchHealth } = useQuery({
    queryKey: ['semantic-health'],
    queryFn: getSemanticHealth,
    staleTime: 1000 * 30,
    refetchInterval: 1000 * 60,
  })

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery({
    queryKey: ['embedding-stats'],
    queryFn: getEmbeddingStats,
    staleTime: 1000 * 30,
  })

  const generateMutation = useMutation({
    mutationFn: triggerEmbeddingGeneration,
    onSuccess: (data) => {
      toast.success(data.message || 'Embedding generation started')
      // Poll progress for a while
      queryClient.invalidateQueries({ queryKey: ['embedding-progress'] })
      queryClient.invalidateQueries({ queryKey: ['embedding-stats'] })
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to start embedding generation')
    },
  })

  const gemMutation = useMutation({
    mutationFn: triggerGemRecalculation,
    onSuccess: (data) => {
      toast.success(data.message || 'Hidden gem recalculation started')
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to start gem recalculation')
    },
  })

  const authorMutation = useMutation({
    mutationFn: triggerAuthorEmbeddingRebuild,
    onSuccess: (data) => {
      toast.success(data.message || 'Author embedding rebuild started')
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to start author embedding rebuild')
    },
  })

  const toggleSection = (section: string) => {
    setExpandedSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section]
    )
  }

  const toggleEntityType = (id: string) => {
    setSelectedEntityTypes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    )
  }

  const handleGenerate = () => {
    if (selectedEntityTypes.length === 0) {
      toast.error('Select at least one entity type')
      return
    }
    generateMutation.mutate({
      entity_types: selectedEntityTypes,
      batch_size: batchSize,
      skip_existing: skipExisting,
    })
  }

  const handleRefreshAll = async () => {
    await Promise.all([refetchHealth(), refetchStats()])
    queryClient.invalidateQueries({ queryKey: ['embedding-progress'] })
    toast.success('Refreshed')
  }

  const loading = healthLoading || statsLoading

  return (
    <PageShell
      title="Semantic Search Admin"
      subtitle="Manage embedding generation, monitor system health, and configure AI-powered search."
      icon={<Brain className="h-8 w-8 text-indigo-600" />}
      loading={loading}
      className="container mx-auto py-8 px-4 max-w-5xl"
      actions={
        <div className="flex items-center gap-2">
          <Link
            to="/catalog/search"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            Go to Search UI
          </Link>
          <button
            onClick={handleRefreshAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 text-earth-600 dark:text-earth-300 rounded-xl hover:border-earth-300 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      }
    >
      <div className="space-y-6">

        {/* System Health */}
        <AccordionSection
          id="health"
          title="System Health"
          icon={<Activity className="h-5 w-5 text-green-500" />}
          badge={
            health ? (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                  health.semantic_search_ready
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                }`}
              >
                {health.semantic_search_ready ? (
                  <><CheckCircle className="w-3 h-3" /> Healthy</>
                ) : (
                  <><AlertCircle className="w-3 h-3" /> Initializing</>
                )}
              </span>
            ) : undefined
          }
          expanded={expandedSections.includes('health')}
          onToggle={() => toggleSection('health')}
        >
          {health && (
            <div className="space-y-4">
              <p className="text-sm text-earth-600 dark:text-earth-300">{health.message}</p>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                  <p className="text-xs text-earth-600 dark:text-earth-300">Status</p>
                  <p className="font-semibold text-sm text-earth-900 dark:text-earth-100 capitalize mt-0.5">
                    {health.status}
                  </p>
                </div>
                <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                  <p className="text-xs text-earth-600 dark:text-earth-300">Embeddings Available</p>
                  <p className="font-semibold text-sm text-earth-900 dark:text-earth-100 tabular-nums mt-0.5">
                    {health.embeddings_available.toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                  <p className="text-xs text-earth-600 dark:text-earth-300">Minimum Required</p>
                  <p className="font-semibold text-sm text-earth-900 dark:text-earth-100 tabular-nums mt-0.5">
                    {health.minimum_embeddings_required}
                  </p>
                </div>
              </div>

              {/* Feature flags */}
              <div>
                <h4 className="text-xs font-semibold text-earth-600 dark:text-earth-300 uppercase tracking-wide mb-2">
                  Feature Readiness
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {Object.entries(health.features).map(([feature, ready]) => (
                    <div
                      key={feature}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs ${
                        ready
                          ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                          : 'bg-earth-50 dark:bg-earth-700/50 text-earth-500 dark:text-earth-300'
                      }`}
                    >
                      {ready ? (
                        <CheckCircle className="w-3 h-3 flex-shrink-0" />
                      ) : (
                        <XCircle className="w-3 h-3 flex-shrink-0" />
                      )}
                      <span className="capitalize">{feature.replace(/_/g, ' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </AccordionSection>

        {/* Embedding Statistics */}
        <AccordionSection
          id="stats"
          title="Embedding Statistics"
          icon={<BarChart3 className="h-5 w-5 text-blue-500" />}
          expanded={expandedSections.includes('stats')}
          onToggle={() => toggleSection('stats')}
        >
          {stats ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard
                  label="Total Entries"
                  value={stats.total_embeddings.toLocaleString()}
                />
                <StatCard
                  label="Generated"
                  value={stats.embedded_count.toLocaleString()}
                  color="text-green-700 dark:text-green-300"
                  bg="bg-green-50 dark:bg-green-900/20"
                />
                <StatCard
                  label="Pending"
                  value={stats.pending_count.toLocaleString()}
                  color="text-amber-700 dark:text-amber-300"
                  bg="bg-amber-50 dark:bg-amber-900/20"
                />
                <StatCard
                  label="Failed"
                  value={stats.failed_count.toLocaleString()}
                  color="text-red-700 dark:text-red-300"
                  bg="bg-red-50 dark:bg-red-900/20"
                />
              </div>

              {/* Coverage bar */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-earth-600 dark:text-earth-300">Coverage</span>
                  <span className="text-xs text-earth-600 dark:text-earth-300 tabular-nums">
                    {stats.embedding_coverage_percent}%
                  </span>
                </div>
                <div className="w-full bg-earth-100 dark:bg-earth-700 rounded-full h-3 overflow-hidden">
                  <div
                    className="h-3 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-700"
                    style={{ width: `${stats.embedding_coverage_percent}%` }}
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-3">
                <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                  <p className="text-xs text-earth-600 dark:text-earth-300">Author Embeddings</p>
                  <p className="font-semibold text-earth-900 dark:text-earth-100 tabular-nums">
                    {stats.author_embeddings_count.toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                  <p className="text-xs text-earth-600 dark:text-earth-300">Embedding Model</p>
                  <p className="font-semibold text-earth-900 dark:text-earth-100 font-mono text-sm">
                    {stats.embedding_model}
                  </p>
                </div>
                <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                  <p className="text-xs text-earth-600 dark:text-earth-300">Last Generated</p>
                  <p className="font-semibold text-earth-900 dark:text-earth-100 text-sm">
                    {stats.last_embedding_generated_at
                      ? new Date(stats.last_embedding_generated_at).toLocaleString()
                      : 'Never'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-earth-600 dark:text-earth-300">No embedding statistics available yet.</p>
          )}
        </AccordionSection>

        {/* Batch Embedding Generation */}
        <AccordionSection
          id="generation"
          title="Batch Embedding Generation"
          icon={<Zap className="h-5 w-5 text-indigo-500" />}
          expanded={expandedSections.includes('generation')}
          onToggle={() => toggleSection('generation')}
        >
          <div className="space-y-5">
            <p className="text-sm text-earth-600 dark:text-earth-300">
              Generate vector embeddings for catalog items. Runs in the background using batched API calls.
              Estimated cost: <span className="font-mono">~$0.02 per 1M tokens</span> (text-embedding-3-small).
            </p>

            {/* Entity type selection */}
            <div>
              <h4 className="text-sm font-medium text-earth-700 dark:text-earth-200 mb-3">Select Entity Types</h4>
              <div className="grid gap-3">
                {ENTITY_TYPES.map((et) => (
                  <label
                    key={et.id}
                    className={`flex items-start gap-3 p-3 border rounded-xl cursor-pointer transition-colors ${
                      selectedEntityTypes.includes(et.id)
                        ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 dark:border-indigo-700'
                        : 'border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 hover:border-earth-300 dark:hover:border-earth-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedEntityTypes.includes(et.id)}
                      onChange={() => toggleEntityType(et.id)}
                      className="mt-0.5 w-4 h-4 text-indigo-600 focus:ring-indigo-500 rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-earth-900 dark:text-earth-100">
                          {et.label}
                        </span>
                        {et.recommended && (
                          <span className="px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-xs rounded">
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-earth-600 dark:text-earth-300 mt-0.5">{et.description}</p>
                      <p className="text-xs font-mono text-earth-500 dark:text-earth-300 mt-1">{et.id}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Generation options */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">
                  Batch Size
                </label>
                <input
                  type="number"
                  value={batchSize}
                  onChange={(e) => setBatchSize(parseInt(e.target.value) || 100)}
                  min={10}
                  max={500}
                  className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-xl bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <p className="text-xs text-earth-500 dark:text-earth-300 mt-1">Embeddings processed per API call (10–500)</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-2">
                  Options
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipExisting}
                    onChange={(e) => setSkipExisting(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 rounded"
                  />
                  <span className="text-sm text-earth-700 dark:text-earth-200">Skip already-embedded items</span>
                </label>
                <p className="text-xs text-earth-500 dark:text-earth-300 mt-1 ml-6">
                  Recommended — only generates embeddings for new items
                </p>
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={generateMutation.isPending || selectedEntityTypes.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors shadow-sm hover:shadow-md"
            >
              {generateMutation.isPending ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Starting...</>
              ) : (
                <><Play className="w-4 h-4" /> Start Embedding Generation</>
              )}
            </button>

            {generateMutation.isSuccess && (
              <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl text-sm text-green-700 dark:text-green-300 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                Generation started in background. Monitor progress below.
              </div>
            )}
          </div>
        </AccordionSection>

        {/* Embedding Progress per Entity Type */}
        <AccordionSection
          id="progress"
          title="Generation Progress"
          icon={<TrendingUp className="h-5 w-5 text-purple-500" />}
          expanded={expandedSections.includes('progress')}
          onToggle={() => toggleSection('progress')}
        >
          <div className="space-y-3">
            <p className="text-sm text-earth-600 dark:text-earth-300">
              Real-time progress for each embedding entity type. Auto-refreshes every 30 seconds (every 3 seconds when running).
            </p>
            {ENTITY_TYPES.map((et) => (
              <EntityProgressCard key={et.id} entityType={et} />
            ))}
          </div>
        </AccordionSection>

        {/* Discovery Maintenance */}
        <AccordionSection
          id="discovery"
          title="Discovery Maintenance"
          icon={<Gem className="h-5 w-5 text-amber-500" />}
          expanded={expandedSections.includes('discovery')}
          onToggle={() => toggleSection('discovery')}
        >
          <div className="space-y-6">
            {/* Hidden Gems Recalculation */}
            <div className="border border-earth-200 dark:border-earth-700 rounded-xl p-4">
              <div className="flex items-start gap-3 mb-3">
                <Gem className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-earth-900 dark:text-earth-100">
                    Recalculate Hidden Gem Scores
                  </h4>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-0.5">
                    Updates gem scores based on semantic similarity to popular books and current checkout counts.
                    Run weekly or after new items are cataloged.
                  </p>
                  <p className="text-xs font-mono text-earth-500 dark:text-earth-300 mt-1">
                    gem_score = avg_similarity / (1 + log(circulation + 1))
                  </p>
                </div>
              </div>

              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">
                    Source Collection (optional)
                  </label>
                  <select
                    value={gemSource}
                    onChange={(e) => setGemSource(e.target.value)}
                    className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-xl bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 text-sm"
                  >
                    <option value="">All Collections</option>
                    <option value="local">Library Catalog</option>
                    <option value="gutenberg">Gutenberg</option>
                  </select>
                </div>
                <button
                  onClick={() => gemMutation.mutate({ source_collection: gemSource || undefined, batch_size: 500 })}
                  disabled={gemMutation.isPending}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors"
                >
                  {gemMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  Recalculate
                </button>
              </div>
            </div>

            {/* Author Embedding Rebuild */}
            <div className="border border-earth-200 dark:border-earth-700 rounded-xl p-4">
              <div className="flex items-start gap-3 mb-3">
                <Users className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-earth-900 dark:text-earth-100">
                    Rebuild Author Embeddings
                  </h4>
                  <p className="text-xs text-earth-600 dark:text-earth-300 mt-0.5">
                    Rebuilds author vector embeddings from individual book embeddings using centroid aggregation.
                    Run after bulk embedding generation completes.
                  </p>
                </div>
              </div>

              <div className="flex items-end gap-3">
                <div>
                  <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">
                    Batch Size
                  </label>
                  <input
                    type="number"
                    value={authorBatchSize}
                    onChange={(e) => setAuthorBatchSize(parseInt(e.target.value) || 100)}
                    min={10}
                    max={500}
                    className="w-32 px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-xl bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 text-sm"
                  />
                </div>
                <button
                  onClick={() => authorMutation.mutate({ batch_size: authorBatchSize })}
                  disabled={authorMutation.isPending}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors"
                >
                  {authorMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  Rebuild Authors
                </button>
              </div>

              {authorMutation.isSuccess && (
                <p className="text-xs text-green-600 dark:text-green-400 mt-2 flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" />
                  Author rebuild started in background
                </p>
              )}
            </div>
          </div>
        </AccordionSection>

        {/* Footer: link to search UI */}
        <div className="pt-4 border-t border-earth-100 dark:border-earth-800 flex items-center justify-between text-xs text-earth-500 dark:text-earth-300">
          <span>Powered by pgvector HNSW index · text-embedding-3-small · 1536 dimensions</span>
          <Link to="/catalog/search" className="inline-flex items-center gap-1 hover:text-earth-600 dark:text-earth-300 dark:hover:text-earth-300">
            <ArrowRight className="w-3 h-3" />
            Test in Search UI
          </Link>
        </div>
      </div>
    </PageShell>
  )
}
