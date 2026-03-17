/**
 * Staff Review Responses Page
 * Manage author/staff responses to reviews across all review types
 */
import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  MessageSquare,
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  Star,
  Filter,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Send,
  BarChart3,
  Calendar,
  Leaf,
  BookOpen,
  Users,
  Search,
  X,
  Eye,
  Edit,
  Trash2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import {
  reviewResponseStaffAPI,
  eventReviewResponseAPI,
  strainReviewResponseAPI,
  indieEbookReviewResponseAPI,
  type ReviewType,
  type ModerationStatus,
  type PendingResponseItem,
  type PendingReviewItem,
  type ReviewResponseStats,
  type CreateReviewResponseRequest,
} from '@/api/review-response-api'
import { clsx, formatDate } from '@/utils/helpers'
import { useTranslation } from '@/i18n'

const REVIEW_TYPE_LABELS: Record<ReviewType, string> = {
  'event': 'Event Reviews',
  'strain': 'Strain Reviews',
  'indie-ebook': 'Indie Ebook Reviews',
}

const REVIEW_TYPE_ICONS: Record<ReviewType, React.ReactNode> = {
  'event': <Calendar className="w-4 h-4" />,
  'strain': <Leaf className="w-4 h-4" />,
  'indie-ebook': <BookOpen className="w-4 h-4" />,
}

const STATUS_COLORS: Record<ModerationStatus, string> = {
  'PENDING': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  'APPROVED': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  'REJECTED': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
}

// Stats Card Component
function StatsCard({ icon, label, value, subtext, color }: {
  icon: React.ReactNode
  label: string
  value: number | string
  subtext?: string
  color?: string
}): React.ReactElement {
  const { t } = useTranslation()
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
      <div className="flex items-center gap-2 mb-2">
        <span className={color || 'text-brand-accent'}>{icon}</span>
        <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{label}</span>
      </div>
      <div className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
        {value}
      </div>
      {subtext && (
        <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mt-1">{subtext}</p>
      )}
    </div>
  )
}

// Star Rating Display
function StarRating({ rating }: { rating: number }): React.ReactElement {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={clsx(
            'w-3.5 h-3.5',
            star <= rating
              ? 'fill-amber-400 text-amber-400'
              : 'text-brand-dark/20 dark:text-brand-cream/20'
          )}
        />
      ))}
    </div>
  )
}

// Pending Response Card
function PendingResponseCard({
  response,
  onApprove,
  onReject,
  onView,
  isSelected,
  onSelect,
}: {
  response: PendingResponseItem
  onApprove: () => void
  onReject: () => void
  onView: () => void
  isSelected: boolean
  onSelect: (selected: boolean) => void
}): React.ReactElement {
  return (
    <div className={clsx(
      'bg-brand-white dark:bg-earth-800 rounded-xl border overflow-hidden transition-colors',
      isSelected
        ? 'border-brand-accent dark:border-brand-accent'
        : 'border-brand-border dark:border-earth-700'
    )}>
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start gap-3 mb-3">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => onSelect(e.target.checked)}
            className="mt-1 rounded border-brand-border"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs px-2 py-0.5 rounded-full bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream flex items-center gap-1">
                {REVIEW_TYPE_ICONS[response.review_type]}
                {REVIEW_TYPE_LABELS[response.review_type]}
              </span>
              <span className={clsx('text-xs px-2 py-0.5 rounded-full', STATUS_COLORS[response.moderation_status])}>
                {response.moderation_status}
              </span>
              {response.is_staff_response && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light">
                  Staff Response
                </span>
              )}
            </div>
            <h3 className="font-medium text-brand-dark dark:text-brand-cream mt-1 truncate">
              {response.item_title}
            </h3>
          </div>
          <span className="text-xs text-brand-dark/60 dark:text-brand-cream/70 whitespace-nowrap">
            {formatDate(response.created_at)}
          </span>
        </div>

        {/* Original Review */}
        <div className="bg-brand-cream/50 dark:bg-earth-700/50 rounded-lg p-3 mb-3">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
              Original Review by {response.reviewer_name || 'Anonymous'}
            </span>
            <StarRating rating={response.review_rating} />
          </div>
          <p className="text-sm text-brand-dark/80 dark:text-brand-cream/80 line-clamp-2">
            {response.review_content}
          </p>
        </div>

        {/* Response Content */}
        <div className="mb-3">
          <div className="flex items-center gap-2 mb-1">
            <MessageSquare className="w-4 h-4 text-brand-accent" />
            <span className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
              Response by {response.author_name || response.author_email || 'Unknown'}
            </span>
          </div>
          <p className="text-sm text-brand-dark dark:text-brand-cream">
            {response.content}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-3 border-t border-brand-border dark:border-earth-700">
          <button
            onClick={onView}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
          >
            <Eye className="w-4 h-4" />
            View
          </button>
          <div className="flex-1" />
          <button
            onClick={onReject}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-lg transition-colors"
          >
            <XCircle className="w-4 h-4" />
            Reject
          </button>
          <button
            onClick={onApprove}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <CheckCircle className="w-4 h-4" />
            Approve
          </button>
        </div>
      </div>
    </div>
  )
}

// Review Needing Response Card
function ReviewNeedingResponseCard({
  review,
  onCompose,
}: {
  review: PendingReviewItem
  onCompose: () => void
}): React.ReactElement {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs px-2 py-0.5 rounded-full bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream flex items-center gap-1">
                {REVIEW_TYPE_ICONS[review.review_type]}
                {REVIEW_TYPE_LABELS[review.review_type]}
              </span>
              {review.response_count > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light">
                  {review.response_count} response{review.response_count !== 1 ? 's' : ''}
                </span>
              )}
              {!review.has_staff_response && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                  Needs Staff Response
                </span>
              )}
            </div>
            <h3 className="font-medium text-brand-dark dark:text-brand-cream">
              {review.item_title}
            </h3>
          </div>
          <span className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
            {formatDate(review.review_created_at)}
          </span>
        </div>

        {/* Review Content */}
        <div className="mb-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
              by {review.reviewer_name || 'Anonymous'}
            </span>
            <StarRating rating={review.review_rating} />
          </div>
          <p className="text-sm text-brand-dark dark:text-brand-cream">
            {review.review_content}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-3 border-t border-brand-border dark:border-earth-700">
          <div className="flex-1" />
          <button
            onClick={onCompose}
            className="flex items-center gap-1.5 px-4 py-2 text-sm bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors"
          >
            <Send className="w-4 h-4" />
            Compose Response
          </button>
        </div>
      </div>
    </div>
  )
}

// Compose Response Modal
function ComposeResponseModal({
  review,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  review: PendingReviewItem
  onClose: () => void
  onSubmit: (content: string) => void
  isSubmitting: boolean
}): React.ReactElement {
  const [content, setContent] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (content.trim().length >= 10) {
      onSubmit(content.trim())
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-brand-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-brand-accent" />
            Compose Response
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Original Review */}
          <div>
            <h3 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              Original Review
            </h3>
            <div className="bg-brand-cream/50 dark:bg-earth-700/50 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs px-2 py-0.5 rounded-full bg-brand-cream dark:bg-earth-600 flex items-center gap-1">
                  {REVIEW_TYPE_ICONS[review.review_type]}
                  {review.item_title}
                </span>
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  by {review.reviewer_name || 'Anonymous'}
                </span>
                <StarRating rating={review.review_rating} />
                <span className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                  {formatDate(review.review_created_at)}
                </span>
              </div>
              <p className="text-sm text-brand-dark dark:text-brand-cream">
                {review.review_content}
              </p>
            </div>
          </div>

          {/* Response Content */}
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              Your Response <span className="text-red-500">*</span>
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={5}
              minLength={10}
              maxLength={2000}
              required
              placeholder={t('staffReviewResponses.writeAThoughtfulResponseTo')}
              className="w-full px-4 py-3 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent resize-none"
            />
            <div className="flex justify-between mt-1">
              <span className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                Be professional and helpful in your response
              </span>
              <span className={clsx(
                'text-xs',
                content.length < 10 ? 'text-red-500' : 'text-brand-dark/60 dark:text-brand-cream/70'
              )}>
                {content.length}/2000
              </span>
            </div>
          </div>

          {/* Info Box */}
          <div className="bg-earth-50 dark:bg-earth-800/20 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-earth-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-brand-accent dark:text-brand-accent-light">
              <p className="font-medium mb-1">Staff Response Guidelines</p>
              <ul className="list-disc list-inside text-xs space-y-1 text-brand-accent dark:text-brand-accent-light">
                <li>{t('staffReviewResponses.beProfessionalAndCourteous')}</li>
                <li>{t('staffReviewResponses.addressSpecificConcernsRaisedIn')}</li>
                <li>{t('staffReviewResponses.provideHelpfulInformationWhenPossible')}</li>
                <li>{t('staffReviewResponses.staffResponsesAreAutomaticallyApproved')}</li>
              </ul>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={content.trim().length < 10 || isSubmitting}
              className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Submit Response
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Rejection Reason Modal
function RejectionModal({
  onClose,
  onSubmit,
  isSubmitting,
  count,
}: {
  onClose: () => void
  onSubmit: (reason: string) => void
  isSubmitting: boolean
  count: number
}): React.ReactElement {
  const [reason, setReason] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (reason.trim()) {
      onSubmit(reason.trim())
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl max-w-md w-full">
        <div className="p-4 border-b border-brand-border dark:border-earth-700">
          <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
            <XCircle className="w-5 h-5 text-red-500" />
            Reject Response{count > 1 ? 's' : ''}
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
            Please provide a reason for rejecting {count > 1 ? `these ${count} responses` : 'this response'}.
          </p>
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              required
              placeholder={t('staffReviewResponses.explainWhyThisResponseIs')}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!reason.trim() || isSubmitting}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
              Reject
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Response Detail Modal
function ResponseDetailModal({
  response,
  onClose,
  onApprove,
  onReject,
  onEdit,
  onDelete,
  isProcessing,
}: {
  response: PendingResponseItem
  onClose: () => void
  onApprove: () => void
  onReject: () => void
  onEdit: () => void
  onDelete: () => void
  isProcessing: boolean
}): React.ReactElement {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-brand-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream">
            Response Details
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Status and Type */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs px-2 py-1 rounded-full bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream flex items-center gap-1">
              {REVIEW_TYPE_ICONS[response.review_type]}
              {REVIEW_TYPE_LABELS[response.review_type]}
            </span>
            <span className={clsx('text-xs px-2 py-1 rounded-full font-medium', STATUS_COLORS[response.moderation_status])}>
              {response.moderation_status}
            </span>
            {response.is_staff_response && (
              <span className="text-xs px-2 py-1 rounded-full bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light">
                Staff Response
              </span>
            )}
          </div>

          {/* Item Info */}
          <div>
            <h3 className="text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-1">
              Item
            </h3>
            <p className="font-medium text-brand-dark dark:text-brand-cream">
              {response.item_title}
            </p>
          </div>

          {/* Original Review */}
          <div>
            <h3 className="text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-2">
              Original Review
            </h3>
            <div className="bg-brand-cream/50 dark:bg-earth-700/50 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  by {response.reviewer_name || 'Anonymous'}
                </span>
                <StarRating rating={response.review_rating} />
              </div>
              <p className="text-sm text-brand-dark dark:text-brand-cream">
                {response.review_content}
              </p>
            </div>
          </div>

          {/* Response */}
          <div>
            <h3 className="text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-2">
              Response
            </h3>
            <div className="bg-brand-white dark:bg-earth-900 rounded-lg p-4 border border-brand-border dark:border-earth-700">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  by {response.author_name || response.author_email || 'Unknown'}
                </span>
                <span className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                  {formatDate(response.created_at)}
                </span>
              </div>
              <p className="text-sm text-brand-dark dark:text-brand-cream whitespace-pre-wrap">
                {response.content}
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 border-t border-brand-border dark:border-earth-700 flex flex-wrap items-center gap-3">
          <button
            onClick={onEdit}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-lg"
          >
            <Edit className="w-4 h-4" />
            Edit
          </button>
          <button
            onClick={onDelete}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-lg"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
          <div className="flex-1" />
          {response.moderation_status === 'PENDING' && (
            <>
              <button
                onClick={onReject}
                disabled={isProcessing}
                className="flex items-center gap-1.5 px-4 py-2 text-sm border border-red-300 text-red-600 dark:border-red-800 dark:text-red-400 rounded-lg hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                Reject
              </button>
              <button
                onClick={onApprove}
                disabled={isProcessing}
                className="flex items-center gap-1.5 px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {isProcessing ? (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                ) : (
                  <CheckCircle className="w-4 h-4" />
                )}
                Approve
              </button>
            </>
          )}
          {response.moderation_status !== 'PENDING' && (
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// Main Page Component
export default function StaffReviewResponsesPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  // State
  const [activeTab, setActiveTab] = useState<'pending' | 'needing-response'>('pending')
  const [typeFilter, setTypeFilter] = useState<ReviewType | ''>('')
  const [page, setPage] = useState(1)
  const [selectedResponses, setSelectedResponses] = useState<number[]>([])
  const [showRejectionModal, setShowRejectionModal] = useState(false)
  const [composeReview, setComposeReview] = useState<PendingReviewItem | null>(null)
  const [viewResponse, setViewResponse] = useState<PendingResponseItem | null>(null)
  const [respondingTo, setRespondingTo] = useState<{ id: number; type: ReviewType } | null>(null)

  const perPage = 20

  // Check staff role
  const isStaff = user?.role === 'STAFF' || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'

  // Fetch stats
  const { data: stats } = useQuery({
    queryKey: ['review-response-stats'],
    queryFn: async () => {
      const response = await reviewResponseStaffAPI.getStats()
      return response.data
    },
    enabled: isStaff,
  })

  // Fetch pending responses
  const { data: pendingData, isLoading: pendingLoading } = useQuery({
    queryKey: ['pending-responses', page],
    queryFn: async () => {
      const response = await reviewResponseStaffAPI.getPendingResponses(page, perPage)
      return response.data
    },
    enabled: isStaff && activeTab === 'pending',
  })

  // Fetch reviews needing response
  const { data: needingResponseData, isLoading: needingResponseLoading } = useQuery({
    queryKey: ['reviews-needing-response', typeFilter, page],
    queryFn: async () => {
      const response = await reviewResponseStaffAPI.getReviewsNeedingResponse(
        typeFilter || undefined,
        page,
        perPage
      )
      return response.data
    },
    enabled: isStaff && activeTab === 'needing-response',
  })

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: async ({ responseId, reviewType }: { responseId: number; reviewType: ReviewType }) => {
      switch (reviewType) {
        case 'event':
          return eventReviewResponseAPI.approve(responseId, { approved: true })
        case 'strain':
          return strainReviewResponseAPI.approve(responseId, { approved: true })
        case 'indie-ebook':
          return indieEbookReviewResponseAPI.approve(responseId, { approved: true })
      }
    },
    onSuccess: () => {
      toast.success('Response approved')
      queryClient.invalidateQueries({ queryKey: ['pending-responses'] })
      queryClient.invalidateQueries({ queryKey: ['review-response-stats'] })
      setViewResponse(null)
    },
    onError: () => {
      toast.error(t('staffReviewResponses.failedToApproveResponse'))
    },
  })

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ responseId, reviewType, reason }: { responseId: number; reviewType: ReviewType; reason: string }) => {
      switch (reviewType) {
        case 'event':
          return eventReviewResponseAPI.approve(responseId, { approved: false, reason })
        case 'strain':
          return strainReviewResponseAPI.approve(responseId, { approved: false, reason })
        case 'indie-ebook':
          return indieEbookReviewResponseAPI.approve(responseId, { approved: false, reason })
      }
    },
    onSuccess: () => {
      toast.success('Response rejected')
      queryClient.invalidateQueries({ queryKey: ['pending-responses'] })
      queryClient.invalidateQueries({ queryKey: ['review-response-stats'] })
      setShowRejectionModal(false)
      setSelectedResponses([])
      setViewResponse(null)
    },
    onError: () => {
      toast.error(t('staffReviewResponses.failedToRejectResponse'))
    },
  })

  // Create response mutation
  const createResponseMutation = useMutation({
    mutationFn: async ({ reviewId, reviewType, content }: { reviewId: number; reviewType: ReviewType; content: string }) => {
      const data: CreateReviewResponseRequest = { content }
      switch (reviewType) {
        case 'event':
          return eventReviewResponseAPI.create(reviewId, data)
        case 'strain':
          return strainReviewResponseAPI.create(reviewId, data)
        case 'indie-ebook':
          return indieEbookReviewResponseAPI.create(reviewId, data)
      }
    },
    onSuccess: () => {
      toast.success('Response submitted successfully')
      queryClient.invalidateQueries({ queryKey: ['reviews-needing-response'] })
      queryClient.invalidateQueries({ queryKey: ['review-response-stats'] })
      setComposeReview(null)
    },
    onError: () => {
      toast.error(t('staffReviewResponses.failedToSubmitResponse'))
    },
  })

  // Handlers
  const handleApprove = useCallback((response: PendingResponseItem) => {
    approveMutation.mutate({ responseId: response.id, reviewType: response.review_type })
  }, [approveMutation])

  const handleReject = useCallback((response: PendingResponseItem, reason: string) => {
    rejectMutation.mutate({ responseId: response.id, reviewType: response.review_type, reason })
  }, [rejectMutation])

  const handleBatchReject = useCallback((reason: string) => {
    if (selectedResponses.length === 0 || !pendingData) return
    const firstResponse = pendingData.items.find(r => selectedResponses.includes(r.id))
    if (firstResponse) {
      // For simplicity, reject one at a time (in production would use batch endpoint)
      selectedResponses.forEach((id) => {
        const response = pendingData.items.find(r => r.id === id)
        if (response) {
          rejectMutation.mutate({ responseId: id, reviewType: response.review_type, reason })
        }
      })
    }
  }, [selectedResponses, pendingData, rejectMutation])

  const handleComposeSubmit = useCallback((content: string) => {
    if (!composeReview) return
    createResponseMutation.mutate({
      reviewId: composeReview.review_id,
      reviewType: composeReview.review_type,
      content,
    })
  }, [composeReview, createResponseMutation])

  const toggleResponseSelection = useCallback((id: number, selected: boolean) => {
    if (selected) {
      setSelectedResponses(prev => [...prev, id])
    } else {
      setSelectedResponses(prev => prev.filter(r => r !== id))
    }
  }, [])

  // Auth check
  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
          Sign In Required
        </h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          Please sign in to access this page.
        </p>
        <Link to="/login" className="inline-block px-6 py-3 bg-brand-accent text-white rounded-lg">
          Sign In
        </Link>
      </div>
    )
  }

  if (!isStaff) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
          Staff Only
        </h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          This page is only accessible to library staff.
        </p>
        <Link to="/" className="inline-block px-6 py-3 bg-brand-accent text-white rounded-lg">
          Go Home
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream flex items-center gap-3">
            <MessageSquare className="w-8 h-8 text-brand-accent" />
            Review Responses
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">
            Manage and moderate author/staff responses to reviews
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <StatsCard
            icon={<Clock className="w-5 h-5" />}
            label="Pending Moderation"
            value={stats.pending_moderation}
            color="text-amber-500"
          />
          <StatsCard
            icon={<MessageSquare className="w-5 h-5" />}
            label="Total Responses"
            value={stats.total_responses}
          />
          <StatsCard
            icon={<Calendar className="w-5 h-5" />}
            label="Event Responses"
            value={stats.responses_by_type.event}
            color="text-earth-500"
          />
          <StatsCard
            icon={<Leaf className="w-5 h-5" />}
            label="Strain Responses"
            value={stats.responses_by_type.strain}
            color="text-green-500"
          />
          <StatsCard
            icon={<BookOpen className="w-5 h-5" />}
            label="Indie Ebook Responses"
            value={stats.responses_by_type['indie-ebook']}
            color="text-purple-500"
          />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-brand-border dark:border-earth-700">
        <button
          onClick={() => { setActiveTab('pending'); setPage(1); setSelectedResponses([]); }}
          className={clsx(
            'px-4 py-2 font-medium transition-colors relative',
            activeTab === 'pending'
              ? 'text-brand-accent'
              : 'text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream'
          )}
        >
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Pending Moderation
            {stats && stats.pending_moderation > 0 && (
              <span className="px-2 py-0.5 bg-amber-500 text-white text-xs rounded-full">
                {stats.pending_moderation}
              </span>
            )}
          </div>
          {activeTab === 'pending' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-accent" />
          )}
        </button>
        <button
          onClick={() => { setActiveTab('needing-response'); setPage(1); }}
          className={clsx(
            'px-4 py-2 font-medium transition-colors relative',
            activeTab === 'needing-response'
              ? 'text-brand-accent'
              : 'text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream'
          )}
        >
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4" />
            Reviews Needing Response
          </div>
          {activeTab === 'needing-response' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-accent" />
          )}
        </button>
      </div>

      {/* Pending Moderation Tab */}
      {activeTab === 'pending' && (
        <>
          {/* Batch Actions */}
          {selectedResponses.length > 0 && (
            <div className="bg-brand-cream dark:bg-earth-800 rounded-xl p-4 flex items-center justify-between">
              <span className="text-brand-dark dark:text-brand-cream font-medium">
                {selectedResponses.length} response{selectedResponses.length !== 1 ? 's' : ''} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedResponses([])}
                  className="px-3 py-1.5 text-sm text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-white dark:hover:bg-earth-700 rounded-lg"
                >
                  Clear
                </button>
                <button
                  onClick={() => setShowRejectionModal(true)}
                  className="px-3 py-1.5 text-sm text-red-600 dark:text-red-400 border border-red-300 dark:border-red-800 rounded-lg hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20"
                >
                  Reject Selected
                </button>
                <button
                  onClick={() => {
                    selectedResponses.forEach(id => {
                      const response = pendingData?.items.find(r => r.id === id)
                      if (response) {
                        approveMutation.mutate({ responseId: id, reviewType: response.review_type })
                      }
                    })
                    setSelectedResponses([])
                  }}
                  className="px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Approve Selected
                </button>
              </div>
            </div>
          )}

          {/* Pending List */}
          {pendingLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
            </div>
          ) : pendingData && pendingData.items.length > 0 ? (
            <div className="space-y-4">
              {pendingData.items.map((response) => (
                <PendingResponseCard
                  key={response.id}
                  response={response}
                  onApprove={() => handleApprove(response)}
                  onReject={() => {
                    setRespondingTo({ id: response.id, type: response.review_type })
                    setShowRejectionModal(true)
                  }}
                  onView={() => setViewResponse(response)}
                  isSelected={selectedResponses.includes(response.id)}
                  onSelect={(selected) => toggleResponseSelection(response.id, selected)}
                />
              ))}

              {/* Pagination */}
              {pendingData.pages > 1 && (
                <div className="flex items-center justify-between pt-4">
                  <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    Page {page} of {pendingData.pages} ({pendingData.total} total)
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="p-2 rounded-lg hover:bg-brand-cream dark:hover:bg-earth-700 disabled:opacity-50"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setPage(p => Math.min(pendingData.pages, p + 1))}
                      disabled={page >= pendingData.pages}
                      className="p-2 rounded-lg hover:bg-brand-cream dark:hover:bg-earth-700 disabled:opacity-50"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 bg-brand-cream dark:bg-earth-800 rounded-xl">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500/50" />
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
                All caught up!
              </h3>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                No responses waiting for moderation.
              </p>
            </div>
          )}
        </>
      )}

      {/* Reviews Needing Response Tab */}
      {activeTab === 'needing-response' && (
        <>
          {/* Filters */}
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-brand-dark/60 dark:text-brand-cream/70" />
                <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">Filter by type:</span>
              </div>
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as ReviewType | '')
                  setPage(1)
                }}
                className="px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream"
              >
                <option value="">All Types</option>
                <option value="event">Event Reviews</option>
                <option value="strain">Strain Reviews</option>
                <option value="indie-ebook">Indie Ebook Reviews</option>
              </select>
            </div>
          </div>

          {/* Reviews List */}
          {needingResponseLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
            </div>
          ) : needingResponseData && needingResponseData.items.length > 0 ? (
            <div className="space-y-4">
              {needingResponseData.items.map((review) => (
                <ReviewNeedingResponseCard
                  key={`${review.review_type}-${review.review_id}`}
                  review={review}
                  onCompose={() => setComposeReview(review)}
                />
              ))}

              {/* Pagination */}
              {needingResponseData.pages > 1 && (
                <div className="flex items-center justify-between pt-4">
                  <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    Page {page} of {needingResponseData.pages} ({needingResponseData.total} total)
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="p-2 rounded-lg hover:bg-brand-cream dark:hover:bg-earth-700 disabled:opacity-50"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setPage(p => Math.min(needingResponseData.pages, p + 1))}
                      disabled={page >= needingResponseData.pages}
                      className="p-2 rounded-lg hover:bg-brand-cream dark:hover:bg-earth-700 disabled:opacity-50"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 bg-brand-cream dark:bg-earth-800 rounded-xl">
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500/50" />
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
                All caught up!
              </h3>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                {typeFilter
                  ? `No ${REVIEW_TYPE_LABELS[typeFilter].toLowerCase()} need a staff response.`
                  : 'No reviews need a staff response right now.'}
              </p>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {composeReview && (
        <ComposeResponseModal
          review={composeReview}
          onClose={() => setComposeReview(null)}
          onSubmit={handleComposeSubmit}
          isSubmitting={createResponseMutation.isPending}
        />
      )}

      {showRejectionModal && (
        <RejectionModal
          onClose={() => {
            setShowRejectionModal(false)
            setRespondingTo(null)
          }}
          onSubmit={(reason) => {
            if (respondingTo) {
              rejectMutation.mutate({
                responseId: respondingTo.id,
                reviewType: respondingTo.type,
                reason
              })
            } else if (selectedResponses.length > 0) {
              handleBatchReject(reason)
            }
          }}
          isSubmitting={rejectMutation.isPending}
          count={respondingTo ? 1 : selectedResponses.length}
        />
      )}

      {viewResponse && (
        <ResponseDetailModal
          response={viewResponse}
          onClose={() => setViewResponse(null)}
          onApprove={() => handleApprove(viewResponse)}
          onReject={() => {
            setRespondingTo({ id: viewResponse.id, type: viewResponse.review_type })
            setShowRejectionModal(true)
          }}
          onEdit={() => {
            toast.error(t('staffReviewResponses.editFunctionalityNotYetImplemented'))
          }}
          onDelete={() => {
            toast.error(t('staffReviewResponses.deleteFunctionalityNotYetImplemented'))
          }}
          isProcessing={approveMutation.isPending}
        />
      )}
    </div>
  )
}
