import { useEffect, useState, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Brain,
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
  Users,
  Gem,
  ArrowRight,
  TrendingUp,
  Activity,
  FileText,
  Upload,
  Trash2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { PageShell } from '../components/shells'
import {
  getSemanticHealth,
  getEmbeddingStats,
} from '../api/domains/catalog/semantic-search-api'
import { fetchApi } from '@/lib/api-client'
import { useTranslation} from '@/i18n'
import ConfirmDialog from '@/components/ConfirmDialog'
import { clean } from '@/lib/utils'
import { StaffLayout } from '../components/staff/StaffLayout'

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
  {
    id: 'library_document',
    label: 'Library Documents',
    description: 'Newsletters, reports, and other uploaded document chunks',
    recommended: true,
  },
]

const DOCUMENT_TYPES = [
  { value: 'newsletter', label: 'Newsletter' },
  { value: 'annual_report', label: 'Annual Report' },
  { value: 'board_report', label: 'Board Report' },
  { value: 'flyer', label: 'Flyer' },
  { value: 'program_guide', label: 'Program Guide' },
  { value: 'policy_document', label: 'Policy Document' },
  { value: 'press_release', label: 'Press Release' },
  { value: 'other', label: 'Other' },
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

// ==================== Library Document API helpers ====================

interface LibraryDocumentSummary {
  id: number
  title: string
  document_type: string
  description: string | null
  publish_date: string | null
  tags: string[]
  filename: string | null
  file_size_bytes: number | null
  page_count: number | null
  chunk_count: number
  created_at: string
}

interface DocumentListResponse {
  documents: LibraryDocumentSummary[]
  total: number
  limit: number
  offset: number
}

interface DocumentStatsResponse {
  total_documents: number
  total_chunks: number
  by_type: Record<string, number>
}

async function getDocumentList(documentType?: string): Promise<DocumentListResponse> {
  const params = new URLSearchParams({ limit: '100' })
  if (documentType) params.set('document_type', documentType)
  return fetchApi<DocumentListResponse>(`/library-documents?${params.toString()}`)
}

async function getDocumentStats(): Promise<DocumentStatsResponse> {
  return fetchApi<DocumentStatsResponse>('/library-documents/stats')
}

async function deleteDocument(id: number): Promise<{ message: string }> {
  return fetchApi<{ message: string }>(`/library-documents/${id}`, { method: 'DELETE' })
}

async function uploadPdfDocument(formData: FormData): Promise<LibraryDocumentSummary> {
  return fetchApi<LibraryDocumentSummary>('/library-documents/upload/pdf', {
    method: 'POST',
    body: formData,
    timeoutMs: 120000,
  })
}

async function uploadTextDocument(formData: FormData): Promise<LibraryDocumentSummary> {
  return fetchApi<LibraryDocumentSummary>('/library-documents/upload/text', {
    method: 'POST',
    body: formData,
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
      {subValue && <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{subValue}</p>}
    </div>
  )
}

// ==================== Accordion Section ====================

function AccordionSection({
  id: _id,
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
        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light text-xs rounded-full">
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
        <div className="flex-shrink-0 ml-3">{isLoading ? <Loader2 className="w-4 h-4 animate-spin text-earth-600 dark:text-earth-300" /> : statusBadge()}</div>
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
            <p className="text-xs text-earth-600 dark:text-earth-300">
              Completed: {new Date(progress.progress.completed_at).toLocaleString()}
            </p>
          )}
        </div>
      )}

      {!progress?.progress && !isLoading && (
        <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
          No embedding data yet. Run generation to get started.
        </p>
      )}
    </div>
  )
}

// ==================== Main Admin Page ====================

export default function AdminSemanticSearchPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [expandedSections, setExpandedSections] = useState<string[]>(['health', 'stats', 'generation'])
  const [selectedEntityTypes, setSelectedEntityTypes] = useState<string[]>(['catalog_item_combined', 'gutenberg_combined'])
  const [batchSize, setBatchSize] = useState(100)
  const [skipExisting, setSkipExisting] = useState(true)
  const [gemSource, setGemSource] = useState('')
  const [authorBatchSize, setAuthorBatchSize] = useState(100)

  // Document library state
  const [docTitle, setDocTitle] = useState('')
  const [docType, setDocType] = useState('newsletter')
  const [docDescription, setDocDescription] = useState('')
  const [docPublishDate, setDocPublishDate] = useState('')
  const [docTags, setDocTags] = useState('')
  const [docTextContent, setDocTextContent] = useState('')
  const [uploadMode, setUploadMode] = useState<'pdf' | 'text'>('pdf')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTitle, setConfirmTitle] = useState('')
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)

  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!user || !['admin', 'super_admin'].includes(user.role)) {
      navigate('/')
    }
  }, [user, navigate])

  useEffect(() => {
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // Document library queries
  const { data: docList, refetch: refetchDocs } = useQuery({
    queryKey: ['library-documents'],
    queryFn: () => getDocumentList(),
    staleTime: 1000 * 30,
  })

  const { data: docStats, refetch: refetchDocStats } = useQuery({
    queryKey: ['library-document-stats'],
    queryFn: getDocumentStats,
    staleTime: 1000 * 30,
  })

  const uploadPdfMutation = useMutation({
    mutationFn: uploadPdfDocument,
    onSuccess: () => {
      toast.success(t('admin.adminSemanticSearch.pdfUploadedAndChunkedSuccessfully'))
      refetchDocs()
      refetchDocStats()
      queryClient.invalidateQueries({ queryKey: ['embedding-stats'] })
      setDocTitle('')
      setDocDescription('')
      setDocPublishDate('')
      setDocTags('')
    },
    onError: (err: Error) => toast.error(err.message || t('toast.adminSemanticSearch.failedToUploadPdf')),
  })

  const uploadTextMutation = useMutation({
    mutationFn: uploadTextDocument,
    onSuccess: () => {
      toast.success(t('admin.adminSemanticSearch.textContentIngestedAndChunked'))
      refetchDocs()
      refetchDocStats()
      queryClient.invalidateQueries({ queryKey: ['embedding-stats'] })
      setDocTitle('')
      setDocDescription('')
      setDocPublishDate('')
      setDocTags('')
      setDocTextContent('')
    },
    onError: (err: Error) => toast.error(err.message || t('toast.adminSemanticSearch.failedToIngestText')),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => {
      toast.success(t('toast.adminSemanticSearch.documentDeleted'))
      refetchDocs()
      refetchDocStats()
      queryClient.invalidateQueries({ queryKey: ['embedding-stats'] })
    },
    onError: (err: Error) => toast.error(err.message || t('toast.adminSemanticSearch.failedToDeleteDocument')),
  })

  const handleDocUpload = () => {
    if (!docTitle.trim()) {
      toast.error(t('toast.acquisition.titleIsRequired'))
      return
    }

    const formData = new FormData()
    formData.append('title', docTitle)
    formData.append('document_type', docType)
    if (docDescription) formData.append('description', docDescription)
    if (docPublishDate) formData.append('publish_date', docPublishDate)
    if (docTags) formData.append('tags', docTags)
    formData.append('auto_embed', 'true')

    if (uploadMode === 'pdf') {
      const input = document.getElementById('doc-pdf-input') as HTMLInputElement
      if (!input?.files?.length) {
        toast.error(t('admin.adminSemanticSearch.selectAPdfFile'))
        return
      }
      formData.append('file', input.files[0]!)
      uploadPdfMutation.mutate(formData)
    } else {
      if (!docTextContent.trim()) {
        toast.error(t('admin.adminSemanticSearch.pasteSomeTextContent'))
        return
      }
      formData.append('text_content', docTextContent)
      uploadTextMutation.mutate(formData)
    }
  }

  const generateMutation = useMutation({
    mutationFn: triggerEmbeddingGeneration,
    onSuccess: (data) => {
      toast.success(data.message || t('toast.adminSemanticSearch.embeddingGenerationStarted'))
      // Poll progress for a while
      queryClient.invalidateQueries({ queryKey: ['embedding-progress'] })
      queryClient.invalidateQueries({ queryKey: ['embedding-stats'] })
    },
    onError: (err: Error) => {
      toast.error(err.message || t('toast.adminSemanticSearch.failedToStartEmbeddingGeneration'))
    },
  })

  const gemMutation = useMutation({
    mutationFn: triggerGemRecalculation,
    onSuccess: (data) => {
      toast.success(data.message || t('toast.adminSemanticSearch.hiddenGemRecalculationStarted'))
    },
    onError: (err: Error) => {
      toast.error(err.message || t('toast.adminSemanticSearch.failedToStartGemRecalculation'))
    },
  })

  const authorMutation = useMutation({
    mutationFn: triggerAuthorEmbeddingRebuild,
    onSuccess: (data) => {
      toast.success(data.message || t('toast.adminSemanticSearch.authorEmbeddingRebuildStarted'))
    },
    onError: (err: Error) => {
      toast.error(err.message || t('toast.adminSemanticSearch.failedToStartAuthorEmbedding'))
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
      toast.error(t('admin.adminSemanticSearch.selectAtLeastOneEntity'))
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
    toast.success(t('toast.adminSemanticSearch.refreshed'))
  }

  const loading = healthLoading || statsLoading

  return (

    <StaffLayout title="Semantic Search">    <PageShell
      title="Semantic Search Admin"
      subtitle={t('admin.adminSemanticSearch.manageEmbeddingGenerationMonitorSystem')}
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
                          : 'bg-earth-50 dark:bg-earth-700/50 text-earth-600 dark:text-earth-300'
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
          icon={<BarChart3 className="h-5 w-5 text-earth-600" />}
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
            <p className="text-sm text-earth-600 dark:text-earth-300">{t('admin.adminSemanticSearch.noEmbeddingStatisticsAvailableYet')}</p>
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
                      <p className="text-xs font-mono text-earth-600 dark:text-earth-300 mt-1">{et.id}</p>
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
                <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">{t('admin.adminSemanticSearch.embeddingsProcessedPerApiCall')}</p>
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
                <p className="text-xs text-earth-600 dark:text-earth-300 mt-1 ml-6">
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

        {/* Document Library — Newsletters & Reports */}
        <AccordionSection
          id="documents"
          title="Document Library"
          icon={<FileText className="h-5 w-5 text-teal-500" />}
          badge={
            docStats ? (
              <span className="px-2 py-0.5 bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 text-xs rounded-full">
                {docStats.total_documents} documents &middot; {docStats.total_chunks} chunks
              </span>
            ) : undefined
          }
          expanded={expandedSections.includes('documents')}
          onToggle={() => toggleSection('documents')}
        >
          <div className="space-y-6">
            <p className="text-sm text-earth-600 dark:text-earth-300">
              Upload newsletters, annual reports, and other library content for semantic search.
              PDFs are automatically text-extracted and chunked. Embeddings are generated in the background.
            </p>

            {/* Document stats */}
            {docStats && docStats.total_documents > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard label="Documents" value={docStats.total_documents} />
                <StatCard label="Chunks" value={docStats.total_chunks} />
                {Object.entries(docStats.by_type).map(([type, count]) => (
                  <StatCard key={type} label={type.replace(/_/g, ' ')} value={count} />
                ))}
              </div>
            )}

            {/* Upload form */}
            <div className="border border-earth-200 dark:border-earth-700 rounded-xl p-4 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <Upload className="w-5 h-5 text-teal-500 flex-shrink-0" />
                <h4 className="text-sm font-semibold text-earth-900 dark:text-earth-100">
                  Upload Document
                </h4>
              </div>

              {/* Upload mode toggle */}
              <div className="flex gap-2">
                <button
                  onClick={() => setUploadMode('pdf')}
                  className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                    uploadMode === 'pdf'
                      ? 'bg-teal-600 text-white'
                      : 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 hover:bg-earth-200 dark:hover:bg-earth-600'
                  }`}
                >
                  PDF Upload
                </button>
                <button
                  onClick={() => setUploadMode('text')}
                  className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                    uploadMode === 'text'
                      ? 'bg-teal-600 text-white'
                      : 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 hover:bg-earth-200 dark:hover:bg-earth-600'
                  }`}
                >
                  Paste Text
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Title *</label>
                  <input
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder={t('placeholder.adminSemanticSearch.fall2024Newsletter')}
                    className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-xl bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Document Type</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-xl bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 text-sm"
                  >
                    {DOCUMENT_TYPES.map((dt) => (
                      <option key={dt.value} value={dt.value}>{dt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Publish Date</label>
                  <input
                    type="date"
                    value={docPublishDate}
                    onChange={(e) => setDocPublishDate(e.target.value)}
                    className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-xl bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={docTags}
                    onChange={(e) => setDocTags(e.target.value)}
                    placeholder={t('placeholder.adminSemanticSearch.summerReadingStaffPicks')}
                    className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-xl bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Description (optional)</label>
                <input
                  type="text"
                  value={docDescription}
                  onChange={(e) => setDocDescription(e.target.value)}
                  placeholder={t('admin.adminSemanticSearch.quarterlyNewsletterWithStaffPicks')}
                  className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-xl bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 text-sm"
                />
              </div>

              {uploadMode === 'pdf' ? (
                <div>
                  <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">PDF File</label>
                  <input
                    id="doc-pdf-input"
                    type="file"
                    accept=".pdf"
                    className="w-full text-sm text-earth-600 dark:text-earth-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-teal-50 dark:file:bg-teal-900/30 file:text-teal-700 dark:file:text-teal-300 hover:file:bg-teal-100"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-earth-600 dark:text-earth-300 mb-1">Text Content</label>
                  <textarea
                    value={docTextContent}
                    onChange={(e) => setDocTextContent(e.target.value)}
                    rows={6}
                    placeholder={t('admin.adminSemanticSearch.pasteTheNewsletterOrReport')}
                    className="w-full px-3 py-2 border border-earth-200 dark:border-earth-700 rounded-xl bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 text-sm font-mono"
                  />
                </div>
              )}

              <button
                onClick={handleDocUpload}
                disabled={uploadPdfMutation.isPending || uploadTextMutation.isPending}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors shadow-sm hover:shadow-md"
              >
                {(uploadPdfMutation.isPending || uploadTextMutation.isPending) ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
                ) : (
                  <><Upload className="w-4 h-4" /> Upload &amp; Index</>
                )}
              </button>
            </div>

            {/* Document list */}
            {docList && docList.documents.length > 0 && (
              <div className="border border-earth-200 dark:border-earth-700 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-earth-50 dark:bg-earth-700/50 border-b border-earth-200 dark:border-earth-700">
                  <h4 className="text-sm font-semibold text-earth-900 dark:text-earth-100">
                    Uploaded Documents ({docList.total})
                  </h4>
                </div>
                <div className="divide-y divide-earth-200 dark:divide-earth-700">
                  {docList.documents.map((doc) => (
                    <div key={doc.id} className="px-4 py-3 flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-teal-500 flex-shrink-0" />
                          <span className="text-sm font-medium text-earth-900 dark:text-earth-100 truncate" title={doc.title}>
                            {doc.title}
                          </span>
                          <span className="px-1.5 py-0.5 bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 text-xs rounded">
                            {doc.document_type.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div className="text-xs text-earth-600 dark:text-earth-300 mt-0.5 flex items-center gap-3">
                          <span>{doc.chunk_count} chunks</span>
                          {doc.page_count && <span>{doc.page_count} pages</span>}
                          {doc.publish_date && <span>{new Date(doc.publish_date).toLocaleDateString()}</span>}
                          <span>Uploaded {new Date(doc.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => { setConfirmTitle(doc.title); setPendingAction(() => () => deleteMutation.mutate(doc.id)); setConfirmOpen(true) }}
                        disabled={deleteMutation.isPending}
                        className="ml-3 p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        title="Delete document"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
                  <p className="text-xs font-mono text-earth-600 dark:text-earth-300 mt-1">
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
                  onClick={() => gemMutation.mutate(clean({ source_collection: gemSource || undefined, batch_size: 500 }))}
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
        <div className="pt-4 border-t border-earth-100 dark:border-earth-800 flex items-center justify-between text-xs text-earth-600 dark:text-earth-300">
          <span>{t('admin.adminSemanticSearch.poweredByPgvectorHnswIndex')}</span>
          <Link to="/catalog/search" className="inline-flex items-center gap-1 hover:text-earth-600 dark:text-earth-300 dark:hover:text-earth-300">
            <ArrowRight className="w-3 h-3" />
            Test in Search UI
          </Link>
        </div>
      </div>
    </PageShell>
    <ConfirmDialog isOpen={confirmOpen} title={'Delete document?'} message={<>Delete <strong>{confirmTitle}</strong> and its embeddings?</>} confirmText="Delete" confirmVariant="danger" onConfirm={() => { pendingAction?.(); setConfirmOpen(false); setPendingAction(null) }} onCancel={() => { setConfirmOpen(false); setPendingAction(null) }} />
  </StaffLayout>
  )
}
