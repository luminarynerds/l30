import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Shield,
  AlertTriangle,
  FileWarning,
  Scale,
  Loader2,
  CheckCircle,
  XCircle,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Clock,
  History,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useTranslation } from '@/i18n'
import { clean } from '@/lib/utils'
import { StaffLayout } from '../components/staff/StaffLayout'
import {
  getStaffNotices,
  getNoticeAuditTrail,
  getAuthorStrikes,
  reviewNotice,
  restoreContent,
  type DmcaNoticeResponse,
  type DmcaNoticeStatus,
  type DmcaAuditLogResponse,
  type DmcaStrikeResponse,
} from '@/api/dmca-api'

// ── Status badge ───────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  approved: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  rejected: 'bg-sage-100 text-sage-800 dark:bg-sage-900/30 dark:text-sage-300',
  counter_filed: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  restored: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[status] || STATUS_COLORS.pending}`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}

// ── Audit trail panel ──────────────────────────────────────────

function AuditTrail({ noticeId }: { noticeId: number }) {
  const { t } = useTranslation()
  const { data, isLoading } = useQuery<DmcaAuditLogResponse[]>({
    queryKey: ['dmca-audit', noticeId],
    queryFn: () => getNoticeAuditTrail(noticeId),
  })

  if (isLoading) return <Loader2 className="w-4 h-4 animate-spin text-earth-400" />

  if (!data?.length) {
    return (
      <p className="text-sm text-earth-500 dark:text-earth-500 italic">
        {t('dmca.noAuditEntries', 'No audit entries yet')}
      </p>
    )
  }

  return (
    <div className="space-y-2">
      {data.map((entry) => (
        <div
          key={entry.id}
          className="flex items-start gap-2 text-sm border-l-2 border-earth-200 dark:border-earth-700 pl-3 py-1"
        >
          <History className="w-3.5 h-3.5 text-earth-400 mt-0.5 shrink-0" />
          <div>
            <span className="font-medium text-earth-700 dark:text-earth-300">{entry.action}</span>
            {entry.details && (
              <span className="text-earth-500 dark:text-earth-500"> &mdash; {entry.details}</span>
            )}
            <div className="text-xs text-earth-400 dark:text-earth-600">
              {new Date(entry.created_at).toLocaleString()}
              {entry.actor_id != null && <span> (actor #{entry.actor_id})</span>}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Strike count ───────────────────────────────────────────────

function _StrikeCount({ authorId }: { authorId?: number }) {
  const { t } = useTranslation()
  const { data } = useQuery<DmcaStrikeResponse[]>({
    queryKey: ['dmca-strikes', authorId],
    queryFn: () => getAuthorStrikes(authorId!),
    enabled: !!authorId,
  })

  if (!data) return null

  const active = data.filter((s) => s.is_active).length

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium ${
        active >= 3
          ? 'text-red-600 dark:text-red-400'
          : active > 0
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-earth-500'
      }`}
    >
      <AlertTriangle className="w-3.5 h-3.5" />
      {active} {t('dmca.activeStrikes', 'active strike(s)')}
    </span>
  )
}

// ── Notice detail row ──────────────────────────────────────────

function NoticeRow({ notice }: { notice: DmcaNoticeResponse }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [expanded, setExpanded] = useState(false)
  const [showAudit, setShowAudit] = useState(false)
  const [notes, setNotes] = useState('')

  const review = useMutation({
    mutationFn: (decision: 'approved' | 'rejected') =>
      reviewNotice(notice.id, clean({ decision, notes: notes || undefined })),
    onSuccess: (_, decision) => {
      toast.success(
        decision === 'approved'
          ? t('dmca.noticeApproved', 'Takedown approved')
          : t('dmca.noticeRejected', 'Notice rejected')
      )
      setNotes('')
      queryClient.invalidateQueries({ queryKey: ['dmca-staff-notices'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('dmca.reviewError', 'Review failed'))
    },
  })

  const restore = useMutation({
    mutationFn: () => restoreContent(notice.id),
    onSuccess: () => {
      toast.success(t('dmca.contentRestored', 'Content restored successfully'))
      queryClient.invalidateQueries({ queryKey: ['dmca-staff-notices'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('dmca.restoreError', 'Restore failed'))
    },
  })

  const canReview = notice.status === 'pending'
  const canRestore = notice.status === 'counter_filed'

  return (
    <div className="border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
      {/* Header row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left bg-lsc-white dark:bg-earth-800 hover:bg-earth-50 dark:hover:bg-earth-750 transition-colors"
      >
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-earth-400 shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 text-earth-400 shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-earth-900 dark:text-earth-100 truncate">
              #{notice.id} &mdash; {notice.original_work_title}
            </span>
            <StatusBadge status={notice.status} />
          </div>
          <div className="text-xs text-earth-500 dark:text-earth-500 mt-0.5">
            {t('dmca.by', 'by')} {notice.complainant_name} &middot;{' '}
            {new Date(notice.created_at).toLocaleDateString()}
            {notice.ebook_title && (
              <>
                {' '}&middot; {t('dmca.ebook', 'Ebook')}: {notice.ebook_title}
              </>
            )}
          </div>
        </div>
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="px-4 pb-4 bg-earth-50 dark:bg-earth-900 border-t border-lsc-border dark:border-earth-700 space-y-4">
          {/* Notice info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 text-sm">
            <div>
              <span className="text-earth-500 dark:text-earth-500">{t('dmca.complainant', 'Complainant')}:</span>{' '}
              <span className="text-earth-900 dark:text-earth-100">{notice.complainant_name}</span>
            </div>
            <div>
              <span className="text-earth-500 dark:text-earth-500">{t('dmca.email', 'Email')}:</span>{' '}
              <span className="text-earth-900 dark:text-earth-100">{notice.complainant_email}</span>
            </div>
            <div>
              <span className="text-earth-500 dark:text-earth-500">{t('dmca.ebookId', 'Ebook ID')}:</span>{' '}
              <span className="text-earth-900 dark:text-earth-100">{notice.ebook_id}</span>
            </div>
            {notice.original_work_url && (
              <div>
                <span className="text-earth-500 dark:text-earth-500">{t('dmca.originalUrl', 'Original URL')}:</span>{' '}
                <a
                  href={notice.original_work_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-lsc-orange hover:underline"
                >
                  {notice.original_work_url}
                </a>
              </div>
            )}
          </div>

          {notice.reviewer_notes && (
            <div className="text-sm p-3 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
              <span className="text-earth-500 dark:text-earth-500 font-medium">
                {t('dmca.reviewerNotes', 'Reviewer Notes')}:
              </span>{' '}
              <span className="text-earth-700 dark:text-earth-300">{notice.reviewer_notes}</span>
            </div>
          )}

          {/* Actions */}
          {canReview && (
            <div className="space-y-3">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('dmca.notesPlaceholder', 'Review notes (optional)...')}
                rows={2}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 text-sm focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => review.mutate('approved')}
                  disabled={review.isPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {review.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle className="w-4 h-4" />
                  )}
                  {t('dmca.approveTakedown', 'Approve Takedown')}
                </button>
                <button
                  onClick={() => review.mutate('rejected')}
                  disabled={review.isPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sage-600 text-white text-sm font-medium hover:bg-sage-700 transition-colors disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" />
                  {t('dmca.rejectNotice', 'Reject Notice')}
                </button>
              </div>
            </div>
          )}

          {canRestore && (
            <button
              onClick={() => restore.mutate()}
              disabled={restore.isPending}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {restore.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RotateCcw className="w-4 h-4" />
              )}
              {t('dmca.restoreContent', 'Restore Content')}
            </button>
          )}

          {/* Audit trail toggle */}
          <div>
            <button
              onClick={() => setShowAudit(!showAudit)}
              className="flex items-center gap-1.5 text-sm text-earth-600 dark:text-earth-400 hover:text-lsc-orange transition-colors"
            >
              <Clock className="w-4 h-4" />
              {showAudit
                ? t('dmca.hideAudit', 'Hide Audit Trail')
                : t('dmca.showAudit', 'Show Audit Trail')}
            </button>
            {showAudit && (
              <div className="mt-3">
                <AuditTrail noticeId={notice.id} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main page ──────────────────────────────────────────────────

export default function StaffDmcaReviewPage() {
  const { t } = useTranslation()
  const [statusFilter, setStatusFilter] = useState<DmcaNoticeStatus | ''>('')
  const [page, setPage] = useState(1)
  const pageSize = 20

  const { data, isLoading } = useQuery({
    queryKey: ['dmca-staff-notices', statusFilter, page],
    queryFn: () =>
      getStaffNotices(clean({
        status: statusFilter || undefined,
        page,
        page_size: pageSize,
      })),
    staleTime: 30_000,
  })

  const notices = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / pageSize)

  return (
    <StaffLayout>
      <div className="max-w-5xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <FileWarning className="w-8 h-8 text-lsc-orange" />
          <div>
            <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-100">
              {t('dmca.staffTitle', 'DMCA Takedown Review')}
            </h1>
            <p className="text-sm text-earth-600 dark:text-earth-400">
              {t('dmca.staffSubtitle', 'Review and manage copyright infringement notices')}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 mb-4">
          <Scale className="w-4 h-4 text-earth-400" />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as DmcaNoticeStatus | '')
              setPage(1)
            }}
            className="px-3 py-1.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-sm text-earth-900 dark:text-earth-100 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
          >
            <option value="">{t('dmca.allStatuses', 'All Statuses')}</option>
            <option value="pending">{t('dmca.statusPending', 'Pending')}</option>
            <option value="approved">{t('dmca.statusApproved', 'Approved')}</option>
            <option value="rejected">{t('dmca.statusRejected', 'Rejected')}</option>
            <option value="counter_filed">{t('dmca.statusCounterFiled', 'Counter Filed')}</option>
            <option value="restored">{t('dmca.statusRestored', 'Restored')}</option>
          </select>
          <span className="text-sm text-earth-500 dark:text-earth-500">
            {total} {t('dmca.notices', 'notice(s)')}
          </span>
        </div>

        {/* List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
          </div>
        ) : notices.length === 0 ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-12 text-center">
            <Shield className="w-12 h-12 text-earth-300 dark:text-earth-600 mx-auto mb-3" />
            <p className="text-earth-500 dark:text-earth-500">
              {t('dmca.noNotices', 'No DMCA notices found')}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notices.map((notice) => (
              <NoticeRow key={notice.id} notice={notice} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-lsc-border dark:border-earth-700 text-sm text-earth-700 dark:text-earth-300 hover:bg-earth-50 dark:hover:bg-earth-750 disabled:opacity-40"
            >
              {t('common.previous', 'Previous')}
            </button>
            <span className="text-sm text-earth-600 dark:text-earth-400">
              {page} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-lsc-border dark:border-earth-700 text-sm text-earth-700 dark:text-earth-300 hover:bg-earth-50 dark:hover:bg-earth-750 disabled:opacity-40"
            >
              {t('common.next', 'Next')}
            </button>
          </div>
        )}
      </div>
    </StaffLayout>
  )
}
