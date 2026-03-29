import { useState, useEffect } from 'react'
import {
  MessageCircle, Plus, Radio, Loader,
  AlertCircle, Check, X, Star, CheckCircle, XCircle,
  Users, Send,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import { apiClient } from '@/lib/api-client'
import { AdminShell } from '@/components/shells'
import type {
  AmaSessionListItem,
  AmaQuestion,
} from '@/api/domains/content/amas-api'
import {
  listAmaSessions,
  createAmaSession,
  transitionAmaStatus,
  getModerationQueue,
  moderateQuestion,
  toggleFeature,
  answerQuestion,
  getAmaDetail,
} from '@/api/domains/content/amas-api'

// ==================== Types ====================

interface IndieAuthorOption {
  id: number
  pen_name: string
}

type Tab = 'sessions' | 'moderate'

// ==================== Helpers ====================

function StatCard({
  label,
  value,
  icon: Icon,
  sublabel,
}: {
  label: string
  value: string | number
  icon: React.ElementType
  sublabel?: string
}) {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">{label}</p>
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mt-1">{value}</p>
          {sublabel && (
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 mt-0.5">{sublabel}</p>
          )}
        </div>
        <div className="w-10 h-10 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    live: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    grace_period: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    upcoming: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    archived: 'bg-earth-100 text-earth-600 dark:bg-earth-800 dark:text-earth-300',
  }
  const labels: Record<string, string> = {
    live: 'Live',
    grace_period: 'Grace Period',
    upcoming: 'Upcoming',
    archived: 'Archived',
  }
  return (
    <span className={clsx('inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full', styles[status] || styles.upcoming)}>
      {status === 'live' && <span className="w-1.5 h-1.5 bg-red-500 rounded-full motion-safe:animate-pulse" aria-hidden="true" />}
      {labels[status] || status}
    </span>
  )
}

// ==================== Create AMA Modal ====================

interface CreateAmaPayload {
  title: string
  description?: string
  scheduled_start?: string
  scheduled_end?: string
  indie_author_id?: number
  guest_author_name?: string
  guest_author_bio?: string
  guest_author_photo_url?: string
  grace_period_hours?: number
  max_questions_per_patron?: number
}

interface CreateAmaFormProps {
  onSave: (data: CreateAmaPayload) => Promise<void>
  onClose: () => void
  isSaving: boolean
}

function CreateAmaModal({ onSave, onClose, isSaving }: CreateAmaFormProps) {
  const { token } = useAuth()
  const [authorType, setAuthorType] = useState<'indie' | 'guest'>('guest')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [scheduledStart, setScheduledStart] = useState('')
  const [scheduledEnd, setScheduledEnd] = useState('')
  const [indieAuthorId, setIndieAuthorId] = useState<number | ''>('')
  const [guestName, setGuestName] = useState('')
  const [guestBio, setGuestBio] = useState('')
  const [guestPhotoUrl, setGuestPhotoUrl] = useState('')
  const [gracePeriodHours, setGracePeriodHours] = useState(48)
  const [maxQuestions, setMaxQuestions] = useState(5)
  const [error, setError] = useState<string | null>(null)
  const [authors, setAuthors] = useState<IndieAuthorOption[]>([])
  const [loadingOptions, setLoadingOptions] = useState(true)

  useEffect(() => {
    if (!token) return
    const loadOptions = async () => {
      try {
        const authorsRes = await apiClient<IndieAuthorOption[]>('/indie/authors', { params: { limit: 200 } }).catch(() => [] as IndieAuthorOption[])
        setAuthors(Array.isArray(authorsRes) ? authorsRes : [])
      } catch {
        // Non-critical
      } finally {
        setLoadingOptions(false)
      }
    }
    void loadOptions()
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Title is required.')
      return
    }
    if (authorType === 'guest' && !guestName.trim()) {
      setError('Guest author name is required.')
      return
    }
    if (authorType === 'indie' && !indieAuthorId) {
      setError('Please select an indie author.')
      return
    }
    setError(null)

    const payload: CreateAmaPayload = {
      title: title.trim(),
      grace_period_hours: gracePeriodHours,
      max_questions_per_patron: maxQuestions,
    }
    if (description.trim()) payload.description = description.trim()
    if (scheduledStart) payload.scheduled_start = new Date(scheduledStart).toISOString()
    if (scheduledEnd) payload.scheduled_end = new Date(scheduledEnd).toISOString()

    if (authorType === 'indie') {
      payload.indie_author_id = Number(indieAuthorId)
    } else {
      payload.guest_author_name = guestName.trim()
      if (guestBio.trim()) payload.guest_author_bio = guestBio.trim()
      if (guestPhotoUrl.trim()) payload.guest_author_photo_url = guestPhotoUrl.trim()
    }
    await onSave(payload)
  }

  const inputClass = "w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-900/50 text-sm text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:border-lsc-orange"
  const labelClass = "block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <div
        className="bg-lsc-white dark:bg-earth-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Create new AMA session"
      >
        <div className="sticky top-0 bg-lsc-white dark:bg-earth-900 border-b border-lsc-border dark:border-earth-700 px-6 py-4 flex items-center justify-between">
          <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream text-lg">
            Create AMA Session
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-lsc-dark/60 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm px-4 py-3 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          {/* Title */}
          <div>
            <label htmlFor="ama-title" className={labelClass}>Title *</label>
            <input
              id="ama-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
              placeholder="e.g. AMA with Jane Doe"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="ama-description" className={labelClass}>Description</label>
            <textarea
              id="ama-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className={inputClass}
              placeholder="What is this AMA about?"
            />
          </div>

          {/* Scheduled start */}
          <div>
            <label htmlFor="ama-start" className={labelClass}>Scheduled Start</label>
            <input
              id="ama-start"
              type="datetime-local"
              value={scheduledStart}
              onChange={(e) => setScheduledStart(e.target.value)}
              className={inputClass}
            />
          </div>

          {/* Scheduled end */}
          <div>
            <label htmlFor="ama-end" className={labelClass}>Scheduled End</label>
            <input
              id="ama-end"
              type="datetime-local"
              value={scheduledEnd}
              onChange={(e) => setScheduledEnd(e.target.value)}
              className={inputClass}
            />
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 mt-1">
              Optional. Leave blank for open-ended sessions.
            </p>
          </div>

          {/* Author type toggle */}
          <div>
            <label className={labelClass}>Author Type</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAuthorType('guest')}
                className={clsx(
                  'px-3 py-1.5 rounded-lg text-sm transition-colors',
                  authorType === 'guest'
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-cream dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream/80 dark:hover:bg-earth-700'
                )}
              >
                Guest Author
              </button>
              <button
                type="button"
                onClick={() => setAuthorType('indie')}
                className={clsx(
                  'px-3 py-1.5 rounded-lg text-sm transition-colors',
                  authorType === 'indie'
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-cream dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream/80 dark:hover:bg-earth-700'
                )}
              >
                Indie Author
              </button>
            </div>
          </div>

          {authorType === 'indie' ? (
            <div>
              <label htmlFor="ama-indie-author" className={labelClass}>Indie Author *</label>
              {loadingOptions ? (
                <div className="flex items-center gap-2 text-sm text-lsc-dark/50 dark:text-lsc-cream/60 py-2">
                  <Loader className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
                  Loading authors...
                </div>
              ) : (
                <select
                  id="ama-indie-author"
                  value={indieAuthorId}
                  onChange={(e) => setIndieAuthorId(e.target.value ? Number(e.target.value) : '')}
                  className={inputClass}
                  required
                >
                  <option value="">Select an author...</option>
                  {authors.map((a) => (
                    <option key={a.id} value={a.id}>{a.pen_name}</option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="ama-guest-name" className={labelClass}>Guest Author Name *</label>
                <input
                  id="ama-guest-name"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className={inputClass}
                  placeholder="e.g. Jane Doe"
                  required
                />
              </div>
              <div>
                <label htmlFor="ama-guest-bio" className={labelClass}>Bio</label>
                <textarea
                  id="ama-guest-bio"
                  value={guestBio}
                  onChange={(e) => setGuestBio(e.target.value)}
                  rows={2}
                  className={inputClass}
                  placeholder="A short bio about the guest author..."
                />
              </div>
              <div>
                <label htmlFor="ama-guest-photo" className={labelClass}>Photo URL</label>
                <input
                  id="ama-guest-photo"
                  type="url"
                  value={guestPhotoUrl}
                  onChange={(e) => setGuestPhotoUrl(e.target.value)}
                  className={inputClass}
                  placeholder="https://..."
                />
              </div>
            </>
          )}

          {/* Grace period */}
          <div>
            <label htmlFor="ama-grace" className={labelClass}>
              Grace Period (hours)
            </label>
            <input
              id="ama-grace"
              type="number"
              min={1}
              max={168}
              value={gracePeriodHours}
              onChange={(e) => setGracePeriodHours(Number(e.target.value))}
              className={inputClass}
            />
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 mt-1">
              How long after going live the author can still answer questions before archiving.
            </p>
          </div>

          {/* Max questions per patron */}
          <div>
            <label htmlFor="ama-max-questions" className={labelClass}>
              Max Questions per Patron
            </label>
            <input
              id="ama-max-questions"
              type="number"
              min={1}
              max={50}
              value={maxQuestions}
              onChange={(e) => setMaxQuestions(Number(e.target.value))}
              className={inputClass}
            />
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 mt-1">
              Limit how many questions each patron can submit per session.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-earth-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-lg bg-lsc-orange text-white text-sm font-medium hover:bg-lsc-orange/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {isSaving && <Loader className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />}
              Create AMA
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ==================== Sessions Tab ====================

function SessionsTab({
  sessions,
  isLoading,
  onStatusChange,
}: {
  sessions: AmaSessionListItem[]
  isLoading: boolean
  onStatusChange: (sessionId: number, newStatus: string) => void
}) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-lsc-cream dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" aria-hidden="true" />
        ))}
      </div>
    )
  }

  if (sessions.length === 0) {
    return (
      <div className="text-center py-12 text-lsc-dark/50 dark:text-lsc-cream/70">
        <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-40" aria-hidden="true" />
        <p>No AMA sessions yet. Create one to get started.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {sessions.map((s) => (
        <div
          key={s.id}
          className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <StatusBadge status={s.status} />
                <span className="text-xs text-lsc-dark/40 dark:text-lsc-cream/50">
                  ID: {s.id}
                </span>
              </div>
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                {s.title}
              </h3>
              <div className="flex items-center gap-2 mt-2">
                {(s.author.profile_image_url || s.author.guest_author_photo_url) ? (
                  <img src={(s.author.profile_image_url || s.author.guest_author_photo_url)!} alt="" className="w-6 h-6 rounded-full object-cover" />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center">
                    <Users className="w-3 h-3 text-lsc-orange" aria-hidden="true" />
                  </div>
                )}
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  {s.author.pen_name || s.author.guest_author_name || 'Author'}
                </span>
                {s.author.guest_author_name && !s.author.indie_author_id && (
                  <span className="text-xs px-1.5 py-0.5 rounded bg-lsc-cream dark:bg-earth-700 text-lsc-dark/50 dark:text-lsc-cream/60">Guest</span>
                )}
              </div>
              <div className="flex items-center gap-4 mt-2 text-xs text-lsc-dark/50 dark:text-lsc-cream/60">
                <span>{s.total_questions} questions</span>
                <span>{s.total_answered} answered</span>
                {s.scheduled_start && (
                  <span>
                    {new Date(s.scheduled_start).toLocaleDateString(undefined, {
                      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
                    })}
                  </span>
                )}
              </div>
            </div>

            {/* Status transition buttons */}
            <div className="flex flex-col gap-1.5 shrink-0">
              {s.status === 'upcoming' && (
                <button
                  onClick={() => onStatusChange(s.id, 'live')}
                  className="px-3 py-1.5 text-xs font-medium bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-1"
                >
                  <Radio className="w-3 h-3" aria-hidden="true" /> Go Live
                </button>
              )}
              {s.status === 'live' && (
                <button
                  onClick={() => onStatusChange(s.id, 'grace_period')}
                  className="px-3 py-1.5 text-xs font-medium bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors"
                >
                  Grace Period
                </button>
              )}
              {s.status !== 'archived' && (
                <button
                  onClick={() => onStatusChange(s.id, 'archived')}
                  className="px-3 py-1.5 text-xs font-medium bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 rounded-lg hover:bg-earth-200 dark:hover:bg-earth-600 transition-colors"
                >
                  Archive
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ==================== Moderation Tab ====================

function ModerationTab({ token }: { token: string }) {
  const [sessions, setSessions] = useState<AmaSessionListItem[]>([])
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null)
  const [pendingQuestions, setPendingQuestions] = useState<AmaQuestion[]>([])
  const [allQuestions, setAllQuestions] = useState<AmaQuestion[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false)
  const [answerDrafts, setAnswerDrafts] = useState<Record<number, string>>({})

  // Load active sessions
  useEffect(() => {
    const load = async () => {
      try {
        const result = await listAmaSessions({ limit: 50 })
        const active = result.items.filter((s) => s.status !== 'archived')
        setSessions(active)
        const first = active[0]
        if (first && !selectedSessionId) {
          setSelectedSessionId(first.id)
        }
      } catch {
        // handled
      } finally {
        setIsLoading(false)
      }
    }
    void load()
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

  // Load questions for selected session
  useEffect(() => {
    if (!selectedSessionId) return
    const load = async () => {
      setIsLoadingQuestions(true)
      try {
        const [modQueue, detail] = await Promise.all([
          getModerationQueue(token, selectedSessionId),
          getAmaDetail(selectedSessionId, token),
        ])
        setPendingQuestions(modQueue.items)
        setAllQuestions(detail.questions)
      } catch {
        // handled
      } finally {
        setIsLoadingQuestions(false)
      }
    }
    void load()
  }, [selectedSessionId, token])

  const handleModerate = async (questionId: number, action: string, reason?: string) => {
    try {
      await moderateQuestion(token, questionId, action as 'approve' | 'reject', reason)
      // Refresh
      if (selectedSessionId) {
        const [modQueue, detail] = await Promise.all([
          getModerationQueue(token, selectedSessionId),
          getAmaDetail(selectedSessionId, token),
        ])
        setPendingQuestions(modQueue.items)
        setAllQuestions(detail.questions)
      }
    } catch {
      // handled
    }
  }

  const handleFeatureToggle = async (questionId: number) => {
    try {
      await toggleFeature(token, questionId)
      if (selectedSessionId) {
        const detail = await getAmaDetail(selectedSessionId, token)
        setAllQuestions(detail.questions)
      }
    } catch {
      // handled
    }
  }

  const handleAnswerSubmit = async (questionId: number) => {
    const text = answerDrafts[questionId]
    if (!text?.trim()) return
    try {
      await answerQuestion(token, questionId, text)
      setAnswerDrafts((prev) => { const n = { ...prev }; delete n[questionId]; return n })
      if (selectedSessionId) {
        const detail = await getAmaDetail(selectedSessionId, token)
        setAllQuestions(detail.questions)
      }
    } catch {
      // handled
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <div key={i} className="h-20 bg-lsc-cream dark:bg-earth-800 rounded-xl motion-safe:animate-pulse" aria-hidden="true" />
        ))}
      </div>
    )
  }

  if (sessions.length === 0) {
    return (
      <div className="text-center py-12 text-lsc-dark/50 dark:text-lsc-cream/70">
        <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-40" aria-hidden="true" />
        <p>No active AMA sessions to moderate.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Session selector */}
      <div>
        <label htmlFor="mod-session" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
          Select Session
        </label>
        <select
          id="mod-session"
          value={selectedSessionId || ''}
          onChange={(e) => setSelectedSessionId(Number(e.target.value))}
          className="w-full max-w-md px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-900/50 text-sm text-lsc-dark dark:text-lsc-cream focus:outline-none focus:border-lsc-orange"
        >
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title} ({s.status})
            </option>
          ))}
        </select>
      </div>

      {isLoadingQuestions ? (
        <div className="flex items-center gap-2 py-8 justify-center text-lsc-dark/50 dark:text-lsc-cream/60">
          <Loader className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
          Loading questions...
        </div>
      ) : (
        <>
          {/* Pending moderation */}
          {pendingQuestions.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                Pending Moderation ({pendingQuestions.length})
              </h3>
              <div className="space-y-3">
                {pendingQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 flex items-start justify-between gap-3 border border-lsc-border dark:border-earth-700"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-lsc-dark dark:text-lsc-cream">{q.question_text}</p>
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 mt-1">
                        {q.patron_display_name || 'Anonymous'} -- {new Date(q.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        onClick={() => handleModerate(q.id, 'approved')}
                        className="p-2 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400 dark:hover:bg-green-900/50 transition-colors"
                        title="Approve"
                        aria-label={`Approve question from ${q.patron_display_name || 'Anonymous'}`}
                      >
                        <CheckCircle className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        onClick={() => handleModerate(q.id, 'rejected', 'Not appropriate')}
                        className="p-2 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 transition-colors"
                        title="Reject"
                        aria-label={`Reject question from ${q.patron_display_name || 'Anonymous'}`}
                      >
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pendingQuestions.length === 0 && (
            <div className="bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-xl p-4 text-sm text-green-700 dark:text-green-300 flex items-center gap-2">
              <Check className="w-4 h-4" aria-hidden="true" />
              No pending questions to moderate for this session.
            </div>
          )}

          {/* Approved questions - manage features and answers */}
          {allQuestions.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
                Approved Questions ({allQuestions.length})
              </h3>
              <div className="space-y-3">
                {allQuestions.map((q) => (
                  <div
                    key={q.id}
                    className={clsx(
                      'bg-lsc-white dark:bg-earth-800 rounded-xl border p-4',
                      q.is_featured
                        ? 'border-lsc-orange/40 ring-1 ring-lsc-orange/20'
                        : 'border-lsc-border dark:border-earth-700'
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        {q.is_featured && (
                          <div className="flex items-center gap-1 text-lsc-orange text-xs font-semibold mb-1">
                            <Star className="w-3 h-3 fill-current" aria-hidden="true" /> Featured
                          </div>
                        )}
                        <p className="text-sm text-lsc-dark dark:text-lsc-cream">{q.question_text}</p>
                        <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 mt-1">
                          {q.patron_display_name || 'Anonymous'} -- {q.upvote_count} upvotes
                        </p>

                        {q.answer_text ? (
                          <div className="mt-3 pl-3 border-l-2 border-lsc-orange/30">
                            <p className="text-xs font-semibold text-lsc-orange mb-0.5">Author's Answer</p>
                            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 whitespace-pre-wrap">{q.answer_text}</p>
                          </div>
                        ) : (
                          <div className="mt-2">
                            {answerDrafts[q.id] !== undefined ? (
                              <div className="flex gap-2">
                                <textarea
                                  value={answerDrafts[q.id] ?? ''}
                                  onChange={(e) => setAnswerDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                                  placeholder="Type the author's answer..."
                                  className="flex-1 resize-none rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-900/50 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream placeholder-earth-500 focus:outline-none focus:border-lsc-orange"
                                  rows={2}
                                />
                                <div className="flex flex-col gap-1 self-end">
                                  <button
                                    onClick={() => handleAnswerSubmit(q.id)}
                                    disabled={!answerDrafts[q.id]?.trim()}
                                    className="px-3 py-1.5 text-xs font-medium bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 transition-colors"
                                  >
                                    Post
                                  </button>
                                  <button
                                    onClick={() => setAnswerDrafts((prev) => { const n = { ...prev }; delete n[q.id]; return n })}
                                    className="px-3 py-1.5 text-xs text-lsc-dark/50 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                onClick={() => setAnswerDrafts((prev) => ({ ...prev, [q.id]: '' }))}
                                className="text-xs text-lsc-orange hover:underline font-medium flex items-center gap-1"
                              >
                                <Send className="w-3 h-3" aria-hidden="true" /> Write answer
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleFeatureToggle(q.id)}
                        className={clsx(
                          'p-2 rounded-lg transition-colors shrink-0',
                          q.is_featured
                            ? 'text-lsc-orange bg-lsc-orange/10 hover:bg-lsc-orange/20'
                            : 'text-lsc-dark/30 dark:text-lsc-cream/40 hover:bg-lsc-cream dark:hover:bg-earth-700'
                        )}
                        title={q.is_featured ? 'Unfeature' : 'Feature'}
                        aria-label={q.is_featured ? 'Unfeature this question' : 'Feature this question'}
                      >
                        <Star className={clsx('w-4 h-4', q.is_featured && 'fill-current')} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ==================== Main Admin Page ====================

export default function AdminAmaPage(): React.ReactElement {
  const { token } = useAuth()
  const [activeTab, setActiveTab] = useState<Tab>('sessions')
  const [sessions, setSessions] = useState<AmaSessionListItem[]>([])
  const [isLoadingSessions, setIsLoadingSessions] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [globalError, setGlobalError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg)
    setTimeout(() => setSuccessMsg(null), 3000)
  }

  // Load sessions
  useEffect(() => {
    if (!token) return
    const load = async () => {
      try {
        const result = await listAmaSessions({ limit: 50 })
        setSessions(result.items)
      } catch {
        setGlobalError('Unable to load AMA sessions.')
      } finally {
        setIsLoadingSessions(false)
      }
    }
    void load()
  }, [token])

  const handleCreateAma = async (data: CreateAmaPayload) => {
    if (!token) return
    setIsSaving(true)
    setGlobalError(null)
    try {
      const created = await createAmaSession(token, data)
      // Refresh list
      const result = await listAmaSessions({ limit: 50 })
      setSessions(result.items)
      setShowCreateForm(false)
      showSuccess(`AMA session "${created.title}" created.`)
    } catch (err: any) {
      setGlobalError(err?.detail || err?.message || 'Failed to create AMA session.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleStatusChange = async (sessionId: number, newStatus: string) => {
    if (!token) return
    setGlobalError(null)
    try {
      await transitionAmaStatus(token, sessionId, newStatus as any)
      const result = await listAmaSessions({ limit: 50 })
      setSessions(result.items)
      showSuccess(`Session status updated to "${newStatus}".`)
    } catch (err: any) {
      setGlobalError(err?.detail || err?.message || 'Failed to update status.')
    }
  }

  // Stats
  const totalSessions = sessions.length
  const liveSessions = sessions.filter((s) => s.status === 'live' || s.status === 'grace_period').length
  const totalQuestions = sessions.reduce((sum, s) => sum + s.total_questions, 0)
  const totalAnswered = sessions.reduce((sum, s) => sum + s.total_answered, 0)

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'sessions', label: 'Sessions', icon: MessageCircle },
    { id: 'moderate', label: 'Moderate', icon: CheckCircle },
  ]

  return (
    <AdminShell
      title="Author AMAs"
      subtitle="Create and manage author Ask Me Anything sessions."
      icon={<MessageCircle className="w-7 h-7 text-lsc-orange" />}
      actions={
        activeTab === 'sessions' ? (
          <button
            onClick={() => setShowCreateForm(true)}
            className="px-4 py-2 bg-lsc-orange text-white rounded-xl font-medium hover:bg-lsc-orange/90 transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New AMA
          </button>
        ) : undefined
      }
    >
      <div className="space-y-6">
      {/* Stats */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Sessions" value={totalSessions} icon={MessageCircle} />
        <StatCard label="Active Now" value={liveSessions} icon={Radio} sublabel="Live or grace period" />
        <StatCard label="Total Questions" value={totalQuestions} icon={Users} />
        <StatCard label="Answered" value={totalAnswered} icon={CheckCircle} sublabel={totalQuestions > 0 ? `${Math.round((totalAnswered / totalQuestions) * 100)}% rate` : 'No questions yet'} />
      </div>

      {/* Global messages */}
      {globalError && (
        <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          {globalError}
          <button onClick={() => setGlobalError(null)} className="ml-auto text-red-400 hover:text-red-600" aria-label="Dismiss error">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {successMsg && (
        <div className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
          <Check className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          {successMsg}
        </div>
      )}

      {/* Tabs */}
      <nav className="flex gap-1 border-b border-lsc-border dark:border-earth-700" aria-label="Admin sections">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors',
                activeTab === tab.id
                  ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light'
                  : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream hover:border-lsc-border dark:hover:border-earth-600'
              )}
              aria-current={activeTab === tab.id ? 'page' : undefined}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {tab.label}
            </button>
          )
        })}
      </nav>

      {/* Tab content */}
      <div>
        {activeTab === 'sessions' && (
          <SessionsTab
            sessions={sessions}
            isLoading={isLoadingSessions}
            onStatusChange={handleStatusChange}
          />
        )}

        {activeTab === 'moderate' && token && (
          <ModerationTab token={token} />
        )}
      </div>

      {/* Create AMA modal */}
      {showCreateForm && (
        <CreateAmaModal
          onSave={handleCreateAma}
          onClose={() => setShowCreateForm(false)}
          isSaving={isSaving}
        />
      )}
      </div>
    </AdminShell>
  )
}
