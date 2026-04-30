import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Zap,
  Settings,
  RefreshCw,
  Play,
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

import { useTranslation } from '@/i18n'
import { useConfigurationSection } from '@/hooks/useConfigurationSection'
import {
  getSemanticHealth,
  getEmbeddingStats,
} from '@/api/domains/catalog/semantic-search-api'
import {
  triggerEmbeddingGeneration,
  triggerGemRecalculation,
  triggerAuthorEmbeddingRebuild,
  getDocumentList,
  getDocumentStats,
  deleteDocument,
  uploadPdfDocument,
  uploadTextDocument,
} from '../semantic-search/semantic-search-api-helpers'
import {
  AccordionSection,
  EntityProgressCard,
  StatCard,
} from '../semantic-search/SemanticSearchPrimitives'
import { ENTITY_TYPES, DOCUMENT_TYPES } from '../semantic-search/semantic-search-admin-data'
import { clean } from '@/lib/utils'
import ConfirmDialog from '@/components/ConfirmDialog'
import {
  SettingsCard,
  SettingsGrid,
  TextField,
  NumberField,
} from '@/components/admin'
import { SectionShell } from './SectionShell'

// ---------------------------------------------------------------------------
// Embedding config types
// ---------------------------------------------------------------------------

interface EmbeddingConfig extends Record<string, unknown> {
  embedding_api_url: string
  embedding_model: string
  embedding_dimension: number
}

const DEFAULT_CONFIG: EmbeddingConfig = {
  embedding_api_url: 'https://api.openai.com/v1/embeddings',
  embedding_model: 'text-embedding-3-small',
  embedding_dimension: 1536,
}

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------

const TABS = [
  { id: 'manage', label: 'Manage Embeddings', icon: Zap },
  { id: 'config', label: 'Embedding Config', icon: Settings },
]

// ---------------------------------------------------------------------------
// ManageTab -- ported from AdminSemanticSearchPage
// ---------------------------------------------------------------------------

function ManageTab() {
  const { t } = useTranslation()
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
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    }
  }, [])

  // Queries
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

  // Mutations
  const uploadPdfMutation = useMutation({
    mutationFn: uploadPdfDocument,
    onSuccess: () => {
      toast.success(t('admin.adminSemanticSearch.pdfUploadedAndChunkedSuccessfully'))
      refetchDocs(); refetchDocStats()
      queryClient.invalidateQueries({ queryKey: ['embedding-stats'] })
      setDocTitle(''); setDocDescription(''); setDocPublishDate(''); setDocTags('')
    },
    onError: (err: Error) => toast.error(err.message || t('toast.adminSemanticSearch.failedToUploadPdf')),
  })

  const uploadTextMutation = useMutation({
    mutationFn: uploadTextDocument,
    onSuccess: () => {
      toast.success(t('admin.adminSemanticSearch.textContentIngestedAndChunked'))
      refetchDocs(); refetchDocStats()
      queryClient.invalidateQueries({ queryKey: ['embedding-stats'] })
      setDocTitle(''); setDocDescription(''); setDocPublishDate(''); setDocTags(''); setDocTextContent('')
    },
    onError: (err: Error) => toast.error(err.message || t('toast.adminSemanticSearch.failedToIngestText')),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => {
      toast.success(t('toast.adminSemanticSearch.documentDeleted'))
      refetchDocs(); refetchDocStats()
      queryClient.invalidateQueries({ queryKey: ['embedding-stats'] })
    },
    onError: (err: Error) => toast.error(err.message || t('toast.adminSemanticSearch.failedToDeleteDocument')),
  })

  const generateMutation = useMutation({
    mutationFn: triggerEmbeddingGeneration,
    onSuccess: (data) => {
      toast.success(data.message || t('toast.adminSemanticSearch.embeddingGenerationStarted'))
      queryClient.invalidateQueries({ queryKey: ['embedding-progress'] })
      queryClient.invalidateQueries({ queryKey: ['embedding-stats'] })
    },
    onError: (err: Error) => toast.error(err.message || t('toast.adminSemanticSearch.failedToStartEmbeddingGeneration')),
  })

  const gemMutation = useMutation({
    mutationFn: triggerGemRecalculation,
    onSuccess: (data) => toast.success(data.message || t('toast.adminSemanticSearch.hiddenGemRecalculationStarted')),
    onError: (err: Error) => toast.error(err.message || t('toast.adminSemanticSearch.failedToStartGemRecalculation')),
  })

  const authorMutation = useMutation({
    mutationFn: triggerAuthorEmbeddingRebuild,
    onSuccess: (data) => toast.success(data.message || t('toast.adminSemanticSearch.authorEmbeddingRebuildStarted')),
    onError: (err: Error) => toast.error(err.message || t('toast.adminSemanticSearch.failedToStartAuthorEmbedding')),
  })

  // Handlers
  const toggleSection = (section: string) => {
    setExpandedSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section],
    )
  }

  const toggleEntityType = (id: string) => {
    setSelectedEntityTypes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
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

  const handleDocUpload = () => {
    if (!docTitle.trim()) { toast.error(t('toast.acquisition.titleIsRequired')); return }
    const formData = new FormData()
    formData.append('title', docTitle)
    formData.append('document_type', docType)
    if (docDescription) formData.append('description', docDescription)
    if (docPublishDate) formData.append('publish_date', docPublishDate)
    if (docTags) formData.append('tags', docTags)
    formData.append('auto_embed', 'true')

    if (uploadMode === 'pdf') {
      const input = document.getElementById('doc-pdf-input') as HTMLInputElement
      if (!input?.files?.length) { toast.error(t('admin.adminSemanticSearch.selectAPdfFile')); return }
      formData.append('file', input.files[0]!)
      uploadPdfMutation.mutate(formData)
    } else {
      if (!docTextContent.trim()) { toast.error(t('admin.adminSemanticSearch.pasteSomeTextContent')); return }
      formData.append('text_content', docTextContent)
      uploadTextMutation.mutate(formData)
    }
  }

  const handleRefreshAll = async () => {
    await Promise.all([refetchHealth(), refetchStats()])
    queryClient.invalidateQueries({ queryKey: ['embedding-progress'] })
    toast.success(t('toast.adminSemanticSearch.refreshed'))
  }

  if (healthLoading || statsLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Quick actions bar */}
      <div className="flex items-center justify-end gap-2">
        <Link
          to="/catalog/search"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm bg-lsc-orange/10 dark:bg-lsc-orange/20 text-lsc-orange dark:text-lsc-orange-light rounded-xl hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/30 transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          Go to Search UI
        </Link>
        <button
          onClick={handleRefreshAll}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 rounded-xl hover:border-lsc-border transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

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
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{health.message}</p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Status</p>
                <p className="font-semibold text-sm text-lsc-dark dark:text-lsc-cream capitalize mt-0.5">{health.status}</p>
              </div>
              <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Embeddings Available</p>
                <p className="font-semibold text-sm text-lsc-dark dark:text-lsc-cream tabular-nums mt-0.5">{health.embeddings_available.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Minimum Required</p>
                <p className="font-semibold text-sm text-lsc-dark dark:text-lsc-cream tabular-nums mt-0.5">{health.minimum_embeddings_required}</p>
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide mb-2">Feature Readiness</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {Object.entries(health.features).map(([feature, ready]) => (
                  <div
                    key={feature}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs ${
                      ready
                        ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                        : 'bg-earth-50 dark:bg-earth-700/50 text-lsc-dark/70 dark:text-lsc-cream/70'
                    }`}
                  >
                    {ready ? <CheckCircle className="w-3 h-3 flex-shrink-0" /> : <XCircle className="w-3 h-3 flex-shrink-0" />}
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
              <StatCard label="Total Entries" value={stats.total_embeddings.toLocaleString()} />
              <StatCard label="Generated" value={stats.embedded_count.toLocaleString()} color="text-green-700 dark:text-green-300" bg="bg-green-50 dark:bg-green-900/20" />
              <StatCard label="Pending" value={stats.pending_count.toLocaleString()} color="text-amber-700 dark:text-amber-300" bg="bg-amber-50 dark:bg-amber-900/20" />
              <StatCard label="Failed" value={stats.failed_count.toLocaleString()} color="text-red-700 dark:text-red-300" bg="bg-red-50 dark:bg-red-900/20" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Coverage</span>
                <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 tabular-nums">{stats.embedding_coverage_percent}%</span>
              </div>
              <div className="w-full bg-earth-100 dark:bg-earth-700 rounded-full h-3 overflow-hidden">
                <div className="h-3 rounded-full bg-gradient-to-r from-lsc-orange to-purple-500 transition-all duration-700" style={{ width: `${stats.embedding_coverage_percent}%` }} />
              </div>
            </div>
            <div className="grid md:grid-cols-3 gap-3">
              <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Author Embeddings</p>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream tabular-nums">{stats.author_embeddings_count.toLocaleString()}</p>
              </div>
              <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Embedding Model</p>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream font-mono text-sm">{stats.embedding_model}</p>
              </div>
              <div className="p-3 bg-earth-50 dark:bg-earth-700/50 rounded-xl">
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Last Generated</p>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-sm">
                  {stats.last_embedding_generated_at ? new Date(stats.last_embedding_generated_at).toLocaleString() : 'Never'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('admin.adminSemanticSearch.noEmbeddingStatisticsAvailableYet')}</p>
        )}
      </AccordionSection>

      {/* Batch Embedding Generation */}
      <AccordionSection
        id="generation"
        title="Batch Embedding Generation"
        icon={<Zap className="h-5 w-5 text-lsc-orange" />}
        expanded={expandedSections.includes('generation')}
        onToggle={() => toggleSection('generation')}
      >
        <div className="space-y-5">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Generate vector embeddings for catalog items. Runs in the background using batched API calls.
            Estimated cost: <span className="font-mono">~$0.02 per 1M tokens</span> (text-embedding-3-small).
          </p>

          <div>
            <h4 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">Select Entity Types</h4>
            <div className="grid gap-3">
              {ENTITY_TYPES.map((et) => (
                <label
                  key={et.id}
                  className={`flex items-start gap-3 p-3 border rounded-xl cursor-pointer transition-colors ${
                    selectedEntityTypes.includes(et.id)
                      ? 'border-lsc-orange bg-lsc-orange/10 dark:bg-lsc-orange/20 dark:border-lsc-orange/30'
                      : 'border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 hover:border-lsc-border dark:hover:border-earth-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedEntityTypes.includes(et.id)}
                    onChange={() => toggleEntityType(et.id)}
                    className="mt-0.5 w-4 h-4 text-lsc-orange focus:ring-lsc-orange rounded"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{et.label}</span>
                      {et.recommended && (
                        <span className="px-1.5 py-0.5 bg-lsc-orange/10 dark:bg-lsc-orange/20 text-lsc-orange dark:text-lsc-orange-light text-xs rounded">Recommended</span>
                      )}
                    </div>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">{et.description}</p>
                    <p className="text-xs font-mono text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{et.id}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Batch Size</label>
              <input
                type="number"
                value={batchSize}
                onChange={(e) => setBatchSize(parseInt(e.target.value) || 100)}
                min={10}
                max={500}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm focus:ring-2 focus:ring-lsc-orange focus:border-lsc-orange"
              />
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">{t('admin.adminSemanticSearch.embeddingsProcessedPerApiCall')}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">Options</label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipExisting}
                  onChange={(e) => setSkipExisting(e.target.checked)}
                  className="w-4 h-4 text-lsc-orange focus:ring-lsc-orange rounded"
                />
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Skip already-embedded items</span>
              </label>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 ml-6">Recommended -- only generates embeddings for new items</p>
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={generateMutation.isPending || selectedEntityTypes.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors shadow-sm hover:shadow-md"
          >
            {generateMutation.isPending ? (
              <><Loader2 className="w-4 h-4 motion-safe:animate-spin" /> Starting...</>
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

      {/* Generation Progress */}
      <AccordionSection
        id="progress"
        title="Generation Progress"
        icon={<TrendingUp className="h-5 w-5 text-purple-500" />}
        expanded={expandedSections.includes('progress')}
        onToggle={() => toggleSection('progress')}
      >
        <div className="space-y-3">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Real-time progress for each embedding entity type. Auto-refreshes every 30 seconds (every 3 seconds when running).
          </p>
          {ENTITY_TYPES.map((et) => (
            <EntityProgressCard key={et.id} entityType={et} />
          ))}
        </div>
      </AccordionSection>

      {/* Document Library */}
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
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Upload newsletters, annual reports, and other library content for semantic search.
            PDFs are automatically text-extracted and chunked. Embeddings are generated in the background.
          </p>

          {docStats && docStats.total_documents > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard label="Documents" value={docStats.total_documents} />
              <StatCard label="Chunks" value={docStats.total_chunks} />
              {Object.entries(docStats.by_type).map(([type, count]) => (
                <StatCard key={type} label={type.replace(/_/g, ' ')} value={count} />
              ))}
            </div>
          )}

          <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-4 space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <Upload className="w-5 h-5 text-teal-500 flex-shrink-0" />
              <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Upload Document</h4>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setUploadMode('pdf')}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                  uploadMode === 'pdf'
                    ? 'bg-teal-600 text-white'
                    : 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-200 dark:hover:bg-earth-600'
                }`}
              >
                PDF Upload
              </button>
              <button
                onClick={() => setUploadMode('text')}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                  uploadMode === 'text'
                    ? 'bg-teal-600 text-white'
                    : 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-200 dark:hover:bg-earth-600'
                }`}
              >
                Paste Text
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Title *</label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder={t('placeholder.adminSemanticSearch.fall2024Newsletter')}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Document Type</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm"
                >
                  {DOCUMENT_TYPES.map((dt) => (
                    <option key={dt.value} value={dt.value}>{dt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Publish Date</label>
                <input
                  type="date"
                  value={docPublishDate}
                  onChange={(e) => setDocPublishDate(e.target.value)}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={docTags}
                  onChange={(e) => setDocTags(e.target.value)}
                  placeholder={t('placeholder.adminSemanticSearch.summerReadingStaffPicks')}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Description (optional)</label>
              <input
                type="text"
                value={docDescription}
                onChange={(e) => setDocDescription(e.target.value)}
                placeholder={t('admin.adminSemanticSearch.quarterlyNewsletterWithStaffPicks')}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm"
              />
            </div>

            {uploadMode === 'pdf' ? (
              <div>
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">PDF File</label>
                <input
                  id="doc-pdf-input"
                  type="file"
                  accept=".pdf"
                  className="w-full text-sm text-lsc-dark/70 dark:text-lsc-cream/70 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-medium file:bg-teal-50 dark:file:bg-teal-900/30 file:text-teal-700 dark:file:text-teal-300 hover:file:bg-teal-100"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Text Content</label>
                <textarea
                  value={docTextContent}
                  onChange={(e) => setDocTextContent(e.target.value)}
                  rows={6}
                  placeholder={t('admin.adminSemanticSearch.pasteTheNewsletterOrReport')}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm font-mono"
                />
              </div>
            )}

            <button
              onClick={handleDocUpload}
              disabled={uploadPdfMutation.isPending || uploadTextMutation.isPending}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors shadow-sm hover:shadow-md"
            >
              {(uploadPdfMutation.isPending || uploadTextMutation.isPending) ? (
                <><Loader2 className="w-4 h-4 motion-safe:animate-spin" /> Processing...</>
              ) : (
                <><Upload className="w-4 h-4" /> Upload &amp; Index</>
              )}
            </button>
          </div>

          {docList && docList.documents.length > 0 && (
            <div className="border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-earth-50 dark:bg-earth-700/50 border-b border-lsc-border dark:border-earth-700">
                <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Uploaded Documents ({docList.total})</h4>
              </div>
              <div className="divide-y divide-earth-200 dark:divide-earth-700">
                {docList.documents.map((doc) => (
                  <div key={doc.id} className="px-4 py-3 flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-teal-500 flex-shrink-0" />
                        <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate" title={doc.title}>{doc.title}</span>
                        <span className="px-1.5 py-0.5 bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 text-xs rounded">
                          {doc.document_type.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5 flex items-center gap-3">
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
          <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-4">
            <div className="flex items-start gap-3 mb-3">
              <Gem className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Recalculate Hidden Gem Scores</h4>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
                  Updates gem scores based on semantic similarity to popular books and current checkout counts. Run weekly or after new items are cataloged.
                </p>
                <p className="text-xs font-mono text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  gem_score = avg_similarity / (1 + log(circulation + 1))
                </p>
              </div>
            </div>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Source Collection (optional)</label>
                <select
                  value={gemSource}
                  onChange={(e) => setGemSource(e.target.value)}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm"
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
                {gemMutation.isPending ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Play className="w-4 h-4" />}
                Recalculate
              </button>
            </div>
          </div>

          <div className="border border-lsc-border dark:border-earth-700 rounded-xl p-4">
            <div className="flex items-start gap-3 mb-3">
              <Users className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Rebuild Author Embeddings</h4>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
                  Rebuilds author vector embeddings from individual book embeddings using centroid aggregation. Run after bulk embedding generation completes.
                </p>
              </div>
            </div>
            <div className="flex items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Batch Size</label>
                <input
                  type="number"
                  value={authorBatchSize}
                  onChange={(e) => setAuthorBatchSize(parseInt(e.target.value) || 100)}
                  min={10}
                  max={500}
                  className="w-32 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm"
                />
              </div>
              <button
                onClick={() => authorMutation.mutate({ batch_size: authorBatchSize })}
                disabled={authorMutation.isPending}
                className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors"
              >
                {authorMutation.isPending ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Play className="w-4 h-4" />}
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

      {/* Footer */}
      <div className="pt-4 border-t border-earth-100 dark:border-earth-800 flex items-center justify-between text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
        <span>{t('admin.adminSemanticSearch.poweredByPgvectorHnswIndex')}</span>
        <Link to="/catalog/search" className="inline-flex items-center gap-1 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-300">
          <ArrowRight className="w-3 h-3" />
          Test in Search UI
        </Link>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete document?"
        message={<>Delete <strong>{confirmTitle}</strong> and its embeddings?</>}
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={() => { pendingAction?.(); setConfirmOpen(false); setPendingAction(null) }}
        onCancel={() => { setConfirmOpen(false); setPendingAction(null) }}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// ConfigTab -- embedding API config from AdminSearchEngineSettingsPage
// ---------------------------------------------------------------------------

function ConfigTab() {
  const { t } = useTranslation()
  const { value: config, setField, loading, saving, save, dirty } =
    useConfigurationSection<EmbeddingConfig>('search_engine', DEFAULT_CONFIG, {
      successMessage: 'Embedding configuration updated',
      errorMessage: 'Failed to update embedding configuration',
      defaultReason: 'Admin update via AI settings UI',
    })

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <SettingsCard title="Embedding Configuration" icon={Zap}>
        <TextField
          label="Embedding API URL"
          value={config.embedding_api_url}
          onChange={(v) => setField('embedding_api_url', v)}
          help={t('admin.adminSearchEngineSettings.openaiCompatibleEndpointWorksWith')}
        />
        <SettingsGrid cols={2}>
          <TextField
            label="Embedding Model"
            value={config.embedding_model}
            onChange={(v) => setField('embedding_model', v)}
          />
          <NumberField
            label="Embedding Dimension"
            min={64}
            max={4096}
            value={config.embedding_dimension}
            onChange={(v) => setField('embedding_dimension', v)}
            help={t('admin.adminSearchEngineSettings.mustMatchTheModelS')}
          />
        </SettingsGrid>
      </SettingsCard>

      <div className="flex justify-end">
        <button
          onClick={() => save()}
          disabled={saving || !dirty}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors shadow-sm"
        >
          {saving ? (
            <><Loader2 className="w-4 h-4 motion-safe:animate-spin" /> Saving...</>
          ) : (
            'Save Configuration'
          )}
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// SearchEmbeddingsSection -- main export
// ---------------------------------------------------------------------------

export function SearchEmbeddingsSection({ onBack }: { onBack: () => void }) {
  return (
    <SectionShell
      title="Search & Embeddings"
      description="Powers 'search by meaning' in the catalog. Embedding generation currently uses a cloud API (OpenAI). Search queries stay on your server."
      tabs={TABS}
      onBack={onBack}
    >
      {(activeTab) => (
        <>
          {activeTab === 'manage' && <ManageTab />}
          {activeTab === 'config' && <ConfigTab />}
        </>
      )}
    </SectionShell>
  )
}
