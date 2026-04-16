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
  RefreshCw,
  Loader2,
  FileText,
} from 'lucide-react'
import toast from 'react-hot-toast'

import { useAuth } from '../contexts/AuthContext'
import { AdminShell } from '../components/shells/AdminShell';
import api from '@/lib/api-client'
import { useTranslation} from '@/i18n'
import ConfirmDialog from "@/components/ConfirmDialog"
import { formatDate } from '@/components/ban-tracker/ban-tracker-data'
import { MatchesTab } from '@/components/ban-tracker/MatchesTab'
import { AllReportsTab } from '@/components/ban-tracker/AllReportsTab'
import { LetterTemplatesTab } from '@/components/ban-tracker/LetterTemplatesTab'
import type {
  AdminBanStats,
  BanReportMatch,
  AdminBanReport,
  AlertCount,
  SyncStatus,
  LetterTemplate,
  PaginatedResponse,
  BanReportFormData,
  LetterTemplateFormData,
  TabType,
} from '@/components/ban-tracker/types'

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

export default function AdminBanTrackerPage() {
  const { t } = useTranslation()
  const { user } = useAuth()

  const [activeTab, setActiveTab] = useState<TabType>('matches')

  const [stats, setStats] = useState<AdminBanStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)

  const [matches, setMatches] = useState<BanReportMatch[]>([])
  const [matchesLoading, setMatchesLoading] = useState(false)
  const [alertCount, setAlertCount] = useState(0)

  const [reports, setReports] = useState<AdminBanReport[]>([])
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

  const [templates, setTemplates] = useState<LetterTemplate[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(false)
  const [showTemplateForm, setShowTemplateForm] = useState(false)
  const [editingTemplateId, setEditingTemplateId] = useState<number | null>(null)
  const [templateForm, setTemplateForm] = useState<LetterTemplateFormData>(EMPTY_TEMPLATE_FORM)
  const [templateSubmitting, setTemplateSubmitting] = useState(false)
  const [expandedTemplateId, setExpandedTemplateId] = useState<number | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)

  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null)
  const [syncing, setSyncing] = useState(false)

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'

  const fetchStats = useCallback(async () => {
    setStatsLoading(true)
    try {
      const data = await api.get(`${API_BASE}/ban-tracker/reports/stats`)
      setStats(data as AdminBanStats)
    } catch {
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
      )) as PaginatedResponse<AdminBanReport>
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

  useEffect(() => {
    fetchStats()
    fetchAlertCount()
    if (isAdmin) fetchSyncStatus()
  }, [fetchStats, fetchAlertCount, fetchSyncStatus, isAdmin])

  useEffect(() => {
    if (activeTab === 'matches') fetchMatches()
    else if (activeTab === 'all') fetchReports()
    else if (activeTab === 'templates') fetchTemplates()
  }, [activeTab, fetchMatches, fetchReports, fetchTemplates])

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

  if (!user || !['admin', 'super_admin', 'staff'].includes(user.role)) {
    return (
      <AdminShell title="Ban Tracker">
        <div className="flex items-center justify-center h-64">
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            You do not have permission to view this page.
          </p>
        </div>
      </AdminShell>
    )
  }

  return (
    <AdminShell title="Ban Tracker">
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
    </AdminShell>
  )
}
