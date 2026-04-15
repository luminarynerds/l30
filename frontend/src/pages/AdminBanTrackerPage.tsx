/* eslint-disable jsx-a11y/click-events-have-key-events */
/**
 * Admin Ban Tracker Dashboard
 *
 * Tracks book bans, challenges, and restrictions across the US.
 * Features:
 * - Matches: Ban reports matching the library's catalog
 * - All Reports: Full searchable list with filtering and manual entry
 * - Letter Templates: CRUD for advocacy letter templates
 * - Stats header with aggregate counts
 * - Sync controls for data ingestion (admin only)
 */

import { useState, useEffect, useCallback } from 'react'
import { API_BASE } from '@/api/types';
import {
  ShieldAlert,
  BookOpen,
  MapPin,
  AlertTriangle,
  Plus,
  Search,
  RefreshCw,
  Loader2,
  FileText,
  Send,
  Eye,
  EyeOff,
  Trash2,
  Edit,
  Save,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'

import { useAuth } from '../contexts/AuthContext'
import { StaffLayout } from '../components/staff/StaffLayout';
import api from '@/lib/api-client'
import { useTranslation} from '@/i18n'
import ConfirmDialog from "@/components/ConfirmDialog"

// ============================================================================
// TYPES
// ============================================================================

interface BanReport {
  id: number
  title: string
  author: string
  isbn: string | null
  state: string
  district: string | null
  institution: string | null
  ban_type: 'challenged' | 'restricted' | 'banned' | 'pending'
  reason: string | null
  reason_category: string | null
  source: string | null
  source_url: string | null
  date_reported: string
  notes: string | null
  catalog_match_id: number | null
  created_at: string
}

interface BanReportMatch extends BanReport {
  catalog_title: string
  catalog_author: string
}

interface BanStats {
  total_reports: number
  states_affected: number
  catalog_matches: number
  top_ban_type: string
  top_ban_type_count: number
}

interface AlertCount {
  unseen_count: number
}

interface SyncStatus {
  last_sync_at: string | null
  status: 'idle' | 'running' | 'failed' | 'completed'
  records_synced: number
  error_message: string | null
}

interface LetterTemplate {
  id: number
  title: string
  subject_line: string
  body_template: string
  target_level: 'any' | 'federal' | 'state' | 'local'
  is_active: boolean
  created_at: string
  updated_at: string
}

interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  per_page: number
  pages: number
}

interface BanReportFormData {
  title: string
  author: string
  isbn: string
  state: string
  district: string
  institution: string
  ban_type: 'challenged' | 'restricted' | 'banned' | 'pending'
  reason: string
  reason_category: string
  source: string
  source_url: string
  date_reported: string
  notes: string
}

interface LetterTemplateFormData {
  title: string
  subject_line: string
  body_template: string
  target_level: 'any' | 'federal' | 'state' | 'local'
  is_active: boolean
}

type TabType = 'matches' | 'all' | 'templates'

// ============================================================================
// CONSTANTS
// ============================================================================

const BAN_TYPES = ['challenged', 'restricted', 'banned', 'pending'] as const

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
  'DC',
]

const TARGET_LEVELS = [
  { value: 'any', label: 'Any' },
  { value: 'federal', label: 'Federal' },
  { value: 'state', label: 'State' },
  { value: 'local', label: 'Local' },
] as const

const REASON_CATEGORIES = [
  'Sexual Content',
  'LGBTQIA+ Content',
  'Race/Racism',
  'Political Viewpoint',
  'Religious Viewpoint',
  'Violence',
  'Language',
  'Drug Use',
  'Age Appropriateness',
  'Other',
]

const EMPTY_REPORT_FORM: BanReportFormData = {
  title: '',
  author: '',
  isbn: '',
  state: '',
  district: '',
  institution: '',
  ban_type: 'challenged',
  reason: '',
  reason_category: '',
  source: '',
  source_url: '',
  date_reported: new Date().toISOString().split('T')[0] ?? '',
  notes: '',
}

const EMPTY_TEMPLATE_FORM: LetterTemplateFormData = {
  title: '',
  subject_line: '',
  body_template: '',
  target_level: 'any',
  is_active: true,
}

// ============================================================================
// HELPERS
// ============================================================================

function banTypeBadgeClasses(type: string): string {
  switch (type) {
    case 'banned':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    case 'restricted':
      return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300'
    case 'challenged':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
    case 'pending':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/50 dark:text-gray-300'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/50 dark:text-gray-300'
  }
}

function targetLevelBadgeClasses(level: string): string {
  switch (level) {
    case 'federal':
      return 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light'
    case 'state':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
    case 'local':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/50 dark:text-gray-300'
  }
}

const REASON_LABELS: Record<string, string> = {
  sexual_content: 'Sexual Content',
  lgbtq: 'LGBTQ+ Themes',
  race: 'Race & Racism',
  suicide_self_harm: 'Suicide / Self-Harm',
  violence_profanity: 'Violence & Profanity',
  other: 'Other',
}

const SOURCE_LABELS: Record<string, string> = {
  PEN_AMERICA: 'PEN America',
  ALA: 'ala',
  STAFF_ENTRY: 'Staff Entry',
  NEWS: 'News Report',
}

function formatReason(raw: string | null): string {
  if (!raw) return '--'
  return REASON_LABELS[raw] ?? raw.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function formatSource(raw: string | null): string {
  if (!raw) return '--'
  return SOURCE_LABELS[raw] ?? raw.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '--'
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return dateStr
  }
}

// ============================================================================
// COMPONENT
// ============================================================================

export default function AdminBanTrackerPage() {
  const { t } = useTranslation()
  const { user } = useAuth()

  // -- Tabs
  const [activeTab, setActiveTab] = useState<TabType>('matches')

  // -- Stats
  const [stats, setStats] = useState<BanStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)

  // -- Matches tab
  const [matches, setMatches] = useState<BanReportMatch[]>([])
  const [matchesLoading, setMatchesLoading] = useState(false)
  const [alertCount, setAlertCount] = useState(0)

  // -- All Reports tab
  const [reports, setReports] = useState<BanReport[]>([])
  const [reportsLoading, setReportsLoading] = useState(false)
  const [reportSearch, setReportSearch] = useState('')
  const [reportStateFilter, setReportStateFilter] = useState('')
  const [reportTypeFilter, setReportTypeFilter] = useState('')
  const [reportPage, setReportPage] = useState(1)
  const [reportTotalPages, setReportTotalPages] = useState(1)
  const [reportTotal, setReportTotal] = useState(0)
  const [showReportForm, setShowReportForm] = useState(false)
  const [reportForm, setReportForm] = useState<BanReportFormData>(EMPTY_REPORT_FORM)
  const [reportSubmitting, setReportSubmitting] = useState(false)

  // -- Letter Templates tab
  const [templates, setTemplates] = useState<LetterTemplate[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(false)
  const [showTemplateForm, setShowTemplateForm] = useState(false)
  const [editingTemplateId, setEditingTemplateId] = useState<number | null>(null)
  const [templateForm, setTemplateForm] = useState<LetterTemplateFormData>(EMPTY_TEMPLATE_FORM)
  const [templateSubmitting, setTemplateSubmitting] = useState(false)
  const [expandedTemplateId, setExpandedTemplateId] = useState<number | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)

  // -- Sync
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null)
  const [syncing, setSyncing] = useState(false)

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'

  // ========================================================================
  // DATA FETCHING
  // ========================================================================

  const fetchStats = useCallback(async () => {
    setStatsLoading(true)
    try {
      const data = await api.get(`${API_BASE}/ban-tracker/reports/stats`)
      setStats(data as BanStats)
    } catch {
      // Stats are non-critical; silently fail
      setStats(null)
    } finally {
      setStatsLoading(false)
    }
  }, [])

  const fetchAlertCount = useCallback(async () => {
    try {
      const data = (await api.get(`${API_BASE}/ban-tracker/alerts/count`)) as AlertCount
      setAlertCount(data.unseen_count)
    } catch {
      setAlertCount(0)
    }
  }, [])

  const fetchMatches = useCallback(async () => {
    setMatchesLoading(true)
    try {
      const data = (await api.get(`${API_BASE}/ban-tracker/reports/matches`)) as BanReportMatch[]
      setMatches(data)
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Failed to load matches'
      toast.error(message)
    } finally {
      setMatchesLoading(false)
    }
  }, [])

  const fetchReports = useCallback(async () => {
    setReportsLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', String(reportPage))
      params.set('per_page', '20')
      if (reportSearch) params.set('search', reportSearch)
      if (reportStateFilter) params.set('state', reportStateFilter)
      if (reportTypeFilter) params.set('ban_type', reportTypeFilter)
      const data = (await api.get(
        `${API_BASE}/ban-tracker/reports?${params.toString()}`
      )) as PaginatedResponse<BanReport>
      setReports(data.items)
      setReportTotalPages(data.pages)
      setReportTotal(data.total)
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Failed to load reports'
      toast.error(message)
    } finally {
      setReportsLoading(false)
    }
  }, [reportPage, reportSearch, reportStateFilter, reportTypeFilter])

  const fetchTemplates = useCallback(async () => {
    setTemplatesLoading(true)
    try {
      const data = (await api.get(`${API_BASE}/advocacy/letter-templates`)) as LetterTemplate[]
      setTemplates(data)
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Failed to load templates'
      toast.error(message)
    } finally {
      setTemplatesLoading(false)
    }
  }, [])

  const fetchSyncStatus = useCallback(async () => {
    try {
      const data = (await api.get(`${API_BASE}/ban-tracker/sync/status`)) as SyncStatus
      setSyncStatus(data)
    } catch {
      setSyncStatus(null)
    }
  }, [])

  // -- Initial load
  useEffect(() => {
    fetchStats()
    fetchAlertCount()
    if (isAdmin) fetchSyncStatus()
  }, [fetchStats, fetchAlertCount, fetchSyncStatus, isAdmin])

  // -- Tab-based loading
  useEffect(() => {
    if (activeTab === 'matches') fetchMatches()
    else if (activeTab === 'all') fetchReports()
    else if (activeTab === 'templates') fetchTemplates()
  }, [activeTab, fetchMatches, fetchReports, fetchTemplates])

  // ========================================================================
  // ACTIONS
  // ========================================================================

  const handleMarkAllSeen = async () => {
    try {
      await api.post(`${API_BASE}/ban-tracker/alerts/mark-all-seen`)
      setAlertCount(0)
      toast.success(t('admin.adminBanTracker.allAlertsMarkedAsSeen'))
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Failed to mark alerts'
      toast.error(message)
    }
  }

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reportForm.title.trim() || !reportForm.author.trim()) {
      toast.error(t('admin.adminBanTracker.titleAndAuthorAreRequired'))
      return
    }
    setReportSubmitting(true)
    try {
      await api.post(`${API_BASE}/ban-tracker/reports`, reportForm)
      toast.success(t('toast.adminBanTracker.reportAddedSuccessfully'))
      setShowReportForm(false)
      setReportForm(EMPTY_REPORT_FORM)
      fetchReports()
      fetchStats()
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Failed to add report'
      toast.error(message)
    } finally {
      setReportSubmitting(false)
    }
  }

  const handleSubmitTemplate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!templateForm.title.trim() || !templateForm.body_template.trim()) {
      toast.error(t('admin.adminBanTracker.titleAndBodyAreRequired'))
      return
    }
    setTemplateSubmitting(true)
    try {
      if (editingTemplateId) {
        await api.put(`${API_BASE}/advocacy/letter-templates/${editingTemplateId}`, templateForm)
        toast.success(t('toast.adminBanTracker.templateUpdated'))
      } else {
        await api.post(`${API_BASE}/advocacy/letter-templates`, templateForm)
        toast.success(t('toast.adminBanTracker.templateCreated'))
      }
      setShowTemplateForm(false)
      setEditingTemplateId(null)
      setTemplateForm(EMPTY_TEMPLATE_FORM)
      fetchTemplates()
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Failed to save template'
      toast.error(message)
    } finally {
      setTemplateSubmitting(false)
    }
  }

  const handleDeleteTemplate = (id: number) => {
    setPendingAction(() => async () => {
      try {
        await api.delete(`${API_BASE}/advocacy/letter-templates/${id}`)
        toast.success(t('toast.adminBanTracker.templateDeleted'))
        fetchTemplates()
      } catch (err: unknown) {
        const message = (err as { message?: string })?.message || 'Failed to delete template'
        toast.error(message)
      }
    })
    setConfirmOpen(true)
  }

  const handleToggleTemplateActive = async (template: LetterTemplate) => {
    try {
      await api.put(`${API_BASE}/advocacy/letter-templates/${template.id}`, {
        ...template,
        is_active: !template.is_active,
      })
      toast.success(template.is_active ? 'Template deactivated' : 'Template activated')
      fetchTemplates()
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Failed to update template'
      toast.error(message)
    }
  }

  const handleEditTemplate = (template: LetterTemplate) => {
    setEditingTemplateId(template.id)
    setTemplateForm({
      title: template.title,
      subject_line: template.subject_line,
      body_template: template.body_template,
      target_level: template.target_level,
      is_active: template.is_active,
    })
    setShowTemplateForm(true)
  }

  const handleSync = async () => {
    setSyncing(true)
    try {
      await api.post(`${API_BASE}/ban-tracker/sync`)
      toast.success(t('toast.adminBanTracker.syncStarted'))
      // Poll for completion
      setTimeout(async () => {
        await fetchSyncStatus()
        await fetchStats()
        setSyncing(false)
      }, 3000)
    } catch (err: unknown) {
      const message = (err as { message?: string })?.message || 'Failed to start sync'
      toast.error(message)
      setSyncing(false)
    }
  }

  // ========================================================================
  // AUTH GUARD
  // ========================================================================

  if (!user || !['admin', 'super_admin', 'staff'].includes(user.role)) {
    return (
      <StaffLayout title="Ban Tracker">
        <div className="flex items-center justify-center h-64">
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            You do not have permission to view this page.
          </p>
        </div>
      </StaffLayout>
    )
  }

  // ========================================================================
  // RENDER
  // ========================================================================

  return (
    <StaffLayout title="Ban Tracker">
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <div className="flex items-center gap-3">
          <ShieldAlert className="h-7 w-7 text-lsc-orange" />
          <div>
            <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              Ban Tracker
            </h1>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Monitor book bans, challenges, and restrictions across the US
            </p>
          </div>
        </div>

        {/* Stats Header */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statsLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-4 animate-pulse"
              >
                <div className="h-4 bg-earth-200 dark:bg-earth-700 rounded w-1/2 mb-2" />
                <div className="h-8 bg-earth-200 dark:bg-earth-700 rounded w-1/3" />
              </div>
            ))
          ) : stats ? (
            <>
              <StatCard
                icon={ShieldAlert}
                label="Total Reports"
                value={stats.total_reports.toLocaleString()}
                color="text-red-600 dark:text-red-400"
              />
              <StatCard
                icon={MapPin}
                label="States Affected"
                value={String(stats.states_affected)}
                color="text-lsc-orange dark:text-lsc-orange-light"
              />
              <StatCard
                icon={BookOpen}
                label="Catalog Matches"
                value={String(stats.catalog_matches)}
                color="text-lsc-orange"
              />
              <StatCard
                icon={AlertTriangle}
                label={`Top: ${stats.top_ban_type}`}
                value={stats.top_ban_type_count.toLocaleString()}
                color="text-yellow-600 dark:text-yellow-400"
              />
            </>
          ) : (
            <div className="col-span-full text-center py-4 text-lsc-dark/70 dark:text-lsc-cream/70">
              Unable to load statistics
            </div>
          )}
        </div>

        {/* Tab Bar */}
        <div className="flex gap-1 mb-6 bg-white dark:bg-earth-800 rounded-xl p-1.5 border border-earth-200 dark:border-earth-700 w-fit">
          <TabButton
            active={activeTab === 'matches'}
            onClick={() => setActiveTab('matches')}
            {...(alertCount > 0 ? { badge: alertCount } : {})}
          >
            <BookOpen className="w-4 h-4" />
            Matches
          </TabButton>
          <TabButton
            active={activeTab === 'all'}
            onClick={() => setActiveTab('all')}
          >
            <ShieldAlert className="w-4 h-4" />
            All Reports
          </TabButton>
          <TabButton
            active={activeTab === 'templates'}
            onClick={() => setActiveTab('templates')}
          >
            <FileText className="w-4 h-4" />
            Letter Templates
          </TabButton>
        </div>

        {/* Tab Content */}
        {activeTab === 'matches' && (
          <MatchesTab
            matches={matches}
            loading={matchesLoading}
            alertCount={alertCount}
            onMarkAllSeen={handleMarkAllSeen}
            onRefresh={fetchMatches}
          />
        )}

        {activeTab === 'all' && (
          <AllReportsTab
            reports={reports}
            loading={reportsLoading}
            search={reportSearch}
            onSearchChange={setReportSearch}
            stateFilter={reportStateFilter}
            onStateFilterChange={setReportStateFilter}
            typeFilter={reportTypeFilter}
            onTypeFilterChange={setReportTypeFilter}
            page={reportPage}
            totalPages={reportTotalPages}
            total={reportTotal}
            onPageChange={setReportPage}
            showForm={showReportForm}
            onToggleForm={() => {
              setShowReportForm(!showReportForm)
              if (showReportForm) setReportForm(EMPTY_REPORT_FORM)
            }}
            form={reportForm}
            onFormChange={setReportForm}
            onSubmitReport={handleSubmitReport}
            submitting={reportSubmitting}
          />
        )}

        {activeTab === 'templates' && (
          <LetterTemplatesTab
            templates={templates}
            loading={templatesLoading}
            showForm={showTemplateForm}
            editingId={editingTemplateId}
            form={templateForm}
            onFormChange={setTemplateForm}
            onToggleForm={() => {
              setShowTemplateForm(!showTemplateForm)
              if (showTemplateForm) {
                setEditingTemplateId(null)
                setTemplateForm(EMPTY_TEMPLATE_FORM)
              }
            }}
            onSubmit={handleSubmitTemplate}
            onEdit={handleEditTemplate}
            onDelete={handleDeleteTemplate}
            onToggleActive={handleToggleTemplateActive}
            submitting={templateSubmitting}
            expandedId={expandedTemplateId}
            onToggleExpand={(id) =>
              setExpandedTemplateId(expandedTemplateId === id ? null : id)
            }
          />
        )}

        {/* Sync Section (Admin only) */}
        {isAdmin && (
          <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <RefreshCw className="w-5 h-5" />
                  Data Sync
                </h3>
                {syncStatus && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    Last sync: {syncStatus.last_sync_at ? formatDate(syncStatus.last_sync_at) : 'Never'}
                    {syncStatus.status === 'completed' && (
                      <span className="ml-2 text-green-600 dark:text-green-400">
                        ({syncStatus.records_synced} records)
                      </span>
                    )}
                    {syncStatus.status === 'failed' && (
                      <span className="ml-2 text-red-600 dark:text-red-400">
                        Failed: {syncStatus.error_message}
                      </span>
                    )}
                    {syncStatus.status === 'running' && (
                      <span className="ml-2 text-lsc-orange">Running...</span>
                    )}
                  </p>
                )}
              </div>
              <button
                onClick={handleSync}
                disabled={syncing}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 transition-colors"
              >
                {syncing ? (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                Sync Now
              </button>
            </div>
          </div>
        )}
      </div>
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete this letter template?"
        message="This cannot be undone."
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={() => { pendingAction?.(); setConfirmOpen(false); setPendingAction(null) }}
        onCancel={() => { setConfirmOpen(false); setPendingAction(null) }}
      />
    </StaffLayout>
  )
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType
  label: string
  value: string
  color: string
}) {
  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-4">
      <div className="flex items-center gap-2 mb-1">
        <Icon className={`w-4 h-4 ${color}`} />
        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{label}</span>
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  )
}

function TabButton({
  active,
  onClick,
  children,
  badge,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  badge?: number
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors relative ${
        active
          ? 'bg-lsc-orange text-white shadow-md'
          : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-100 dark:hover:bg-earth-700'
      }`}
    >
      {children}
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  )
}

// ============================================================================
// MATCHES TAB
// ============================================================================

function MatchesTab({
  matches,
  loading,
  alertCount,
  onMarkAllSeen,
  onRefresh,
}: {
  matches: BanReportMatch[]
  loading: boolean
  alertCount: number
  onMarkAllSeen: () => void
  onRefresh: () => void
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-8 w-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Actions row */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          {matches.length} book{matches.length !== 1 ? 's' : ''} in your catalog have been challenged elsewhere
        </p>
        <div className="flex items-center gap-2">
          {alertCount > 0 && (
            <button
              onClick={onMarkAllSeen}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-earth-100 dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-earth-200 dark:hover:bg-earth-600 transition-colors"
            >
              <Eye className="w-4 h-4" />
              Mark All Seen
            </button>
          )}
          <button
            onClick={onRefresh}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-earth-100 dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-earth-200 dark:hover:bg-earth-600 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Match cards */}
      {matches.length === 0 ? (
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-xl p-6 text-center">
          <BookOpen className="w-8 h-8 text-earth-600 mx-auto mb-2" />
          <p className="text-earth-800 dark:text-lsc-orange-light font-medium">
            No books in your catalog have been challenged elsewhere
          </p>
          <p className="text-sm text-lsc-orange dark:text-lsc-orange-light mt-1">
            This is good news! We will alert you if any matches are found.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {matches.map((match) => (
            <div
              key={match.id}
              className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-4 flex flex-col sm:flex-row sm:items-center gap-3"
            >
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream truncate">
                  {match.title}
                </h4>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  by {match.author}
                </p>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0 flex-wrap">
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {match.state}
                </span>
                <span
                  className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${banTypeBadgeClasses(
                    match.ban_type
                  )}`}
                >
                  {match.ban_type}
                </span>
                {match.reason_category && (
                  <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 bg-earth-100 dark:bg-earth-700 px-2 py-0.5 rounded-full">
                    {formatReason(match.reason_category)}
                  </span>
                )}
                <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                  {formatDate(match.date_reported)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// ALL REPORTS TAB
// ============================================================================

function AllReportsTab({
  reports,
  loading,
  search,
  onSearchChange,
  stateFilter,
  onStateFilterChange,
  typeFilter,
  onTypeFilterChange,
  page,
  totalPages,
  total,
  onPageChange,
  showForm,
  onToggleForm,
  form,
  onFormChange,
  onSubmitReport,
  submitting,
}: {
  reports: BanReport[]
  loading: boolean
  search: string
  onSearchChange: (v: string) => void
  stateFilter: string
  onStateFilterChange: (v: string) => void
  typeFilter: string
  onTypeFilterChange: (v: string) => void
  page: number
  totalPages: number
  total: number
  onPageChange: (p: number) => void
  showForm: boolean
  onToggleForm: () => void
  form: BanReportFormData
  onFormChange: (f: BanReportFormData) => void
  onSubmitReport: (e: React.FormEvent) => void
  submitting: boolean
}) {
  const { t } = useTranslation()
  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex flex-wrap gap-2 items-center">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60" />
            <input
              type="text"
              placeholder={t('admin.adminBanTracker.searchTitleOrAuthor')}
              value={search}
              onChange={(e) => {
                onSearchChange(e.target.value)
                onPageChange(1)
              }}
              className="pl-9 pr-3 py-2 text-sm rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 dark:placeholder-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange/50 w-56"
            />
          </div>
          {/* State filter */}
          <select
            value={stateFilter}
            onChange={(e) => {
              onStateFilterChange(e.target.value)
              onPageChange(1)
            }}
            className="px-3 py-2 text-sm rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange/50"
          >
            <option value="">All States</option>
            {US_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          {/* Type filter */}
          <select
            value={typeFilter}
            onChange={(e) => {
              onTypeFilterChange(e.target.value)
              onPageChange(1)
            }}
            className="px-3 py-2 text-sm rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange/50"
          >
            <option value="">All Types</option>
            {BAN_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={onToggleForm}
          className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors text-sm font-medium"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cancel' : 'Add Report'}
        </button>
      </div>

      {/* Add Report Form */}
      {showForm && (
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            Add Ban Report
          </h3>
          <form onSubmit={onSubmitReport} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <FormInput
              label="Title *"
              value={form.title}
              onChange={(v) => onFormChange({ ...form, title: v })}
              required
            />
            <FormInput
              label="Author *"
              value={form.author}
              onChange={(v) => onFormChange({ ...form, author: v })}
              required
            />
            <FormInput
              label="ISBN"
              value={form.isbn}
              onChange={(v) => onFormChange({ ...form, isbn: v })}
            />
            <FormSelect
              label="State"
              value={form.state}
              onChange={(v) => onFormChange({ ...form, state: v })}
              options={[{ value: '', label: 'Select state' }, ...US_STATES.map((s) => ({ value: s, label: s }))]}
            />
            <FormInput
              label="District"
              value={form.district}
              onChange={(v) => onFormChange({ ...form, district: v })}
            />
            <FormInput
              label="Institution"
              value={form.institution}
              onChange={(v) => onFormChange({ ...form, institution: v })}
            />
            <FormSelect
              label="Ban Type"
              value={form.ban_type}
              onChange={(v) => onFormChange({ ...form, ban_type: v as BanReportFormData['ban_type'] })}
              options={BAN_TYPES.map((t) => ({ value: t, label: t }))}
            />
            <FormInput
              label="Reason"
              value={form.reason}
              onChange={(v) => onFormChange({ ...form, reason: v })}
            />
            <FormSelect
              label="Reason Category"
              value={form.reason_category}
              onChange={(v) => onFormChange({ ...form, reason_category: v })}
              options={[
                { value: '', label: 'Select category' },
                ...REASON_CATEGORIES.map((c) => ({ value: c, label: c })),
              ]}
            />
            <FormInput
              label="Source"
              value={form.source}
              onChange={(v) => onFormChange({ ...form, source: v })}
            />
            <FormInput
              label="Source URL"
              value={form.source_url}
              onChange={(v) => onFormChange({ ...form, source_url: v })}
              type="url"
            />
            <FormInput
              label="Date Reported"
              value={form.date_reported}
              onChange={(v) => onFormChange({ ...form, date_reported: v })}
              type="date"
            />
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Notes
              </label>
              <textarea
                value={form.notes}
                onChange={(e) => onFormChange({ ...form, notes: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 text-sm rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange/50 resize-y"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 transition-colors text-sm font-medium"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Results count */}
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        {total.toLocaleString()} report{total !== 1 ? 's' : ''} found
      </p>

      {/* Reports Table */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 className="h-8 w-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-8 text-center">
          <ShieldAlert className="w-8 h-8 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-2" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            No reports match your filters
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-earth-200 dark:border-earth-700 bg-earth-50 dark:bg-earth-800/50">
                  <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    Title
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    Author
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    State
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    District
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    Type
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    Source
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    Date Reported
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                {reports.map((report) => (
                  <tr
                    key={report.id}
                    className="hover:bg-earth-50 dark:hover:bg-earth-700/30 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream max-w-[12.5rem] truncate" title={report.title}>
                      {report.title}
                    </td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70 max-w-[9.375rem] truncate" title={report.author}>
                      {report.author}
                    </td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                      {report.state}
                    </td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70 max-w-[9.375rem] truncate" title={report.district || '--'}>
                      {report.district || '--'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${banTypeBadgeClasses(
                          report.ban_type
                        )}`}
                      >
                        {report.ban_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70 max-w-[7.5rem] truncate">
                      {report.source_url ? (
                        <a
                          href={report.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-lsc-orange hover:underline"
                        >
                          {formatSource(report.source) || 'Link'}
                        </a>
                      ) : (
                        formatSource(report.source)
                      )}
                    </td>
                    <td className="px-4 py-3 text-lsc-dark/50 dark:text-lsc-cream/50 whitespace-nowrap">
                      {formatDate(report.date_reported)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="px-3 py-1.5 text-sm rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream disabled:opacity-40 hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors"
          >
            Previous
          </button>
          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            className="px-3 py-1.5 text-sm rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream disabled:opacity-40 hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// LETTER TEMPLATES TAB
// ============================================================================

function LetterTemplatesTab({
  templates,
  loading,
  showForm,
  editingId,
  form,
  onFormChange,
  onToggleForm,
  onSubmit,
  onEdit,
  onDelete,
  onToggleActive,
  submitting,
  expandedId,
  onToggleExpand,
}: {
  templates: LetterTemplate[]
  loading: boolean
  showForm: boolean
  editingId: number | null
  form: LetterTemplateFormData
  onFormChange: (f: LetterTemplateFormData) => void
  onToggleForm: () => void
  onSubmit: (e: React.FormEvent) => void
  onEdit: (t: LetterTemplate) => void
  onDelete: (id: number) => void
  onToggleActive: (t: LetterTemplate) => void
  submitting: boolean
  expandedId: number | null
  onToggleExpand: (id: number) => void
}) {
  const { t } = useTranslation()
  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-8 w-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          {templates.length} template{templates.length !== 1 ? 's' : ''}
        </p>
        <button
          onClick={onToggleForm}
          className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors text-sm font-medium"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cancel' : 'Add Template'}
        </button>
      </div>

      {/* Template Form */}
      {showForm && (
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-6">
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            {editingId ? 'Edit Template' : 'New Letter Template'}
          </h3>
          <form onSubmit={onSubmit} className="space-y-4">
            <FormInput
              label="Title *"
              value={form.title}
              onChange={(v) => onFormChange({ ...form, title: v })}
              required
            />
            <FormInput
              label="Subject Line"
              value={form.subject_line}
              onChange={(v) => onFormChange({ ...form, subject_line: v })}
            />
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Body Template *
              </label>
              <textarea
                value={form.body_template}
                onChange={(e) => onFormChange({ ...form, body_template: e.target.value })}
                rows={8}
                required
                className="w-full px-3 py-2 text-sm rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange/50 resize-y font-mono"
                placeholder={t('admin.adminBanTracker.dearRecipientNameIAm')}
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <FormSelect
                label="Target Level"
                value={form.target_level}
                onChange={(v) =>
                  onFormChange({ ...form, target_level: v as LetterTemplateFormData['target_level'] })
                }
                options={TARGET_LEVELS.map((t) => ({ value: t.value, label: t.label }))}
              />
              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="template-active"
                  checked={form.is_active}
                  onChange={(e) => onFormChange({ ...form, is_active: e.target.checked })}
                  className="rounded border-earth-300 dark:border-earth-600 text-lsc-orange focus:ring-lsc-orange"
                />
                <label
                  htmlFor="template-active"
                  className="text-sm text-lsc-dark dark:text-lsc-cream"
                >
                  Active
                </label>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 transition-colors text-sm font-medium"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {editingId ? 'Update Template' : 'Create Template'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Template List */}
      {templates.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 p-8 text-center">
          <FileText className="w-8 h-8 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-2" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            No letter templates yet. Create one to get started with advocacy.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map((template) => (
            <div
              key={template.id}
              className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 overflow-hidden"
            >
              {/* Template header row */}
              {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
              <div
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-earth-50 dark:hover:bg-earth-700/30 transition-colors"
                onClick={() => onToggleExpand(template.id)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50 flex-shrink-0" />
                  <span className="font-medium text-lsc-dark dark:text-lsc-cream truncate">
                    {template.title}
                  </span>
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-full flex-shrink-0 ${targetLevelBadgeClasses(
                      template.target_level
                    )}`}
                  >
                    {template.target_level}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleActive(template)
                    }}
                    className="p-1.5 rounded-lg hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors"
                    title={template.is_active ? 'Deactivate' : 'Activate'}
                  >
                    {template.is_active ? (
                      <Eye className="w-4 h-4 text-green-600 dark:text-green-400" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60" />
                    )}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onEdit(template)
                    }}
                    className="p-1.5 rounded-lg hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors"
                    title="Edit"
                  >
                    <Edit className="w-4 h-4 text-lsc-dark/60 dark:text-lsc-cream/60" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onDelete(template.id)
                    }}
                    className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              </div>
              {/* Expanded content */}
              {expandedId === template.id && (
                <div className="border-t border-earth-200 dark:border-earth-700 p-4 bg-earth-50/50 dark:bg-earth-800/50">
                  {template.subject_line && (
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                      <span className="font-medium">Subject:</span> {template.subject_line}
                    </p>
                  )}
                  <pre className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 whitespace-pre-wrap font-mono bg-white dark:bg-earth-800 p-3 rounded-lg border border-earth-200 dark:border-earth-700 max-h-64 overflow-y-auto">
                    {template.body_template}
                  </pre>
                  <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">
                    Updated {formatDate(template.updated_at)}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// SHARED FORM COMPONENTS
// ============================================================================

function FormInput({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  required?: boolean
  placeholder?: string
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        className="w-full px-3 py-2 text-sm rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 dark:placeholder-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange/50"
      />
    </div>
  )
}

function FormSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 text-sm rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange/50"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  )
}