/**
 * Staff Author Application Review Queue
 * Review, schedule calls, and approve/defer/reject author applications
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AdminShell } from '../components/shells/AdminShell'
import {
  Users,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Download,
  ChevronDown,
  ChevronUp,
  Calendar,
  MessageSquare,
  Loader2,
  Phone,
} from 'lucide-react'
import {
  getApplicationQueue,
  scheduleReviewCall,
  recordCallNotes,
  markNoShow,
  decideApplication,
  getManuscriptDownloadUrl,
  CHECKLIST_LABELS,
  type StaffApplicationQueueItem,
} from '@/api/domains/content/indie-api'
import { getAccessToken } from '@/utils/tokenStore'
import { clean } from '@/lib/utils'
import ConfirmDialog from '@/components/ConfirmDialog'
import { t } from '@/i18n'

const STATUS_BADGES: Record<string, { label: string; color: string }> = {
  submitted: { label: 'New', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200' },
  resubmitted: { label: 'Resubmitted', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200' },
  call_scheduled: { label: 'Call Scheduled', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200' },
  call_completed: { label: 'Call Done', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
}

const CHECKLIST_KEYS = Object.keys(CHECKLIST_LABELS)

// ============================================================================
// Schedule Call Form
// ============================================================================

function ScheduleCallForm({ authorId, onDone }: { authorId: number; onDone: () => void }) {
  const [date, setDate] = useState('')
  const [url, setUrl] = useState('')

  const mut = useMutation({
    mutationFn: () => scheduleReviewCall(authorId, { scheduled_at: new Date(date).toISOString(), meeting_url: url }),
    onSuccess: onDone,
  })

  return (
    <div className="space-y-3 mt-3 p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-lsc-dark dark:text-lsc-cream mb-1">Date & Time</label>
          <input
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-1.5 rounded border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-800 text-sm text-lsc-dark dark:text-lsc-cream"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-lsc-dark dark:text-lsc-cream mb-1">Meeting Link</label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={t('placeholder.staffAuthorApplications.httpsmeetgooglecom')}
            className="w-full px-3 py-1.5 rounded border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-800 text-sm text-lsc-dark dark:text-lsc-cream"
          />
        </div>
      </div>
      <button
        onClick={() => mut.mutate()}
        disabled={!date || !url || mut.isPending}
        className="flex items-center gap-1.5 px-3 py-1.5 bg-lsc-orange text-white text-sm rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50"
      >
        {mut.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Calendar className="w-3 h-3" />}
        Schedule Call
      </button>
    </div>
  )
}

// ============================================================================
// Call Notes Form
// ============================================================================

function CallNotesForm({ authorId, onDone }: { authorId: number; onDone: () => void }) {
  const [notes, setNotes] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  const notesMut = useMutation({
    mutationFn: () => recordCallNotes(authorId, notes),
    onSuccess: onDone,
  })

  const noShowMut = useMutation({
    mutationFn: () => markNoShow(authorId),
    onSuccess: onDone,
  })

  return (
    <div className="space-y-3 mt-3 p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
      <div>
        <label className="block text-xs font-medium text-lsc-dark dark:text-lsc-cream mb-1">Call Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder={t('placeholder.staffAuthorApplications.howDidTheCall')}
          className="w-full px-3 py-1.5 rounded border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-800 text-sm text-lsc-dark dark:text-lsc-cream resize-y"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => notesMut.mutate()}
          disabled={!notes.trim() || notesMut.isPending}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:opacity-50"
        >
          {notesMut.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <MessageSquare className="w-3 h-3" />}
          Save Notes
        </button>
        <button
          onClick={() => setConfirmOpen(true)}
          disabled={noShowMut.isPending}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 text-sm rounded-lg hover:bg-red-200 disabled:opacity-50"
        >
          {noShowMut.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Phone className="w-3 h-3" />}
          No-Show
        </button>
      </div>
      <ConfirmDialog isOpen={confirmOpen} title="Mark as no-show?" message="This will mark the author as a no-show for their scheduled call." confirmText="Mark No-Show" confirmVariant="warning" onConfirm={() => { noShowMut.mutate(); setConfirmOpen(false) }} onCancel={() => setConfirmOpen(false)} />
    </div>
  )
}

// ============================================================================
// Decision Form (checklist + approve/defer/reject)
// ============================================================================

function DecisionForm({ authorId, onDone }: { authorId: number; onDone: () => void }) {
  const [checklist, setChecklist] = useState<Record<string, boolean>>(
    Object.fromEntries(CHECKLIST_KEYS.map((k) => [k, false]))
  )
  const [notes, setNotes] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [rejType, setRejType] = useState<'content_violation' | 'suspected_fraud'>('suspected_fraud')
  const [showReject, setShowReject] = useState(false)

  const allPassed = CHECKLIST_KEYS.every((k) => checklist[k])

  const mut = useMutation({
    mutationFn: (decision: 'approved' | 'deferred' | 'rejected') =>
      decideApplication(authorId, clean({
        checklist,
        decision,
        notes: notes.trim() || undefined,
        rejection_type: decision === 'rejected' ? rejType : undefined,
      })),
    onSuccess: onDone,
  })

  return (
    <div className="mt-3 p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg space-y-4">
      {/* Checklist */}
      <div>
        <h4 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">Publish-Readiness Checklist</h4>
        <div className="space-y-2">
          {CHECKLIST_KEYS.map((key) => (
            <label key={key} className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={checklist[key]}
                onChange={(e) => setChecklist((prev) => ({ ...prev, [key]: e.target.checked }))}
                className="w-4 h-4 rounded border-lsc-border text-green-600 focus:ring-green-500"
              />
              <span className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                {CHECKLIST_LABELS[key]}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-xs font-medium text-lsc-dark dark:text-lsc-cream mb-1">
          Notes for Author <span className="text-lsc-dark/40 dark:text-lsc-cream/60">(shown on deferral)</span>
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder={t('placeholder.staffAuthorApplications.anySpecificGuidanceFor')}
          className="w-full px-3 py-1.5 rounded border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-800 text-sm text-lsc-dark dark:text-lsc-cream resize-y"
        />
      </div>

      {/* Decision buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => mut.mutate('approved')}
          disabled={!allPassed || mut.isPending}
          title={allPassed ? 'Approve this author' : 'All checklist items must pass to approve'}
          className="flex items-center gap-1.5 px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {mut.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
          Approve
        </button>

        <button
          onClick={() => mut.mutate('deferred')}
          disabled={allPassed || mut.isPending}
          title={allPassed ? 'All items pass — use Approve instead' : 'Defer with failed checklist items'}
          className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 text-white text-sm font-medium rounded-lg hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Clock className="w-4 h-4" />
          Defer
        </button>

        {!showReject ? (
          <button
            onClick={() => setShowReject(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 text-sm font-medium rounded-lg hover:bg-red-200"
          >
            <XCircle className="w-4 h-4" />
            Reject
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <select
              value={rejType}
              onChange={(e) => setRejType(e.target.value as typeof rejType)}
              className="px-2 py-2 rounded border border-red-300 dark:border-red-700 bg-lsc-white dark:bg-earth-800 text-sm text-lsc-dark dark:text-lsc-cream"
            >
              <option value="suspected_fraud">Suspected Fraud</option>
              <option value="content_violation">Content Violation</option>
            </select>
            <button
              onClick={() => setConfirmOpen(true)}
              disabled={mut.isPending}
              className="flex items-center gap-1.5 px-3 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              Confirm Reject
            </button>
          </div>
        )}
      </div>
      <ConfirmDialog isOpen={confirmOpen} title="Reject application?" message="This is a hard rejection and cannot be undone." confirmText="Reject" confirmVariant="danger" onConfirm={() => { mut.mutate('rejected'); setConfirmOpen(false) }} onCancel={() => setConfirmOpen(false)} />
    </div>
  )
}

// ============================================================================
// Application Card
// ============================================================================

function ApplicationCard({
  app,
  isExpanded,
  onToggle,
  onRefresh,
}: {
  app: StaffApplicationQueueItem
  isExpanded: boolean
  onToggle: () => void
  onRefresh: () => void
}) {
  const badge = (STATUS_BADGES[app.application_status] ?? STATUS_BADGES.submitted)!

  const handleDownload = async () => {
    const token = getAccessToken()
    const res = await fetch(getManuscriptDownloadUrl(app.author_id), {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${app.pen_name}_manuscript.${app.manuscript_format || 'pdf'}`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
      {/* Collapsed header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-lsc-dark dark:text-lsc-cream">{app.pen_name}</span>
              <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">({app.patron_name})</span>
              <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
                {badge.label}
              </span>
            </div>
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-0.5">
              {app.manuscript_title || 'Untitled'} &middot; {app.days_waiting}d waiting
            </p>
          </div>
        </div>
        {isExpanded ? <ChevronUp className="w-4 h-4 text-lsc-dark/40" /> : <ChevronDown className="w-4 h-4 text-lsc-dark/40" />}
      </button>

      {/* Expanded content */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-lsc-border dark:border-earth-700">
          {/* Author Statement */}
          <div className="mt-4">
            <h4 className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 uppercase tracking-wide mb-1">Author Statement</h4>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 whitespace-pre-wrap">{app.author_statement}</p>
          </div>

          {/* Manuscript Info */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 space-x-3">
              {app.manuscript_format && <span>Format: {app.manuscript_format.toUpperCase()}</span>}
              {app.manuscript_page_count && <span>{app.manuscript_page_count} pages</span>}
              {app.manuscript_word_count && <span>{app.manuscript_word_count.toLocaleString()} words</span>}
            </div>
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm rounded-lg hover:bg-lsc-cream/80 dark:hover:bg-earth-600"
            >
              <Download className="w-3 h-3" />
              Download Manuscript
            </button>
          </div>

          {/* Call notes (if completed) */}
          {app.review_call_notes && (
            <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <h4 className="text-xs font-medium text-green-700 dark:text-green-300 mb-1">Call Notes</h4>
              <p className="text-sm text-green-800 dark:text-green-200">{app.review_call_notes}</p>
            </div>
          )}

          {/* Actions based on status */}
          {(app.application_status === 'submitted' || app.application_status === 'resubmitted') && (
            <ScheduleCallForm authorId={app.author_id} onDone={onRefresh} />
          )}

          {app.application_status === 'call_scheduled' && (
            <>
              {app.review_call_scheduled_at && (
                <div className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  <Calendar className="w-4 h-4" />
                  Scheduled: {new Date(app.review_call_scheduled_at).toLocaleString()}
                </div>
              )}
              <CallNotesForm authorId={app.author_id} onDone={onRefresh} />
            </>
          )}

          {app.application_status === 'call_completed' && (
            <DecisionForm authorId={app.author_id} onDone={onRefresh} />
          )}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Main Page
// ============================================================================

export default function StaffAuthorApplicationsPage(): React.ReactElement {
  const queryClient = useQueryClient()
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [page, setPage] = useState(1)

  const queueQuery = useQuery({
    queryKey: ['staff', 'author-applications', page],
    queryFn: () => getApplicationQueue(page),
  })

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['staff', 'author-applications'] })
  }

  const queue = queueQuery.data

  return (
    <AdminShell title="Author Applications">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="w-6 h-6 text-lsc-orange" />
            <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
              Author Applications
            </h1>
            {queue && queue.total > 0 && (
              <span className="px-2 py-0.5 bg-lsc-orange/10 text-lsc-orange text-sm font-medium rounded-full">
                {queue.total}
              </span>
            )}
          </div>
        </div>

        {/* Loading */}
        {queueQuery.isLoading && (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-lsc-dark/50 dark:text-lsc-cream/50" />
          </div>
        )}

        {/* Error */}
        {queueQuery.isError && (
          <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <p className="text-sm text-red-700 dark:text-red-300">Failed to load applications.</p>
          </div>
        )}

        {/* Empty state */}
        {queue && queue.items.length === 0 && (
          <div className="text-center py-16">
            <CheckCircle className="w-12 h-12 mx-auto mb-3 text-green-400" />
            <p className="text-lsc-dark/60 dark:text-lsc-cream/60">No applications to review right now.</p>
          </div>
        )}

        {/* Application cards */}
        {queue && queue.items.length > 0 && (
          <div className="space-y-3">
            {queue.items.map((app) => (
              <ApplicationCard
                key={app.author_id}
                app={app}
                isExpanded={expandedId === app.author_id}
                onToggle={() => setExpandedId(expandedId === app.author_id ? null : app.author_id)}
                onRefresh={handleRefresh}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {queue && queue.total > 20 && (
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1 text-sm rounded border border-lsc-border dark:border-earth-600 disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
              Page {page}
            </span>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={queue.items.length < 20}
              className="px-3 py-1 text-sm rounded border border-lsc-border dark:border-earth-600 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </AdminShell>
  )
}
