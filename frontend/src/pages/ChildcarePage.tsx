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
  type ChildcareRegistration,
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

// Staff-only roster panel: lists registrations for a session with a
// per-row Check Out button. Lazily-loaded -- only rendered when the
// staff user expands the disclosure on a given card.
function StaffRosterPanel({
  sessionId,
  onCheckout,
}: {
  sessionId: number
  onCheckout: (reg: ChildcareRegistration) => void
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['childcare-roster', sessionId],
    queryFn: () => getChildcareRoster(sessionId),
  })

  if (isLoading) return <p className="text-xs">Loading roster...</p>
  if (error) return <p className="text-xs text-status-danger-700">Failed to load roster.</p>
  const entries = data?.entries ?? []
  if (entries.length === 0) return <p className="text-xs">No registrations yet.</p>

  return (
    <ul className="space-y-2 text-xs">
      {entries.map((e) => {
        const reg = e.registration
        const canCheckout = reg.status !== 'checked_out'
        return (
          <li
            key={reg.id}
            className="flex items-center justify-between gap-2 p-2 rounded border border-lsc-border dark:border-earth-700"
          >
            <div>
              <div className="font-medium">{reg.child_name}</div>
              <div className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Parent: {e.parent_name}
                {' · '}
                {(reg.authorized_pickup?.length ?? 0)} authorized
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCheckout(reg)}
              disabled={!canCheckout}
              className="px-2 py-1 text-xs rounded bg-lsc-rose text-white disabled:opacity-50"
            >
              {canCheckout ? 'Check out' : 'Checked out'}
            </button>
          </li>
        )
      })}
    </ul>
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
  const showStaffRoster = isStaff && pickupFlagOn

  // Staff: per-session roster expansion + checkout-modal target.
  const [expandedRosterSessionId, setExpandedRosterSessionId] = useState<number | null>(null)
  const [checkoutTarget, setCheckoutTarget] = useState<ChildcareRegistration | null>(null)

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
                            onCheckout={(reg) => setCheckoutTarget(reg)}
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
