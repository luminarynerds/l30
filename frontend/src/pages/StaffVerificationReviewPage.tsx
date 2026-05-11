/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Staff Verification Review Queue
 * Review and act on author identity evidence submissions
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ShieldCheck,
  UserCheck,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  ExternalLink,
  Download,
  ChevronDown,
  ChevronUp,
  FileText,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getVerificationQueue,
  reviewEvidence,
  type VerificationQueueItem,
  type EvidenceType,
  type EvidenceStatus,
} from '@/api/verification-api'
import { useTranslation } from '@/i18n'
import { clean } from '@/lib/utils'
import { AdminShell } from '../components/shells/AdminShell'

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'

const EVIDENCE_TYPE_LABELS: Record<EvidenceType, string> = {
  government_id: 'Government ID',
  social_profile: 'Social Profile',
  publication_link: 'Publication Link',
}

const STATUS_BADGES: Record<EvidenceStatus, { label: string; color: string }> = {
  pending: { label: 'Pending', color: 'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900 dark:text-status-warning-200' },
  approved: { label: 'Approved', color: 'bg-status-success-100 text-status-success-700 dark:bg-status-success-900 dark:text-status-success-200' },
  rejected: { label: 'Rejected', color: 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900 dark:text-status-danger-200' },
  additional_needed: { label: 'Additional Needed', color: 'bg-status-warning-100 text-status-warning-700 dark:bg-status-warning-900 dark:text-status-warning-200' },
}

function QueueRow({ item }: { item: VerificationQueueItem }): React.ReactElement {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [expanded, setExpanded] = useState(false)
  const [reviewNotes, setReviewNotes] = useState('')
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const mutation = useMutation({
    mutationFn: (status: 'approved' | 'rejected' | 'additional_needed') =>
      reviewEvidence(item.id, clean({ status, notes: reviewNotes || undefined })),
    onSuccess: (_data, status) => {
      queryClient.invalidateQueries({ queryKey: ['indie', 'verification-queue'] })
      setMessage({ type: 'success', text: `Evidence ${status}.` })
      setReviewNotes('')
      setTimeout(() => setMessage(null), 4000)
    },
    onError: (err: Error) => setMessage({ type: 'error', text: err.message }),
  })

  const badge = STATUS_BADGES[item.status]

  return (
    <div className="border border-lsc-border dark:border-earth-700 rounded-lg overflow-hidden">
      {/* Row header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <UserCheck className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/50 flex-shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate" title={item.author_pen_name}>
              {item.author_pen_name}
            </p>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
              {EVIDENCE_TYPE_LABELS[item.evidence_type]}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className={clsx('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium', badge.color)}>
            {badge.label}
          </span>
          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
            {new Date(item.created_at).toLocaleDateString()}
          </span>
          {expanded ? <ChevronUp className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60" /> : <ChevronDown className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60" />}
        </div>
      </button>

      {/* Expanded details */}
      {expanded && (
        <div className="px-4 pb-4 border-t border-lsc-border dark:border-earth-700 space-y-3 pt-3">
          {/* Evidence details */}
          {item.url && (
            <div className="flex items-center gap-2">
              <ExternalLink className="w-4 h-4 text-lsc-blue flex-shrink-0" />
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-sm text-lsc-blue hover:underline truncate" title={item.url}>
                {item.url}
              </a>
            </div>
          )}
          {item.has_file && (
            <a
              href={`${API_BASE}/indie/verification/staff/evidence/${item.id}/file`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-lsc-blue hover:underline"
            >
              <Download className="w-4 h-4" />
              {t('verification.downloadFile', 'Download File')}
            </a>
          )}
          {item.notes && (
            <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <span className="font-medium">{t('verification.authorNotes', 'Author notes')}:</span> {item.notes}
            </div>
          )}

          {/* Message */}
          {message && (
            <div className={clsx(
              'p-2 rounded text-xs',
              message.type === 'success' ? 'bg-status-success-100 text-status-success-700 dark:bg-status-success-900 dark:text-status-success-200' : 'bg-status-danger-100 text-status-danger-700 dark:bg-status-danger-900 dark:text-status-danger-200',
            )}>
              {message.text}
            </div>
          )}

          {/* Review actions (only for pending items) */}
          {item.status === 'pending' && (
            <div className="space-y-2">
              <textarea
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                rows={2}
                placeholder={t('verification.reviewNotesPlaceholder', 'Add review notes (optional)...')}
                className="w-full rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream px-3 py-2 text-sm placeholder:text-lsc-dark/30 dark:placeholder:text-lsc-cream/30"
              />
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => mutation.mutate('approved')}
                  disabled={mutation.isPending}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-status-success-600 text-white hover:bg-status-success-700 disabled:opacity-50 transition-colors"
                >
                  {mutation.isPending ? <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                  {t('verification.approve', 'Approve')}
                </button>
                <button
                  onClick={() => mutation.mutate('rejected')}
                  disabled={mutation.isPending}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-status-danger-600 text-white hover:bg-status-danger-700 disabled:opacity-50 transition-colors"
                >
                  {mutation.isPending ? <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                  {t('verification.reject', 'Reject')}
                </button>
                <button
                  onClick={() => mutation.mutate('additional_needed')}
                  disabled={mutation.isPending}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-status-warning-500 text-white hover:bg-status-warning-600 disabled:opacity-50 transition-colors"
                >
                  {mutation.isPending ? <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" /> : <AlertCircle className="w-3.5 h-3.5" />}
                  {t('verification.requestAdditional', 'Request Additional')}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function StaffVerificationReviewPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()

  const queueQuery = useQuery({
    queryKey: ['indie', 'verification-queue'],
    queryFn: getVerificationQueue,
    enabled: !!user,
  })

  const queue = queueQuery.data ?? []

  return (

    <AdminShell title="Verification Review">    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <ShieldCheck className="w-6 h-6 text-lsc-green" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          {t('verification.staffQueueTitle', 'Verification Review Queue')}
        </h1>
      </div>

      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
        {t('verification.staffQueueDesc', 'Review author identity evidence submissions. Expand a row to view details and take action.')}
      </p>

      {/* Loading */}
      {queueQuery.isLoading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/50" />
        </div>
      )}

      {/* Empty state */}
      {!queueQuery.isLoading && queue.length === 0 && (
        <div className="text-center py-16">
          <FileText className="w-10 h-10 mx-auto text-lsc-dark/20 dark:text-lsc-cream/20 mb-3" />
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/50">
            {t('verification.queueEmpty', 'No pending verification evidence to review.')}
          </p>
        </div>
      )}

      {/* Queue list */}
      {queue.length > 0 && (
        <div className="space-y-2">
          {queue.map((item) => (
            <QueueRow key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  </AdminShell>
  )
}
