import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import {
  Flag,
  RefreshCw,
  Loader2,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  Filter,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  TrendingUp,
  TrendingDown,
  AlertOctagon,
  X,
  Check,
  Info,
} from "lucide-react"
import toast from "react-hot-toast"
import {
  contentFlagService,
  ContentFlag,
  FlagStatistics,
  FlagListResponse,
  FlagsFeedback,
} from "../api/contentFlagService"
import { useTranslation } from '@/i18n'

// Status badge configuration
const STATUS_CONFIG: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
  PENDING: {
    bg: "bg-amber-100 dark:bg-amber-900/30",
    text: "text-amber-700 dark:text-amber-400",
    icon: <AlertTriangle className="w-4 h-4" />,
  },
  RESOLVED: {
    bg: "bg-green-100 dark:bg-green-900/30",
    text: "text-green-700 dark:text-green-400",
    icon: <CheckCircle className="w-4 h-4" />,
  },
  FALSE_POSITIVE: {
    bg: "bg-earth-100 dark:bg-earth-800/30",
    text: "text-brand-accent dark:text-brand-accent-light",
    icon: <XCircle className="w-4 h-4" />,
  },
  FALSE_NEGATIVE: {
    bg: "bg-red-100 dark:bg-red-900/30",
    text: "text-red-700 dark:text-red-400",
    icon: <AlertOctagon className="w-4 h-4" />,
  },
}

// Flag type configuration
const FLAG_TYPE_CONFIG: Record<string, { label: string; color: string }> = {
  spam: { label: "Spam", color: "bg-orange-500" },
  SPAM: { label: "Spam", color: "bg-orange-500" },
  inappropriate: { label: "Inappropriate", color: "bg-red-500" },
  offensive: { label: "Offensive", color: "bg-purple-500" },
  misleading: { label: "Misleading", color: "bg-yellow-500" },
  harassment: { label: "Harassment", color: "bg-pink-500" },
  HATE_SPEECH: { label: "Hate Speech", color: "bg-red-600" },
  EXCESSIVE_CAPS: { label: "Excessive Caps", color: "bg-amber-500" },
  SUSPICIOUS_PATTERN: { label: "Suspicious Pattern", color: "bg-yellow-600" },
  OFF_TOPIC: { label: "Off Topic", color: "bg-earth-500" },
  DUPLICATE: { label: "Duplicate", color: "bg-earth-500" },
  other: { label: "Other", color: "bg-earth-500" },
}

// Default configs
const DEFAULT_STATUS_CONFIG = {
  bg: "bg-amber-100 dark:bg-amber-900/30",
  text: "text-amber-700 dark:text-amber-400",
  icon: <AlertTriangle className="w-4 h-4" />,
}

const DEFAULT_FLAG_TYPE_CONFIG = {
  label: "Other",
  color: "bg-earth-500",
}

// Helper functions to get config with guaranteed non-undefined values
const getStatusConfig = (status: string): { bg: string; text: string; icon: React.ReactNode } => {
  const { t } = useTranslation()
  return STATUS_CONFIG[status] ?? DEFAULT_STATUS_CONFIG
}
const getFlagTypeConfig = (flagType: string): { label: string; color: string } => {
  return FLAG_TYPE_CONFIG[flagType] ?? DEFAULT_FLAG_TYPE_CONFIG
}

// Status options for filtering
const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "FALSE_POSITIVE", label: "False Positive" },
  { value: "FALSE_NEGATIVE", label: "False Negative" },
]

// Review type options for filtering
const REVIEW_TYPE_OPTIONS = [
  { value: "", label: "All Types" },
  { value: "event_review", label: "Event Reviews" },
  { value: "indie_review", label: "Indie Reviews" },
  { value: "book_review", label: "Book Reviews" },
  { value: "comment", label: "Comments" },
]

interface FlagDetailModalProps {
  flag: ContentFlag | null
  onClose: () => void
  onResolve: (flagId: number, feedback: FlagsFeedback) => Promise<void>
  onModerateReview: (reviewId: number, action: "approve" | "reject" | "remove", reason?: string) => Promise<void>
  onEditReview: (reviewId: number, comment: string, reason?: string) => Promise<void>
}

function FlagDetailModal({ flag, onClose, onResolve, onModerateReview, onEditReview }: FlagDetailModalProps) {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resolution, setResolution] = useState<"resolved" | "false_positive" | "false_negative">("resolved")
  const [isCorrectFlag, setIsCorrectFlag] = useState(true)
  const [resolutionNotes, setResolutionNotes] = useState("")
  const [staffFeedback, setStaffFeedback] = useState("")
  const [isActionSubmitting, setIsActionSubmitting] = useState(false)
  const [actionReason, setActionReason] = useState("")
  const [isEditing, setIsEditing] = useState(false)
  const [editedComment, setEditedComment] = useState("")

  useEffect(() => {
    if (flag?.review_content?.comment !== undefined) {
      setEditedComment(flag.review_content.comment || "")
    } else {
      setEditedComment("")
    }
    setActionReason("")
    setIsEditing(false)
  }, [flag])

  if (!flag) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      await onResolve(flag.id, {
        status: resolution,
        is_correct_flag: isCorrectFlag,
        ...(resolutionNotes && { resolution_notes: resolutionNotes }),
        ...(staffFeedback && { staff_feedback: staffFeedback }),
      })
      onClose()
    } catch (error: unknown) {
      // Error handled in parent
    } finally {
      setIsSubmitting(false)
    }
  }

  const statusConfig = getStatusConfig(flag.status)
  const flagTypeConfig = getFlagTypeConfig(flag.flag_type)
  const hasEventReview = flag.review_type === "event_review" && flag.review_content
  const analysisSummary =
    typeof flag.analysis_details?.summary === "string" ? flag.analysis_details.summary : null

  const handleModerationAction = async (action: "approve" | "reject" | "remove") => {
    if (!flag.review_id || !hasEventReview) return
    setIsActionSubmitting(true)
    try {
      await onModerateReview(flag.review_id, action, actionReason ? actionReason : undefined)
      setIsEditing(false)
    } catch (error: unknown) {
      // Error handled in parent
    } finally {
      setIsActionSubmitting(false)
    }
  }

  const handleEditSubmit = async () => {
    if (!flag.review_id || !hasEventReview) return
    setIsActionSubmitting(true)
    try {
      await onEditReview(flag.review_id, editedComment, actionReason ? actionReason : undefined)
      setIsEditing(false)
    } catch (error: unknown) {
      // Error handled in parent
    } finally {
      setIsActionSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-brand-border dark:border-earth-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-brand-accent/10 dark:bg-brand-accent/20 rounded-xl flex items-center justify-center">
              <Flag className="w-5 h-5 text-brand-accent" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
                Flag Details
              </h2>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                Review ID: {flag.review_id} | {flag.review_type.replace("_", " ")}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-xl transition-colors"
          >
            <X className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Status and Type */}
          <div className="flex flex-wrap gap-3">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${statusConfig.bg} ${statusConfig.text}`}>
              {statusConfig.icon}
              {flag.status.replace("_", " ")}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium text-white ${flagTypeConfig.color}`}>
              {flagTypeConfig.label}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream">
              Score: {flag.confidence_score}%
            </span>
          </div>

          {/* Confidence Score Bar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                AI Confidence Score
              </span>
              <span className={`text-sm font-bold ${
                flag.confidence_score >= 90 ? "text-red-600 dark:text-red-400" :
                flag.confidence_score >= 70 ? "text-amber-600 dark:text-amber-400" :
                "text-green-600 dark:text-green-400"
              }`}>
                {flag.confidence_score}%
              </span>
            </div>
            <div className="h-3 bg-brand-cream dark:bg-earth-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  flag.confidence_score >= 90 ? "bg-red-500" :
                  flag.confidence_score >= 70 ? "bg-amber-500" :
                  "bg-green-500"
                }`}
                style={{ width: `${flag.confidence_score}%` }}
              />
            </div>
          </div>

          {/* Flag Reason */}
          <div>
            <h3 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              Flag Reason
            </h3>
            <div className="bg-brand-cream/50 dark:bg-earth-700 rounded-xl p-4 text-sm text-brand-dark/80 dark:text-brand-cream/80">
              <p className="font-medium text-brand-dark dark:text-brand-cream">
                {flagTypeConfig.label}
              </p>
              {analysisSummary && (
                <p className="mt-1 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  {analysisSummary}
                </p>
              )}
            </div>
          </div>

          {/* Analysis Details */}
          {flag.analysis_details && Object.keys(flag.analysis_details).length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                AI Analysis Details
              </h3>
              <div className="bg-brand-cream/50 dark:bg-earth-700 rounded-xl p-4">
                <pre className="text-sm text-brand-dark/80 dark:text-brand-cream/80 whitespace-pre-wrap overflow-x-auto">
                  {JSON.stringify(flag.analysis_details, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* Review Content */}
          <div>
            <h3 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              Review Content
            </h3>
            {hasEventReview ? (
              <div className="bg-brand-cream/50 dark:bg-earth-700 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3 text-sm text-brand-dark/80 dark:text-brand-cream/80">
                  <span className="font-semibold text-brand-dark dark:text-brand-cream">
                    {flag.review_content?.event_title || "Event"}
                  </span>
                  {flag.review_content?.rating !== null && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream text-xs">
                      Rating: {flag.review_content?.rating}
                    </span>
                  )}
                  {flag.review_content?.moderation_status && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream text-xs">
                      Status: {flag.review_content.moderation_status}
                    </span>
                  )}
                  {flag.review_content?.is_removed === 1 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs">
                      Removed
                    </span>
                  )}
                </div>
                <div className="text-sm text-brand-dark dark:text-brand-cream whitespace-pre-wrap">
                  {flag.review_content?.comment || "No comment provided."}
                </div>
                {flag.review_content?.patron_email && (
                  <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                    Patron: {flag.review_content.patron_email}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-brand-cream/50 dark:bg-earth-700 rounded-xl p-4 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                Review details are not available for this content type.
              </div>
            )}
          </div>

          {/* Moderation Actions */}
          {hasEventReview && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                  Moderation Actions
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditing((prev) => !prev)}
                  className="text-xs text-brand-accent dark:text-brand-accent-light hover:underline"
                >
                  {isEditing ? "Cancel edit" : "Edit comment"}
                </button>
              </div>
              {isEditing && (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70">
                    Edited comment
                  </label>
                  <textarea
                    value={editedComment}
                    onChange={(e) => setEditedComment(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  Action reason (optional)
                </label>
                <input
                  type="text"
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder={t('staffContentFlags.provideContextForYourAction')}
                  className="w-full px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-sm text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleModerationAction("approve")}
                  disabled={isActionSubmitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-green-500 text-white text-sm font-medium hover:bg-green-600 disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleModerationAction("remove")}
                  disabled={isActionSubmitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" />
                  Remove
                </button>
                {isEditing && (
                  <button
                    type="button"
                    onClick={handleEditSubmit}
                    disabled={isActionSubmitting || editedComment.trim().length === 0}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-accent text-white text-sm font-medium hover:bg-brand-accent/90 disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    Save Edit
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Previous Resolution Info */}
          {flag.resolved_by && (
            <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-xl p-4">
              <h3 className="text-sm font-medium text-earth-800 dark:text-brand-accent-light/80 mb-2 flex items-center gap-2">
                <Info className="w-4 h-4" />
                Previous Resolution
              </h3>
              <div className="space-y-1 text-sm text-brand-accent dark:text-brand-accent-light">
                <p><strong>Resolved by:</strong> {flag.resolved_by}</p>
                {flag.resolved_at && (
                  <p><strong>Resolved at:</strong> {new Date(flag.resolved_at).toLocaleString()}</p>
                )}
                {flag.resolution_notes && (
                  <p><strong>Notes:</strong> {flag.resolution_notes}</p>
                )}
                {flag.staff_feedback && (
                  <p><strong>Staff feedback:</strong> {flag.staff_feedback}</p>
                )}
              </div>
            </div>
          )}

          {/* Resolution Form */}
          {flag.status === "PENDING" && (
            <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-brand-border dark:border-earth-700">
              <h3 className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                Resolve this Flag
              </h3>

              {/* Resolution Type */}
              <div>
                <label className="block text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-2">
                  Resolution Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => { setResolution("resolved"); setIsCorrectFlag(true); }}
                    className={`p-3 rounded-xl border-2 transition-colors text-left ${
                      resolution === "resolved"
                        ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                        : "border-brand-border dark:border-earth-700 hover:border-brand-accent"
                    }`}
                  >
                    <CheckCircle className={`w-5 h-5 mb-1 ${resolution === "resolved" ? "text-green-600 dark:text-green-400" : "text-brand-dark/70 dark:text-brand-cream/70"}`} />
                    <p className={`text-sm font-medium ${resolution === "resolved" ? "text-green-700 dark:text-green-300" : "text-brand-dark dark:text-brand-cream"}`}>
                      Resolved
                    </p>
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                      Flag was correct
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setResolution("false_positive"); setIsCorrectFlag(false); }}
                    className={`p-3 rounded-xl border-2 transition-colors text-left ${
                      resolution === "false_positive"
                        ? "border-brand-accent/50 bg-earth-50 dark:bg-earth-800/20"
                        : "border-brand-border dark:border-earth-700 hover:border-brand-accent"
                    }`}
                  >
                    <XCircle className={`w-5 h-5 mb-1 ${resolution === "false_positive" ? "text-brand-accent dark:text-brand-accent-light" : "text-brand-dark/70 dark:text-brand-cream/70"}`} />
                    <p className={`text-sm font-medium ${resolution === "false_positive" ? "text-brand-accent dark:text-brand-accent-light" : "text-brand-dark dark:text-brand-cream"}`}>
                      False Positive
                    </p>
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                      Incorrect flag
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setResolution("false_negative"); setIsCorrectFlag(false); }}
                    className={`p-3 rounded-xl border-2 transition-colors text-left ${
                      resolution === "false_negative"
                        ? "border-red-500 bg-red-50 dark:bg-red-900/20"
                        : "border-brand-border dark:border-earth-700 hover:border-brand-accent"
                    }`}
                  >
                    <AlertOctagon className={`w-5 h-5 mb-1 ${resolution === "false_negative" ? "text-red-600 dark:text-red-400" : "text-brand-dark/70 dark:text-brand-cream/70"}`} />
                    <p className={`text-sm font-medium ${resolution === "false_negative" ? "text-red-700 dark:text-red-300" : "text-brand-dark dark:text-brand-cream"}`}>
                      False Negative
                    </p>
                    <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                      Missed issue
                    </p>
                  </button>
                </div>
              </div>

              {/* Resolution Notes */}
              <div>
                <label className="block text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-2">
                  Resolution Notes (Optional)
                </label>
                <textarea
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder={t('staffContentFlags.addNotesAboutHowThis')}
                  rows={2}
                  className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent"
                />
              </div>

              {/* Staff Feedback for Model Training */}
              <div>
                <label className="block text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-2">
                  Feedback for AI Model (Optional)
                </label>
                <textarea
                  value={staffFeedback}
                  onChange={(e) => setStaffFeedback(e.target.value)}
                  placeholder={t('staffContentFlags.provideFeedbackToImproveThe')}
                  rows={2}
                  className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent"
                />
              </div>

              {/* Submit Button */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-6 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white font-medium rounded-xl transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Resolve Flag
                </button>
              </div>
            </form>
          )}

          {/* Timestamps */}
          <div className="text-xs text-brand-dark/60 dark:text-brand-cream/70 pt-4 border-t border-brand-border dark:border-earth-700">
            <p>Created: {new Date(flag.created_at).toLocaleString()}</p>
            <p>Updated: {new Date(flag.updated_at).toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function StaffContentFlagsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const [isLoading, setIsLoading] = useState(true)
  const [flags, setFlags] = useState<ContentFlag[]>([])
  const [stats, setStats] = useState<FlagStatistics | null>(null)
  const [totalFlags, setTotalFlags] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [perPage] = useState(20)

  // Filters
  const [statusFilter, setStatusFilter] = useState("")
  const [reviewTypeFilter, setReviewTypeFilter] = useState("")
  const [minScoreFilter, setMinScoreFilter] = useState(70)
  const [showFilters, setShowFilters] = useState(false)

  // Modal
  const [selectedFlag, setSelectedFlag] = useState<ContentFlag | null>(null)

  useEffect(() => {
    if (!authLoading && (!user || !["STAFF", "ADMIN", "SUPER_ADMIN"].includes(user.role))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const fetchFlags = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const response: FlagListResponse = await contentFlagService.getFlaggedContent(
        currentPage,
        perPage,
        {
          ...(statusFilter && { status: statusFilter }),
          ...(reviewTypeFilter && { review_type: reviewTypeFilter }),
          min_score: minScoreFilter,
        }
      )
      setFlags(response.items)
      setTotalFlags(response.total)
      setTotalPages(response.total_pages)
    } catch (error: unknown) {
      toast.error(t('staffContentFlags.failedToLoadFlaggedContent'))
    } finally {
      setIsLoading(false)
    }
  }, [token, currentPage, perPage, statusFilter, reviewTypeFilter, minScoreFilter])

  const fetchStats = useCallback(async () => {
    if (!token) return
    try {
      const statsData = await contentFlagService.getStatistics(30)
      setStats(statsData)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchFlags()
      fetchStats()
    }
  }, [token, isAuthenticated, fetchFlags, fetchStats])

  const handleResolveFlag = async (flagId: number, feedback: FlagsFeedback) => {
    try {
      await contentFlagService.resolveFlag(flagId, feedback)
      toast.success("Flag resolved successfully")
      fetchFlags()
      fetchStats()
    } catch (error: unknown) {
      toast.error(t('staffContentFlags.failedToResolveFlag'))
      throw error
    }
  }

  const handleModerateReview = async (
    reviewId: number,
    action: "approve" | "reject" | "remove",
    reason?: string
  ) => {
    try {
      await contentFlagService.moderateEventReview(reviewId, action, reason)
      toast.success(`Review ${action}d successfully`)
      await fetchFlags()
      await fetchStats()
      if (selectedFlag) {
        await handleViewDetails(selectedFlag.id)
      }
    } catch (error: unknown) {
      toast.error(`Failed to ${action} review`)
      throw error
    }
  }

  const handleEditReview = async (reviewId: number, comment: string, reason?: string) => {
    try {
      await contentFlagService.editEventReview(reviewId, {
        comment,
        ...(reason && { reason }),
      })
      toast.success("Review updated successfully")
      await fetchFlags()
      await fetchStats()
      if (selectedFlag) {
        await handleViewDetails(selectedFlag.id)
      }
    } catch (error: unknown) {
      toast.error(t('staffContentFlags.failedToUpdateReview'))
      throw error
    }
  }

  const handleViewDetails = async (flagId: number) => {
    try {
      const flagDetails = await contentFlagService.getFlagDetails(flagId)
      setSelectedFlag(flagDetails)
    } catch (error: unknown) {
      toast.error(t('staffContentFlags.failedToLoadFlagDetails'))
    }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
      </div>
    )
  }

  if (!user || !["STAFF", "ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    return <></>
  }

  return (
    <StaffLayout title="Content Moderation">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                Content Moderation
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Review and act on AI-flagged content
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors ${
                  showFilters
                    ? "bg-brand-accent text-white"
                    : "text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20"
                }`}
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
              <button
                onClick={() => { fetchFlags(); fetchStats(); }}
                className="flex items-center gap-2 px-4 py-2 text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-xl transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? "motion-safe:animate-spin" : ""}`} />
                Refresh
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          {stats && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <Flag className="w-4 h-4" />
                  <span className="text-xs uppercase">Total Flags</span>
                </div>
                <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                  {stats.total_flags}
                </p>
                <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
                  Last 30 days
                </p>
              </div>

              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <BarChart3 className="w-4 h-4" />
                  <span className="text-xs uppercase">Avg Confidence</span>
                </div>
                <p className={`text-2xl font-bold ${
                  stats.avg_confidence >= 80 ? "text-green-600 dark:text-green-400" :
                  stats.avg_confidence >= 60 ? "text-amber-600 dark:text-amber-400" :
                  "text-red-600 dark:text-red-400"
                }`}>
                  {stats.avg_confidence}%
                </p>
                <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
                  AI accuracy
                </p>
              </div>

              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <TrendingDown className="w-4 h-4" />
                  <span className="text-xs uppercase">False Positives</span>
                </div>
                <p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">
                  {stats.false_positives}
                </p>
                <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
                  {stats.false_positive_rate}% rate
                </p>
              </div>

              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-xs uppercase">High Confidence</span>
                </div>
                <p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">
                  {stats.high_confidence_flags}
                </p>
                <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
                  Score above 70%
                </p>
              </div>
            </div>
          )}

          {/* Filters Panel */}
          {showFilters && (
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                    Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                    className="w-full px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                    Review Type
                  </label>
                  <select
                    value={reviewTypeFilter}
                    onChange={(e) => { setReviewTypeFilter(e.target.value); setCurrentPage(1); }}
                    className="w-full px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent"
                  >
                    {REVIEW_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                    Min Score: {minScoreFilter}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={minScoreFilter}
                    onChange={(e) => { setMinScoreFilter(Number(e.target.value)); setCurrentPage(1); }}
                    className="w-full accent-brand-accent"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Flags Table */}
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
              </div>
            ) : flags.length === 0 ? (
              <div className="p-8 text-center">
                <Flag className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
                  No flagged content found
                </h3>
                <p className="text-brand-dark/70 dark:text-brand-cream/80">
                  {statusFilter || reviewTypeFilter
                    ? "Try adjusting your filters"
                    : "No content has been flagged for review"}
                </p>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-brand-cream/50 dark:bg-earth-700 border-b border-brand-border dark:border-earth-700">
                        <th className="px-6 py-4 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">
                          ID
                        </th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">
                          Review Type
                        </th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">
                          Flag Type
                        </th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">
                          Score
                        </th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">
                          Status
                        </th>
                        <th className="px-6 py-4 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">
                          Created
                        </th>
                        <th className="px-6 py-4 text-right text-sm font-semibold text-brand-dark dark:text-brand-cream">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {flags.map((flag, idx) => {
                        const statusConfig = getStatusConfig(flag.status)
                        const flagTypeConfig = getFlagTypeConfig(flag.flag_type)
                        return (
                          <tr
                            key={flag.id}
                            className={`border-b border-brand-border dark:border-earth-700 hover:bg-brand-cream/30 dark:hover:bg-earth-700/50 transition-colors ${
                              idx % 2 === 0 ? "bg-white dark:bg-earth-800" : "bg-brand-cream/20 dark:bg-earth-700/30"
                            }`}
                          >
                            <td className="px-6 py-4 text-sm text-brand-dark dark:text-brand-cream">
                              #{flag.id}
                            </td>
                            <td className="px-6 py-4 text-sm text-brand-dark dark:text-brand-cream capitalize">
                              {flag.review_type.replace("_", " ")}
                            </td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium text-white ${flagTypeConfig.color}`}>
                                {flagTypeConfig.label}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <div className="w-16 h-2 bg-brand-cream dark:bg-earth-700 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      flag.confidence_score >= 90 ? "bg-red-500" :
                                      flag.confidence_score >= 70 ? "bg-amber-500" :
                                      "bg-green-500"
                                    }`}
                                    style={{ width: `${flag.confidence_score}%` }}
                                  />
                                </div>
                                <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                                  {flag.confidence_score}%
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}>
                                {statusConfig.icon}
                                {flag.status.replace("_", " ")}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                              {new Date(flag.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button
                                onClick={() => handleViewDetails(flag.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-earth-700 rounded-xl transition-colors"
                              >
                                <Eye className="w-4 h-4" />
                                View
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-brand-border dark:divide-earth-700">
                  {flags.map((flag) => {
                    const statusConfig = getStatusConfig(flag.status)
                    const flagTypeConfig = getFlagTypeConfig(flag.flag_type)
                    return (
                      <div key={flag.id} className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                              #{flag.id}
                            </span>
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium text-white ${flagTypeConfig.color}`}>
                              {flagTypeConfig.label}
                            </span>
                          </div>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}>
                            {statusConfig.icon}
                            {flag.status.replace("_", " ")}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-brand-dark/70 dark:text-brand-cream/70 capitalize">
                            {flag.review_type.replace("_", " ")}
                          </span>
                          <span className={`font-medium ${
                            flag.confidence_score >= 90 ? "text-red-600 dark:text-red-400" :
                            flag.confidence_score >= 70 ? "text-amber-600 dark:text-amber-400" :
                            "text-green-600 dark:text-green-400"
                          }`}>
                            {flag.confidence_score}% confidence
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                            {new Date(flag.created_at).toLocaleDateString()}
                          </span>
                          <button
                            onClick={() => handleViewDetails(flag.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-brand-accent hover:bg-brand-cream dark:hover:bg-earth-700 rounded-xl transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                            View
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between p-4 border-t border-brand-border dark:border-earth-700">
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    Showing {((currentPage - 1) * perPage) + 1} to {Math.min(currentPage * perPage, totalFlags)} of {totalFlags} flags
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-5 h-5 text-brand-dark dark:text-brand-cream" />
                    </button>
                    <span className="text-sm text-brand-dark dark:text-brand-cream">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-2 hover:bg-brand-cream dark:hover:bg-earth-700 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="w-5 h-5 text-brand-dark dark:text-brand-cream" />
                    </button>
                  </div>
                </div>
              </>
            )}
      </div>

      {/* Flag Detail Modal */}
      <FlagDetailModal
        flag={selectedFlag}
        onClose={() => setSelectedFlag(null)}
        onResolve={handleResolveFlag}
        onModerateReview={handleModerateReview}
        onEditReview={handleEditReview}
      />
    </StaffLayout>
  )
}
