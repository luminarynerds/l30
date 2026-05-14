/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as Sentry from "@/lib/sentry-lazy"
import {
  Loader2,
  Calendar,
  Clock,
  MapPin,
  User,
  Save,
  CheckCircle,
  ArrowLeft,
  AlertTriangle,
  FileText,
  ExternalLink,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getSession,
  updateSession,
  completeSession,
  type ParentOnboardingSession,
  type ParentOnboardingStatus,
} from '@/api/parent-onboarding-api'
import { useTranslation } from '@/i18n'
import { AdminShell } from '../components/shells/AdminShell'
import { parseDate } from '@/utils/format-utils'

function formatDate(d: string): string {
  const parsed = parseDate(d)
  if (!parsed) return '-'
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function StatusBadge({ status }: { status: string }) {
  const base = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium'
  const colors: Record<string, string> = {
    scheduled: 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-400',
    in_progress: 'bg-status-info-100 text-status-info-800 dark:bg-status-info-900/30 dark:text-status-info-400',
    completed: 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-400',
    cancelled: 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-400',
    no_show: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300',
  }
  return (
    <span className={`${base} ${colors[status] ?? 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300'}`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}

export default function ParentOnboardingSessionPage() {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const sessionId = Number(id)

  const [isEditing, setIsEditing] = useState(false)
  const [editNotes, setEditNotes] = useState('')
  const [editLocation, setEditLocation] = useState('')
  const [editStatus, setEditStatus] = useState<ParentOnboardingStatus>('scheduled')

  // Complete session form
  const [showCompleteForm, setShowCompleteForm] = useState(false)
  const [outcomes, setOutcomes] = useState('')
  const [resourcesProvided, setResourcesProvided] = useState('')
  const [referralsMade, setReferralsMade] = useState('')
  const [followUpDate, setFollowUpDate] = useState('')
  const [completeNotes, setCompleteNotes] = useState('')

  const {
    data: session,
    isLoading,
    error,
  } = useQuery<ParentOnboardingSession>({
    queryKey: ['parent-onboarding-session', sessionId],
    queryFn: () => getSession(sessionId),
    enabled: !isNaN(sessionId),
  })

  const updateMutation = useMutation({
    mutationFn: (data: Partial<ParentOnboardingSession>) => updateSession(sessionId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-onboarding-session', sessionId] })
      toast.success(t('Session updated'))
      setIsEditing(false)
    },
    onError: (err) => {
      Sentry.captureException(err)
      toast.error(t('Failed to update session'))
    },
  })

  const completeMutation = useMutation({
    mutationFn: (data: {
      outcomes?: string
      resources_provided?: string[]
      referrals_made?: string[]
      follow_up_date?: string
      notes?: string
    }) => completeSession(sessionId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parent-onboarding-session', sessionId] })
      queryClient.invalidateQueries({ queryKey: ['parent-onboarding-dashboard'] })
      toast.success(t('Session completed'))
      setShowCompleteForm(false)
    },
    onError: (err) => {
      Sentry.captureException(err)
      toast.error(t('Failed to complete session'))
    },
  })

  function startEditing() {
    if (!session) return
    setEditNotes(session.notes ?? '')
    setEditLocation(session.location ?? '')
    setEditStatus(session.status)
    setIsEditing(true)
  }

  function handleSave() {
    updateMutation.mutate({
      notes: editNotes,
      location: editLocation,
      status: editStatus,
    })
  }

  function handleComplete() {
    completeMutation.mutate({
      ...(outcomes && { outcomes }),
      ...(resourcesProvided && { resources_provided: resourcesProvided.split(',').map((s) => s.trim()) }),
      ...(referralsMade && { referrals_made: referralsMade.split(',').map((s) => s.trim()) }),
      ...(followUpDate && { follow_up_date: followUpDate }),
      ...(completeNotes && { notes: completeNotes }),
    })
  }

  if (error) {
    Sentry.captureException(error)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
      </div>
    )
  }

  if (error || !session) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-status-danger-500 mx-auto mb-2" />
          <p className="text-status-danger-700 dark:text-status-danger-300">{t('Failed to load session')}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-3 px-4 py-2 bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300 rounded-lg text-sm"
          >
            {t('Go Back')}
          </button>
        </div>
      </div>
    )
  }

  return (

    <AdminShell title="Onboarding Session">    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {t('Onboarding Session')} #{session.id}
          </h1>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            {session.session_type} - {session.patron_name ?? `Patron #${session.patron_id}`}
          </p>
        </div>
        <StatusBadge status={session.status} />
      </div>

      {/* Session Details */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            {t('Session Details')}
          </h2>
          {session.status !== 'completed' && session.status !== 'cancelled' && (
            <div className="flex items-center gap-2">
              {!isEditing && (
                <button
                  onClick={startEditing}
                  className="px-3 py-1.5 text-sm bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-border dark:hover:bg-earth-600 transition-colors"
                >
                  {t('Edit')}
                </button>
              )}
              {!showCompleteForm && !isEditing && (
                <button
                  onClick={() => setShowCompleteForm(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-status-success-600 text-white rounded-lg hover:bg-status-success-700 transition-colors"
                >
                  <CheckCircle className="w-4 h-4" />
                  {t('Complete Session')}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-3">
            <User className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/50" />
            <div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">{t('Patron')}</p>
              <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                {session.patron_name ?? `#${session.patron_id}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <User className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/50" />
            <div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">{t('Coordinator')}</p>
              <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                {session.coordinator_name ?? (session.coordinator_id ? `#${session.coordinator_id}` : t('Unassigned'))}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Calendar className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/50" />
            <div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">{t('Date')}</p>
              <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                {formatDate(session.scheduled_date)}
                {session.scheduled_time ? ` at ${session.scheduled_time}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Clock className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/50" />
            <div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">{t('Duration')}</p>
              <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                {session.duration_minutes ? `${session.duration_minutes} min` : t('Not set')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <MapPin className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/50" />
            <div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">{t('Location')}</p>
              {isEditing ? (
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  className="text-sm border border-lsc-border dark:border-earth-600 rounded px-2 py-1 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream w-full"
                />
              ) : (
                <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                  {session.location ?? t('Not set')}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FileText className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/50" />
            <div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60">{t('Session Type')}</p>
              <p className="text-sm text-lsc-dark dark:text-lsc-cream">{session.session_type}</p>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="mt-4">
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mb-1">{t('Notes')}</p>
          {isEditing ? (
            <textarea
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              rows={3}
              className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
            />
          ) : (
            <p className="text-sm text-lsc-dark dark:text-lsc-cream">
              {session.notes ?? t('No notes')}
            </p>
          )}
        </div>

        {/* Edit actions */}
        {isEditing && (
          <div className="flex items-center gap-2 mt-4">
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as ParentOnboardingStatus)}
              className="text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="scheduled">{t('Scheduled')}</option>
              <option value="in_progress">{t('In Progress')}</option>
              <option value="cancelled">{t('Cancelled')}</option>
              <option value="no_show">{t('No Show')}</option>
            </select>
            <div className="flex-1" />
            <button
              onClick={() => setIsEditing(false)}
              className="px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
            >
              {t('Cancel')}
            </button>
            <button
              onClick={handleSave}
              disabled={updateMutation.isPending}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors disabled:opacity-50"
            >
              {updateMutation.isPending ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Save className="w-4 h-4" />}
              {t('Save')}
            </button>
          </div>
        )}
      </div>

      {/* Complete Session Form */}
      {showCompleteForm && (
        <div className="bg-status-success-50 dark:bg-status-success-900/10 rounded-xl border border-status-success-200 dark:border-status-success-800/30 p-5">
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            {t('Complete Session')}
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                {t('Outcomes')}
              </label>
              <textarea
                value={outcomes}
                onChange={(e) => setOutcomes(e.target.value)}
                rows={3}
                className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder={t('Describe the session outcomes...')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                {t('Resources Provided')}
              </label>
              <input
                type="text"
                value={resourcesProvided}
                onChange={(e) => setResourcesProvided(e.target.value)}
                className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder={t('Comma-separated list of resources provided')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                {t('Referrals Made')}
              </label>
              <input
                type="text"
                value={referralsMade}
                onChange={(e) => setReferralsMade(e.target.value)}
                className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder={t('Comma-separated list of referrals')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                {t('Follow-up Date')}
              </label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                {t('Additional Notes')}
              </label>
              <textarea
                value={completeNotes}
                onChange={(e) => setCompleteNotes(e.target.value)}
                rows={2}
                className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <div className="flex items-center gap-2 justify-end">
              <button
                onClick={() => setShowCompleteForm(false)}
                className="px-4 py-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                {t('Cancel')}
              </button>
              <button
                onClick={handleComplete}
                disabled={completeMutation.isPending}
                className="flex items-center gap-1.5 px-4 py-2 text-sm bg-status-success-600 text-white rounded-lg hover:bg-status-success-700 transition-colors disabled:opacity-50"
              >
                {completeMutation.isPending ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                {t('Mark Complete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Completed Session Info */}
      {session.status === 'completed' && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5 space-y-3">
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            {t('Session Outcomes')}
          </h3>
          {session.outcomes && (
            <div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mb-1">{t('Outcomes')}</p>
              <p className="text-sm text-lsc-dark dark:text-lsc-cream">{session.outcomes}</p>
            </div>
          )}
          {session.resources_provided && session.resources_provided.length > 0 && (
            <div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mb-1">{t('Resources Provided')}</p>
              <div className="flex flex-wrap gap-1.5">
                {session.resources_provided.map((r, i) => (
                  <span key={i} className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream">
                    <ExternalLink className="w-3 h-3 mr-1" />
                    {r}
                  </span>
                ))}
              </div>
            </div>
          )}
          {session.referrals_made && session.referrals_made.length > 0 && (
            <div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mb-1">{t('Referrals Made')}</p>
              <div className="flex flex-wrap gap-1.5">
                {session.referrals_made.map((r, i) => (
                  <span key={i} className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-status-info-50 dark:bg-status-info-900/20 text-status-info-700 dark:text-status-info-300">
                    {r}
                  </span>
                ))}
              </div>
            </div>
          )}
          {session.follow_up_date && (
            <div>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mb-1">{t('Follow-up Date')}</p>
              <p className="text-sm text-lsc-dark dark:text-lsc-cream">{formatDate(session.follow_up_date)}</p>
            </div>
          )}
        </div>
      )}
    </div>
  </AdminShell>
  )
}
