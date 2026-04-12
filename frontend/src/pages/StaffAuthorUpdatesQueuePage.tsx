/**
 * StaffAuthorUpdatesQueuePage
 * Staff approval queue for author updates.
 * Preview, approve, reject with note.
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle,
  XCircle,
  Loader2,
  AlertCircle,
  Megaphone,
  Eye,
  Send,
} from 'lucide-react'
import {
  getPendingUpdates,
  approveUpdate,
  rejectUpdate,
  type AuthorUpdateResponse,
} from '@/api/domains/content/indie-engagement-api'
import AuthorUpdateCard from '@/components/indie/AuthorUpdateCard'
import toast from 'react-hot-toast'
import { StaffLayout } from '../components/staff/StaffLayout'
import { t } from '@/i18n'

export default function StaffAuthorUpdatesQueuePage(): React.ReactElement {
  const queryClient = useQueryClient()
  const [previewId, setPreviewId] = useState<number | null>(null)
  const [rejectingId, setRejectingId] = useState<number | null>(null)
  const [rejectNote, setRejectNote] = useState('')

  const { data: updates, isLoading, error } = useQuery({
    queryKey: ['staff-pending-updates'],
    queryFn: getPendingUpdates,
  })

  const approveMutation = useMutation({
    mutationFn: approveUpdate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-pending-updates'] })
      toast.success(t('toast.staffAuthorUpdatesQueue.updateApprovedAndPublished'))
    },
    onError: (err: Error) => toast.error(err.message || t('toast.staffAudiobookReview.failedToApprove')),
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, note }: { id: number; note: string }) =>
      rejectUpdate(id, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-pending-updates'] })
      setRejectingId(null)
      setRejectNote('')
      toast.success(t('toast.staffAuthorUpdatesQueue.updateRejected'))
    },
    onError: (err: Error) => toast.error(err.message || t('toast.staffAudiobookReview.failedToReject')),
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Error Loading Queue
        </h1>
      </div>
    )
  }

  return (

    <StaffLayout title="Author Updates Queue">    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
          <Megaphone className="w-6 h-6 text-lsc-orange" />
          Author Updates Queue
        </h1>
        <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
          {updates?.length || 0} pending
        </span>
      </div>

      {/* Queue */}
      {updates && updates.length > 0 ? (
        <div className="space-y-4">
          {updates.map((update: AuthorUpdateResponse) => (
            <div
              key={update.id}
              className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5"
            >
              {/* Update header */}
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                    {update.author.pen_name}
                  </span>
                  <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 ml-2">
                    {update.update_type.label}
                  </span>
                  <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 ml-2">
                    {new Date(update.created_at).toLocaleDateString()}
                  </span>
                </div>
                <button
                  onClick={() => setPreviewId(previewId === update.id ? null : update.id)}
                  className="flex items-center gap-1 text-xs text-lsc-orange hover:underline"
                >
                  <Eye className="w-3 h-3" />
                  {previewId === update.id ? 'Hide' : 'Preview'}
                </button>
              </div>

              {/* Title + body preview */}
              {update.title && (
                <h3 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-1">
                  {update.title}
                </h3>
              )}
              <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 line-clamp-3" title={update.body}>
                {update.body}
              </p>

              {/* Full preview */}
              {previewId === update.id && (
                <div className="mt-4 p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                  <h4 className="text-xs font-medium text-lsc-dark/50 dark:text-lsc-cream/50 mb-2 uppercase tracking-wider">
                    Preview as patron
                  </h4>
                  <AuthorUpdateCard update={update} showAuthor />
                </div>
              )}

              {/* Reject form */}
              {rejectingId === update.id && (
                <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg space-y-3">
                  <label
                    htmlFor={`reject-note-${update.id}`}
                    className="block text-sm font-medium text-red-700 dark:text-red-300"
                  >
                    Rejection note (sent to author)
                  </label>
                  <textarea
                    id={`reject-note-${update.id}`}
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    rows={3}
                    placeholder={t('placeholder.staffAuthorUpdatesQueue.explainWhyThisUpdate')}
                    className="w-full px-3 py-2 rounded-lg border border-red-300 dark:border-red-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        rejectMutation.mutate({ id: update.id, note: rejectNote })
                      }
                      disabled={!rejectNote.trim() || rejectMutation.isPending}
                      className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium disabled:opacity-50 flex items-center gap-2"
                    >
                      {rejectMutation.isPending ? (
                        <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      Send Rejection
                    </button>
                    <button
                      onClick={() => { setRejectingId(null); setRejectNote('') }}
                      className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              {rejectingId !== update.id && (
                <div className="flex gap-2 mt-4 pt-3 border-t border-lsc-border/50 dark:border-earth-700/50">
                  <button
                    onClick={() => approveMutation.mutate(update.id)}
                    disabled={approveMutation.isPending}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Approve
                  </button>
                  <button
                    onClick={() => setRejectingId(update.id)}
                    className="flex items-center gap-2 px-4 py-2 border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 rounded-lg text-sm font-medium hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl">
          <CheckCircle className="w-12 h-12 mx-auto mb-3 text-green-500" />
          <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-1">
            All caught up!
          </h2>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
            No author updates pending review.
          </p>
        </div>
      )}
    </div>
  </StaffLayout>
  )
}
