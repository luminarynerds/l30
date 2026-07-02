/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Download, Shield, Eye, BarChart3, AlertTriangle, FileSearch,
  Loader2, Search, Upload, CheckCircle, XCircle, ChevronDown, ChevronUp,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell'
import { useTranslation} from '@/i18n'
import {
  downloadsApi, watermarkApi, accessibilityApi,
  type DownloadAnomaly, type WatermarkTraceResult, type AccessibilityReport,
} from '@/api/download-tracking-api'

type Tab = 'stats' | 'anomalies' | 'watermark' | 'accessibility'

const TABS: { key: Tab; label: string; icon: typeof Download }[] = [
  { key: 'stats', label: 'Download Stats', icon: BarChart3 },
  { key: 'anomalies', label: 'Anomalies', icon: AlertTriangle },
  { key: 'watermark', label: 'Watermark Trace', icon: FileSearch },
  { key: 'accessibility', label: 'Accessibility', icon: Eye },
]

// ── Stat Card ──

function StatCard({ label, value, icon: Icon }: { label: string; value: string | number; icon: typeof Download }) {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700">
      <div className="flex items-center gap-2 text-sm text-earth-600 dark:text-earth-400">
        <Icon className="h-4 w-4" /> {label}
      </div>
      <div className="text-2xl font-bold text-lsc-header dark:text-earth-50 mt-1">{value}</div>
    </div>
  )
}

// ── Tab 1: Download Stats ──

function DownloadStatsTab() {
  const { t } = useTranslation()
  const [ebookId, setEbookId] = useState('')
  const { data: stats, isLoading } = useQuery({
    queryKey: ['download-stats'],
    queryFn: downloadsApi.getStats,
    staleTime: 60_000,
  })
  const { data: ebookStats, isFetching: ebookLoading } = useQuery({
    queryKey: ['download-ebook-stats', ebookId],
    queryFn: () => downloadsApi.getEbookStats(Number(ebookId)),
    enabled: /^\d+$/.test(ebookId),
    staleTime: 30_000,
  })

  if (isLoading) return <Loading />

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label={t('monitoring.totalDownloads', 'Total Downloads')} value={stats?.total_downloads ?? 0} icon={Download} />
        <StatCard label={t('monitoring.uniqueUsers', 'Unique Users')} value={stats?.unique_users ?? 0} icon={Shield} />
        <StatCard label={t('monitoring.uniqueEbooks', 'Unique eBooks')} value={stats?.unique_ebooks ?? 0} icon={BarChart3} />
        <StatCard label={t('monitoring.periodDays', 'Period (days)')} value={stats?.period_days ?? 0} icon={Eye} />
      </div>

      <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-4">
        <h3 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
          {t('monitoring.perEbookStats', 'Per-Ebook Stats')}
        </h3>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-earth-600" />
            <input
              type="text"
              placeholder={t('monitoring.enterEbookId', 'Enter ebook ID...')}
              value={ebookId}
              onChange={(e) => setEbookId(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-sm text-earth-800 dark:text-earth-100"
            />
          </div>
        </div>
        {ebookLoading && <Loader2 className="h-5 w-5 motion-safe:animate-spin mt-3 text-earth-600" />}
        {ebookStats && (
          <div className="grid grid-cols-3 gap-4 mt-4">
            <StatCard label={t('monitoring.totalDownloads', 'Total Downloads')} value={ebookStats.total_downloads} icon={Download} />
            <StatCard label={t('monitoring.uniqueUsers', 'Unique Users')} value={ebookStats.unique_users} icon={Shield} />
            <StatCard label={t('monitoring.periodDays', 'Period (days)')} value={ebookStats.period_days} icon={Eye} />
          </div>
        )}
      </div>
    </div>
  )
}

// ── Tab 2: Anomalies ──

const ANOMALY_COLORS: Record<string, string> = {
  rapid_downloads: 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900/30 dark:text-status-danger-400',
  multiple_ips: 'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-400',
  excessive_volume: 'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-400',
}

function AnomaliesTab() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [expanded, setExpanded] = useState<number | null>(null)
  const [reviewId, setReviewId] = useState<number | null>(null)
  const [reviewNotes, setReviewNotes] = useState('')

  const { data: anomalies, isLoading } = useQuery({
    queryKey: ['download-anomalies'],
    queryFn: downloadsApi.getAnomalies,
    staleTime: 30_000,
  })

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'reviewed' | 'dismissed' }) =>
      downloadsApi.reviewAnomaly(id, { status, notes: reviewNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['download-anomalies'] })
      setReviewId(null)
      setReviewNotes('')
    },
  })

  if (isLoading) return <Loading />
  if (!anomalies?.length) return <Empty message={t('monitoring.noAnomalies', 'No open anomalies')} />

  return (
    <div className="space-y-2">
      {anomalies.map((a: DownloadAnomaly) => (
        <div key={a.id} className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
          <button
            type="button"
            className="flex w-full items-center justify-between p-4 text-left cursor-pointer"
            onClick={() => setExpanded(expanded === a.id ? null : a.id)}
            aria-expanded={expanded === a.id}
          >
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-4 w-4 text-earth-600" />
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ANOMALY_COLORS[a.anomaly_type] || ''}`}>
                {a.anomaly_type.replace(/_/g, ' ')}
              </span>
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                {t('monitoring.ebook', 'Ebook')} #{a.ebook_id}
              </span>
              <span className="text-xs text-earth-600">{new Date(a.created_at).toLocaleDateString()}</span>
            </div>
            {expanded === a.id ? <ChevronUp className="h-4 w-4 text-earth-600" /> : <ChevronDown className="h-4 w-4 text-earth-600" />}
          </button>

          {expanded === a.id && (
            <div className="px-4 pb-4 border-t border-earth-100 dark:border-earth-700 pt-3 space-y-3">
              <pre className="text-xs bg-earth-50 dark:bg-earth-900 p-3 rounded overflow-x-auto text-lsc-dark/70 dark:text-lsc-cream/70">
                {JSON.stringify(a.details, null, 2)}
              </pre>

              {reviewId === a.id ? (
                <div className="space-y-2">
                  <textarea
                    placeholder={t('monitoring.reviewNotes', 'Notes...')}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    className="w-full text-sm p-2 rounded border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-earth-800 dark:text-earth-100"
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => reviewMutation.mutate({ id: a.id, status: 'reviewed' })}
                      disabled={reviewMutation.isPending}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 rounded bg-status-success-600 text-white hover:bg-status-success-700 disabled:opacity-50"
                    >
                      <CheckCircle className="h-3 w-3" /> {t('monitoring.markReviewed', 'Mark Reviewed')}
                    </button>
                    <button
                      onClick={() => reviewMutation.mutate({ id: a.id, status: 'dismissed' })}
                      disabled={reviewMutation.isPending}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 rounded bg-earth-200 dark:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-300"
                    >
                      <XCircle className="h-3 w-3" /> {t('monitoring.dismiss', 'Dismiss')}
                    </button>
                    <button
                      onClick={() => { setReviewId(null); setReviewNotes('') }}
                      className="text-xs px-3 py-1.5 text-earth-600 hover:text-earth-700"
                    >
                      {t('monitoring.cancel', 'Cancel')}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setReviewId(a.id)}
                  className="text-xs px-3 py-1.5 rounded border border-lsc-border dark:border-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-50 dark:hover:bg-earth-700"
                >
                  {t('monitoring.review', 'Review')}
                </button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// ── Tab 3: Watermark Trace ──

function WatermarkTraceTab() {
  const { t } = useTranslation()
  const [dragOver, setDragOver] = useState(false)
  const [result, setResult] = useState<WatermarkTraceResult | null>(null)

  const traceMutation = useMutation({
    mutationFn: watermarkApi.traceFile,
    onSuccess: setResult,
  })

  const handleFile = useCallback((file: File) => {
    setResult(null)
    traceMutation.mutate(file)
  }, [traceMutation])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  return (
    <div className="space-y-6">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={`border-2 border-dashed rounded-lg p-10 text-center transition-colors ${
          dragOver
            ? 'border-lsc-rose bg-status-warning-50 dark:bg-status-warning-900/10'
            : 'border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-800'
        }`}
      >
        <Upload className="h-8 w-8 mx-auto text-earth-600 mb-3" />
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
          {t('monitoring.dropFile', 'Drag & drop a file here, or click to browse')}
        </p>
        <label className="inline-block cursor-pointer text-sm px-4 py-2 rounded bg-lsc-rose text-white hover:bg-status-warning-600">
          {t('monitoring.browseFiles', 'Browse Files')}
          <input type="file" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]) }} />
        </label>
      </div>

      {traceMutation.isPending && <Loading />}
      {traceMutation.isError && (
        <div className="text-sm text-status-danger-600 dark:text-status-danger-400">
          {t('monitoring.traceFailed', 'Watermark trace failed. Please try again.')}
        </div>
      )}

      {result && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center gap-2">
            <Shield className="h-4 w-4 text-status-success-500" /> {t('monitoring.traceResults', 'Trace Results')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {([
              ['Watermark ID', result.watermark_id],
              ['Patron Hash', result.patron_hash],
              ['User Email', result.user_email],
              ['Ebook Title', result.ebook_title],
              ['Ebook ID', result.ebook_id],
              ['Borrow ID', result.borrow_id],
              ['File Format', result.file_format],
              ['File SHA-256', result.file_sha256],
            ] as [string, string | number][]).map(([label, value]) => (
              <div key={label}>
                <span className="text-earth-600 dark:text-earth-400 text-xs">{label}</span>
                <p className="text-earth-800 dark:text-earth-100 font-mono text-xs break-all">{value}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Tab 4: Accessibility ──

function scoreColor(score: number) {
  if (score < 50) return 'text-status-danger-500'
  if (score < 80) return 'text-status-warning-700'
  return 'text-status-success-600'
}

function scoreBg(score: number) {
  if (score < 50) return 'bg-status-danger-500'
  if (score < 80) return 'bg-status-warning-500'
  return 'bg-status-success-500'
}

const SEVERITY_BADGE: Record<string, string> = {
  critical: 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900/30 dark:text-status-danger-400',
  serious: 'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-400',
  minor: 'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900/30 dark:text-status-warning-400',
}

function AccessibilityTab() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [ebookId, setEbookId] = useState('')
  const [overrideScore, setOverrideScore] = useState('')
  const [overrideReason, setOverrideReason] = useState('')
  const [showOverride, setShowOverride] = useState(false)

  const validId = /^\d+$/.test(ebookId) ? Number(ebookId) : null

  const { data: report, isFetching } = useQuery<AccessibilityReport>({
    queryKey: ['accessibility-report', ebookId],
    queryFn: () => accessibilityApi.getReport(validId!),
    enabled: validId !== null,
    staleTime: 30_000,
  })

  const recheckMutation = useMutation({
    mutationFn: () => accessibilityApi.recheck(validId!),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accessibility-report', ebookId] }),
    onError: () => toast.error(t('toast.staffDownloadMonitor.failedToRecheckDownload')),
  })

  const overrideMutation = useMutation({
    mutationFn: () => accessibilityApi.override(validId!, { score: Number(overrideScore), reason: overrideReason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accessibility-report', ebookId] })
      setShowOverride(false)
      setOverrideScore('')
      setOverrideReason('')
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-earth-600" />
          <input
            type="text"
            placeholder={t('monitoring.enterEbookId', 'Enter ebook ID...')}
            value={ebookId}
            onChange={(e) => setEbookId(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-sm text-earth-800 dark:text-earth-100"
          />
        </div>
      </div>

      {isFetching && <Loading />}

      {report && !isFetching && (
        <div className="space-y-4">
          {/* Score gauge */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-6 flex items-center gap-6">
            <div className="relative w-24 h-24">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="8" className="text-earth-200 dark:text-earth-700" />
                <circle
                  cx="50" cy="50" r="42" fill="none" strokeWidth="8"
                  strokeDasharray={`${(report.score / 100) * 264} 264`}
                  strokeLinecap="round"
                  className={scoreBg(report.score)}
                />
              </svg>
              <span className={`absolute inset-0 flex items-center justify-center text-2xl font-bold ${scoreColor(report.score)}`}>
                {report.score}
              </span>
            </div>
            <div>
              <h3 className="font-serif text-lg font-semibold text-earth-800 dark:text-earth-100">
                {t('monitoring.accessibilityScore', 'Accessibility Score')}
              </h3>
              <p className="text-xs text-earth-600 mt-1">
                {t('monitoring.checkedAt', 'Checked')}: {new Date(report.checked_at).toLocaleString()}
              </p>
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => recheckMutation.mutate()}
                  disabled={recheckMutation.isPending}
                  className="text-xs px-3 py-1.5 rounded bg-lsc-rose text-white hover:bg-status-warning-600 disabled:opacity-50"
                >
                  {recheckMutation.isPending ? t('monitoring.rechecking', 'Rechecking...') : t('monitoring.recheck', 'Recheck')}
                </button>
                <button
                  onClick={() => setShowOverride(!showOverride)}
                  className="text-xs px-3 py-1.5 rounded border border-lsc-border dark:border-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-50 dark:hover:bg-earth-700"
                >
                  {t('monitoring.overrideScore', 'Override Score')}
                </button>
              </div>
            </div>
          </div>

          {/* Override form */}
          {showOverride && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-4 space-y-3">
              <h4 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                {t('monitoring.overrideScoreAdmin', 'Override Score (Admin)')}
              </h4>
              <input
                type="number" min="0" max="100"
                placeholder={t('placeholder.staffDownloadMonitor.score0100')}
                value={overrideScore}
                onChange={(e) => setOverrideScore(e.target.value)}
                className="w-32 text-sm p-2 rounded border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-earth-800 dark:text-earth-100"
              />
              <textarea
                placeholder={t('monitoring.overrideReason', 'Reason for override...')}
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                className="w-full text-sm p-2 rounded border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-earth-800 dark:text-earth-100"
                rows={2}
              />
              <button
                onClick={() => overrideMutation.mutate()}
                disabled={overrideMutation.isPending || !overrideScore || !overrideReason}
                className="text-xs px-3 py-1.5 rounded bg-status-danger-600 text-white hover:bg-status-danger-700 disabled:opacity-50"
              >
                {t('monitoring.confirmOverride', 'Confirm Override')}
              </button>
            </div>
          )}

          {/* Violations */}
          {report.violations.length > 0 ? (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
              <div className="p-4 border-b border-earth-100 dark:border-earth-700">
                <h3 className="text-sm font-semibold text-lsc-dark/70 dark:text-lsc-cream/70">
                  {t('monitoring.violations', 'Violations')} ({report.violations.length})
                </h3>
              </div>
              <div className="divide-y divide-earth-100 dark:divide-earth-700">
                {report.violations.map((v, i) => (
                  <div key={v.id || i} className="p-4 flex items-start gap-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${SEVERITY_BADGE[v.severity] || ''}`}>
                      {v.severity}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm text-earth-800 dark:text-earth-100">{v.description}</p>
                      {v.element && (
                        <code className="text-xs text-earth-600 dark:text-earth-400 font-mono mt-1 block break-all">{v.element}</code>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <Empty message={t('monitoring.noViolations', 'No accessibility violations found')} />
          )}
        </div>
      )}
    </div>
  )
}

// ── Shared Components ──

function Loading() {
  return <div className="text-center py-12"><Loader2 className="h-8 w-8 motion-safe:animate-spin mx-auto text-earth-600" /></div>
}

function Empty({ message }: { message: string }) {
  return (
    <div className="text-center py-12 text-sm text-earth-600">
      <CheckCircle className="h-6 w-6 mx-auto mb-2 text-earth-300" />
      {message}
    </div>
  )
}

// ── Main Page ──

export default function StaffDownloadMonitorPage() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<Tab>('stats')

  return (
    <AdminShell title="Download Monitor">
      <div className="space-y-6">
        {/* StaffLayout (via AdminShell title) already emits the page <h1>; this is a styled visual title only, demoted to avoid a duplicate h1. */}
        <p className="text-2xl font-serif font-bold text-lsc-header dark:text-earth-50 flex items-center gap-2">
          <Download className="h-6 w-6" /> {t('monitoring.title', 'Download Monitor')}
        </p>

        {/* Tab bar */}
        <div className="flex gap-1 border-b border-lsc-border dark:border-earth-700">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-colors ${
                activeTab === key
                  ? 'text-lsc-rose border-b-2 border-lsc-rose'
                  : 'text-earth-600 dark:text-earth-400 hover:text-earth-700 dark:hover:text-earth-200'
              }`}
            >
              <Icon className="h-4 w-4" /> {t(`monitoring.tab.${key}`, label)}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === 'stats' && <DownloadStatsTab />}
        {activeTab === 'anomalies' && <AnomaliesTab />}
        {activeTab === 'watermark' && <WatermarkTraceTab />}
        {activeTab === 'accessibility' && <AccessibilityTab />}
      </div>
    </AdminShell>
  )
}
