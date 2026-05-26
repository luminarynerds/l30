/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useId, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as Sentry from "@/lib/sentry-lazy"
import {
  Loader2,
  Baby,
  Calendar,
  Clock,
  MapPin,
  Users,
  AlertTriangle,
  CheckCircle,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getChildcareRoster,
  listChildcareSessions,
  registerForChildcare,
  updateChildcareRegistration,
  type ChildcareRegistration,
  type ChildcareRegistrationStatus,
  type ChildcareSession,
  type ChildcareSessionStatus,
} from '@/api/parent-onboarding-api'
import { useTranslation, useLanguage } from '@/i18n'
import { AdminShell } from '../components/shells/AdminShell'
import StaffChildcareCheckoutModal from '../components/staff/parent-onboarding/StaffChildcareCheckoutModal'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'
import { useAuth } from '@/contexts/AuthContext'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { parseDate } from '@/utils/format-utils'

function formatDate(d: string, locale: string): string {
  const parsed = parseDate(d)
  if (!parsed) return '-'
  try {
    return parsed.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' })
  } catch {
    // Fallback if locale tag is unsupported by the runtime
    return parsed.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  }
}

// Render child age in months as a compact "Ny Mm" display. Backend stores
// child_age_months capped at 60; 36mo -> "3y 0m", 18 -> "1y 6m".
function formatChildAge(months: number | undefined | null): string {
  if (months == null) return ''
  const safe = Math.max(0, Math.floor(months))
  const y = Math.floor(safe / 12)
  const m = safe % 12
  if (y === 0) return `${m}mo`
  return `${y}y ${m}m`
}

// One row's status -> tailwind badge color. Mirrors SessionStatusBadge's
// palette but for registration-level status.
function regStatusBadgeClasses(status: ChildcareRegistrationStatus | string): string {
  const map: Record<string, string> = {
    registered: 'bg-status-info-100 text-status-info-800 dark:bg-status-info-900/30 dark:text-status-info-400',
    checked_in: 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-400',
    checked_out: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300',
    no_show: 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-400',
    cancelled: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300',
  }
  return map[status as string] ?? 'bg-earth-100 text-earth-800'
}

// Staff-only roster panel: count chips + per-row check-in / check-out /
// no-show controls. Lazily-loaded -- only rendered when staff expand the
// disclosure on a card. Re-fetched after any mutation so the count chips
// stay in sync with the row badges.
function StaffRosterPanel({
  sessionId,
  pickupFlagOn,
  onCheckout,
  onMarkNoShow,
}: {
  sessionId: number
  pickupFlagOn: boolean
  onCheckout: (reg: ChildcareRegistration) => void
  onMarkNoShow: (reg: ChildcareRegistration) => void
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery({
    queryKey: ['childcare-roster', sessionId],
    queryFn: () => getChildcareRoster(sessionId),
  })

  // Check-in is a single-click PATCH (no pickup-auth dance needed); we
  // optimistically refetch the roster + the session list afterwards so the
  // count chips and the "spots left" counter both refresh.
  const checkInMutation = useMutation({
    mutationFn: (registrationId: number) =>
      updateChildcareRegistration(registrationId, { status: 'checked_in' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['childcare-roster', sessionId] })
      queryClient.invalidateQueries({ queryKey: ['childcare-sessions'] })
      toast.success(t('parentOnboarding.childcare.roster.checkInButton'))
    },
    onError: (err) => {
      Sentry.captureException(err)
      toast.error(t('parentOnboarding.childcare.roster.checkInError'))
    },
  })

  if (isLoading) return <p className="text-xs">{t('parentOnboarding.childcare.roster.loading')}</p>
  if (error) return <p className="text-xs text-status-danger-700">{t('parentOnboarding.childcare.roster.loadFailed')}</p>
  const entries = data?.entries ?? []
  if (entries.length === 0) {
    return <p className="text-xs">{t('parentOnboarding.childcare.roster.empty')}</p>
  }

  // Counts may be omitted by a stale backend (the field was added in this
  // PR); fall back to client-side tally in that case.
  const counts = data?.counts ?? entries.reduce(
    (acc, e) => {
      const s = e.registration.status as string
      if (s === 'registered') acc.registered++
      else if (s === 'checked_in') acc.checked_in++
      else if (s === 'checked_out') acc.checked_out++
      else if (s === 'no_show') acc.no_show++
      else if (s === 'cancelled') acc.cancelled++
      return acc
    },
    { registered: 0, checked_in: 0, checked_out: 0, no_show: 0, cancelled: 0 },
  )

  return (
    <div className="space-y-2 text-xs">
      {/* Count chips */}
      <ul
        className="flex flex-wrap gap-1.5"
        aria-label={t('parentOnboarding.childcare.roster.countsLabel')}
      >
        <li className={`px-2 py-0.5 rounded ${regStatusBadgeClasses('registered')}`}>
          {t('parentOnboarding.childcare.roster.countRegistered', { count: counts.registered })}
        </li>
        <li className={`px-2 py-0.5 rounded ${regStatusBadgeClasses('checked_in')}`}>
          {t('parentOnboarding.childcare.roster.countCheckedIn', { count: counts.checked_in })}
        </li>
        <li className={`px-2 py-0.5 rounded ${regStatusBadgeClasses('checked_out')}`}>
          {t('parentOnboarding.childcare.roster.countCheckedOut', { count: counts.checked_out })}
        </li>
        <li className={`px-2 py-0.5 rounded ${regStatusBadgeClasses('no_show')}`}>
          {t('parentOnboarding.childcare.roster.countNoShow', { count: counts.no_show })}
        </li>
      </ul>

      <ul className="space-y-2" data-testid="roster-row-list">
        {entries.map((e) => {
          const reg = e.registration
          const status = reg.status as string
          const hasAllergy = !!(reg.special_needs_notes && /allerg/i.test(reg.special_needs_notes))
          const isRegistered = status === 'registered'
          const isCheckedIn = status === 'checked_in'
          const isCheckedOut = status === 'checked_out'
          const ageDisplay = formatChildAge(reg.child_age_months)
          return (
            <li
              key={reg.id}
              className="flex items-start justify-between gap-2 p-2 rounded border border-lsc-border dark:border-earth-700"
              data-testid={`roster-row-${reg.id}`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium">{reg.child_name}</span>
                  {ageDisplay && (
                    <span className="text-lsc-dark/60 dark:text-lsc-cream/60">{ageDisplay}</span>
                  )}
                  <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded ${regStatusBadgeClasses(status)}`}
                  >
                    {status.replace(/_/g, ' ')}
                  </span>
                  {hasAllergy && (
                    <span
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-400"
                      aria-label={t('parentOnboarding.childcare.roster.allergyChip', { text: reg.special_needs_notes ?? '' })}
                    >
                      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                      <span>{t('parentOnboarding.childcare.roster.allergyChipShort')}</span>
                    </span>
                  )}
                </div>
                <div className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
                  {t('parentOnboarding.childcare.roster.parentLine', { name: e.parent_name })}
                </div>
              </div>
              <div className="flex flex-col gap-1 shrink-0">
                {isRegistered && (
                  <>
                    <button
                      type="button"
                      onClick={() => checkInMutation.mutate(reg.id)}
                      disabled={checkInMutation.isPending}
                      data-testid={`check-in-${reg.id}`}
                      className="px-2 py-1 text-xs rounded bg-status-success-700 text-white disabled:opacity-50"
                    >
                      {t('parentOnboarding.childcare.roster.checkInButton')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onMarkNoShow(reg)}
                      data-testid={`mark-no-show-${reg.id}`}
                      className="px-2 py-1 text-xs rounded border border-status-danger-300 text-status-danger-700 dark:text-status-danger-300"
                    >
                      {t('parentOnboarding.childcare.roster.noShowButton')}
                    </button>
                  </>
                )}
                {isCheckedIn && (
                  <button
                    type="button"
                    onClick={() => onCheckout(reg)}
                    disabled={!pickupFlagOn}
                    title={pickupFlagOn ? undefined : t('parentOnboarding.childcare.roster.checkoutNeedsFlag')}
                    data-testid={`check-out-${reg.id}`}
                    className="px-2 py-1 text-xs rounded bg-lsc-rose text-white disabled:opacity-50"
                  >
                    {t('parentOnboarding.childcare.roster.checkOutButton')}
                  </button>
                )}
                {isCheckedOut && (
                  <span className="px-2 py-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                    {t('parentOnboarding.childcare.roster.alreadyCheckedOut')}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// Lightweight no-show modal. Captures an optional reason (<=500 chars per
// schema). Confirm patches status=no_show with the reason; cancel just
// closes.
function NoShowModal({
  registration,
  onClose,
}: {
  registration: ChildcareRegistration
  onClose: () => void
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const headingId = useId()
  const reasonId = useId()
  const [reason, setReason] = useState('')

  const mutation = useMutation({
    mutationFn: () =>
      updateChildcareRegistration(registration.id, {
        status: 'no_show',
        ...(reason.trim() && { no_show_reason: reason.trim().slice(0, 500) }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['childcare-roster', registration.session_id] })
      queryClient.invalidateQueries({ queryKey: ['childcare-sessions'] })
      toast.success(t('parentOnboarding.childcare.roster.noShowConfirmed'))
      onClose()
    },
    onError: (err) => {
      Sentry.captureException(err)
      toast.error(t('parentOnboarding.childcare.roster.noShowError'))
    },
  })

  return (
    <ModalBackdrop onClose={onClose} labelledBy={headingId}>
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-3">
          <h2
            id={headingId}
            className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream"
          >
            {t('parentOnboarding.childcare.noShowModal.heading', { name: registration.child_name })}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('aria.authModals.close')}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
          >
            <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/60" aria-hidden="true" />
          </button>
        </div>
        <div>
          <label htmlFor={reasonId} className="block text-sm font-medium mb-1">
            {t('parentOnboarding.childcare.noShowModal.reasonLabel')}
          </label>
          <textarea
            id={reasonId}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            rows={3}
            className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
          />
        </div>
        <div className="flex gap-2 justify-end mt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 text-sm border border-lsc-border dark:border-earth-600 rounded-lg"
          >
            {t('parentOnboarding.childcare.noShowModal.cancel')}
          </button>
          <button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            data-testid="no-show-confirm"
            className="px-3 py-2 text-sm bg-status-danger-700 text-white rounded-lg disabled:opacity-50"
          >
            {t('parentOnboarding.childcare.noShowModal.confirm')}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  )
}

function SessionStatusBadge({ status }: { status: ChildcareSessionStatus }) {
  const base = 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium'
  const colors: Record<ChildcareSessionStatus, string> = {
    available: 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-400',
    full: 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-400',
    in_progress: 'bg-status-info-100 text-status-info-800 dark:bg-status-info-900/30 dark:text-status-info-400',
    completed: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300',
    cancelled: 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-400',
  }
  return (
    <span className={`${base} ${colors[status]}`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}

// Fields that can produce inline validation errors in the register-modal.
type FieldKey =
  | 'childName'
  | 'childAgeYears'
  | 'emergencyContactName'
  | 'emergencyContactPhone'
type FieldErrors = Partial<Record<FieldKey, string>>

// Backend caps `child_age_months` at 60 (5y). Mirror that on the input so
// validation surfaces inline instead of as a 422 toast.
const MAX_CHILD_AGE_YEARS = 5

export default function ChildcarePage() {
  const { t } = useTranslation()
  const { language } = useLanguage()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { isFeatureEnabled } = useOrganizationFeatures()

  const isStaff = !!user && ['staff', 'admin', 'super_admin', 'director'].includes(user.role)
  const pickupFlagOn = isFeatureEnabled('pickup_authorization_enabled')
  // Roster (check-in / no-show) is independent of pickup_authorization;
  // staff need check-in capability whether or not the library has opted
  // into the authorized-pickup workflow. The checkout button inside the
  // roster respects pickupFlagOn separately.
  const showStaffRoster = isStaff

  // Staff: per-session roster expansion + checkout-modal target + no-show
  // modal target.
  const [expandedRosterSessionId, setExpandedRosterSessionId] = useState<number | null>(null)
  const [checkoutTarget, setCheckoutTarget] = useState<ChildcareRegistration | null>(null)
  const [noShowTarget, setNoShowTarget] = useState<ChildcareRegistration | null>(null)

  const [showRegisterModal, setShowRegisterModal] = useState(false)
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null)
  const [childName, setChildName] = useState('')
  // User-facing units: years. Converted to months at POST time to match
  // backend `child_age_months` (0-60).
  const [childAgeYears, setChildAgeYears] = useState('')
  const [specialNeeds, setSpecialNeeds] = useState('')
  const [emergencyContactName, setEmergencyContactName] = useState('')
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('')
  const [allergies, setAllergies] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  // useId() gives a stable, SSR-safe id per render; suffixes give us one
  // per input. This keeps label htmlFor / input id pairs unique even if the
  // page is ever mounted twice.
  const formId = useId()
  const ids = {
    childName: `${formId}-child-name`,
    childAgeYears: `${formId}-child-age-years`,
    emergencyContactName: `${formId}-ec-name`,
    emergencyContactPhone: `${formId}-ec-phone`,
    allergies: `${formId}-allergies`,
    specialNeeds: `${formId}-special-needs`,
    modalTitle: `${formId}-modal-title`,
  }

  const {
    data,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['childcare-sessions'],
    queryFn: () => listChildcareSessions({ status: 'available', limit: 50 }),
  })

  const registerMutation = useMutation({
    mutationFn: (params: { sessionId: number; data: Parameters<typeof registerForChildcare>[1] }) =>
      registerForChildcare(params.sessionId, params.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['childcare-sessions'] })
      toast.success(t('Registration successful!'))
      resetForm()
    },
    onError: (err) => {
      Sentry.captureException(err)
      toast.error(t('Failed to register. Please try again.'))
    },
  })

  function resetForm() {
    setShowRegisterModal(false)
    setSelectedSessionId(null)
    setChildName('')
    setChildAgeYears('')
    setSpecialNeeds('')
    setEmergencyContactName('')
    setEmergencyContactPhone('')
    setAllergies('')
    setFieldErrors({})
  }

  function validate(): FieldErrors {
    const errs: FieldErrors = {}
    const requiredMsg = t('forms.requiredField')
    if (!childName.trim()) errs.childName = requiredMsg
    const ageRaw = childAgeYears.trim()
    if (!ageRaw) {
      errs.childAgeYears = requiredMsg
    } else if (!/^\d+$/.test(ageRaw)) {
      errs.childAgeYears = t('forms.invalidFormat')
    } else {
      const years = Number(ageRaw)
      if (years > MAX_CHILD_AGE_YEARS) {
        errs.childAgeYears = t('parentOnboarding.childcare.ageOutOfRange', {
          defaultValue: 'Childcare is available for children up to {max} years old.',
          max: MAX_CHILD_AGE_YEARS,
        })
      }
    }
    if (!emergencyContactName.trim()) errs.emergencyContactName = requiredMsg
    if (!emergencyContactPhone.trim()) errs.emergencyContactPhone = requiredMsg
    return errs
  }

  function handleRegister() {
    if (!selectedSessionId) return
    const errs = validate()
    setFieldErrors(errs)
    if (Object.keys(errs).length > 0) {
      // Keep the toast as a backup signal for screen-reader users who
      // dismissed inline errors and for sighted-but-distracted patrons.
      toast.error(t('Please fill in all required fields'))
      return
    }
    // Backend wants `child_age_months` (0-60). UI collects years; convert
    // at the boundary so the schema stays authoritative.
    const childAgeMonths = Number(childAgeYears) * 12
    // `allergies` has no dedicated backend field. Roll it into
    // `special_needs_notes` so the user-entered text is preserved without
    // a backend schema change. (See PR audit notes.)
    const notesParts = [
      allergies.trim() ? `Allergies: ${allergies.trim()}` : '',
      specialNeeds.trim(),
    ].filter(Boolean)
    const specialNeedsNotes = notesParts.join('\n').trim()
    registerMutation.mutate({
      sessionId: selectedSessionId,
      data: {
        child_name: childName,
        child_age_months: childAgeMonths,
        ...(specialNeedsNotes && { special_needs_notes: specialNeedsNotes }),
        emergency_contact_name: emergencyContactName,
        emergency_contact_phone: emergencyContactPhone,
      },
    })
  }

  function openRegister(sessionId: number) {
    setSelectedSessionId(sessionId)
    setShowRegisterModal(true)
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

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-status-danger-500 mx-auto mb-2" />
          <p className="text-status-danger-700 dark:text-status-danger-300">{t('Failed to load childcare sessions')}</p>
        </div>
      </div>
    )
  }

  const sessions = data?.sessions ?? []
  const selectedSession = sessions.find((s: ChildcareSession) => s.id === selectedSessionId) ?? null

  // sr-only word for the visual "*" indicator. Reuses contact.requiredSrLabel
  // ("required" in en, already translated in all 7 locales) to avoid adding
  // a parallel key. If a shared forms.requiredSrLabel is ever added, swap to it.
  const requiredSrLabel = t('contact.requiredSrLabel')

  return (
    <AdminShell title="Childcare Services">
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          {t('parentOnboarding.childcare.pageTitle')}
        </h1>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
          {t('parentOnboarding.childcare.pageSubtitle')}
        </p>
      </div>

      {/* Sessions Grid */}
      {sessions.length === 0 ? (
        <div className="text-center py-12">
          <Baby className="w-12 h-12 text-lsc-dark/20 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/60">{t('parentOnboarding.childcare.noUpcoming')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sessions.map((session: ChildcareSession) => {
            const spotsLeft = session.capacity - session.registered_count
            const isFull = session.status === 'full' || spotsLeft <= 0
            return (
              <div
                key={session.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5 flex flex-col"
              >
                <div className="flex items-start justify-between mb-3">
                  <h2 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                    {session.name}
                  </h2>
                  <SessionStatusBadge status={session.status} />
                </div>

                {session.description && (
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                    {session.description}
                  </p>
                )}

                <div className="space-y-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 flex-1">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                    {formatDate(session.date, language)}
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                    {session.start_time} - {session.end_time}
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                    {session.location}
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                    {session.registered_count}/{session.capacity} {t('registered')}
                    {!isFull && (
                      <span className="text-status-success-600 dark:text-status-success-400 font-medium">
                        ({spotsLeft} {t('spots left')})
                      </span>
                    )}
                  </div>
                  {(session.age_range_min !== undefined || session.age_range_max !== undefined) && (
                    <div className="flex items-center gap-2">
                      <Baby className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                      {t('Ages')} {session.age_range_min ?? 0}-{session.age_range_max ?? '12+'}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-lsc-border dark:border-earth-700">
                  {session.status === 'available' && !isFull ? (
                    <button
                      onClick={() => openRegister(session.id)}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-sm bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors"
                    >
                      <CheckCircle className="w-4 h-4" />
                      {t('Register')}
                    </button>
                  ) : (
                    <p className="text-center text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
                      {isFull ? t('Session Full') : t('Registration not available')}
                    </p>
                  )}

                  {showStaffRoster && (
                    <div className="mt-3 pt-3 border-t border-lsc-border dark:border-earth-700">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRosterSessionId((prev) =>
                            prev === session.id ? null : session.id,
                          )
                        }
                        aria-expanded={expandedRosterSessionId === session.id}
                        className="w-full text-left text-xs font-medium"
                      >
                        {expandedRosterSessionId === session.id ? 'Hide roster' : 'View roster (staff)'}
                      </button>
                      {expandedRosterSessionId === session.id && (
                        <div className="mt-2">
                          <StaffRosterPanel
                            sessionId={session.id}
                            pickupFlagOn={pickupFlagOn}
                            onCheckout={(reg) => setCheckoutTarget(reg)}
                            onMarkNoShow={(reg) => setNoShowTarget(reg)}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {checkoutTarget && (
        <StaffChildcareCheckoutModal
          registration={checkoutTarget}
          open={!!checkoutTarget}
          onClose={() => setCheckoutTarget(null)}
        />
      )}

      {noShowTarget && (
        <NoShowModal
          registration={noShowTarget}
          onClose={() => setNoShowTarget(null)}
        />
      )}

      {/* Registration Modal */}
      {showRegisterModal && (
        <ModalBackdrop onClose={resetForm} labelledBy={ids.modalTitle}>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 id={ids.modalTitle} className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                {selectedSession
                  ? `${t('Register for Childcare')}: ${selectedSession.name}`
                  : t('Register for Childcare')}
              </h2>
              <button onClick={resetForm} className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg" aria-label={t('aria.authModals.close')}>
                <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/60" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Child Name */}
              <div>
                <label
                  htmlFor={ids.childName}
                  className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                >
                  {t('Child Name')}{' '}
                  <span className="text-status-danger-500">
                    <span className="sr-only">{requiredSrLabel}</span>*
                  </span>
                </label>
                <input
                  id={ids.childName}
                  type="text"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.childName)}
                  aria-describedby={fieldErrors.childName ? `${ids.childName}-err` : undefined}
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
                {fieldErrors.childName && (
                  <p
                    id={`${ids.childName}-err`}
                    role="alert"
                    className="text-xs text-status-danger-700 dark:text-status-danger-300 mt-1"
                  >
                    {fieldErrors.childName}
                  </p>
                )}
              </div>

              {/* Child Age (years; converted to months at POST time) */}
              <div>
                <label
                  htmlFor={ids.childAgeYears}
                  className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                >
                  {t('Child Age (in years)')}{' '}
                  <span className="text-status-danger-500">
                    <span className="sr-only">{requiredSrLabel}</span>*
                  </span>
                </label>
                <input
                  id={ids.childAgeYears}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.childAgeYears)}
                  aria-describedby={fieldErrors.childAgeYears ? `${ids.childAgeYears}-err` : undefined}
                  value={childAgeYears}
                  onChange={(e) => setChildAgeYears(e.target.value)}
                  className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
                {fieldErrors.childAgeYears && (
                  <p
                    id={`${ids.childAgeYears}-err`}
                    role="alert"
                    className="text-xs text-status-danger-700 dark:text-status-danger-300 mt-1"
                  >
                    {fieldErrors.childAgeYears}
                  </p>
                )}
              </div>

              {/* Emergency Contact Name */}
              <div>
                <label
                  htmlFor={ids.emergencyContactName}
                  className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                >
                  {t('Emergency Contact Name')}{' '}
                  <span className="text-status-danger-500">
                    <span className="sr-only">{requiredSrLabel}</span>*
                  </span>
                </label>
                <input
                  id={ids.emergencyContactName}
                  type="text"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.emergencyContactName)}
                  aria-describedby={
                    fieldErrors.emergencyContactName ? `${ids.emergencyContactName}-err` : undefined
                  }
                  value={emergencyContactName}
                  onChange={(e) => setEmergencyContactName(e.target.value)}
                  className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
                {fieldErrors.emergencyContactName && (
                  <p
                    id={`${ids.emergencyContactName}-err`}
                    role="alert"
                    className="text-xs text-status-danger-700 dark:text-status-danger-300 mt-1"
                  >
                    {fieldErrors.emergencyContactName}
                  </p>
                )}
              </div>

              {/* Emergency Contact Phone */}
              <div>
                <label
                  htmlFor={ids.emergencyContactPhone}
                  className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                >
                  {t('Emergency Contact Phone')}{' '}
                  <span className="text-status-danger-500">
                    <span className="sr-only">{requiredSrLabel}</span>*
                  </span>
                </label>
                <input
                  id={ids.emergencyContactPhone}
                  type="tel"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.emergencyContactPhone)}
                  aria-describedby={
                    fieldErrors.emergencyContactPhone ? `${ids.emergencyContactPhone}-err` : undefined
                  }
                  value={emergencyContactPhone}
                  onChange={(e) => setEmergencyContactPhone(e.target.value)}
                  className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
                {fieldErrors.emergencyContactPhone && (
                  <p
                    id={`${ids.emergencyContactPhone}-err`}
                    role="alert"
                    className="text-xs text-status-danger-700 dark:text-status-danger-300 mt-1"
                  >
                    {fieldErrors.emergencyContactPhone}
                  </p>
                )}
              </div>

              {/* Allergies (optional) */}
              <div>
                <label
                  htmlFor={ids.allergies}
                  className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                >
                  {t('Allergies')}
                </label>
                <input
                  id={ids.allergies}
                  type="text"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                  placeholder={t('List any allergies')}
                />
              </div>

              {/* Special Needs (optional) */}
              <div>
                <label
                  htmlFor={ids.specialNeeds}
                  className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                >
                  {t('Special Needs')}
                </label>
                <textarea
                  id={ids.specialNeeds}
                  value={specialNeeds}
                  onChange={(e) => setSpecialNeeds(e.target.value)}
                  rows={2}
                  className="w-full text-sm border border-lsc-border dark:border-earth-600 rounded-lg px-3 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                  placeholder={t('Any special needs or accommodations')}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 justify-end mt-6">
              <button
                onClick={resetForm}
                className="px-4 py-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                {t('Cancel')}
              </button>
              <button
                onClick={handleRegister}
                disabled={registerMutation.isPending}
                className="flex items-center gap-1.5 px-4 py-2 text-sm bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors disabled:opacity-50"
              >
                {registerMutation.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                {t('Register')}
              </button>
            </div>
          </div>
        </ModalBackdrop>
      )}
    </div>
    </AdminShell>
  )
}
