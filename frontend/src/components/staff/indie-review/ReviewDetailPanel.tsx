/* eslint-disable react-hooks/set-state-in-effect */
/**
 * ReviewDetailPanel - Expanded detail view for reviewing a single indie ebook
 * Contains ebook detail query, review submission mutation, and local form state
 */
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Star,
  Loader2,
  MessageSquare,
  RotateCcw,
  Plus,
  X,
  Pencil,
  Check,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from '@/utils/helpers'
import { formatGenre } from '@/utils/format-utils'
import {
  getEbookForReview,
  submitStaffReview,
  updateEbookMetadata,
  type ContentRating,
} from '@/api/indie-api'
import { VettingResultsPanel } from '@/components/indie/VettingResultsPanel'
import type { VettingResults } from '@/api/indie-api'
import { CONTENT_RATING_LABELS, KNOWN_GENRES } from './constants'
import { t } from '@/i18n'

export interface ReviewDetailPanelProps {
  ebookId: number
  onClose: () => void
}

export function ReviewDetailPanel({ ebookId, onClose }: ReviewDetailPanelProps): React.ReactElement {
  const queryClient = useQueryClient()
  const [decision, setDecision] = useState<'approve' | 'decline' | 'return' | 'escalate' | ''>('')
  const [notes, setNotes] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [ratingOverride, setRatingOverride] = useState<ContentRating | ''>('')
  const [editingGenre, setEditingGenre] = useState(false)
  const [genreValue, setGenreValue] = useState('')
  const [newSubject, setNewSubject] = useState('')

  const { data: ebook, isLoading } = useQuery({
    queryKey: ['review-ebook', ebookId],
    queryFn: () => getEbookForReview(ebookId),
  })

  // Initialize the rating override from the ebook's current rating
  useEffect(() => {
    if (ebook?.content_rating) {
      setRatingOverride(ebook.content_rating as ContentRating)
    }
  }, [ebook?.content_rating])

  const updateMetadataMutation = useMutation({
    mutationFn: ({ ebookId: id, data }: { ebookId: number; data: { genre?: string; subjects?: string[] } }) =>
      updateEbookMetadata(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['review-ebook', ebookId] })
      queryClient.invalidateQueries({ queryKey: ['staff-review-queue'] })
      toast.success(t('toast.staff.updatedSuccessfully'))
    },
    onError: () => {
      toast.error(t('toast.failedToUpdate'))
    },
  })

  const reviewMutation = useMutation({
    mutationFn: () => {
      const data: Parameters<typeof submitStaffReview>[1] = {
        decision: decision as 'approve' | 'decline' | 'return' | 'escalate',
      }
      if (notes) data.notes = notes
      if (decision === 'decline' && rejectionReason) data.rejection_reason = rejectionReason
      // Include content rating override if staff changed it from the author's original
      if (ratingOverride && ratingOverride !== ebook?.content_rating) {
        data.content_rating_override = ratingOverride as ContentRating
      }
      return submitStaffReview(ebookId, data)
    },
    onSuccess: () => {
      toast.success(
        decision === 'approve' ? 'Book approved! It\'s now live.' :
        decision === 'decline' ? 'Book declined.' :
        decision === 'return' ? 'Sent back for revision.' :
        'Escalated for further review.'
      )
      queryClient.invalidateQueries({ queryKey: ['staff-review-queue'] })
      onClose()
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('toast.staff.failedToSubmitReview'))
    },
  })

  if (isLoading) {
    return (
      <div className="p-6 flex justify-center">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!ebook) {
    return (
      <div className="p-6 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
        Failed to load book details
      </div>
    )
  }

  return (
    <div className="border-t border-lsc-border dark:border-earth-700 p-6 bg-lsc-cream/30 dark:bg-earth-900/30">
      <div className="grid md:grid-cols-2 gap-6">
        {/* Left: Book Details */}
        <div className="space-y-4">
          <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">Book Details</h4>

          <div>
            <label className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Title</label>
            <p className="text-lsc-dark dark:text-lsc-cream font-medium">{ebook.title}</p>
          </div>

          <div>
            <label className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Description</label>
            <p className="text-sm text-lsc-dark dark:text-lsc-cream">{ebook.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Genre</label>
              {editingGenre ? (
                <div className="flex items-center gap-1 mt-0.5">
                  <input
                    list="genre-options"
                    value={genreValue}
                    onChange={(e) => setGenreValue(e.target.value)}
                    className="text-sm px-2 py-1 rounded border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream w-full"
                    placeholder={t('placeholder.staff.enterGenre')}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        updateMetadataMutation.mutate(
                          { ebookId: ebook.id, data: { genre: genreValue } },
                          { onSuccess: () => setEditingGenre(false) }
                        )
                      } else if (e.key === 'Escape') {
                        setEditingGenre(false)
                      }
                    }}
                  />
                  <datalist id="genre-options">
                    {KNOWN_GENRES.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                  <button
                    onClick={() => {
                      updateMetadataMutation.mutate(
                        { ebookId: ebook.id, data: { genre: genreValue } },
                        { onSuccess: () => setEditingGenre(false) }
                      )
                    }}
                    disabled={updateMetadataMutation.isPending}
                    className="p-1 text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
                    title="Save genre"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setEditingGenre(false)}
                    className="p-1 text-lsc-dark/50 hover:text-lsc-dark dark:text-lsc-cream/50 dark:hover:text-lsc-cream"
                    title="Cancel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1 group">
                  <p className="text-sm text-lsc-dark dark:text-lsc-cream">{ebook.genre ? formatGenre(ebook.genre) : 'Not specified'}</p>
                  <button
                    onClick={() => {
                      setGenreValue(ebook.genre || '')
                      setEditingGenre(true)
                    }}
                    className="p-0.5 text-lsc-dark/30 hover:text-lsc-orange dark:text-lsc-cream/60 dark:hover:text-lsc-orange opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Edit genre"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
            <div>
              <label className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Language</label>
              <p className="text-sm text-lsc-dark dark:text-lsc-cream">{ebook.language}</p>
            </div>
          </div>

          <div>
            <label className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Tags</label>
            <div className="flex flex-wrap gap-1 mt-1 items-center">
              {(ebook.subjects || []).map((s, i) => (
                <span key={i} className="text-xs px-2 py-0.5 bg-lsc-cream dark:bg-earth-600 rounded inline-flex items-center gap-1 group/tag">
                  {s}
                  <button
                    onClick={() => {
                      const updated = (ebook.subjects || []).filter((_, idx) => idx !== i)
                      updateMetadataMutation.mutate({ ebookId: ebook.id, data: { subjects: updated } })
                    }}
                    disabled={updateMetadataMutation.isPending}
                    className="text-lsc-dark/30 hover:text-red-500 dark:text-lsc-cream/60 dark:hover:text-red-400 opacity-0 group-hover/tag:opacity-100 transition-opacity"
                    title={`Remove "${s}"`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <div className="inline-flex items-center gap-0.5">
                <input
                  type="text"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  placeholder={t('placeholder.staff.addTag')}
                  className="text-xs px-2 py-0.5 rounded border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream w-24"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newSubject.trim()) {
                      e.preventDefault()
                      const updated = [...(ebook.subjects || []), newSubject.trim()]
                      updateMetadataMutation.mutate(
                        { ebookId: ebook.id, data: { subjects: updated } },
                        { onSuccess: () => setNewSubject('') }
                      )
                    }
                  }}
                />
                <button
                  onClick={() => {
                    if (!newSubject.trim()) return
                    const updated = [...(ebook.subjects || []), newSubject.trim()]
                    updateMetadataMutation.mutate(
                      { ebookId: ebook.id, data: { subjects: updated } },
                      { onSuccess: () => setNewSubject('') }
                    )
                  }}
                  disabled={!newSubject.trim() || updateMetadataMutation.isPending}
                  className="p-0.5 text-lsc-dark/50 hover:text-lsc-orange dark:text-lsc-cream/50 dark:hover:text-lsc-orange disabled:opacity-30 disabled:cursor-not-allowed"
                  title="Add tag"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {ebook.content_warnings && ebook.content_warnings.length > 0 && (
            <div>
              <label className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Content Warnings</label>
              <div className="flex flex-wrap gap-1 mt-1">
                {ebook.content_warnings.map((w, i) => (
                  <span key={i} className="text-xs px-2 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 rounded">
                    {w}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Vetting Pipeline Results (or legacy AI Analysis) */}
          {(ebook as unknown as Record<string, unknown>).automated_review_results ? (
            <VettingResultsPanel results={(ebook as unknown as Record<string, unknown>).automated_review_results as VettingResults} />
          ) : ebook.ai_quality_score !== null ? (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700">
              <h5 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
                <Star className="w-4 h-4 text-lsc-orange" />
                AI Analysis (Legacy)
              </h5>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Quality Score:</span>
                  <span className={clsx(
                    'font-medium',
                    ebook.ai_quality_score >= 70 ? 'text-green-600' :
                    ebook.ai_quality_score >= 40 ? 'text-amber-600' :
                    'text-red-600'
                  )}>
                    {ebook.ai_quality_score}%
                  </span>
                </div>
                {ebook.ai_flagged_issues && ebook.ai_flagged_issues.length > 0 && (
                  <div>
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">Flagged Issues:</span>
                    <ul className="list-disc list-inside mt-1">
                      {ebook.ai_flagged_issues.map((issue: string, i: number) => (
                        <li key={i} className="text-sm text-amber-600">{issue.replace('_', ' ')}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>

        {/* Right: Review Actions */}
        <div className="space-y-4">
          <h4 className="font-semibold text-lsc-dark dark:text-lsc-cream">Your Review</h4>

          {/* Decision Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setDecision('approve')}
              className={clsx(
                'p-3 rounded-lg border flex items-center justify-center gap-2 transition-colors',
                decision === 'approve'
                  ? 'bg-green-100 border-green-500 text-green-700 dark:bg-green-900/30 dark:border-green-500 dark:text-green-300'
                  : 'border-lsc-border dark:border-earth-500 hover:border-green-300 text-lsc-dark dark:text-lsc-cream'
              )}
            >
              <CheckCircle className="w-4 h-4" />
              Approve
            </button>
            <button
              onClick={() => setDecision('decline')}
              className={clsx(
                'p-3 rounded-lg border flex items-center justify-center gap-2 transition-colors',
                decision === 'decline'
                  ? 'bg-red-100 border-red-500 text-red-700 dark:bg-red-900/30 dark:border-red-500 dark:text-red-300'
                  : 'border-lsc-border dark:border-earth-500 hover:border-red-300 text-lsc-dark dark:text-lsc-cream'
              )}
            >
              <XCircle className="w-4 h-4" />
              Decline
            </button>
            <button
              onClick={() => setDecision('return')}
              className={clsx(
                'p-3 rounded-lg border flex items-center justify-center gap-2 transition-colors',
                decision === 'return'
                  ? 'bg-amber-100 border-amber-500 text-amber-700 dark:bg-amber-900/30 dark:border-amber-500 dark:text-amber-300'
                  : 'border-lsc-border dark:border-earth-500 hover:border-amber-300 text-lsc-dark dark:text-lsc-cream'
              )}
            >
              <RotateCcw className="w-4 h-4" />
              Return
            </button>
            <button
              onClick={() => setDecision('escalate')}
              className={clsx(
                'p-3 rounded-lg border flex items-center justify-center gap-2 transition-colors',
                decision === 'escalate'
                  ? 'bg-purple-100 border-purple-500 text-purple-700 dark:bg-purple-900/30 dark:border-purple-500 dark:text-purple-300'
                  : 'border-lsc-border dark:border-earth-500 hover:border-purple-300 text-lsc-dark dark:text-lsc-cream'
              )}
            >
              <AlertTriangle className="w-4 h-4" />
              Escalate
            </button>
          </div>

          {/* Content Rating Override */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Content Rating
              {ratingOverride && ebook?.content_rating && ratingOverride !== ebook.content_rating && (
                <span className="ml-2 text-xs text-amber-600 dark:text-amber-400 font-normal">
                  (overriding author's "{CONTENT_RATING_LABELS[ebook.content_rating as ContentRating] || ebook.content_rating}")
                </span>
              )}
            </label>
            <select
              value={ratingOverride}
              onChange={(e) => setRatingOverride(e.target.value as ContentRating | '')}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
            >
              <option value="">-- No rating --</option>
              {(Object.keys(CONTENT_RATING_LABELS) as ContentRating[]).map((key) => (
                <option key={key} value={key}>{CONTENT_RATING_LABELS[key]}</option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Notes {decision === 'return' && <span className="text-red-500">*</span>}
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder={
                decision === 'return'
                  ? 'Tell the author what needs to be fixed...'
                  : 'Internal notes (optional)...'
              }
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
            />
          </div>

          {/* Decline Reason */}
          {decision === 'decline' && (
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Decline Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={2}
                placeholder={'Tell the author why their book was returned...'}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
              />
            </div>
          )}

          {/* Submit */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-lsc-border dark:border-earth-500 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700"
            >
              Cancel
            </button>
            <button
              onClick={() => reviewMutation.mutate()}
              disabled={
                !decision ||
                reviewMutation.isPending ||
                (decision === 'decline' && !rejectionReason) ||
                (decision === 'return' && !notes)
              }
              className="flex-1 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {reviewMutation.isPending ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <MessageSquare className="w-4 h-4" />
              )}
              Submit Review
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
