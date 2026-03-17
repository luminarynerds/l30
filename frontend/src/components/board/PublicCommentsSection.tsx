import React, { useState, useEffect, useCallback } from 'react'
import { API_BASE } from '@/api/types';
import {
  MessageSquare,
  AlertCircle,
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Calendar,
  Eye,
  Mic,
  FileText,
  Video,
} from 'lucide-react'
import toast from 'react-hot-toast'
import ConfirmDialog from '../ConfirmDialog'
import api from '../../api/api'
import { useTranslation } from '@/i18n'

export interface PublicComment {
  id: number
  meeting_id?: number
  meeting_title?: string
  agenda_item_id?: number
  agenda_item_title?: string
  commenter_name: string
  commenter_email?: string
  commenter_address?: string
  comment_text: string
  comment_type: 'written' | 'in_person' | 'virtual'
  status: 'pending' | 'approved' | 'rejected' | 'read_into_record'
  submitted_at: string
  moderated_at?: string
  moderated_by_name?: string
  moderation_notes?: string
  is_anonymous: boolean
  speaker_slot_time?: string
  speaking_duration_minutes?: number
  actual_start_time?: string
  actual_end_time?: string
}

export interface CommentPeriod {
  id: number
  meeting_id?: number
  meeting_title?: string
  title: string
  description?: string
  opens_at: string
  closes_at: string
  max_comments_per_person: number
  max_comment_length: number
  require_name: boolean
  require_email: boolean
  is_active: boolean
  total_comments?: number
}

interface PublicCommentsSectionProps {
  token: string | null
  userRole: string
}

type TabType = 'queue' | 'periods' | 'approved' | 'rejected'

export default function PublicCommentsSection({
  token,
  userRole,
}: PublicCommentsSectionProps): React.ReactElement {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabType>('queue')
  const [comments, setComments] = useState<PublicComment[]>([])
  const [commentPeriods, setCommentPeriods] = useState<CommentPeriod[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [selectedComment, setSelectedComment] = useState<PublicComment | null>(null)
  const [moderationAction, setModerationAction] = useState<{
    type: 'approve' | 'reject' | 'read'
    comment: PublicComment
  } | null>(null)
  const [moderationNotes, setModerationNotes] = useState('')

  const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(userRole)

  const fetchComments = useCallback(async () => {
    if (!token) return

    try {
      setLoading(true)
      setError(null)
      const [queueData, periodsData] = await Promise.all([
        api.get(`${API_BASE}/board/public-comments/moderation-queue`),
        api.get(`${API_BASE}/board/public-comments/periods`),
      ])

      if (queueData && typeof queueData === 'object') {
        const commentsList = Array.isArray(queueData) ? queueData : (queueData.comments || [])
        setComments(commentsList)
      }

      if (periodsData && typeof periodsData === 'object') {
        const periodsList = Array.isArray(periodsData) ? periodsData : (periodsData.periods || [])
        setCommentPeriods(periodsList)
      }
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to load comments. Please try again.'
      setError(message)
      toast.error(message)
      setComments([])
      setCommentPeriods([])
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchComments()
  }, [fetchComments])

  const handleModerateComment = async () => {
    if (!token || !moderationAction) return

    try {
      setSubmitting(true)
      const endpoint = `${API_BASE}/board/public-comments/${moderationAction.comment.id}/moderate`
      const action = moderationAction.type === 'read' ? 'read_into_record' : moderationAction.type

      await api.post(endpoint, {
        status: action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'read_into_record',
        moderation_notes: moderationNotes || undefined,
      })

      const actionText = moderationAction.type === 'approve' ? 'approved' :
                        moderationAction.type === 'reject' ? 'rejected' : 'marked as read into record'
      toast.success(`Comment ${actionText}`)
      setModerationAction(null)
      setModerationNotes('')
      await fetchComments()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to moderate comment. Please try again.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusColor = (status: PublicComment['status']) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
      case 'rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
      case 'read_into_record':
        return 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light'
      case 'pending':
      default:
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
    }
  }

  const getStatusIcon = (status: PublicComment['status']) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="w-4 h-4" />
      case 'rejected':
        return <XCircle className="w-4 h-4" />
      case 'read_into_record':
        return <FileText className="w-4 h-4" />
      case 'pending':
      default:
        return <Clock className="w-4 h-4" />
    }
  }

  const getCommentTypeIcon = (type: PublicComment['comment_type']) => {
    switch (type) {
      case 'in_person':
        return <Mic className="w-4 h-4" />
      case 'virtual':
        return <Video className="w-4 h-4" />
      case 'written':
      default:
        return <FileText className="w-4 h-4" />
    }
  }

  const pendingComments = comments.filter((c) => c.status === 'pending')
  const approvedComments = comments.filter((c) => c.status === 'approved' || c.status === 'read_into_record')
  const rejectedComments = comments.filter((c) => c.status === 'rejected')

  const displayComments = activeTab === 'queue' ? pendingComments :
                          activeTab === 'approved' ? approvedComments :
                          activeTab === 'rejected' ? rejectedComments : []

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-brand-accent motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-1">
            Public Comments
          </h2>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            {pendingComments.length} comments awaiting moderation
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-earth-200 dark:border-earth-700 overflow-x-auto">
        <button
          onClick={() => setActiveTab('queue')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'queue'
              ? 'border-brand-accent text-brand-accent'
              : 'border-transparent text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream'
          }`}
        >
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Pending ({pendingComments.length})
          </div>
        </button>
        <button
          onClick={() => setActiveTab('approved')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'approved'
              ? 'border-brand-accent text-brand-accent'
              : 'border-transparent text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            Approved ({approvedComments.length})
          </div>
        </button>
        <button
          onClick={() => setActiveTab('rejected')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'rejected'
              ? 'border-brand-accent text-brand-accent'
              : 'border-transparent text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream'
          }`}
        >
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4" />
            Rejected ({rejectedComments.length})
          </div>
        </button>
        <button
          onClick={() => setActiveTab('periods')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'periods'
              ? 'border-brand-accent text-brand-accent'
              : 'border-transparent text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream'
          }`}
        >
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Comment Periods
          </div>
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-lg flex gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Comments List */}
      {activeTab !== 'periods' && (
        <div className="space-y-4">
          {displayComments.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
              <MessageSquare className="w-12 h-12 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-3" />
              <p className="text-brand-dark/70 dark:text-brand-cream/70">
                {activeTab === 'queue' ? 'No comments awaiting moderation' :
                 activeTab === 'approved' ? 'No approved comments' :
                 'No rejected comments'}
              </p>
            </div>
          ) : (
            displayComments.map((comment) => (
              <div
                key={comment.id}
                className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        {comment.status && (
                          <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(comment.status)}`}>
                            {getStatusIcon(comment.status)}
                            {comment.status.replace('_', ' ')}
                          </span>
                        )}
                        {comment.comment_type && (
                          <span className="flex items-center gap-1 text-xs text-brand-dark/60 dark:text-brand-cream/70">
                            {getCommentTypeIcon(comment.comment_type)}
                            {comment.comment_type.replace('_', ' ')}
                          </span>
                        )}
                        {comment.meeting_title && (
                          <span className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                            {comment.meeting_title}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mb-2">
                        <User className="w-4 h-4 text-brand-dark/60 dark:text-brand-cream/70" />
                        <span className="font-medium text-brand-dark dark:text-brand-cream">
                          {comment.is_anonymous ? 'Anonymous' : comment.commenter_name}
                        </span>
                        {comment.commenter_email && !comment.is_anonymous && (
                          <span className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
                            ({comment.commenter_email})
                          </span>
                        )}
                      </div>

                      <p className="text-brand-dark/70 dark:text-brand-cream/70 text-sm mb-3">
                        {selectedComment?.id === comment.id ? comment.comment_text : (
                          comment.comment_text.length > 200
                            ? `${comment.comment_text.substring(0, 200)}...`
                            : comment.comment_text
                        )}
                      </p>

                      <div className="flex flex-wrap gap-4 text-xs text-brand-dark/60 dark:text-brand-cream/70">
                        <span>Submitted: {new Date(comment.submitted_at).toLocaleString()}</span>
                        {comment.moderated_at && (
                          <span>Moderated: {new Date(comment.moderated_at).toLocaleString()}</span>
                        )}
                        {comment.moderated_by_name && (
                          <span>By: {comment.moderated_by_name}</span>
                        )}
                      </div>

                      {comment.moderation_notes && (
                        <div className="mt-2 p-2 bg-brand-cream/50 dark:bg-earth-900/50 rounded text-xs text-brand-dark/70 dark:text-brand-cream/70">
                          <strong>Moderation notes:</strong> {comment.moderation_notes}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {comment.comment_text.length > 200 && (
                        <button
                          onClick={() => setSelectedComment(selectedComment?.id === comment.id ? null : comment)}
                          className="flex items-center gap-1 px-3 py-1 text-sm bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream hover:bg-brand-cream/80 dark:hover:bg-earth-600 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                          {selectedComment?.id === comment.id ? 'Less' : 'Full'}
                        </button>
                      )}

                      {isAdmin && comment.status === 'pending' && (
                        <>
                          <button
                            onClick={() => setModerationAction({ type: 'approve', comment })}
                            className="flex items-center gap-1 px-3 py-1 text-sm bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-900/50 rounded-lg transition-colors"
                          >
                            <CheckCircle className="w-4 h-4" />
                            Approve
                          </button>
                          <button
                            onClick={() => setModerationAction({ type: 'reject', comment })}
                            className="flex items-center gap-1 px-3 py-1 text-sm bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/50 rounded-lg transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                            Reject
                          </button>
                        </>
                      )}

                      {isAdmin && comment.status === 'approved' && (
                        <button
                          onClick={() => setModerationAction({ type: 'read', comment })}
                          className="flex items-center gap-1 px-3 py-1 text-sm bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-brand-accent-light hover:bg-earth-200 dark:hover:bg-earth-800/50 rounded-lg transition-colors"
                        >
                          <FileText className="w-4 h-4" />
                          Mark Read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Comment Periods Tab */}
      {activeTab === 'periods' && (
        <div className="space-y-4">
          {commentPeriods.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
              <Calendar className="w-12 h-12 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-3" />
              <p className="text-brand-dark/70 dark:text-brand-cream/70">{t('components.board.publicCommentsSection.noCommentPeriodsConfigured')}</p>
            </div>
          ) : (
            commentPeriods.map((period) => {
              const now = new Date()
              const opens = new Date(period.opens_at)
              const closes = new Date(period.closes_at)
              const isOpen = now >= opens && now <= closes && period.is_active
              const isPast = now > closes
              const isFuture = now < opens

              return (
                <div
                  key={period.id}
                  className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <h3 className="text-lg font-bold text-brand-dark dark:text-brand-cream">
                          {period.title}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          isOpen ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                          isPast ? 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300' :
                          'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                        }`}>
                          {isOpen ? 'Open' : isPast ? 'Closed' : 'Upcoming'}
                        </span>
                      </div>

                      {period.description && (
                        <p className="text-brand-dark/70 dark:text-brand-cream/70 text-sm mb-3">
                          {period.description}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-4 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          {opens.toLocaleString()} - {closes.toLocaleString()}
                        </div>
                        {period.meeting_title && (
                          <div>Meeting: {period.meeting_title}</div>
                        )}
                        <div>Max {period.max_comment_length} chars</div>
                        <div>Max {period.max_comments_per_person} per person</div>
                        {period.total_comments !== undefined && (
                          <div>{period.total_comments} comments received</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* Moderation Dialog */}
      <ConfirmDialog
        isOpen={!!moderationAction}
        title={
          moderationAction?.type === 'approve' ? 'Approve Comment?' :
          moderationAction?.type === 'reject' ? 'Reject Comment?' :
          'Mark as Read into Record?'
        }
        message={
          <>
            <p className="mb-4">
              {moderationAction?.type === 'approve'
                ? 'This comment will be approved and may be displayed publicly.'
                : moderationAction?.type === 'reject'
                ? 'This comment will be rejected and will not be displayed.'
                : 'This comment will be marked as having been read into the official record.'}
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Moderation Notes (optional)</label>
              <textarea
                value={moderationNotes}
                onChange={(e) => setModerationNotes(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-700 text-sm"
                placeholder={t('components.board.publicCommentsSection.addAnyNotesAboutThis')}
              />
            </div>
          </>
        }
        confirmText={
          moderationAction?.type === 'approve' ? 'Approve' :
          moderationAction?.type === 'reject' ? 'Reject' :
          'Mark as Read'
        }
        cancelText="Cancel"
        confirmVariant={moderationAction?.type === 'reject' ? 'danger' : 'primary'}
        onConfirm={handleModerateComment}
        onCancel={() => {
          setModerationAction(null)
          setModerationNotes('')
        }}
        loading={submitting}
      />
    </div>
  )
}