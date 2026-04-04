/**
 * Staff Indie Ebook Review Page
 * Review queue for indie ebook submissions
 */
import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { StaffLayout } from '../components/staff/StaffLayout'
import {
  BookOpen,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Star,
  Shield,
  ChevronDown,
  ChevronUp,
  Loader2,
  ExternalLink,
  MessageSquare,
  RotateCcw,
  AlertCircle,
  User,
  FileDown,
  Library,
  Plus,
  X,
  Save,
  Pencil,
  Check,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx, formatDate } from '@/utils/helpers'
import { formatGenre } from '@/utils/format-utils'
import { useAuth } from '@/contexts/AuthContext'
import {
  getStaffReviewQueue,
  getEbookForReview,
  submitStaffReview,
  getPendingAuthorVerifications,
  verifyAuthor,
  getPendingCataloging,
  getEbookMARCData,
  updateEbookMARCData,
  getExportMARCUrl,
  exportBatchMARC,
  updateEbookMetadata,
  getAutoReturnedQueue,
  overrideAutoReturn,
  type StaffReviewQueueItem,
  type IndieAuthor,
  type ContentRating,
} from '@/api/indie-api'
import { TrafficLightBadge } from '@/components/indie/TrafficLightBadge'
import { VettingResultsPanel } from '@/components/indie/VettingResultsPanel'
import type { VettingResults } from '@/api/indie-api'

const CONTENT_RATING_LABELS: Record<ContentRating, string> = {
  g: 'General',
  pg: 'Parental Guidance',
  pg13: 'PG-13',
  t: 'Teen (13+)',
  m: 'Mature (18+)',
  r: 'Restricted (17+)',
  nc17: 'Adults Only (18+)',
  e: 'Everyone',
  e10: 'Everyone 10+',
  general: 'General',
  teen: 'Teen (13+)',
  mature: 'Mature (18+)',
  ao: 'Adults Only',
  explicit: 'Explicit',
  clean: 'Clean',
  unrated: 'Unrated',
  not_rated: 'Not Rated',
}

const AI_ISSUE_COLORS: Record<string, string> = {
  plagiarism: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  low_quality: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  public_domain: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-lsc-orange-light/80',
  content_violation: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  spam: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
}

const KNOWN_GENRES = [
  'Literary Fiction',
  'Cozy Fantasy',
  'Romance',
  'Thriller',
  'Science Fiction',
  'Speculative Fiction',
  'Middle Grade',
  'Horror',
  'Mystery',
  'Historical Fiction',
  'Fantasy',
  'Biography',
  'Poetry',
  'Children',
]

function ReviewQueueCard({ item, onExpand, isExpanded }: {
  item: StaffReviewQueueItem
  onExpand: () => void
  isExpanded: boolean
}): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
      <button
        onClick={onExpand}
        className="w-full px-4 py-4 flex items-start gap-4 text-left hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors"
      >
        {/* Book Icon */}
        <div className="w-10 h-14 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center flex-shrink-0">
          <BookOpen className="w-5 h-5 text-lsc-orange/50" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream truncate">
            {item.title}
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            by {item.author_pen_name}
            {item.author_trust_level > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-lsc-orange">
                <Shield className="w-3 h-3" />
                Trusted
              </span>
            )}
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            <span className="text-xs px-2 py-0.5 bg-lsc-cream dark:bg-earth-600 rounded text-lsc-dark dark:text-lsc-cream">
              {item.file_format?.toUpperCase() || 'Unknown'}
            </span>
            <span className="text-xs px-2 py-0.5 bg-lsc-cream dark:bg-earth-600 rounded text-lsc-dark dark:text-lsc-cream">
              {item.word_count ? `${Math.round(item.word_count / 1000)}k words` : 'No word count'}
            </span>
            <span className="text-xs px-2 py-0.5 bg-lsc-cream dark:bg-earth-600 rounded text-lsc-dark dark:text-lsc-cream">
              {CONTENT_RATING_LABELS[item.content_rating]}
            </span>
            {item.is_preorder && (
              <span className="text-xs px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded">
                Preorder
              </span>
            )}
            {item.hold_count != null && item.hold_count > 0 && (
              <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded font-medium">
                {item.hold_count} {item.hold_count === 1 ? 'hold' : 'holds'}
              </span>
            )}
          </div>

          {/* AI Issues */}
          {item.ai_flagged_issues && item.ai_flagged_issues.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {item.ai_flagged_issues.map((issue, i) => (
                <span
                  key={i}
                  className={clsx(
                    'text-xs px-2 py-0.5 rounded flex items-center gap-1',
                    AI_ISSUE_COLORS[issue] || 'bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200'
                  )}
                >
                  <AlertTriangle className="w-3 h-3" />
                  {issue.replace('_', ' ')}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right side */}
        <div className="flex flex-col items-end gap-2">
          {item.traffic_light ? (
            <TrafficLightBadge light={item.traffic_light} />
          ) : item.ai_quality_score !== null ? (
            <div className={clsx(
              'text-sm font-medium px-2 py-0.5 rounded',
              item.ai_quality_score >= 70 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' :
              item.ai_quality_score >= 40 ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' :
              'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
            )}>
              AI: {item.ai_quality_score}%
            </div>
          ) : null}
          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            {formatDate(item.submitted_at)}
          </span>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
          ) : (
            <ChevronDown className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
          )}
        </div>
      </button>
    </div>
  )
}

function ReviewDetailPanel({ ebookId, onClose }: {
  ebookId: number
  onClose: () => void
}): React.ReactElement {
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
      toast.success('Updated successfully')
    },
    onError: () => {
      toast.error('Failed to update')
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
      toast.error(err instanceof Error ? err.message : 'Failed to submit review')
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
                    placeholder="Enter genre"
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
                  placeholder="Add tag"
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

function AuthorVerificationCard({ author, onVerify }: {
  author: IndieAuthor
  onVerify: (decision: 'verified' | 'rejected', notes?: string) => void
}): React.ReactElement {
  const [expanded, setExpanded] = useState(false)
  const [notes, setNotes] = useState('')

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-4 flex items-start gap-4 text-left hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors"
      >
        <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown rounded-full flex items-center justify-center flex-shrink-0">
          <User className="w-5 h-5 text-lsc-orange/50" />
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
            {author.pen_name}
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-2">
            {author.bio || 'No bio provided'}
          </p>
          <div className="flex flex-wrap gap-2 mt-2">
            {author.website_url && (
              <span className="text-xs px-2 py-0.5 bg-earth-100 text-lsc-orange dark:bg-earth-800 dark:text-lsc-orange-light/80 rounded">
                Has website
              </span>
            )}
            {author.goodreads_url && (
              <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200 rounded">
                Goodreads
              </span>
            )}
            {author.amazon_author_url && (
              <span className="text-xs px-2 py-0.5 bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-200 rounded">
                Amazon Author
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            {formatDate(author.created_at)}
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
          ) : (
            <ChevronDown className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-lsc-border dark:border-earth-700 p-4 bg-lsc-cream/30 dark:bg-earth-900/30 space-y-4">
          {/* Links */}
          <div className="flex flex-wrap gap-3">
            {author.website_url && (
              <a
                href={author.website_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
              >
                Website <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {author.goodreads_url && (
              <a
                href={author.goodreads_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
              >
                Goodreads <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {author.amazon_author_url && (
              <a
                href={author.amazon_author_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
              >
                Amazon <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Notes (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={'Any notes about this author...'}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={() => onVerify('rejected', notes)}
              className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/30 flex items-center gap-2"
            >
              <XCircle className="w-4 h-4" />
              Return
            </button>
            <button
              onClick={() => onVerify('verified', notes)}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-4 h-4" />
              Verify Author
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function MARCEditModal({ ebookId, onClose }: {
  ebookId: number
  onClose: () => void
}): React.ReactElement {
  const queryClient = useQueryClient()
  const [lcshSubjects, setLcshSubjects] = useState<string[]>([])
  const [newSubject, setNewSubject] = useState('')
  const [lcCallNumber, setLcCallNumber] = useState('')
  const [deweyNumber, setDeweyNumber] = useState('')
  const [exportFormat, setExportFormat] = useState<'marc21' | 'marcxml' | 'dublin_core'>('marc21')

  // Fetch existing MARC data
  const { data: marcData, isLoading } = useQuery({
    queryKey: ['marc-data', ebookId],
    queryFn: () => getEbookMARCData(ebookId),
    staleTime: 0,
  })

  // Initialize form when data loads
  useEffect(() => {
    if (marcData) {
      setLcshSubjects(marcData.lcsh_subjects || [])
      setLcCallNumber(marcData.lc_call_number || '')
      setDeweyNumber(marcData.dewey_number || '')
    }
  }, [marcData])

  const updateMutation = useMutation({
    mutationFn: () => {
      const data: Parameters<typeof updateEbookMARCData>[1] = {}
      if (lcshSubjects.length > 0) data.lcsh_subjects = lcshSubjects
      if (lcCallNumber) data.lc_call_number = lcCallNumber
      if (deweyNumber) data.dewey_number = deweyNumber
      return updateEbookMARCData(ebookId, data)
    },
    onSuccess: () => {
      toast.success('MARC data updated')
      queryClient.invalidateQueries({ queryKey: ['marc-data', ebookId] })
      queryClient.invalidateQueries({ queryKey: ['pending-cataloging'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update MARC data')
    },
  })

  const addSubject = () => {
    if (newSubject.trim() && !lcshSubjects.includes(newSubject.trim())) {
      setLcshSubjects([...lcshSubjects, newSubject.trim()])
      setNewSubject('')
    }
  }

  const removeSubject = (subject: string) => {
    setLcshSubjects(lcshSubjects.filter(s => s !== subject))
  }

  const handleExport = () => {
    const url = getExportMARCUrl(ebookId, exportFormat)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
            <Library className="w-5 h-5 text-purple-500" />
            Edit MARC Data
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isLoading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
          </div>
        ) : marcData ? (
          <div className="p-6 space-y-6">
            {/* Book Info */}
            <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg p-4">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{marcData.title}</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">by {marcData.author_pen_name}</p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 font-mono">
                Control: {marcData.control_number}
              </p>
            </div>

            {/* LCSH Subjects */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                LCSH Subject Headings (650 fields)
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {lcshSubjects.map((subject, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 rounded text-sm"
                  >
                    {subject}
                    <button
                      onClick={() => removeSubject(subject)}
                      className="hover:text-purple-900 dark:text-purple-200 dark:hover:text-purple-100"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSubject())}
                  placeholder="Add LCSH subject..."
                  className="flex-1 px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
                <button
                  onClick={addSubject}
                  className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                Enter Library of Congress Subject Headings for proper cataloging
              </p>
            </div>

            {/* Call Numbers */}
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  LC Call Number (050)
                </label>
                <input
                  type="text"
                  value={lcCallNumber}
                  onChange={(e) => setLcCallNumber(e.target.value)}
                  placeholder="e.g., PS3557.R489"
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream font-mono"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Dewey Decimal (082)
                </label>
                <input
                  type="text"
                  value={deweyNumber}
                  onChange={(e) => setDeweyNumber(e.target.value)}
                  placeholder="e.g., 813.54"
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream font-mono"
                />
              </div>
            </div>

            {/* Generated MARC Info (Read-only) */}
            <div className="bg-earth-100 dark:bg-earth-900 rounded-lg p-4">
              <h4 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Auto-Generated Fields
              </h4>
              <div className="space-y-2 text-xs font-mono text-lsc-dark/70 dark:text-lsc-cream/70">
                <div><span className="text-lsc-dark/70 dark:text-lsc-cream/70">Leader:</span> {marcData.leader}</div>
                <div><span className="text-lsc-dark/70 dark:text-lsc-cream/70">008:</span> {marcData.field_008}</div>
              </div>
            </div>

            {/* Export Options */}
            <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
              <h4 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Export Record
              </h4>
              <div className="flex gap-2">
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value as 'marc21' | 'marcxml' | 'dublin_core')}
                  className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="marc21">MARC21 Binary (.mrc)</option>
                  <option value="marcxml">MARCXML (.xml)</option>
                  <option value="dublin_core">Dublin Core (.xml)</option>
                </select>
                <button
                  onClick={handleExport}
                  className="px-4 py-2 border border-lsc-border dark:border-earth-500 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 flex items-center gap-2"
                >
                  <FileDown className="w-4 h-4" />
                  Download
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
            Failed to load MARC data
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-3 p-4 border-t border-lsc-border dark:border-earth-700">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-lsc-border dark:border-earth-500 rounded-lg text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700"
          >
            Cancel
          </button>
          <button
            onClick={() => updateMutation.mutate()}
            disabled={updateMutation.isPending}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
          >
            {updateMutation.isPending ? (
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  )
}

export default function StaffIndieReviewPage(): React.ReactElement {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [expandedEbook, setExpandedEbook] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState<'ebooks' | 'auto-returned' | 'authors' | 'marc'>('ebooks')
  const [page, setPage] = useState(1)
  const [marcPage, setMarcPage] = useState(1)
  const [selectedMarcEbook, setSelectedMarcEbook] = useState<number | null>(null)
  const [selectedForExport, setSelectedForExport] = useState<number[]>([])
  const [autoReturnedPage, _setAutoReturnedPage] = useState(1)

  // Check staff role
  const isStaff = user?.role === 'STAFF' || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'

  // Fetch review queue
  const { data: queueData, isLoading: queueLoading } = useQuery({
    queryKey: ['staff-review-queue', page],
    queryFn: () => getStaffReviewQueue(page, 10),
    enabled: isStaff,
  })

  const { data: autoReturnedData } = useQuery({
    queryKey: ['auto-returned-queue', autoReturnedPage],
    queryFn: () => getAutoReturnedQueue(autoReturnedPage),
    enabled: isStaff,
  })

  const overrideMutation = useMutation({
    mutationFn: overrideAutoReturn,
    onSuccess: () => {
      toast.success('Moved to staff review queue')
      queryClient.invalidateQueries({ queryKey: ['auto-returned-queue'] })
      queryClient.invalidateQueries({ queryKey: ['staff-review-queue'] })
    },
    onError: () => toast.error('Failed to override'),
  })

  // Fetch pending author verifications
  const { data: pendingAuthors, isLoading: authorsLoading } = useQuery({
    queryKey: ['pending-author-verifications'],
    queryFn: getPendingAuthorVerifications,
    enabled: isStaff,
  })

  // Fetch pending cataloging
  const { data: catalogingData, isLoading: catalogingLoading } = useQuery({
    queryKey: ['pending-cataloging', marcPage],
    queryFn: () => getPendingCataloging(marcPage, 20),
    enabled: isStaff && activeTab === 'marc',
  })

  // Verify author mutation
  const verifyMutation = useMutation({
    mutationFn: ({ authorId, decision, notes }: { authorId: number; decision: 'verified' | 'rejected'; notes?: string }) => {
      const data: Parameters<typeof verifyAuthor>[1] = { decision }
      if (notes) data.notes = notes
      return verifyAuthor(authorId, data)
    },
    onSuccess: (_, { decision }) => {
      toast.success(decision === 'verified' ? 'Author verified!' : 'Author returned')
      queryClient.invalidateQueries({ queryKey: ['pending-author-verifications'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Failed to update author')
    },
  })

  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Sign In Required
        </h1>
        <Link to="/login" className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg">
          Sign In
        </Link>
      </div>
    )
  }

  if (!isStaff) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Staff Only
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          This page is only accessible to library staff.
        </p>
        <Link to="/" className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg">
          Go Home
        </Link>
      </div>
    )
  }

  return (
    <StaffLayout title="Indie Author Reviews" subtitle="Review submitted eBooks and verify new authors. Coffee recommended.">
    <div className="space-y-6">

      {/* Tabs */}
      <div className="flex gap-2 border-b border-lsc-border dark:border-earth-700">
        <button
          onClick={() => setActiveTab('ebooks')}
          className={clsx(
            'px-4 py-2 font-medium transition-colors relative',
            activeTab === 'ebooks'
              ? 'text-lsc-orange'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          )}
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            Ebook Queue
            {queueData && queueData.total > 0 && (
              <span className="px-2 py-0.5 bg-lsc-orange text-white text-xs rounded-full">
                {queueData.total}
              </span>
            )}
          </div>
          {activeTab === 'ebooks' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-lsc-orange" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('auto-returned')}
          className={clsx(
            'px-4 py-2 font-medium transition-colors relative',
            activeTab === 'auto-returned'
              ? 'text-red-600 dark:text-red-400'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          )}
        >
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4" />
            Auto-Returned
            {autoReturnedData?.total ? (
              <span className="px-2 py-0.5 bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200 text-xs rounded-full">
                {autoReturnedData.total}
              </span>
            ) : null}
          </div>
          {activeTab === 'auto-returned' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-500" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('authors')}
          className={clsx(
            'px-4 py-2 font-medium transition-colors relative',
            activeTab === 'authors'
              ? 'text-lsc-orange'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          )}
        >
          <div className="flex items-center gap-2">
            <User className="w-4 h-4" />
            Author Verifications
            {pendingAuthors && pendingAuthors.length > 0 && (
              <span className="px-2 py-0.5 bg-lsc-orange text-white text-xs rounded-full">
                {pendingAuthors.length}
              </span>
            )}
          </div>
          {activeTab === 'authors' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-lsc-orange" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('marc')}
          className={clsx(
            'px-4 py-2 font-medium transition-colors relative',
            activeTab === 'marc'
              ? 'text-lsc-orange'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          )}
        >
          <div className="flex items-center gap-2">
            <Library className="w-4 h-4" />
            MARC Cataloging
            {catalogingData && catalogingData.total > 0 && (
              <span className="px-2 py-0.5 bg-purple-600 text-white text-xs rounded-full">
                {catalogingData.total}
              </span>
            )}
          </div>
          {activeTab === 'marc' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-lsc-orange" />
          )}
        </button>
      </div>

      {/* Ebook Queue Tab */}
      {activeTab === 'ebooks' && (
        <>
          {queueLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : queueData && queueData.items.length > 0 ? (
            <div className="space-y-4">
              {queueData.items.map(item => (
                <div key={item.ebook_id}>
                  <ReviewQueueCard
                    item={item}
                    onExpand={() => setExpandedEbook(expandedEbook === item.ebook_id ? null : item.ebook_id)}
                    isExpanded={expandedEbook === item.ebook_id}
                  />
                  {expandedEbook === item.ebook_id && (
                    <ReviewDetailPanel
                      ebookId={item.ebook_id}
                      onClose={() => setExpandedEbook(null)}
                    />
                  )}
                </div>
              ))}

              {/* Pagination */}
              {queueData.total > 10 && (
                <div className="flex justify-center gap-2 pt-4">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1 border border-lsc-border rounded disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-1 text-lsc-dark dark:text-lsc-cream">
                    Page {page} of {Math.ceil(queueData.total / 10)}
                  </span>
                  <button
                    onClick={() => setPage(p => p + 1)}
                    disabled={page >= Math.ceil(queueData.total / 10)}
                    className="px-3 py-1 border border-lsc-border rounded disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 bg-lsc-cream dark:bg-earth-800 rounded-xl">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500/50" />
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                All caught up!
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                No eBooks waiting for review. Time for that coffee break.
              </p>
            </div>
          )}
        </>
      )}

      {/* Auto-Returned Tab */}
      {activeTab === 'auto-returned' && (
        <div className="space-y-4">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Ebooks automatically returned by the vetting pipeline. Review the decision or override to do a manual review.
          </p>
          {!autoReturnedData?.items?.length ? (
            <p className="text-center py-8 text-lsc-dark/50 dark:text-lsc-cream/50">
              No auto-returned ebooks
            </p>
          ) : (
            <div className="space-y-3">
              {autoReturnedData.items.map((item) => (
                <div key={item.ebook_id}>
                  <ReviewQueueCard
                    item={item}
                    onExpand={() => setExpandedEbook(expandedEbook === item.ebook_id ? null : item.ebook_id)}
                    isExpanded={expandedEbook === item.ebook_id}
                  />
                  {expandedEbook === item.ebook_id && (
                    <div className="border border-t-0 border-lsc-border dark:border-earth-700 p-4 bg-lsc-cream/30 dark:bg-earth-900/30 rounded-b-xl">
                      <ReviewDetailPanel ebookId={item.ebook_id} onClose={() => setExpandedEbook(null)} />
                      <div className="mt-4 flex gap-3 border-t border-lsc-border dark:border-earth-700 pt-4">
                        <button
                          onClick={() => overrideMutation.mutate(item.ebook_id)}
                          disabled={overrideMutation.isPending}
                          className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center gap-2"
                        >
                          <RotateCcw className="w-4 h-4" />
                          Override — Move to Staff Review
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Authors Tab */}
      {activeTab === 'authors' && (
        <>
          {authorsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : pendingAuthors && pendingAuthors.length > 0 ? (
            <div className="space-y-4">
              {pendingAuthors.map(author => (
                <AuthorVerificationCard
                  key={author.id}
                  author={author}
                  onVerify={(decision, notes) => {
                    const params: { authorId: number; decision: 'verified' | 'rejected'; notes?: string } = {
                      authorId: author.id,
                      decision
                    }
                    if (notes) params.notes = notes
                    verifyMutation.mutate(params)
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-lsc-cream dark:bg-earth-800 rounded-xl">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500/50" />
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                No pending verifications
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                All authors have been verified. Nice work!
              </p>
            </div>
          )}
        </>
      )}

      {/* MARC Cataloging Tab */}
      {activeTab === 'marc' && (
        <>
          {/* Batch Export Bar */}
          {selectedForExport.length > 0 && (
            <div className="bg-purple-50 dark:bg-purple-900/30 rounded-xl p-4 flex items-center justify-between">
              <span className="text-purple-700 dark:text-purple-300 font-medium">
                {selectedForExport.length} book{selectedForExport.length !== 1 ? 's' : ''} selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedForExport([])}
                  className="px-3 py-1.5 text-sm border border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 rounded-lg hover:bg-purple-100 dark:bg-purple-900/30 dark:hover:bg-purple-900/50"
                >
                  Clear Selection
                </button>
                <button
                  onClick={async () => {
                    try {
                      const blob = await exportBatchMARC(selectedForExport, 'marc21')
                      const url = window.URL.createObjectURL(blob)
                      const a = document.createElement('a')
                      a.href = url
                      a.download = `marc_export_${new Date().toISOString().slice(0, 10)}.mrc`
                      a.click()
                      window.URL.revokeObjectURL(url)
                      toast.success(`Exported ${selectedForExport.length} MARC records`)
                    } catch (err: unknown) {
                      toast.error(err instanceof Error ? err.message : 'Export failed')
                    }
                  }}
                  className="px-3 py-1.5 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
                >
                  <FileDown className="w-4 h-4" />
                  Export MARC21
                </button>
              </div>
            </div>
          )}

          {catalogingLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : catalogingData && catalogingData.items.length > 0 ? (
            <div className="space-y-4">
              {/* Cataloging List */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                <table className="w-full">
                  <thead className="bg-lsc-cream dark:bg-earth-700">
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={selectedForExport.length === catalogingData.items.length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedForExport(catalogingData.items.map(i => i.ebook_id))
                            } else {
                              setSelectedForExport([])
                            }
                          }}
                          className="rounded border-lsc-border"
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-lsc-dark dark:text-lsc-cream">Title</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-lsc-dark dark:text-lsc-cream">Author</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-lsc-dark dark:text-lsc-cream">Genre</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-lsc-dark dark:text-lsc-cream">LCSH</th>
                      <th className="px-4 py-3 text-center text-sm font-medium text-lsc-dark dark:text-lsc-cream">Call #</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-lsc-dark dark:text-lsc-cream">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                    {catalogingData.items.map(item => (
                      <tr key={item.ebook_id} className="hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedForExport.includes(item.ebook_id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedForExport([...selectedForExport, item.ebook_id])
                              } else {
                                setSelectedForExport(selectedForExport.filter(id => id !== item.ebook_id))
                              }
                            }}
                            className="rounded border-lsc-border"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {item.title}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          {item.author_pen_name}
                        </td>
                        <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                          {item.genre ? formatGenre(item.genre) : '-'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {item.has_lcsh ? (
                            <CheckCircle className="w-4 h-4 text-green-500 mx-auto" />
                          ) : (
                            <span className="text-lsc-dark/30 dark:text-lsc-cream/60">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {item.has_call_number ? (
                            <CheckCircle className="w-4 h-4 text-green-500 mx-auto" />
                          ) : (
                            <span className="text-lsc-dark/30 dark:text-lsc-cream/60">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setSelectedMarcEbook(item.ebook_id)}
                            className="px-3 py-1 text-sm bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 rounded-lg hover:bg-purple-200 dark:hover:bg-purple-900"
                          >
                            Edit MARC
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {catalogingData.pages > 1 && (
                <div className="flex justify-center gap-2 pt-4">
                  <button
                    onClick={() => setMarcPage(p => Math.max(1, p - 1))}
                    disabled={marcPage === 1}
                    className="px-3 py-1 border border-lsc-border rounded disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-1 text-lsc-dark dark:text-lsc-cream">
                    Page {marcPage} of {catalogingData.pages}
                  </span>
                  <button
                    onClick={() => setMarcPage(p => p + 1)}
                    disabled={marcPage >= catalogingData.pages}
                    className="px-3 py-1 border border-lsc-border rounded disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 bg-lsc-cream dark:bg-earth-800 rounded-xl">
              <Library className="w-16 h-16 mx-auto mb-4 text-purple-500/50" />
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                No books pending cataloging
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                All approved books have been cataloged with MARC data.
              </p>
            </div>
          )}

          {/* MARC Edit Modal */}
          {selectedMarcEbook && (
            <MARCEditModal
              ebookId={selectedMarcEbook}
              onClose={() => setSelectedMarcEbook(null)}
            />
          )}
        </>
      )}
    </div>
    </StaffLayout>
  )
}
