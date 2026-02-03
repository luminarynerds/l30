import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  MessageSquare,
  Calendar,
  Clock,
  Send,
  CheckCircle,
  AlertCircle,
  Loader2,
  ChevronLeft,
  User,
  Mail,
  Phone,
  Building,
  FileText,
  Info,
} from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../services/api'
import {
  getMeetingCommentPeriods,
  submitPublicComment,
  type CommentPeriod,
  type PublicCommentSubmit,
} from '../../services/board-public-comments-api'

interface BoardMeeting {
  id: number
  meeting_type: string
  title: string
  description?: string
  scheduled_date: string
  start_time?: string
  end_time?: string
  location?: string
  is_virtual: boolean
  virtual_meeting_url?: string
  is_cancelled: boolean
  public_comment_enabled: boolean
}

interface AgendaItem {
  id: number
  title: string
  item_number: string
}

const meetingTypeLabels: Record<string, string> = {
  regular: 'Regular Meeting',
  special: 'Special Meeting',
  emergency: 'Emergency Meeting',
  committee: 'Committee Meeting',
  workshop: 'Workshop',
  public_hearing: 'Public Hearing',
}

export default function PublicCommentsPage() {
  const { meetingId } = useParams()
  const [meeting, setMeeting] = useState<BoardMeeting | null>(null)
  const [commentPeriods, setCommentPeriods] = useState<CommentPeriod[]>([])
  const [agendaItems, setAgendaItems] = useState<AgendaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [formData, setFormData] = useState<PublicCommentSubmit>({
    commenter_name: '',
    commenter_email: '',
    commenter_phone: '',
    organization: '',
    is_resident: true,
    subject: '',
    comment_text: '',
    agenda_item_id: undefined,
  })

  useEffect(() => {
    const fetchData = async () => {
      if (!meetingId) {
        setError('Meeting ID is required')
        setLoading(false)
        return
      }

      try {
        // Fetch meeting details
        const meetingsData = await api.get('/api/v1/board/meetings?limit=100')
        const meetings = Array.isArray(meetingsData) ? meetingsData : (meetingsData.meetings || [])
        const found = meetings.find((m: BoardMeeting) => m.id === parseInt(meetingId))

        if (!found) {
          setError('Meeting not found')
          setLoading(false)
          return
        }

        setMeeting(found)

        // Fetch comment periods
        const periods = await getMeetingCommentPeriods(parseInt(meetingId), true)
        setCommentPeriods(periods)

        // Fetch agenda items
        try {
          const agendaData = await api.get(`/api/v1/board/meetings/${meetingId}/agenda`)
          setAgendaItems(Array.isArray(agendaData) ? agendaData : (agendaData.items || []))
        } catch {
          // Agenda items may not be available
        }
      } catch (_err) {
        console.error(_err)
        setError('Unable to load meeting information')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [meetingId])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  const isCommentPeriodOpen = () => {
    if (commentPeriods.length === 0) return true // Allow if no periods configured
    const now = new Date()
    return commentPeriods.some((period) => {
      const opens = new Date(period.opens_at)
      const closes = new Date(period.closes_at)
      return period.is_active && period.allow_written && now >= opens && now <= closes
    })
  }

  const getOpenPeriod = () => {
    const now = new Date()
    return commentPeriods.find((period) => {
      const opens = new Date(period.opens_at)
      const closes = new Date(period.closes_at)
      return period.is_active && period.allow_written && now >= opens && now <= closes
    })
  }

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked
      setFormData((prev) => ({ ...prev, [name]: checked }))
    } else if (name === 'agenda_item_id') {
      setFormData((prev) => ({ ...prev, [name]: value ? parseInt(value) : undefined }))
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!meetingId) return

    // Validation
    if (!formData.commenter_name.trim()) {
      toast.error('Please enter your name')
      return
    }

    if (!formData.comment_text.trim()) {
      toast.error('Please enter your comment')
      return
    }

    const openPeriod = getOpenPeriod()
    if (openPeriod?.max_comment_length && formData.comment_text.length > openPeriod.max_comment_length) {
      toast.error(`Comment exceeds maximum length of ${openPeriod.max_comment_length} characters`)
      return
    }

    setSubmitting(true)
    try {
      await submitPublicComment(parseInt(meetingId), {
        ...formData,
        commenter_name: formData.commenter_name.trim(),
        commenter_email: formData.commenter_email?.trim() || undefined,
        commenter_phone: formData.commenter_phone?.trim() || undefined,
        organization: formData.organization?.trim() || undefined,
        subject: formData.subject?.trim() || undefined,
        comment_text: formData.comment_text.trim(),
      })

      setSubmitted(true)
      toast.success('Your comment has been submitted successfully')
    } catch (err: unknown) {
      const error = err as { message?: string }
      toast.error(error.message || 'Failed to submit comment. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
        </div>
      </div>
    )
  }

  if (error || !meeting) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Link
          to="/board/meetings"
          className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream mb-4"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Meetings
        </Link>
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-6">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
            <p className="text-red-700 dark:text-red-300">{error || 'Meeting not found'}</p>
          </div>
        </div>
      </div>
    )
  }

  // Success state after submission
  if (submitted) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Link
          to="/board/meetings"
          className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream mb-4"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Meetings
        </Link>

        <div className="max-w-2xl mx-auto">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-2xl p-8 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-green-800 dark:text-green-200 mb-2">
              Comment Submitted Successfully
            </h1>
            <p className="text-green-700 dark:text-green-300 mb-6">
              Thank you for your public comment. Your submission has been received and will be
              reviewed by staff before being presented to the board.
            </p>
            <div className="space-y-3">
              <Link
                to={`/board/meetings/${meetingId}`}
                className="inline-block px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                View Meeting Details
              </Link>
              <p className="text-sm text-green-600 dark:text-green-400">
                You may receive an email confirmation if you provided your email address.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const canSubmit = isCommentPeriodOpen() && meeting.public_comment_enabled !== false && !meeting.is_cancelled
  const openPeriod = getOpenPeriod()

  return (
    <div className="container mx-auto py-8 px-4">
      <Link
        to="/board/meetings"
        className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream mb-4"
      >
        <ChevronLeft className="h-4 w-4" /> Back to Meetings
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Form Section */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-earth-800 rounded-2xl shadow p-6">
            <div className="flex items-center gap-3 mb-6">
              <MessageSquare className="h-6 w-6 text-lsc-orange" />
              <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                Submit Public Comment
              </h1>
            </div>

            {/* Meeting Info */}
            <div className="bg-lsc-cream/50 dark:bg-earth-900/50 rounded-xl p-4 mb-6">
              <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                {meeting.title}
              </h2>
              <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  {formatDate(meeting.scheduled_date)}
                </div>
                <span className="px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded-full text-xs">
                  {meetingTypeLabels[meeting.meeting_type] || meeting.meeting_type}
                </span>
              </div>
            </div>

            {!canSubmit ? (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-6 w-6 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-amber-800 dark:text-amber-200 mb-2">
                      Comments Not Currently Accepted
                    </h3>
                    <p className="text-amber-700 dark:text-amber-300 text-sm">
                      {meeting.is_cancelled
                        ? 'This meeting has been cancelled.'
                        : meeting.public_comment_enabled === false
                        ? 'Public comments are not enabled for this meeting.'
                        : 'The public comment period is not currently open. Please check back during the designated comment period.'}
                    </p>
                    {commentPeriods.length > 0 && (
                      <div className="mt-4">
                        <h4 className="font-medium text-amber-800 dark:text-amber-200 mb-2">
                          Comment Period Schedule:
                        </h4>
                        {commentPeriods.map((period) => (
                          <div
                            key={period.id}
                            className="text-sm text-amber-700 dark:text-amber-300"
                          >
                            <strong>{period.title}:</strong> {formatDateTime(period.opens_at)} -{' '}
                            {formatDateTime(period.closes_at)}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Name */}
                <div>
                  <label
                    htmlFor="commenter_name"
                    className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                  >
                    <User className="h-4 w-4" />
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="commenter_name"
                    name="commenter_name"
                    value={formData.commenter_name}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    placeholder="Enter your full name"
                  />
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="commenter_email"
                    className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                  >
                    <Mail className="h-4 w-4" />
                    Email Address
                  </label>
                  <input
                    type="email"
                    id="commenter_email"
                    name="commenter_email"
                    value={formData.commenter_email || ''}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    placeholder="your@email.com (optional)"
                  />
                  <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
                    Provide your email to receive confirmation and updates
                  </p>
                </div>

                {/* Phone */}
                <div>
                  <label
                    htmlFor="commenter_phone"
                    className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                  >
                    <Phone className="h-4 w-4" />
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="commenter_phone"
                    name="commenter_phone"
                    value={formData.commenter_phone || ''}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    placeholder="(555) 555-5555 (optional)"
                  />
                </div>

                {/* Organization */}
                <div>
                  <label
                    htmlFor="organization"
                    className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                  >
                    <Building className="h-4 w-4" />
                    Organization
                  </label>
                  <input
                    type="text"
                    id="organization"
                    name="organization"
                    value={formData.organization || ''}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    placeholder="Organization name (optional)"
                  />
                </div>

                {/* Resident Status */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="is_resident"
                    name="is_resident"
                    checked={formData.is_resident}
                    onChange={handleInputChange}
                    className="w-4 h-4 rounded border-lsc-200 dark:border-earth-700 text-lsc-orange focus:ring-lsc-orange"
                  />
                  <label
                    htmlFor="is_resident"
                    className="text-sm text-lsc-dark dark:text-lsc-cream"
                  >
                    I am a resident of the library service area
                  </label>
                </div>

                {/* Agenda Item */}
                {agendaItems.length > 0 && (
                  <div>
                    <label
                      htmlFor="agenda_item_id"
                      className="flex items-center gap-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                    >
                      <FileText className="h-4 w-4" />
                      Related Agenda Item
                    </label>
                    <select
                      id="agenda_item_id"
                      name="agenda_item_id"
                      value={formData.agenda_item_id || ''}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    >
                      <option value="">General Comment (not specific to an item)</option>
                      {agendaItems.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.item_number}. {item.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Subject */}
                <div>
                  <label
                    htmlFor="subject"
                    className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1 block"
                  >
                    Subject
                  </label>
                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    value={formData.subject || ''}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    placeholder="Brief subject of your comment (optional)"
                  />
                </div>

                {/* Comment Text */}
                <div>
                  <label
                    htmlFor="comment_text"
                    className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1 block"
                  >
                    Your Comment <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="comment_text"
                    name="comment_text"
                    value={formData.comment_text}
                    onChange={handleInputChange}
                    required
                    rows={8}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-200 dark:border-earth-700 bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent resize-y"
                    placeholder="Enter your public comment here..."
                  />
                  {openPeriod?.max_comment_length && (
                    <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
                      {formData.comment_text.length} / {openPeriod.max_comment_length} characters
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <div className="flex items-center gap-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-5 w-5 motion-safe:animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="h-5 w-5" />
                        Submit Comment
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Comment Period Info */}
          {commentPeriods.length > 0 && (
            <div className="bg-white dark:bg-earth-800 rounded-2xl shadow p-6">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="h-5 w-5 text-lsc-orange" />
                <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream">Comment Periods</h2>
              </div>
              <div className="space-y-4">
                {commentPeriods.map((period) => {
                  const now = new Date()
                  const opens = new Date(period.opens_at)
                  const closes = new Date(period.closes_at)
                  const isOpen = period.is_active && now >= opens && now <= closes
                  const isPast = now > closes
                  const isFuture = now < opens

                  return (
                    <div
                      key={period.id}
                      className="p-3 rounded-lg bg-lsc-cream/50 dark:bg-earth-900/50"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-medium text-lsc-dark dark:text-lsc-cream text-sm">
                          {period.title}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            isOpen
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                              : isPast
                              ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                          }`}
                        >
                          {isOpen ? 'Open' : isPast ? 'Closed' : 'Upcoming'}
                        </span>
                      </div>
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                        {formatDateTime(period.opens_at)} - {formatDateTime(period.closes_at)}
                      </p>
                      {period.description && (
                        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">
                          {period.description}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Guidelines */}
          <div className="bg-white dark:bg-earth-800 rounded-2xl shadow p-6">
            <div className="flex items-center gap-2 mb-4">
              <Info className="h-5 w-5 text-lsc-orange" />
              <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream">Guidelines</h2>
            </div>
            <ul className="space-y-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                Comments are reviewed before being shared with the board
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                Be respectful and constructive in your feedback
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                Stay on topic related to library matters
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
                Comments become part of the public record
              </li>
            </ul>
          </div>

          {/* Links */}
          <div className="bg-white dark:bg-earth-800 rounded-2xl shadow p-6">
            <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Resources</h2>
            <div className="space-y-2">
              <Link
                to={`/board/meetings/${meetingId}`}
                className="block text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                View Meeting Details
              </Link>
              <Link
                to="/board/meetings"
                className="block text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                All Board Meetings
              </Link>
              <Link
                to="/board/documents"
                className="block text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                Meeting Documents
              </Link>
              <Link
                to="/board/members"
                className="block text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                Board Members
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
