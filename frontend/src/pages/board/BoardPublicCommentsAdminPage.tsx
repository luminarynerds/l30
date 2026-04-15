import ConfirmDialog from '@/components/ConfirmDialog'
import * as Sentry from "@sentry/browser"
import React, { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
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
  Plus,
  Play,
  Square,
  Trash2,
  Reply,
  Filter,
  ChevronUp,
  Settings,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getPendingComments,
  getMeetingComments,
  moderateComment,
  markCommentReadIntoRecord,
  addStaffResponse,
  deleteComment,
  registerSpeaker,
  startSpeaking,
  stopSpeaking,
  getMeetingCommentPeriods,
  createCommentPeriod,
  updateCommentPeriod,
  startCommentPeriod,
  endCommentPeriod,
  deleteCommentPeriod,
  type PublicComment,
  type CommentPeriod,
  type PublicCommentSubmit,
  type CommentPeriodCreate,
} from '../../api/board-public-comments-api'
import api from '@/lib/api-client'
import { useTranslation} from '@/i18n'
import { StaffLayout } from '../../components/staff/StaffLayout'

interface BoardMeeting {
  id: number
  title: string
  scheduled_date: string
}

type TabType = 'pending' | 'approved' | 'rejected' | 'speakers' | 'periods'

export default function BoardPublicCommentsAdminPage(): React.ReactElement {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const meetingIdParam = searchParams.get('meeting')

  const [activeTab, setActiveTab] = useState<TabType>('pending')
  const [comments, setComments] = useState<PublicComment[]>([])
  const [commentPeriods, setCommentPeriods] = useState<CommentPeriod[]>([])
  const [meetings, setMeetings] = useState<BoardMeeting[]>([])
  const [selectedMeetingId, setSelectedMeetingId] = useState<number | null>(
    meetingIdParam ? parseInt(meetingIdParam) : null
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Modal states
  const [selectedComment, setSelectedComment] = useState<PublicComment | null>(null)
  const [moderationAction, setModerationAction] = useState<{
    type: 'approve' | 'reject' | 'read' | 'delete'
    comment: PublicComment
  } | null>(null)
  const [moderationNotes, setModerationNotes] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')

  // Staff response state
  const [respondingTo, setRespondingTo] = useState<PublicComment | null>(null)
  const [staffResponse, setStaffResponse] = useState('')

  // Speaker registration state
  const [showSpeakerForm, setShowSpeakerForm] = useState(false)
  const [speakerForm, setSpeakerForm] = useState<PublicCommentSubmit & { type: 'in_person' | 'virtual' }>({
    commenter_name: '',
    commenter_email: '',
    commenter_phone: '',
    organization: '',
    is_resident: true,
    subject: '',
    comment_text: '',
    type: 'in_person',
  })

  // Active speaker state
  const [activeSpeaker, setActiveSpeaker] = useState<number | null>(null)

  // Comment period form state
  const [showPeriodForm, setShowPeriodForm] = useState(false)
  const [editingPeriod, setEditingPeriod] = useState<CommentPeriod | null>(null)
  const [periodForm, setPeriodForm] = useState<CommentPeriodCreate>({
    title: '',
    description: '',
    opens_at: '',
    closes_at: '',
    is_active: true,
    allow_written: true,
    allow_in_person: true,
    allow_virtual: true,
    max_comment_length: 2000,
    speaker_time_limit_seconds: 180,
  })
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingDeletePeriodId, setPendingDeletePeriodId] = useState<number | null>(null)

  // Fetch meetings on mount
  useEffect(() => {
    const fetchMeetings = async () => {
      try {
        const data = await api.get(`${API_BASE}/board/meetings?limit=50`) as { meetings?: BoardMeeting[] } | BoardMeeting[]
        const meetingsList = Array.isArray(data) ? data : (data.meetings || [])
        setMeetings(meetingsList)
      } catch {
        Sentry.captureMessage('Failed to fetch meetings', 'error')
      }
    }
    fetchMeetings()
  }, [])

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      if (selectedMeetingId) {
        // Fetch comments for specific meeting
        const [commentsData, periodsData] = await Promise.all([
          getMeetingComments(selectedMeetingId),
          getMeetingCommentPeriods(selectedMeetingId, false),
        ])
        setComments(commentsData)
        setCommentPeriods(periodsData)
      } else {
        // Fetch all pending comments
        const pendingData = await getPendingComments(100)
        setComments(pendingData)
        setCommentPeriods([])
      }
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Unable to load data. Please try again.'
      setError(message)
      toast.error(message)
      setComments([])
      setCommentPeriods([])
    } finally {
      setLoading(false)
    }
  }, [selectedMeetingId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleMeetingChange = (meetingId: string) => {
    const id = meetingId ? parseInt(meetingId) : null
    setSelectedMeetingId(id)
    if (id) {
      setSearchParams({ meeting: String(id) })
    } else {
      setSearchParams({})
    }
  }

  const handleModerateComment = async () => {
    if (!moderationAction) return

    try {
      setSubmitting(true)

      if (moderationAction.type === 'delete') {
        await deleteComment(moderationAction.comment.id)
        toast.success(t('toast.boardPublicCommentsAdmin.commentDeleted'))
      } else if (moderationAction.type === 'read') {
        await markCommentReadIntoRecord(moderationAction.comment.id, {
          ...(moderationNotes && { reading_notes: moderationNotes }),
        })
        toast.success(t('boardPublicCommentsAdmin.commentMarkedAsReadInto'))
      } else {
        await moderateComment(moderationAction.comment.id, {
          status: moderationAction.type === 'approve' ? 'approved' : 'rejected',
          ...(moderationNotes && { moderation_notes: moderationNotes }),
          ...(moderationAction.type === 'reject' && rejectionReason && { rejection_reason: rejectionReason }),
        })
        toast.success(t('toast.boardPublicCommentsAdmin.commentTypeapproveapprovedrejected', { typeapproveapprovedrejected: moderationAction.type === 'approve' ? 'approved' : 'rejected' }))
      }

      setModerationAction(null)
      setModerationNotes('')
      setRejectionReason('')
      await fetchData()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Action failed. Please try again.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleStaffResponse = async () => {
    if (!respondingTo || !staffResponse.trim()) return

    try {
      setSubmitting(true)
      await addStaffResponse(respondingTo.id, { staff_response: staffResponse.trim() })
      toast.success(t('toast.boardPublicCommentsAdmin.staffResponseAdded'))
      setRespondingTo(null)
      setStaffResponse('')
      await fetchData()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to add response.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegisterSpeaker = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMeetingId || !speakerForm.commenter_name.trim()) return

    try {
      setSubmitting(true)
      await registerSpeaker(selectedMeetingId, {
        commenter_name: speakerForm.commenter_name.trim(),
        ...(speakerForm.commenter_email?.trim() && { commenter_email: speakerForm.commenter_email.trim() }),
        ...(speakerForm.commenter_phone?.trim() && { commenter_phone: speakerForm.commenter_phone.trim() }),
        ...(speakerForm.organization?.trim() && { organization: speakerForm.organization.trim() }),
        ...(typeof speakerForm.is_resident === 'boolean' && { is_resident: speakerForm.is_resident }),
        ...(speakerForm.subject?.trim() && { subject: speakerForm.subject.trim() }),
        comment_text: speakerForm.comment_text?.trim() || '',
      }, speakerForm.type)

      toast.success(t('toast.boardPublicCommentsAdmin.speakerRegistered'))
      setShowSpeakerForm(false)
      setSpeakerForm({
        commenter_name: '',
        commenter_email: '',
        commenter_phone: '',
        organization: '',
        is_resident: true,
        subject: '',
        comment_text: '',
        type: 'in_person',
      })
      await fetchData()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to register speaker.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleStartSpeaking = async (commentId: number) => {
    try {
      await startSpeaking(commentId)
      setActiveSpeaker(commentId)
      toast.success(t('toast.boardPublicCommentsAdmin.speakerStarted'))
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to start speaker.'
      toast.error(message)
    }
  }

  const handleStopSpeaking = async (commentId: number) => {
    try {
      const result = await stopSpeaking(commentId)
      setActiveSpeaker(null)
      toast.success(t('toast.boardPublicCommentsAdmin.speakerFinishedDurationseconds60Min', { durationseconds60: Math.round(result.duration_seconds / 60) }))
      await fetchData()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to stop speaker.'
      toast.error(message)
    }
  }

  const handleCreatePeriod = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMeetingId) return

    try {
      setSubmitting(true)
      if (editingPeriod) {
        await updateCommentPeriod(editingPeriod.id, periodForm)
        toast.success(t('toast.boardPublicCommentsAdmin.commentPeriodUpdated'))
      } else {
        await createCommentPeriod(selectedMeetingId, periodForm)
        toast.success(t('toast.boardPublicCommentsAdmin.commentPeriodCreated'))
      }
      setShowPeriodForm(false)
      setEditingPeriod(null)
      setPeriodForm({
        title: '',
        description: '',
        opens_at: '',
        closes_at: '',
        is_active: true,
        allow_written: true,
        allow_in_person: true,
        allow_virtual: true,
        max_comment_length: 2000,
        speaker_time_limit_seconds: 180,
      })
      await fetchData()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to save comment period.'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleStartPeriod = async (periodId: number) => {
    try {
      await startCommentPeriod(periodId)
      toast.success(t('toast.boardPublicCommentsAdmin.commentPeriodStarted'))
      await fetchData()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to start period.'
      toast.error(message)
    }
  }

  const handleEndPeriod = async (periodId: number) => {
    try {
      await endCommentPeriod(periodId)
      toast.success(t('toast.boardPublicCommentsAdmin.commentPeriodEnded'))
      await fetchData()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to end period.'
      toast.error(message)
    }
  }

  const handleDeletePeriod = (periodId: number) => {
    setPendingDeletePeriodId(periodId)
    setConfirmOpen(true)
  }

  const handleDeletePeriodConfirm = async () => {
    if (pendingDeletePeriodId === null) return
    setConfirmOpen(false)
    try {
      await deleteCommentPeriod(pendingDeletePeriodId)
      toast.success(t('toast.boardPublicCommentsAdmin.commentPeriodDeleted'))
      await fetchData()
    } catch (_err) {
      const message = _err instanceof Error ? _err.message : 'Failed to delete period.'
      toast.error(message)
    } finally {
      setPendingDeletePeriodId(null)
    }
  }

  const getStatusColor = (status: PublicComment['status']) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
      case 'rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
      case 'read_into_record':
        return 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light'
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

  // Filter comments based on active tab
  const pendingComments = comments.filter((c) => c.status === 'pending')
  const approvedComments = comments.filter((c) => c.status === 'approved' || c.status === 'read_into_record')
  const rejectedComments = comments.filter((c) => c.status === 'rejected')
  const speakerComments = comments.filter((c) => c.comment_type === 'in_person' || c.comment_type === 'virtual')

  const displayComments =
    activeTab === 'pending' ? pendingComments :
    activeTab === 'approved' ? approvedComments :
    activeTab === 'rejected' ? rejectedComments :
    activeTab === 'speakers' ? speakerComments : []

  if (loading) {
    return (
      <StaffLayout title="Public Comments Management">
        <div className="container mx-auto py-8 px-4">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
          </div>
        </div>
      </StaffLayout>
    )
  }

  return (
    <StaffLayout title="Public Comments Management">
    <div className="container mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream mb-1">
            Public Comments Management
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            Review, moderate, and manage public comments for board meetings
          </p>
        </div>
      </div>

      {/* Meeting Filter */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/70" />
            <label htmlFor="meeting-filter" className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              Filter by Meeting:
            </label>
          </div>
          <select
            id="meeting-filter"
            value={selectedMeetingId || ''}
            onChange={(e) => handleMeetingChange(e.target.value)}
            className="flex-1 max-w-md px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
          >
            <option value="">{t('boardPublicCommentsAdmin.allMeetingsPendingOnly')}</option>
            {meetings.map((meeting) => (
              <option key={meeting.id} value={meeting.id}>
                {meeting.title} ({new Date(meeting.scheduled_date).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-earth-200 dark:border-earth-700 overflow-x-auto mb-6">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'pending'
              ? 'border-lsc-orange text-lsc-orange'
              : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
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
              ? 'border-lsc-orange text-lsc-orange'
              : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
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
              ? 'border-lsc-orange text-lsc-orange'
              : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
          }`}
        >
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4" />
            Rejected ({rejectedComments.length})
          </div>
        </button>
        {selectedMeetingId && (
          <>
            <button
              onClick={() => setActiveTab('speakers')}
              className={`px-4 py-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'speakers'
                  ? 'border-lsc-orange text-lsc-orange'
                  : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
              }`}
            >
              <div className="flex items-center gap-2">
                <Mic className="w-4 h-4" />
                Speakers ({speakerComments.length})
              </div>
            </button>
            <button
              onClick={() => setActiveTab('periods')}
              className={`px-4 py-2 font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'periods'
                  ? 'border-lsc-orange text-lsc-orange'
                  : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
              }`}
            >
              <div className="flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Comment Periods ({commentPeriods.length})
              </div>
            </button>
          </>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-lg flex gap-3 mb-6">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Comment Periods Tab */}
      {activeTab === 'periods' && selectedMeetingId && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => {
                setEditingPeriod(null)
                setPeriodForm({
                  title: '',
                  description: '',
                  opens_at: '',
                  closes_at: '',
                  is_active: true,
                  allow_written: true,
                  allow_in_person: true,
                  allow_virtual: true,
                  max_comment_length: 2000,
                  speaker_time_limit_seconds: 180,
                })
                setShowPeriodForm(true)
              }}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
            >
              <Plus className="w-4 h-4" />
              Add Comment Period
            </button>
          </div>

          {showPeriodForm && (
            <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
              <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                {editingPeriod ? 'Edit Comment Period' : 'Create Comment Period'}
              </h3>
              <form onSubmit={handleCreatePeriod} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium mb-1">Title *</label>
                    <input
                      type="text"
                      value={periodForm.title}
                      onChange={(e) => setPeriodForm({ ...periodForm, title: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900"
                      placeholder={t('placeholder.boardPublicCommentsAdmin.egPremeetingPublicComment')}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <input
                      type="text"
                      value={periodForm.description || ''}
                      onChange={(e) => setPeriodForm({ ...periodForm, description: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900"
                      placeholder={t('placeholder.boardPublicCommentsAdmin.optionalDescription')}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Opens At *</label>
                    <input
                      type="datetime-local"
                      value={periodForm.opens_at}
                      onChange={(e) => setPeriodForm({ ...periodForm, opens_at: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Closes At *</label>
                    <input
                      type="datetime-local"
                      value={periodForm.closes_at}
                      onChange={(e) => setPeriodForm({ ...periodForm, closes_at: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Max Comments</label>
                    <input
                      type="number"
                      value={periodForm.max_comments || ''}
                      onChange={(e) => {
                        // eslint-disable-next-line @typescript-eslint/no-unused-vars
                        const { max_comments: _max_comments, ...rest } = periodForm
                        setPeriodForm(e.target.value ? { ...rest, max_comments: parseInt(e.target.value) } : rest)
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900"
                      placeholder={t('placeholder.boardPublicCommentsAdmin.noLimit')}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Max Comment Length</label>
                    <input
                      type="number"
                      value={periodForm.max_comment_length || ''}
                      onChange={(e) => {
                        // eslint-disable-next-line @typescript-eslint/no-unused-vars
                        const { max_comment_length: _max_comment_length, ...rest } = periodForm
                        setPeriodForm(e.target.value ? { ...rest, max_comment_length: parseInt(e.target.value) } : rest)
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900"
                      placeholder={t('placeholder.boardPublicCommentsAdmin.2000')}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={periodForm.is_active}
                      onChange={(e) => setPeriodForm({ ...periodForm, is_active: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">Active</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={periodForm.allow_written}
                      onChange={(e) => setPeriodForm({ ...periodForm, allow_written: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">Allow Written</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={periodForm.allow_in_person}
                      onChange={(e) => setPeriodForm({ ...periodForm, allow_in_person: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">Allow In-Person</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={periodForm.allow_virtual}
                      onChange={(e) => setPeriodForm({ ...periodForm, allow_virtual: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">Allow Virtual</span>
                  </label>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50"
                  >
                    {submitting ? 'Saving...' : (editingPeriod ? 'Update' : 'Create')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPeriodForm(false)}
                    className="px-4 py-2 border border-earth-200 dark:border-earth-700 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {commentPeriods.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
              <Calendar className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('boardPublicCommentsAdmin.noCommentPeriodsConfigured')}</p>
            </div>
          ) : (
            commentPeriods.map((period) => {
              const now = new Date()
              const opens = new Date(period.opens_at)
              const closes = new Date(period.closes_at)
              const isOpen = period.is_active && now >= opens && now <= closes
              const isPast = now > closes
              const hasStarted = !!period.actual_start_time
              const hasEnded = !!period.actual_end_time

              return (
                <div
                  key={period.id}
                  className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <h3 className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
                          {period.title}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          isOpen ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                          isPast ? 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300' :
                          'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                        }`}>
                          {isOpen ? 'Open' : isPast ? 'Closed' : 'Upcoming'}
                        </span>
                        {hasStarted && !hasEnded && (
                          <span className="px-3 py-1 rounded-full text-xs font-medium bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light">
                            In Progress
                          </span>
                        )}
                      </div>

                      {period.description && (
                        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-3">
                          {period.description}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          {opens.toLocaleString()} - {closes.toLocaleString()}
                        </div>
                        {period.max_comment_length && (
                          <div>Max {period.max_comment_length} chars</div>
                        )}
                        {period.max_comments && (
                          <div>Max {period.max_comments} comments</div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isOpen && !hasStarted && (
                        <button
                          onClick={() => handleStartPeriod(period.id)}
                          className="flex items-center gap-1 px-3 py-1 text-sm bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-900/50 rounded-lg"
                        >
                          <Play className="w-4 h-4" />
                          Start
                        </button>
                      )}
                      {hasStarted && !hasEnded && (
                        <button
                          onClick={() => handleEndPeriod(period.id)}
                          className="flex items-center gap-1 px-3 py-1 text-sm bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/50 rounded-lg"
                        >
                          <Square className="w-4 h-4" />
                          End
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setEditingPeriod(period)
                          setPeriodForm({
                            title: period.title,
                            description: period.description || '',
                            opens_at: period.opens_at.slice(0, 16),
                            closes_at: period.closes_at.slice(0, 16),
                            is_active: period.is_active,
                            allow_written: period.allow_written,
                            allow_in_person: period.allow_in_person,
                            allow_virtual: period.allow_virtual,
                            ...(period.max_comments && { max_comments: period.max_comments }),
                            ...(period.max_comment_length && { max_comment_length: period.max_comment_length }),
                            ...(period.speaker_time_limit_seconds && { speaker_time_limit_seconds: period.speaker_time_limit_seconds }),
                          })
                          setShowPeriodForm(true)
                        }}
                        className="flex items-center gap-1 px-3 py-1 text-sm bg-lsc-cream dark:bg-earth-700 rounded-lg hover:bg-lsc-cream/80"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeletePeriod(period.id)}
                        className="flex items-center gap-1 px-3 py-1 text-sm bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* Speakers Tab */}
      {activeTab === 'speakers' && selectedMeetingId && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowSpeakerForm(!showSpeakerForm)}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
            >
              {showSpeakerForm ? <ChevronUp className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              Register Speaker
            </button>
          </div>

          {showSpeakerForm && (
            <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
              <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                Register New Speaker
              </h3>
              <form onSubmit={handleRegisterSpeaker} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium mb-1">Name *</label>
                    <input
                      type="text"
                      value={speakerForm.commenter_name}
                      onChange={(e) => setSpeakerForm({ ...speakerForm, commenter_name: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Type *</label>
                    <select
                      value={speakerForm.type}
                      onChange={(e) => setSpeakerForm({ ...speakerForm, type: e.target.value as 'in_person' | 'virtual' })}
                      className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900"
                    >
                      <option value="in_person">In-Person</option>
                      <option value="virtual">Virtual</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Email</label>
                    <input
                      type="email"
                      value={speakerForm.commenter_email || ''}
                      onChange={(e) => setSpeakerForm({ ...speakerForm, commenter_email: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Organization</label>
                    <input
                      type="text"
                      value={speakerForm.organization || ''}
                      onChange={(e) => setSpeakerForm({ ...speakerForm, organization: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Topic/Subject</label>
                  <input
                    type="text"
                    value={speakerForm.subject || ''}
                    onChange={(e) => setSpeakerForm({ ...speakerForm, subject: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50"
                  >
                    {submitting ? 'Registering...' : 'Register Speaker'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSpeakerForm(false)}
                    className="px-4 py-2 border border-earth-200 dark:border-earth-700 rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {speakerComments.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
              <Mic className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No speakers registered</p>
            </div>
          ) : (
            speakerComments
              .sort((a, b) => (a.speaker_order || 0) - (b.speaker_order || 0))
              .map((comment) => (
                <div
                  key={comment.id}
                  className={`bg-white dark:bg-earth-800 rounded-lg border p-6 ${
                    activeSpeaker === comment.id
                      ? 'border-green-500 ring-2 ring-green-500/50'
                      : 'border-earth-200 dark:border-earth-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-lsc-cream dark:bg-earth-700 flex items-center justify-center font-bold text-lsc-dark dark:text-lsc-cream">
                        {comment.speaker_order || '-'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {comment.commenter_name}
                          </span>
                          {getCommentTypeIcon(comment.comment_type)}
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(comment.status)}`}>
                            {comment.status?.replace('_', ' ') ?? 'pending'}
                          </span>
                        </div>
                        {comment.subject && (
                          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                            {comment.subject}
                          </p>
                        )}
                        {comment.time_allocated_seconds && (
                          <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70">
                            Duration: {Math.floor(comment.time_allocated_seconds / 60)}m {comment.time_allocated_seconds % 60}s
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {comment.status === 'approved' && !comment.actual_start_time && (
                        <button
                          onClick={() => handleStartSpeaking(comment.id)}
                          className="flex items-center gap-1 px-3 py-1 text-sm bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-900/50 rounded-lg"
                        >
                          <Play className="w-4 h-4" />
                          Start
                        </button>
                      )}
                      {activeSpeaker === comment.id && (
                        <button
                          onClick={() => handleStopSpeaking(comment.id)}
                          className="flex items-center gap-1 px-3 py-1 text-sm bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/50 rounded-lg"
                        >
                          <Square className="w-4 h-4" />
                          Stop
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
          )}
        </div>
      )}

      {/* Comments Lists */}
      {activeTab !== 'periods' && activeTab !== 'speakers' && (
        <div className="space-y-4">
          {displayComments.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
              <MessageSquare className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-3" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                {activeTab === 'pending' ? 'No comments awaiting moderation' :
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
                        <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(comment.status)}`}>
                          {getStatusIcon(comment.status)}
                          {comment.status?.replace('_', ' ') ?? 'pending'}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-lsc-dark/50 dark:text-lsc-cream/70">
                          {getCommentTypeIcon(comment.comment_type)}
                          {comment.comment_type?.replace('_', ' ') ?? 'written'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mb-2">
                        <User className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70" />
                        <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                          {comment.commenter_name}
                        </span>
                        {comment.commenter_email && (
                          <span className="text-sm text-lsc-dark/50 dark:text-lsc-cream/70">
                            ({comment.commenter_email})
                          </span>
                        )}
                        {comment.organization && (
                          <span className="text-sm text-lsc-dark/50 dark:text-lsc-cream/70">
                            - {comment.organization}
                          </span>
                        )}
                      </div>

                      {comment.subject && (
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                          {comment.subject}
                        </p>
                      )}

                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-3">
                        {selectedComment?.id === comment.id ? comment.comment_text : (
                          comment.comment_text.length > 300
                            ? `${comment.comment_text.substring(0, 300)}...`
                            : comment.comment_text
                        )}
                      </p>

                      <div className="flex flex-wrap gap-4 text-xs text-lsc-dark/50 dark:text-lsc-cream/70">
                        <span>Submitted: {new Date(comment.submitted_at).toLocaleString()}</span>
                        {comment.moderated_at && (
                          <span>Moderated: {new Date(comment.moderated_at).toLocaleString()}</span>
                        )}
                      </div>

                      {comment.moderation_notes && (
                        <div className="mt-2 p-2 bg-lsc-cream/50 dark:bg-earth-900/50 rounded text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                          <strong>Moderation notes:</strong> {comment.moderation_notes}
                        </div>
                      )}

                      {comment.rejection_reason && (
                        <div className="mt-2 p-2 bg-red-50 dark:bg-red-900/20 rounded text-xs text-red-700 dark:text-red-300">
                          <strong>Rejection reason:</strong> {comment.rejection_reason}
                        </div>
                      )}

                      {comment.staff_response && (
                        <div className="mt-2 p-2 bg-earth-50 dark:bg-earth-800/20 rounded text-xs text-lsc-orange dark:text-lsc-orange-light">
                          <strong>Staff response:</strong> {comment.staff_response}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {comment.comment_text.length > 300 && (
                        <button
                          onClick={() => setSelectedComment(selectedComment?.id === comment.id ? null : comment)}
                          className="flex items-center gap-1 px-3 py-1 text-sm bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-earth-600 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                          {selectedComment?.id === comment.id ? 'Less' : 'Full'}
                        </button>
                      )}

                      {comment.status === 'pending' && (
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

                      {comment.status === 'approved' && (
                        <>
                          <button
                            onClick={() => setModerationAction({ type: 'read', comment })}
                            className="flex items-center gap-1 px-3 py-1 text-sm bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light hover:bg-earth-200 dark:hover:bg-earth-800/50 rounded-lg transition-colors"
                          >
                            <FileText className="w-4 h-4" />
                            Mark Read
                          </button>
                          {!comment.staff_response && (
                            <button
                              onClick={() => setRespondingTo(comment)}
                              className="flex items-center gap-1 px-3 py-1 text-sm bg-lsc-cream dark:bg-earth-700 rounded-lg hover:bg-lsc-cream/80"
                            >
                              <Reply className="w-4 h-4" />
                              Respond
                            </button>
                          )}
                        </>
                      )}

                      <button
                        onClick={() => setModerationAction({ type: 'delete', comment })}
                        className="flex items-center gap-1 px-3 py-1 text-sm bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Moderation Dialog */}
      {moderationAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              {moderationAction.type === 'approve' ? 'Approve Comment?' :
               moderationAction.type === 'reject' ? 'Reject Comment?' :
               moderationAction.type === 'read' ? 'Mark as Read into Record?' :
               'Delete Comment?'}
            </h2>
            <p className="mb-4 text-lsc-dark/70 dark:text-lsc-cream/70">
              {moderationAction.type === 'approve'
                ? 'This comment will be approved and may be displayed publicly.'
                : moderationAction.type === 'reject'
                ? 'This comment will be rejected and will not be displayed.'
                : moderationAction.type === 'read'
                ? 'This comment will be marked as having been read into the official record.'
                : 'This comment will be permanently deleted. This action cannot be undone.'}
            </p>
            {moderationAction.type !== 'delete' && (
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2 text-lsc-dark dark:text-lsc-cream">
                  {moderationAction.type === 'reject' ? 'Rejection Reason' : 'Notes'} (optional)
                </label>
                {moderationAction.type === 'reject' && (
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-sm mb-2"
                    placeholder={t('boardPublicCommentsAdmin.briefReasonForRejection')}
                  />
                )}
                <textarea
                  value={moderationNotes}
                  onChange={(e) => setModerationNotes(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-sm"
                  placeholder={t('boardPublicCommentsAdmin.addAnyNotesAboutThis')}
                />
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setModerationAction(null)
                  setModerationNotes('')
                  setRejectionReason('')
                }}
                disabled={submitting}
                className="px-4 py-2 border border-earth-200 dark:border-earth-700 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleModerateComment}
                disabled={submitting}
                className={`px-4 py-2 rounded-lg text-white disabled:opacity-50 ${
                  moderationAction.type === 'reject' || moderationAction.type === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-lsc-orange hover:bg-lsc-orange/90'
                }`}
              >
                {submitting ? 'Processing...' : (
                  moderationAction.type === 'approve' ? 'Approve' :
                  moderationAction.type === 'reject' ? 'Reject' :
                  moderationAction.type === 'read' ? 'Mark as Read' :
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Staff Response Dialog */}
      {respondingTo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              Add Staff Response
            </h2>
            <p className="mb-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Add an official staff response to this comment. This may be shared with the commenter and/or included in meeting records.
            </p>
            <textarea
              value={staffResponse}
              onChange={(e) => setStaffResponse(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream text-sm mb-4"
              placeholder={t('placeholder.boardPublicCommentsAdmin.enterYourResponse')}
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setRespondingTo(null)
                  setStaffResponse('')
                }}
                disabled={submitting}
                className="px-4 py-2 border border-earth-200 dark:border-earth-700 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleStaffResponse}
                disabled={submitting}
                className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Response'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete comment period?"
        message="Are you sure you want to delete this comment period? This cannot be undone."
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={handleDeletePeriodConfirm}
        onCancel={() => { setConfirmOpen(false); setPendingDeletePeriodId(null) }}
      />
    </div>
    </StaffLayout>
  )
}