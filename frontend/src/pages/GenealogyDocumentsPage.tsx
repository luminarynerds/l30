import { useState, useEffect, useCallback } from 'react'
import {
  FileText, Upload, Search, Loader, Plus, X, Check,
  Eye, Link2, AlertTriangle, Clock, RefreshCw, ChevronDown,
  FileImage, Scroll, Users, BookOpen
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  documentsApi,
  personsApi,
  recordLinkingApi,
  type GenealogyDocument,
  type PersonSummary,
  type RecordLink,
} from '@/api/genealogy-research-api'
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'

interface GenealogyDocumentsPageProps {
  projectId: number
}

const DOCUMENT_TYPES = [
  'birth_certificate', 'death_certificate', 'marriage_certificate', 'divorce_record',
  'census_record', 'immigration_record', 'emigration_record', 'naturalization_record',
  'military_record', 'draft_registration', 'pension_record', 'land_record',
  'probate_record', 'will', 'photograph', 'letter', 'diary',
  'newspaper_clipping', 'obituary', 'church_record', 'school_record',
  'medical_record', 'passport', 'other'
]

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-300',
  processing: 'bg-earth-100 text-lsc-orange dark:bg-earth-800/30 dark:text-lsc-orange-light',
  ocr_complete: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  verified: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  needs_review: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  error: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
}

const DOC_TYPE_ICONS: Record<string, React.ReactNode> = {
  photograph: <FileImage className="w-5 h-5 text-purple-500" />,
  letter: <Scroll className="w-5 h-5 text-amber-500" />,
  diary: <BookOpen className="w-5 h-5 text-green-500" />,
}

function getDocIcon(docType: string) {
  return DOC_TYPE_ICONS[docType] || <FileText className="w-5 h-5 text-earth-600" />
}

export default function GenealogyDocumentsPage({ projectId }: GenealogyDocumentsPageProps) {
  const { t } = useTranslation()
  const [documents, setDocuments] = useState<GenealogyDocument[]>([])
  const [persons, setPersons] = useState<PersonSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<GenealogyDocument | null>(null)
  const [showDocDetail, setShowDocDetail] = useState(false)
  const [ocrLoading, setOcrLoading] = useState<number | null>(null)
  const [pendingLinks, setPendingLinks] = useState<RecordLink[]>([])
  const [linksLoading, setLinksLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'documents' | 'ocr' | 'linking'>('documents')

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true)
      const [docsData, personsData] = await Promise.all([
        documentsApi.list(projectId, {
          ...(typeFilter ? { document_type: typeFilter } : {}),
          ...(search ? { search } : {}),
        }),
        personsApi.list(projectId),
      ])
      setDocuments(docsData as GenealogyDocument[])
      setPersons(personsData as PersonSummary[])
    } catch {
      toast.error(t('genealogyDocuments.failedToLoadDocuments'))
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, typeFilter, search])

  const loadPendingLinks = useCallback(async () => {
    try {
      setLinksLoading(true)
      const links = await recordLinkingApi.list(projectId, 'suggested')
      setPendingLinks(links as RecordLink[])
    } catch {
      toast.error(t('genealogyDocuments.failedToLoadRecordLinks'))
    } finally {
      setLinksLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  useEffect(() => {
    loadDocuments()
  }, [loadDocuments])

  useEffect(() => {
    if (activeTab === 'linking') {
      loadPendingLinks()
    }
  }, [activeTab, loadPendingLinks])

  async function handleTriggerOCR(docId: number) {
    try {
      setOcrLoading(docId)
      await documentsApi.triggerOCR(projectId, docId)
      toast.success(t('toast.genealogyDocuments.ocrProcessingStarted'))
      loadDocuments()
    } catch {
      toast.error(t('genealogyDocuments.failedToStartOcr'))
    } finally {
      setOcrLoading(null)
    }
  }

  async function handleReviewLink(linkId: number, status: 'confirmed' | 'rejected') {
    try {
      await recordLinkingApi.review(projectId, linkId, { status })
      toast.success(status === 'confirmed' ? 'Link confirmed' : 'Link rejected')
      loadPendingLinks()
    } catch {
      toast.error(t('genealogyDocuments.failedToReviewLink'))
    }
  }

  async function handleAnalyzeLinks() {
    try {
      setLinksLoading(true)
      const newLinks = await recordLinkingApi.analyze(projectId)
      const linkArr = newLinks as RecordLink[]
      toast.success(t('toast.genealogyDocuments.foundLengthPotentialMatches', { length: linkArr.length }))
      loadPendingLinks()
    } catch {
      toast.error(t('toast.genealogyDocuments.analysisFailed'))
    } finally {
      setLinksLoading(false)
    }
  }

  const docsWithOCR = documents.filter(d => d.ocr_text || d.status === 'ocr_complete')
  const processingDocs = documents.filter(d => d.status === 'processing')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-500" />
            Document Management
          </h2>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            {documents.length} documents &bull; {docsWithOCR.length} with OCR &bull; {pendingLinks.length} pending links
          </p>
        </div>
        <button
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-2 px-3 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 text-sm"
        >
          <Upload className="w-4 h-4" />
          Add Document
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-lsc-border dark:border-earth-700">
        <nav className="flex gap-1 -mb-px">
          {([
            { id: 'documents', label: 'All Documents', count: documents.length },
            { id: 'ocr', label: 'OCR Processing', count: processingDocs.length },
            { id: 'linking', label: 'Record Linking', count: pendingLinks.length },
          ] as { id: typeof activeTab; label: string; count: number }[]).map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                  : 'border-transparent text-earth-600 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-300'
              }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab: All Documents */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          {/* Search and Filter */}
          <div className="flex gap-3 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && loadDocuments()}
                  placeholder={t('genealogyDocuments.searchByTitleDescriptionOr')}
                  aria-label={t('genealogyDocuments.searchByTitleDescriptionOr2')}
                  className="w-full pl-9 pr-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm text-lsc-dark dark:text-lsc-cream"
                />
              </div>
            </div>
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm text-lsc-dark dark:text-lsc-cream"
            >
              <option value="">All Types</option>
              {DOCUMENT_TYPES.map(t => (
                <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
              ))}
            </select>
            <button
              onClick={loadDocuments}
              className="p-2 border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader className="w-6 h-6 motion-safe:animate-spin text-amber-500" />
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-16 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
              <FileText className="w-14 h-14 mx-auto text-earth-300 mb-4" />
              <h3 className="font-serif font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">No Documents Yet</h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-5 max-w-sm mx-auto">
                Upload birth certificates, census records, photographs, letters, and other genealogy documents to build your research archive.
              </p>
              <button
                onClick={() => setShowUploadModal(true)}
                className="px-5 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700"
              >
                Add Your First Document
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {documents.map(doc => (
                <DocumentCard
                  key={doc.id}
                  doc={doc}
                  onView={() => { setSelectedDoc(doc); setShowDocDetail(true) }}
                  onOCR={() => handleTriggerOCR(doc.id)}
                  ocrLoading={ocrLoading === doc.id}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: OCR Processing */}
      {activeTab === 'ocr' && (
        <OCRProcessingTab
          documents={documents}
          loading={loading}
          ocrLoading={ocrLoading}
          onTriggerOCR={handleTriggerOCR}
          onViewDoc={doc => { setSelectedDoc(doc); setShowDocDetail(true) }}
        />
      )}

      {/* Tab: Record Linking */}
      {activeTab === 'linking' && (
        <RecordLinkingTab
          projectId={projectId}
          links={pendingLinks}
          persons={persons}
          documents={documents}
          loading={linksLoading}
          onAnalyze={handleAnalyzeLinks}
          onReview={handleReviewLink}
          onRefresh={loadPendingLinks}
        />
      )}

      {/* Modals */}
      {showUploadModal && (
        <UploadDocumentModal
          projectId={projectId}
          onClose={() => setShowUploadModal(false)}
          onCreated={() => { setShowUploadModal(false); loadDocuments() }}
        />
      )}
      {showDocDetail && selectedDoc && (
        <DocumentDetailModal
          doc={selectedDoc}
          persons={persons}
          projectId={projectId}
          onClose={() => { setShowDocDetail(false); setSelectedDoc(null) }}
          onOCR={() => handleTriggerOCR(selectedDoc.id)}
          ocrLoading={ocrLoading === selectedDoc.id}
          onLinked={() => loadDocuments()}
        />
      )}
    </div>
  )
}

// ============================================================================
// Document Card
// ============================================================================

function DocumentCard({ doc, onView, onOCR, ocrLoading }: {
  doc: GenealogyDocument
  onView: () => void
  onOCR: () => void
  ocrLoading: boolean
}) {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3 mb-3">
        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-earth-100 dark:bg-earth-700 flex items-center justify-center">
          {getDocIcon(doc.document_type)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm text-lsc-dark dark:text-lsc-cream leading-snug line-clamp-2" title={doc.title}>{doc.title}</p>
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5 capitalize">{doc.document_type.replace(/_/g, ' ')}</p>
        </div>
      </div>

      {doc.document_date && (
        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-2 flex items-center gap-1">
          <Clock className="w-3 h-3" /> {doc.document_date}
        </p>
      )}

      {doc.source_repository && (
        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-2 truncate" title={doc.source_repository}>{doc.source_repository}</p>
      )}

      <div className="flex items-center justify-between">
        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[doc.status] || STATUS_COLORS.pending}`}>
          {doc.status.replace(/_/g, ' ')}
        </span>
        <div className="flex gap-1">
          {doc.status === 'pending' && (
            <button
              onClick={onOCR}
              disabled={ocrLoading}
              className="p-1.5 text-earth-600 hover:bg-earth-50 dark:bg-earth-800/20 dark:hover:bg-earth-800/20 rounded text-xs flex items-center gap-1 disabled:opacity-50"
              title="Run OCR"
            >
              {ocrLoading ? <Loader className="w-3.5 h-3.5 motion-safe:animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            onClick={onView}
            className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700 rounded"
            title="View details"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {doc.ocr_confidence !== null && doc.ocr_confidence !== undefined && (
        <div className="mt-2 pt-2 border-t border-earth-100 dark:border-earth-700">
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1 bg-earth-200 dark:bg-earth-600 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full"
                style={{ width: `${doc.ocr_confidence * 100}%` }}
              />
            </div>
            <span className="text-[10px] text-lsc-dark/70 dark:text-lsc-cream/70">{Math.round(doc.ocr_confidence * 100)}% OCR</span>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// OCR Processing Tab
// ============================================================================

function OCRProcessingTab({ documents, loading, ocrLoading, onTriggerOCR, onViewDoc }: {
  documents: GenealogyDocument[]
  loading: boolean
  ocrLoading: number | null
  onTriggerOCR: (id: number) => void
  onViewDoc: (doc: GenealogyDocument) => void
}) {
  const { t } = useTranslation()
  const pending = documents.filter(d => d.status === 'pending')
  const processing = documents.filter(d => d.status === 'processing')
  const completed = documents.filter(d => d.status === 'ocr_complete' || d.status === 'verified')

  if (loading) {
    return <div className="flex justify-center py-12"><Loader className="w-6 h-6 motion-safe:animate-spin text-amber-500" /></div>
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <StatusSummary label="Pending OCR" count={pending.length} color="amber" />
        <StatusSummary label="Processing" count={processing.length} color="blue" />
        <StatusSummary label="OCR Complete" count={completed.length} color="green" />
      </div>

      {processing.length > 0 && (
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-lg p-4 flex items-center gap-3">
          <Loader className="w-4 h-4 motion-safe:animate-spin text-earth-600 flex-shrink-0" />
          <p className="text-sm text-earth-800 dark:text-lsc-orange-light">
            {processing.length} document{processing.length !== 1 ? 's are' : ' is'} currently being processed by OCR. Results will appear shortly.
          </p>
        </div>
      )}

      {pending.length > 0 && (
        <div>
          <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            Documents Awaiting OCR
          </h3>
          <div className="space-y-2">
            {pending.map(doc => (
              <div key={doc.id} className="flex items-center justify-between p-4 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  {getDocIcon(doc.document_type)}
                  <div>
                    <p className="font-medium text-sm text-lsc-dark dark:text-lsc-cream">{doc.title}</p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 capitalize">{doc.document_type.replace(/_/g, ' ')}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => onViewDoc(doc)} className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700 rounded" aria-label={t('aria.genealogyDocuments.viewDocument')}>
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onTriggerOCR(doc.id)}
                    disabled={ocrLoading === doc.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 text-sm disabled:opacity-50"
                  >
                    {ocrLoading === doc.id ? <Loader className="w-3.5 h-3.5 motion-safe:animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    Run OCR
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {completed.length > 0 && (
        <div>
          <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
            <Check className="w-4 h-4 text-green-500" />
            OCR Completed
          </h3>
          <div className="space-y-2">
            {completed.map(doc => (
              <div key={doc.id} className="flex items-center justify-between p-4 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
                <div className="flex items-center gap-3">
                  {getDocIcon(doc.document_type)}
                  <div>
                    <p className="font-medium text-sm text-lsc-dark dark:text-lsc-cream">{doc.title}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 capitalize">{doc.document_type.replace(/_/g, ' ')}</p>
                      {doc.ocr_confidence !== null && doc.ocr_confidence !== undefined && (
                        <span className="text-xs text-green-600">
                          {Math.round(doc.ocr_confidence * 100)}% confidence
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button onClick={() => onViewDoc(doc)} className="flex items-center gap-1.5 px-3 py-1.5 border border-lsc-border dark:border-earth-700 rounded-lg text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700">
                  <Eye className="w-3.5 h-3.5" />
                  View OCR
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {documents.length === 0 && (
        <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
          <FileText className="w-12 h-12 mx-auto text-earth-300 mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('genealogyDocuments.noDocumentsInTheProject')}</p>
        </div>
      )}
    </div>
  )
}

function StatusSummary({ label, count, color }: { label: string; count: number; color: string }) {
  const colorClasses: Record<string, string> = {
    amber: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300',
    blue: 'bg-earth-50 dark:bg-earth-800/20 border-lsc-border dark:border-earth-700 text-lsc-orange dark:text-lsc-orange-light',
    green: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300',
  }
  return (
    <div className={`rounded-xl border p-4 text-center ${colorClasses[color]}`}>
      <p className="text-2xl font-bold">{count}</p>
      <p className="text-xs mt-1">{label}</p>
    </div>
  )
}

// ============================================================================
// Record Linking Tab
// ============================================================================

function RecordLinkingTab({ projectId: _projectId, links, persons, documents, loading, onAnalyze, onReview, onRefresh }: {
  projectId: number
  links: RecordLink[]
  persons: PersonSummary[]
  documents: GenealogyDocument[]
  loading: boolean
  onAnalyze: () => void
  onReview: (linkId: number, status: 'confirmed' | 'rejected') => void
  onRefresh: () => void
}) {
  const { t } = useTranslation()
  function getEntityName(personId: number | null, docId: number | null) {
    if (personId) {
      const p = persons.find(x => x.id === personId)
      return p ? `${p.given_names} ${p.surname || ''}`.trim() : `Person #${personId}`
    }
    if (docId) {
      const d = documents.find(x => x.id === docId)
      return d ? d.title : `Document #${docId}`
    }
    return 'Unknown'
  }

  function getEntityIcon(personId: number | null, docId: number | null) {
    if (personId) return <Users className="w-4 h-4 text-earth-600" />
    if (docId) return <FileText className="w-4 h-4 text-amber-500" />
    return null
  }

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-green-700 bg-green-100 dark:bg-green-900/30 dark:text-green-300'
    if (score >= 0.6) return 'text-amber-700 bg-amber-100 dark:bg-amber-900/30 dark:text-amber-300'
    return 'text-red-700 bg-red-100 dark:bg-red-900/30 dark:text-red-300'
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            The record linking engine analyzes names, dates, and locations to suggest connections between people and documents.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={onRefresh} className="p-2 border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={onAnalyze}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 text-sm disabled:opacity-50"
          >
            {loading ? <Loader className="w-4 h-4 motion-safe:animate-spin" /> : <Search className="w-4 h-4" />}
            {loading ? 'Analyzing...' : 'Find Matches'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="text-center">
            <Loader className="w-8 h-8 motion-safe:animate-spin text-amber-500 mx-auto mb-3" />
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('genealogyDocuments.analyzingDocumentsAndPersonsFor')}</p>
          </div>
        </div>
      ) : links.length === 0 ? (
        <div className="text-center py-16 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
          <Link2 className="w-14 h-14 mx-auto text-earth-300 mb-4" />
          <h3 className="font-serif font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">No Pending Matches</h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-5 max-w-sm mx-auto">
            All suggested links have been reviewed, or none have been found yet. Click "Find Matches" to run the analysis.
          </p>
          <button onClick={onAnalyze} className="px-5 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700">
            Run Analysis
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{links.length} pending review{links.length !== 1 ? 's' : ''}</p>
          {links.map(link => {
            let matchReasons: string[] = []
            try {
              matchReasons = link.match_reasons ? JSON.parse(link.match_reasons) : []
            } catch {
              matchReasons = []
            }
            return (
              <div key={link.id} className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
                <div className="flex items-start gap-4 justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`text-sm font-bold px-2.5 py-1 rounded-full ${getScoreColor(link.similarity_score)}`}>
                        {Math.round(link.similarity_score * 100)}% match
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <div className="flex items-center gap-1.5 font-medium text-lsc-dark dark:text-lsc-cream">
                        {getEntityIcon(link.source_person_id, link.source_document_id)}
                        {getEntityName(link.source_person_id, link.source_document_id)}
                      </div>
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/70">matches</span>
                      <div className="flex items-center gap-1.5 font-medium text-lsc-dark dark:text-lsc-cream">
                        {getEntityIcon(link.target_person_id, link.target_document_id)}
                        {getEntityName(link.target_person_id, link.target_document_id)}
                      </div>
                    </div>
                    {matchReasons.length > 0 && (
                      <div className="flex gap-1.5 mt-2 flex-wrap">
                        <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Matched on:</span>
                        {matchReasons.map((reason, i) => (
                          <span key={i} className="text-xs px-2 py-0.5 bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 rounded">
                            {reason}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => onReview(link.id, 'confirmed')}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm"
                    >
                      <Check className="w-4 h-4" />
                      Confirm
                    </button>
                    <button
                      onClick={() => onReview(link.id, 'rejected')}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-red-300 dark:border-red-700 text-red-600 rounded-lg hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 text-sm"
                    >
                      <X className="w-4 h-4" />
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Upload Document Modal
// ============================================================================

function UploadDocumentModal({ projectId, onClose, onCreated }: {
  projectId: number
  onClose: () => void
  onCreated: () => void
}) {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    document_type: 'census_record',
    document_date: '',
    document_location: '',
    source_repository: '',
    source_citation: '',
    file_url: '',
    tags: '',
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit() {
    if (!formData.title.trim()) return
    try {
      setSaving(true)
      await documentsApi.create(projectId, formData as Partial<GenealogyDocument>)
      toast.success(t('toast.genealogyDocuments.documentAdded'))
      onCreated()
    } catch {
      toast.error(t('genealogyDocuments.failedToAddDocument'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="font-serif text-xl font-bold mb-5 text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
          <Upload className="w-5 h-5 text-amber-500" />
          Add Document
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Document Title *</label>
            <input type="text" value={formData.title} onChange={e => setFormData(p => ({ ...p, title: e.target.value }))}
              placeholder={t('placeholder.genealogyDocuments.eg1880UsCensus')}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Document Type</label>
            <select value={formData.document_type} onChange={e => setFormData(p => ({ ...p, document_type: e.target.value }))}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm">
              {DOCUMENT_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Description</label>
            <textarea value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))}
              rows={2} placeholder={t('genealogyDocuments.describeTheContentsOfThis')}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Document Date</label>
              <input type="text" value={formData.document_date} onChange={e => setFormData(p => ({ ...p, document_date: e.target.value }))}
                placeholder={t('placeholder.genealogyDocuments.eg1880OrJun')}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Document Location</label>
              <input type="text" value={formData.document_location} onChange={e => setFormData(p => ({ ...p, document_location: e.target.value }))}
                placeholder={t('placeholder.genealogyDocuments.countyStateCountry')}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Source Repository</label>
            <input type="text" value={formData.source_repository} onChange={e => setFormData(p => ({ ...p, source_repository: e.target.value }))}
              placeholder={t('placeholder.genealogyDocuments.egFamilysearchAncestryCounty')}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Source Citation</label>
            <input type="text" value={formData.source_citation} onChange={e => setFormData(p => ({ ...p, source_citation: e.target.value }))}
              placeholder={t('genealogyDocuments.fullSourceCitationForGenealogical')}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">File URL (optional)</label>
            <input type="url" value={formData.file_url} onChange={e => setFormData(p => ({ ...p, file_url: e.target.value }))}
              placeholder={t('placeholder.admin.https1')}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Tags (comma-separated)</label>
            <input type="text" value={formData.tags} onChange={e => setFormData(p => ({ ...p, tags: e.target.value }))}
              placeholder={t('placeholder.genealogyDocuments.egIreland1880sImmigration')}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={onClose} className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-earth-800">Cancel</button>
          <button onClick={handleSubmit} disabled={!formData.title.trim() || saving}
            className="px-5 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 disabled:opacity-50 font-medium">
            {saving ? 'Adding...' : 'Add Document'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Document Detail Modal
// ============================================================================

function DocumentDetailModal({ doc, persons, projectId, onClose, onOCR, ocrLoading, onLinked }: {
  doc: GenealogyDocument
  persons: PersonSummary[]
  projectId: number
  onClose: () => void
  onOCR: () => void
  ocrLoading: boolean
  onLinked: () => void
}) {
  const { t } = useTranslation()
  const [showLinkPerson, setShowLinkPerson] = useState(false)
  const [selectedPersonId, setSelectedPersonId] = useState('')
  const [roleInDoc, setRoleInDoc] = useState('')
  const [linking, setLinking] = useState(false)
  const [showOCR, setShowOCR] = useState(false)

  async function handleLinkPerson() {
    if (!selectedPersonId) return
    try {
      setLinking(true)
      await documentsApi.linkPerson(projectId, clean({
        person_id: Number(selectedPersonId),
        document_id: doc.id,
        role_in_document: roleInDoc || undefined,
      }))
      toast.success(t('genealogyDocuments.personLinkedToDocument'))
      setShowLinkPerson(false)
      setSelectedPersonId('')
      setRoleInDoc('')
      onLinked()
    } catch {
      toast.error(t('genealogyDocuments.failedToLinkPerson'))
    } finally {
      setLinking(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-earth-100 dark:bg-earth-700 flex items-center justify-center flex-shrink-0">
              {getDocIcon(doc.document_type)}
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream">{doc.title}</h2>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 capitalize">{doc.document_type.replace(/_/g, ' ')}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700 rounded" aria-label={t('aria.authModals.close')}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status */}
        <div className="flex items-center gap-3 mb-5">
          <span className={`text-sm px-3 py-1 rounded-full font-medium ${STATUS_COLORS[doc.status] || STATUS_COLORS.pending}`}>
            {doc.status.replace(/_/g, ' ')}
          </span>
          {doc.status === 'pending' && (
            <button onClick={onOCR} disabled={ocrLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 text-sm disabled:opacity-50">
              {ocrLoading ? <Loader className="w-3.5 h-3.5 motion-safe:animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Run OCR
            </button>
          )}
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-2 gap-4 mb-5">
          {doc.document_date && <InfoRow label="Date" value={doc.document_date} />}
          {doc.document_location && <InfoRow label="Location" value={doc.document_location} />}
          {doc.source_repository && <InfoRow label="Repository" value={doc.source_repository} />}
          {doc.ocr_confidence !== null && doc.ocr_confidence !== undefined && (
            <InfoRow label="OCR Confidence" value={`${Math.round(doc.ocr_confidence * 100)}%`} />
          )}
        </div>

        {doc.source_citation && (
          <div className="mb-4">
            <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Source Citation</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic">{doc.source_citation}</p>
          </div>
        )}

        {doc.description && (
          <div className="mb-4">
            <p className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Description</p>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{doc.description}</p>
          </div>
        )}

        {/* OCR Text */}
        {doc.ocr_text && (
          <div className="mb-4">
            <button
              onClick={() => setShowOCR(!showOCR)}
              className="flex items-center gap-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light mb-2"
            >
              <Eye className="w-4 h-4" />
              {showOCR ? 'Hide' : 'View'} OCR Text
              <ChevronDown className={`w-4 h-4 transition-transform ${showOCR ? 'rotate-180' : ''}`} />
            </button>
            {showOCR && (
              <div className="bg-earth-50 dark:bg-earth-900 rounded-lg p-4 max-h-48 overflow-y-auto">
                <pre className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-pre-wrap font-mono">
                  {doc.ocr_text}
                </pre>
              </div>
            )}
          </div>
        )}

        {/* Link People */}
        <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <Link2 className="w-4 h-4 text-earth-600" />
              Link People to Document
            </h3>
            <button onClick={() => setShowLinkPerson(!showLinkPerson)}
              className="flex items-center gap-1.5 text-sm text-amber-600 hover:text-amber-700 dark:text-amber-300 font-medium">
              <Plus className="w-3.5 h-3.5" />
              Link Person
            </button>
          </div>
          {showLinkPerson && (
            <div className="bg-earth-50 dark:bg-earth-900/50 rounded-lg p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Select Person</label>
                <select value={selectedPersonId} onChange={e => setSelectedPersonId(e.target.value)}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm">
                  <option value="">Choose a person...</option>
                  {persons.map(p => (
                    <option key={p.id} value={p.id}>{p.given_names} {p.surname || ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">{t('genealogyDocuments.roleInDocumentOptional')}</label>
                <input type="text" value={roleInDoc} onChange={e => setRoleInDoc(e.target.value)}
                  placeholder={t('placeholder.genealogyDocuments.egHeadOfHousehold')}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-sm" />
              </div>
              <div className="flex gap-2">
                <button onClick={handleLinkPerson} disabled={!selectedPersonId || linking}
                  className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 text-sm disabled:opacity-50 font-medium">
                  {linking ? 'Linking...' : 'Link Person'}
                </button>
                <button onClick={() => setShowLinkPerson(false)}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-earth-800 text-sm">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide">{label}</p>
      <p className="text-sm text-earth-800 dark:text-earth-200">{value}</p>
    </div>
  )
}
