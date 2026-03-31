import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Loader2,
  Truck,
  ClipboardList,
  Package,
  BookHeart,
  ListPlus,
  Send,
  Pause,
  Play,
  Pencil,
  Star,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MapPin,
  Phone,
  User,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Plus,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import {
  createHomeDeliveryApplication,
  getMyApplications,
  getMyEnrollment,
  pauseMyEnrollment,
  resumeMyEnrollment,
  updateMyEnrollment,
  updateMyReadingPreferences,
  getMyDeliveries,
  getMyUpcomingDeliveries,
  submitDeliveryFeedback,
  createItemRequest,
  getMyItemRequests,
  type HomeDeliveryApplication,
  type HomeDeliveryEnrollment,
  type Delivery,
  type UpcomingDeliveriesInfo,
  type HomeDeliveryItemRequest,
  type DeliveryFrequency,
  type HomeDeliveryApplicationStatus,
} from '@/api/homeDeliveryApi'
import { useTranslation } from '@/i18n'
import { clean } from '@/lib/utils'

type TabId = 'apply' | 'enrollment' | 'deliveries' | 'preferences' | 'requests'

const GENRE_OPTIONS = [
  'Mystery', 'Romance', 'Sci-Fi', 'Fantasy', 'Historical Fiction', 'Thriller',
  'Literary Fiction', 'Biography', 'Self-Help', 'Science', 'History', 'Cooking',
  'Gardening', 'Travel', 'Poetry', 'True Crime', 'Humor',
]

const FREQUENCY_OPTIONS: { value: DeliveryFrequency; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Every Two Weeks' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'on_demand', label: 'On Demand' },
]

const DAY_OPTIONS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const REQUEST_TYPE_OPTIONS: { value: HomeDeliveryItemRequest['request_type']; label: string }[] = [
  { value: 'specific_title', label: 'Specific Title' },
  { value: 'author', label: 'By Author' },
  { value: 'subject', label: 'By Subject' },
  { value: 'genre', label: 'By Genre' },
  { value: 'surprise_me', label: 'Surprise Me' },
]

function statusBadge(status: string): string {
  const base = 'inline-flex items-center px-2 py-1 rounded text-xs font-medium'
  switch (status) {
    case 'pending':
    case 'under_review':
    case 'scheduled':
    case 'items_selected':
      return `${base} bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300`
    case 'approved':
    case 'active':
    case 'delivered':
    case 'picked_up':
      return `${base} bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300`
    case 'denied':
    case 'delivery_failed':
    case 'cancelled':
    case 'terminated':
    case 'suspended':
      return `${base} bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300`
    case 'waitlisted':
    case 'paused':
    case 'packed':
      return `${base} bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light`
    case 'out_for_delivery':
      return `${base} bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300`
    default:
      return `${base} bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300`
  }
}

function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return 'N/A'
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}

function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          aria-checked={value === n}
          role="radio"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center"
        >
          <Star
            className={`w-6 h-6 transition-colors ${n <= value ? 'fill-amber-400 text-amber-400' : 'text-gray-300 dark:text-earth-600'}`}
          />
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function PatronHomeDeliveryPage(): React.ReactElement {
  const { t } = useTranslation()
  const { isAuthenticated, isLoading: authLoading } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const [activeTab, setActiveTab] = useState<TabId>(() => {
    const tab = searchParams.get('tab')
    return (tab && ['apply', 'enrollment', 'deliveries', 'preferences', 'requests'].includes(tab))
      ? tab as TabId
      : 'apply'
  })

  const [loading, setLoading] = useState(true)
  const [applications, setApplications] = useState<HomeDeliveryApplication[]>([])
  const [enrollment, setEnrollment] = useState<HomeDeliveryEnrollment | null>(null)

  const isEnrolled = enrollment !== null && (enrollment.status === 'active' || enrollment.status === 'paused')

  // Sync tab to URL
  const handleTabChange = useCallback((tab: TabId) => {
    setActiveTab(tab)
    setSearchParams({ tab }, { replace: true })
  }, [setSearchParams])

  // Initial data load
  useEffect(() => {
    if (!isAuthenticated) return
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const [apps, enr] = await Promise.all([
          getMyApplications().catch(() => [] as HomeDeliveryApplication[]),
          getMyEnrollment().catch(() => null),
        ])
        if (cancelled) return
        setApplications(apps)
        setEnrollment(enr)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [isAuthenticated])

  // Sync URL param on external navigation
  useEffect(() => {
    const tab = searchParams.get('tab')
    if (tab && ['apply', 'enrollment', 'deliveries', 'preferences', 'requests'].includes(tab)) {
      setActiveTab(tab as TabId)
    }
  }, [searchParams])

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-cream dark:bg-earth-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-sage" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream dark:bg-earth-900 flex items-center justify-center px-4">
        <div className="text-center">
          <Truck className="w-12 h-12 text-sage mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">Home Delivery Service</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">{t('patronHomeDelivery.pleaseSignInToAccess')}</p>
        </div>
      </div>
    )
  }

  const tabs: { id: TabId; label: string; icon: React.ElementType; requiresEnrollment?: boolean }[] = [
    { id: 'apply', label: 'Apply', icon: ClipboardList },
    { id: 'enrollment', label: 'Enrollment', icon: Package, requiresEnrollment: true },
    { id: 'deliveries', label: 'Deliveries', icon: Truck, requiresEnrollment: true },
    { id: 'preferences', label: 'Preferences', icon: BookHeart, requiresEnrollment: true },
    { id: 'requests', label: 'Requests', icon: ListPlus, requiresEnrollment: true },
  ]

  return (
    <div className="min-h-screen bg-cream dark:bg-earth-900">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <Truck className="w-8 h-8 text-sage" />
            <h1 className="text-2xl md:text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
              Home Delivery Service
            </h1>
          </div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            Library materials delivered to your door. Apply, manage your enrollment, and track deliveries.
          </p>
        </div>

        {/* Tab Bar */}
        <nav className="flex gap-1 overflow-x-auto border-b border-sage/20 dark:border-earth-700 mb-6" role="tablist" aria-label="Home delivery sections">
          {tabs.map(tab => {
            const disabled = tab.requiresEnrollment && !isEnrolled
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-disabled={disabled}
                aria-controls={`panel-${tab.id}`}
                tabIndex={disabled ? -1 : activeTab === tab.id ? 0 : -1}
                title={disabled ? 'Complete your application first' : undefined}
                onClick={() => !disabled && handleTabChange(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap min-h-[44px] transition-colors border-b-2 -mb-px ${
                  activeTab === tab.id
                    ? 'border-sage text-sage-700 dark:text-sage-300'
                    : disabled
                      ? 'border-transparent text-lsc-dark/30 dark:text-lsc-cream/60 cursor-not-allowed'
                      : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-sage hover:border-sage/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            )
          })}
        </nav>

        {/* Tab Panels */}
        <div id={`panel-${activeTab}`} role="tabpanel" aria-labelledby={activeTab}>
          {activeTab === 'apply' && (
            <ApplyTab
              applications={applications}
              onApplicationCreated={(app) => {
                setApplications(prev => [app, ...prev])
                toast.success('Application submitted successfully!')
              }}
              isEnrolled={isEnrolled}
              onGoToEnrollment={() => handleTabChange('enrollment')}
            />
          )}
          {activeTab === 'enrollment' && isEnrolled && enrollment && (
            <EnrollmentTab
              enrollment={enrollment}
              onEnrollmentUpdated={setEnrollment}
            />
          )}
          {activeTab === 'deliveries' && isEnrolled && (
            <DeliveriesTab />
          )}
          {activeTab === 'preferences' && isEnrolled && enrollment && (
            <PreferencesTab enrollment={enrollment} />
          )}
          {activeTab === 'requests' && isEnrolled && (
            <RequestsTab />
          )}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Tab 1: Apply / Status
// ---------------------------------------------------------------------------

function ApplyTab({
  applications,
  onApplicationCreated,
  isEnrolled,
  onGoToEnrollment,
}: {
  applications: HomeDeliveryApplication[]
  onApplicationCreated: (app: HomeDeliveryApplication) => void
  isEnrolled: boolean
  onGoToEnrollment: () => void
}) {
  const { t } = useTranslation()
  const latestApp = applications.length > 0 ? applications[0] : null
  const canApply = !latestApp || latestApp.status === 'denied' || latestApp.status === 'withdrawn'

  if (isEnrolled) {
    return (
      <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-6 text-center">
        <CheckCircle2 className="w-12 h-12 text-green-600 dark:text-green-400 mx-auto mb-3" />
        <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-2">You are enrolled!</h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          Your home delivery service is active. Manage your enrollment and track deliveries from the tabs above.
        </p>
        <button
          onClick={onGoToEnrollment}
          className="bg-sage text-white px-6 py-2 rounded-lg font-medium hover:bg-sage/90 transition-colors min-h-[44px]"
          aria-label={t('patronHomeDelivery.goToEnrollmentDetails')}
        >
          View Enrollment
        </button>
      </div>
    )
  }

  if (latestApp && !canApply) {
    return <ApplicationStatus application={latestApp} onGoToEnrollment={onGoToEnrollment} />
  }

  return (
    <div className="space-y-6">
      {latestApp?.status === 'denied' && (
        <div className="rounded-xl border-2 border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-4">
          <div className="flex items-start gap-3">
            <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-red-800 dark:text-red-300">Previous application denied</p>
              {latestApp.denial_reason && (
                <p className="text-sm text-red-700 dark:text-red-400 mt-1">Reason: {latestApp.denial_reason}</p>
              )}
              <p className="text-sm text-red-600 dark:text-red-400 mt-1">{t('patronHomeDelivery.youMayReapplyBelow')}</p>
            </div>
          </div>
        </div>
      )}
      <ApplicationForm onSubmitted={onApplicationCreated} />
    </div>
  )
}

function ApplicationStatus({
  application,
  onGoToEnrollment,
}: {
  application: HomeDeliveryApplication
  onGoToEnrollment: () => void
}) {
  const { t } = useTranslation()
  const s = application.status as HomeDeliveryApplicationStatus
  return (
    <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Application Status</h2>
        <span className={statusBadge(s)}>{formatStatus(s)}</span>
      </div>
      <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Submitted</dt>
          <dd className="font-medium text-lsc-dark dark:text-lsc-cream">{formatDate(application.submitted_at)}</dd>
        </div>
        <div>
          <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Delivery Address</dt>
          <dd className="font-medium text-lsc-dark dark:text-lsc-cream">{application.delivery_address}</dd>
        </div>
        <div>
          <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Preferred Frequency</dt>
          <dd className="font-medium text-lsc-dark dark:text-lsc-cream">{formatStatus(application.preferred_frequency)}</dd>
        </div>
        <div>
          <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Reason</dt>
          <dd className="font-medium text-lsc-dark dark:text-lsc-cream">{application.reason}</dd>
        </div>
      </dl>

      {s === 'pending' || s === 'under_review' ? (
        <div className="mt-4 flex items-center gap-2 text-sm text-amber-700 dark:text-amber-300">
          <Clock className="w-4 h-4" />
          <span>{t('patronHomeDelivery.yourApplicationIsBeingReviewed')}</span>
        </div>
      ) : null}

      {s === 'approved' && (
        <div className="mt-4">
          <p className="text-green-700 dark:text-green-400 text-sm mb-3">
            Your application has been approved. You should now be enrolled in the home delivery program.
          </p>
          <button
            onClick={onGoToEnrollment}
            className="bg-sage text-white px-4 py-2 rounded-lg font-medium hover:bg-sage/90 transition-colors min-h-[44px]"
            aria-label="View your enrollment"
          >
            View Enrollment
          </button>
        </div>
      )}

      {s === 'waitlisted' && (
        <div className="mt-4 flex items-center gap-2 text-sm text-lsc-orange dark:text-lsc-orange-light">
          <AlertCircle className="w-4 h-4" />
          <span>{t('patronHomeDelivery.youAreOnTheWaitlist')}</span>
        </div>
      )}
    </div>
  )
}

function ApplicationForm({ onSubmitted }: { onSubmitted: (app: HomeDeliveryApplication) => void }) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [frequency, setFrequency] = useState<DeliveryFrequency>('biweekly')
  const [preferredDay, setPreferredDay] = useState('')
  const [timeStart, setTimeStart] = useState('')
  const [timeEnd, setTimeEnd] = useState('')
  const [medicalDoc, setMedicalDoc] = useState(false)
  const [altName, setAltName] = useState('')
  const [altPhone, setAltPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const inputCls = 'w-full px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-sage/50 focus:border-sage min-h-[44px]'
  const labelCls = 'block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1'

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    if (!reason.trim() || !address.trim() || !phone.trim()) {
      toast.error(t('patronHomeDelivery.pleaseFillInAllRequired'))
      return
    }
    setSubmitting(true)
    try {
      const app = await createHomeDeliveryApplication(clean({
        reason: reason.trim(),
        delivery_address: address.trim(),
        contact_phone: phone.trim(),
        preferred_frequency: frequency,
        preferred_day: preferredDay || undefined,
        preferred_time_start: timeStart || undefined,
        preferred_time_end: timeEnd || undefined,
        medical_documentation: medicalDoc,
        alternate_contact_name: altName.trim() || undefined,
        alternate_contact_phone: altPhone.trim() || undefined,
      }))
      onSubmitted(app)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit application.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-6">
      <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-1">{t('patronHomeDelivery.applyForHomeDelivery')}</h2>
      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
        Home delivery is available to patrons who are homebound or have difficulty visiting the library.
      </p>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="app-reason" className={labelCls}>Reason for request *</label>
          <textarea
            id="app-reason"
            value={reason}
            onChange={e => setReason(e.target.value)}
            className={`${inputCls} min-h-[80px]`}
            placeholder={t('patronHomeDelivery.pleaseDescribeWhyYouNeed')}
            required
            aria-required="true"
            aria-describedby="app-reason-hint"
            aria-invalid={submitted && reason.trim() === '' ? true : undefined}
          />
          <p id="app-reason-hint" className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
            Describe why you need home delivery (e.g., mobility limitations, transportation issues).
          </p>
        </div>
        <div>
          <label htmlFor="app-address" className={labelCls}>Delivery address *</label>
          <input
            id="app-address"
            type="text"
            value={address}
            onChange={e => setAddress(e.target.value)}
            className={inputCls}
            placeholder="123 Main St, Apt 4B, City, State ZIP"
            required
            aria-required="true"
            aria-describedby="app-address-hint"
            aria-invalid={submitted && address.trim() === '' ? true : undefined}
          />
          <p id="app-address-hint" className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
            Full delivery address including apartment/unit number.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="app-phone" className={labelCls}>Contact phone *</label>
            <input
              id="app-phone"
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              className={inputCls}
              placeholder="(555) 555-1234"
              required
              aria-required="true"
              aria-describedby="app-phone-hint"
              aria-invalid={submitted && phone.trim() === '' ? true : undefined}
            />
            <p id="app-phone-hint" className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
              Phone number where we can reach you about deliveries.
            </p>
          </div>
          <div>
            <label htmlFor="app-frequency" className={labelCls}>Preferred frequency</label>
            <select id="app-frequency" value={frequency} onChange={e => setFrequency(e.target.value as DeliveryFrequency)} className={inputCls}>
              {FREQUENCY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="app-day" className={labelCls}>Preferred day</label>
            <select id="app-day" value={preferredDay} onChange={e => setPreferredDay(e.target.value)} className={inputCls}>
              <option value="">No preference</option>
              {DAY_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="app-time-start" className={labelCls}>Earliest time</label>
            <input id="app-time-start" type="time" value={timeStart} onChange={e => setTimeStart(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="app-time-end" className={labelCls}>Latest time</label>
            <input id="app-time-end" type="time" value={timeEnd} onChange={e => setTimeEnd(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-start gap-3">
            <input
              id="app-medical"
              type="checkbox"
              checked={medicalDoc}
              onChange={e => setMedicalDoc(e.target.checked)}
              className="mt-1 w-4 h-4 rounded border-sage/30 text-sage focus:ring-sage"
              aria-describedby="app-medical-privacy"
            />
            <label htmlFor="app-medical" className="text-sm text-lsc-dark dark:text-lsc-cream">
              I have medical documentation supporting my need for home delivery
            </label>
          </div>
          <p id="app-medical-privacy" className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 ml-7">
            Your health information is kept confidential and only used to assess delivery eligibility. See our privacy policy for details.
          </p>
        </div>
        <fieldset className="border border-sage/20 dark:border-earth-600 rounded-lg p-4">
          <legend className="text-sm font-medium text-lsc-dark dark:text-lsc-cream px-2">Alternate Contact (optional)</legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="app-alt-name" className={labelCls}>Name</label>
              <input id="app-alt-name" type="text" value={altName} onChange={e => setAltName(e.target.value)} className={inputCls} placeholder="Contact name" />
            </div>
            <div>
              <label htmlFor="app-alt-phone" className={labelCls}>Phone</label>
              <input id="app-alt-phone" type="tel" value={altPhone} onChange={e => setAltPhone(e.target.value)} className={inputCls} placeholder="(555) 555-5678" />
            </div>
          </div>
        </fieldset>
        <button
          type="submit"
          disabled={submitting}
          className="w-full md:w-auto bg-sage text-white px-6 py-3 rounded-lg font-medium hover:bg-sage/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] flex items-center justify-center gap-2"
          aria-label={t('patronHomeDelivery.submitHomeDeliveryApplication')}
        >
          {submitting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Send className="w-4 h-4" />}
          {submitting ? 'Submitting...' : 'Submit Application'}
        </button>
      </form>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Tab 2: Enrollment
// ---------------------------------------------------------------------------

function EnrollmentTab({
  enrollment,
  onEnrollmentUpdated,
}: {
  enrollment: HomeDeliveryEnrollment
  onEnrollmentUpdated: (e: HomeDeliveryEnrollment) => void
}) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [instructions, setInstructions] = useState(enrollment.delivery_instructions || '')
  const [contactPhone, setContactPhone] = useState(enrollment.contact_phone)
  const [prefDay, setPrefDay] = useState(enrollment.preferred_day || '')
  const [prefTimeStart, setPrefTimeStart] = useState(enrollment.preferred_time_start || '')
  const [prefTimeEnd, setPrefTimeEnd] = useState(enrollment.preferred_time_end || '')
  const [pauseReason, setPauseReason] = useState('')
  const [showPauseForm, setShowPauseForm] = useState(false)

  const inputCls = 'w-full px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-sage/50 focus:border-sage min-h-[44px]'

  async function handleSave() {
    setSaving(true)
    try {
      const updated = await updateMyEnrollment(clean({
        delivery_instructions: instructions.trim() || undefined,
        contact_phone: contactPhone.trim() || undefined,
        preferred_day: prefDay || undefined,
        preferred_time_start: prefTimeStart || undefined,
        preferred_time_end: prefTimeEnd || undefined,
      }))
      onEnrollmentUpdated(updated)
      setEditing(false)
      toast.success('Enrollment updated.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update enrollment.')
    } finally {
      setSaving(false)
    }
  }

  async function handlePause() {
    setSaving(true)
    try {
      const updated = await pauseMyEnrollment(clean({
        reason: pauseReason.trim() || undefined,
      }))
      onEnrollmentUpdated(updated)
      setShowPauseForm(false)
      setPauseReason('')
      toast.success('Deliveries paused.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to pause enrollment.')
    } finally {
      setSaving(false)
    }
  }

  async function handleResume() {
    setSaving(true)
    try {
      const updated = await resumeMyEnrollment()
      onEnrollmentUpdated(updated)
      toast.success('Deliveries resumed.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to resume enrollment.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Status card */}
      <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Enrollment Details</h2>
          <span className={statusBadge(enrollment.status)}>{formatStatus(enrollment.status)}</span>
        </div>

        {enrollment.status === 'paused' && enrollment.pause_reason && (
          <div className="mb-4 rounded-lg bg-earth-50 dark:bg-earth-800/20 p-3 text-sm text-earth-800 dark:text-lsc-orange-light">
            Paused: {enrollment.pause_reason}
            {enrollment.pause_until && ` (until ${formatDate(enrollment.pause_until)})`}
          </div>
        )}

        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-sm">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-sage mt-0.5 shrink-0" />
            <div>
              <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Delivery Address</dt>
              <dd className="font-medium text-lsc-dark dark:text-lsc-cream">{enrollment.delivery_address}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Phone className="w-4 h-4 text-sage mt-0.5 shrink-0" />
            <div>
              <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Contact Phone</dt>
              <dd className="font-medium text-lsc-dark dark:text-lsc-cream">{editing
                ? <input type="tel" value={contactPhone} onChange={e => setContactPhone(e.target.value)} className={inputCls} />
                : enrollment.contact_phone
              }</dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <CalendarDays className="w-4 h-4 text-sage mt-0.5 shrink-0" />
            <div>
              <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Frequency</dt>
              <dd className="font-medium text-lsc-dark dark:text-lsc-cream">{formatStatus(enrollment.delivery_frequency)}</dd>
            </div>
          </div>
          {enrollment.assigned_volunteer_name && (
            <div className="flex items-start gap-2">
              <User className="w-4 h-4 text-sage mt-0.5 shrink-0" />
              <div>
                <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Volunteer</dt>
                <dd className="font-medium text-lsc-dark dark:text-lsc-cream">{enrollment.assigned_volunteer_name}</dd>
              </div>
            </div>
          )}
          {enrollment.next_scheduled_delivery && (
            <div className="flex items-start gap-2">
              <Truck className="w-4 h-4 text-sage mt-0.5 shrink-0" />
              <div>
                <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Next Delivery</dt>
                <dd className="font-medium text-lsc-dark dark:text-lsc-cream">{formatDate(enrollment.next_scheduled_delivery)}</dd>
              </div>
            </div>
          )}
          <div className="flex items-start gap-2">
            <Package className="w-4 h-4 text-sage mt-0.5 shrink-0" />
            <div>
              <dt className="text-lsc-dark/60 dark:text-lsc-cream/60">Total Deliveries</dt>
              <dd className="font-medium text-lsc-dark dark:text-lsc-cream">{enrollment.total_deliveries}</dd>
            </div>
          </div>
        </dl>

        {/* Editable fields */}
        {editing && (
          <div className="mt-6 space-y-4 border-t border-sage/20 dark:border-earth-600 pt-4">
            <div>
              <label htmlFor="enr-instructions" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Delivery Instructions</label>
              <textarea
                id="enr-instructions"
                value={instructions}
                onChange={e => setInstructions(e.target.value)}
                className={`${inputCls} min-h-[60px]`}
                placeholder="e.g. Leave at side door, ring bell twice"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="enr-day" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Preferred Day</label>
                <select id="enr-day" value={prefDay} onChange={e => setPrefDay(e.target.value)} className={inputCls}>
                  <option value="">No preference</option>
                  {DAY_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="enr-time-start" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Earliest Time</label>
                <input id="enr-time-start" type="time" value={prefTimeStart} onChange={e => setPrefTimeStart(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label htmlFor="enr-time-end" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Latest Time</label>
                <input id="enr-time-end" type="time" value={prefTimeEnd} onChange={e => setPrefTimeEnd(e.target.value)} className={inputCls} />
              </div>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-6 flex flex-wrap gap-3">
          {editing ? (
            <>
              <button
                onClick={handleSave}
                disabled={saving}
                className="bg-sage text-white px-4 py-2 rounded-lg font-medium hover:bg-sage/90 transition-colors disabled:opacity-50 min-h-[44px] flex items-center gap-2"
                aria-label="Save enrollment changes"
              >
                {saving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Save
              </button>
              <button
                onClick={() => setEditing(false)}
                className="border border-sage/30 dark:border-earth-600 text-lsc-dark dark:text-lsc-cream px-4 py-2 rounded-lg font-medium hover:bg-sage/10 transition-colors min-h-[44px]"
                aria-label="Cancel editing"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="border border-sage/30 dark:border-earth-600 text-lsc-dark dark:text-lsc-cream px-4 py-2 rounded-lg font-medium hover:bg-sage/10 transition-colors min-h-[44px] flex items-center gap-2"
              aria-label="Edit enrollment details"
            >
              <Pencil className="w-4 h-4" /> Edit Details
            </button>
          )}

          {enrollment.status === 'active' && (
            showPauseForm ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={pauseReason}
                  onChange={e => setPauseReason(e.target.value)}
                  placeholder="Reason (optional)"
                  className="px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream text-sm min-h-[44px]"
                  aria-label={t('patronHomeDelivery.reasonForPausingDeliveries')}
                />
                <button
                  onClick={handlePause}
                  disabled={saving}
                  className="bg-lsc-orange text-white px-4 py-2 rounded-lg font-medium hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 min-h-[44px] flex items-center gap-2"
                  aria-label="Confirm pause deliveries"
                >
                  {saving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Pause className="w-4 h-4" />}
                  Pause
                </button>
                <button onClick={() => setShowPauseForm(false)} className="text-lsc-dark/60 dark:text-lsc-cream/60 min-h-[44px] min-w-[44px] flex items-center justify-center" aria-label="Cancel pause">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowPauseForm(true)}
                className="bg-lsc-orange text-white px-4 py-2 rounded-lg font-medium hover:bg-lsc-orange/90 transition-colors min-h-[44px] flex items-center gap-2"
                aria-label="Pause deliveries"
              >
                <Pause className="w-4 h-4" /> Pause Deliveries
              </button>
            )
          )}

          {enrollment.status === 'paused' && (
            <button
              onClick={handleResume}
              disabled={saving}
              className="bg-sage text-white px-4 py-2 rounded-lg font-medium hover:bg-sage/90 transition-colors disabled:opacity-50 min-h-[44px] flex items-center gap-2"
              aria-label="Resume deliveries"
            >
              {saving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Play className="w-4 h-4" />}
              Resume Deliveries
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Tab 3: Deliveries
// ---------------------------------------------------------------------------

function DeliveriesTab() {
  const { t } = useTranslation()
  const [upcoming, setUpcoming] = useState<UpcomingDeliveriesInfo | null>(null)
  const [pastDeliveries, setPastDeliveries] = useState<Delivery[]>([])
  const [loading, setLoading] = useState(true)
  const [feedbackDeliveryId, setFeedbackDeliveryId] = useState<number | null>(null)
  const [expandedId, setExpandedId] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      try {
        const [upRes, pastRes] = await Promise.all([
          getMyUpcomingDeliveries().catch(() => null),
          getMyDeliveries({ limit: 20 }).catch(() => ({ deliveries: [], total: 0 })),
        ])
        if (cancelled) return
        setUpcoming(upRes)
        setPastDeliveries(pastRes.deliveries)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-sage" />
      </div>
    )
  }

  const upcomingList = upcoming?.upcoming || []
  const hasAny = upcomingList.length > 0 || pastDeliveries.length > 0

  if (!hasAny) {
    return (
      <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-8 text-center">
        <Truck className="w-12 h-12 text-sage/40 mx-auto mb-3" />
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('patronHomeDelivery.noDeliveriesYetYourFirst')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Upcoming */}
      {upcomingList.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Upcoming Deliveries</h2>
          <div className="space-y-3">
            {upcomingList.map(d => (
              <div key={d.id} className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CalendarDays className="w-5 h-5 text-sage" />
                    <div>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream">{formatDate(d.scheduled_date)}</p>
                      {d.time_window && <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">{d.time_window}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{d.items_count} item{d.items_count !== 1 ? 's' : ''}</span>
                    <span className={statusBadge(d.status)}>{formatStatus(d.status)}</span>
                  </div>
                </div>
                {d.is_out_for_delivery && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-purple-700 dark:text-purple-300">
                    <Truck className="w-4 h-4" />
                    <span>{t('patronHomeDelivery.outForDeliveryNow')}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Past */}
      {pastDeliveries.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Past Deliveries</h2>
          <div className="space-y-3">
            {pastDeliveries.map(d => (
              <div key={d.id} className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800">
                <button
                  onClick={() => setExpandedId(expandedId === d.id ? null : d.id)}
                  className="w-full p-4 flex items-center justify-between text-left min-h-[44px]"
                  aria-expanded={expandedId === d.id}
                  aria-label={`Delivery on ${formatDate(d.scheduled_date)}, ${formatStatus(d.status)}`}
                >
                  <div className="flex items-center gap-3">
                    <Package className="w-5 h-5 text-sage shrink-0" />
                    <div>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream">{formatDate(d.scheduled_date)}</p>
                      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                        {d.items_count} item{d.items_count !== 1 ? 's' : ''}
                        {d.items_delivered > 0 && ` delivered`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={statusBadge(d.status)}>{formatStatus(d.status)}</span>
                    {expandedId === d.id ? <ChevronUp className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60" /> : <ChevronDown className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60" />}
                  </div>
                </button>
                {expandedId === d.id && (
                  <div className="px-4 pb-4 border-t border-sage/10 dark:border-earth-600 pt-3 space-y-3">
                    {/* Timeline */}
                    <DeliveryTimeline delivery={d} />
                    {/* Items */}
                    {d.items && d.items.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Items</p>
                        <ul className="space-y-1">
                          {d.items.map(item => (
                            <li key={item.id} className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-sage shrink-0" />
                              {item.item_title}{item.item_author && ` by ${item.item_author}`}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {/* Feedback */}
                    {d.status === 'delivered' && !d.has_feedback && feedbackDeliveryId !== d.id && (
                      <button
                        onClick={() => setFeedbackDeliveryId(d.id)}
                        className="bg-lsc-orange text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-lsc-orange/90 transition-colors min-h-[44px] flex items-center gap-2"
                        aria-label={`Leave feedback for delivery on ${formatDate(d.scheduled_date)}`}
                      >
                        <Star className="w-4 h-4" /> Leave Feedback
                      </button>
                    )}
                    {d.has_feedback && d.feedback && (
                      <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
                        Feedback submitted ({d.feedback.overall_rating}/5 stars)
                      </div>
                    )}
                    {feedbackDeliveryId === d.id && (
                      <FeedbackForm
                        deliveryId={d.id}
                        onSubmitted={() => {
                          setFeedbackDeliveryId(null)
                          // Refresh the delivery list to show feedback submitted
                          getMyDeliveries({ limit: 20 })
                            .then(res => setPastDeliveries(res.deliveries))
                            .catch(() => {})
                        }}
                        onCancel={() => setFeedbackDeliveryId(null)}
                      />
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function DeliveryTimeline({ delivery }: { delivery: Delivery }) {
  const steps: { label: string; date?: string; done: boolean }[] = [
    { label: 'Scheduled', date: delivery.created_at, done: true },
    { label: 'Items Selected', done: ['items_selected', 'packed', 'out_for_delivery', 'delivered', 'picked_up'].includes(delivery.status) },
    { label: 'Packed', ...(delivery.packed_at ? { date: delivery.packed_at } : {}), done: ['packed', 'out_for_delivery', 'delivered', 'picked_up'].includes(delivery.status) },
    { label: 'Out for Delivery', ...(delivery.out_for_delivery_at ? { date: delivery.out_for_delivery_at } : {}), done: ['out_for_delivery', 'delivered', 'picked_up'].includes(delivery.status) },
    { label: 'Delivered', ...(delivery.delivered_at ? { date: delivery.delivered_at } : {}), done: delivery.status === 'delivered' || delivery.status === 'picked_up' },
  ]

  if (delivery.status === 'delivery_failed') {
    steps.push(clean({ label: 'Failed', date: delivery.delivery_failed_at, done: true }))
  }

  return (
    <div className="flex items-center gap-1 overflow-x-auto" aria-label="Delivery progress">
      {steps.map((step, i) => (
        <div key={step.label} className="flex items-center gap-1 shrink-0">
          <div className="flex flex-col items-center">
            <div className={`w-3 h-3 rounded-full ${step.done ? 'bg-sage' : 'bg-gray-300 dark:bg-earth-600'}`} />
            <span className={`text-[10px] mt-1 whitespace-nowrap ${step.done ? 'text-sage font-medium' : 'text-lsc-dark/40 dark:text-lsc-cream/60'}`}>
              {step.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div className={`w-6 h-0.5 mt-[-12px] ${step.done ? 'bg-sage' : 'bg-gray-300 dark:bg-earth-600'}`} />
          )}
        </div>
      ))}
    </div>
  )
}

function FeedbackForm({
  deliveryId,
  onSubmitted,
  onCancel,
}: {
  deliveryId: number
  onSubmitted: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const [rating, setRating] = useState(0)
  const [comments, setComments] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (rating === 0) {
      toast.error(t('patronHomeDelivery.pleaseSelectARating'))
      return
    }
    setSubmitting(true)
    try {
      await submitDeliveryFeedback(deliveryId, clean({
        overall_rating: rating,
        comments: comments.trim() || undefined,
      }))
      toast.success(t('patronHomeDelivery.thankYouForYourFeedback'))
      onSubmitted()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit feedback.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 border border-sage/20 dark:border-earth-600 rounded-lg p-4 bg-white dark:bg-earth-900/50">
      <div>
        <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Overall Rating *</label>
        <StarRating value={rating} onChange={setRating} />
      </div>
      <div>
        <label htmlFor={`fb-comments-${deliveryId}`} className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Comments (optional)</label>
        <textarea
          id={`fb-comments-${deliveryId}`}
          value={comments}
          onChange={e => setComments(e.target.value)}
          className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream min-h-[60px]"
          placeholder={t('patronHomeDelivery.tellUsAboutYourExperience')}
        />
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="bg-sage text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-sage/90 transition-colors disabled:opacity-50 min-h-[44px] flex items-center gap-2"
          aria-label="Submit feedback"
        >
          {submitting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Send className="w-4 h-4" />}
          Submit
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="border border-sage/30 dark:border-earth-600 text-lsc-dark dark:text-lsc-cream px-4 py-2 rounded-lg text-sm font-medium hover:bg-sage/10 transition-colors min-h-[44px]"
          aria-label="Cancel feedback"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Tab 4: Reading Preferences
// ---------------------------------------------------------------------------

function PreferencesTab({ enrollment }: { enrollment: HomeDeliveryEnrollment }) {
  const { t } = useTranslation()
  const prefs = enrollment.reading_preferences
  const [selectedGenres, setSelectedGenres] = useState<string[]>(prefs?.preferred_genres || [])
  const [excludedGenres, setExcludedGenres] = useState<string[]>(prefs?.excluded_genres || [])
  const [favoriteAuthors, setFavoriteAuthors] = useState<string[]>(prefs?.favorite_authors || [])
  const [authorInput, setAuthorInput] = useState('')
  const [fictionPref, setFictionPref] = useState(prefs?.fiction_preference ?? 50)
  const [contentRating, setContentRating] = useState(prefs?.content_rating || 'adult')
  const [largePrint, setLargePrint] = useState(prefs?.prefers_large_print || false)
  const [audiobooks, setAudiobooks] = useState(prefs?.prefers_audiobooks || false)
  const [shortBooks, setShortBooks] = useState(prefs?.prefers_short_books || false)
  const [notes, setNotes] = useState(prefs?.notes || '')
  const [saving, setSaving] = useState(false)

  const inputCls = 'w-full px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-sage/50 focus:border-sage min-h-[44px]'

  function toggleGenre(genre: string, list: string[], setter: (v: string[]) => void) {
    setter(list.includes(genre) ? list.filter(g => g !== genre) : [...list, genre])
  }

  function addAuthor() {
    const trimmed = authorInput.trim()
    if (trimmed && !favoriteAuthors.includes(trimmed)) {
      setFavoriteAuthors([...favoriteAuthors, trimmed])
    }
    setAuthorInput('')
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await updateMyReadingPreferences(clean({
        preferred_genres: selectedGenres,
        excluded_genres: excludedGenres,
        favorite_authors: favoriteAuthors,
        fiction_preference: fictionPref,
        content_rating: contentRating,
        prefers_large_print: largePrint,
        prefers_audiobooks: audiobooks,
        prefers_short_books: shortBooks,
        notes: notes.trim() || undefined,
      }))
      toast.success('Reading preferences saved.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save preferences.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Preferred Genres */}
      <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-6">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Preferred Genres</h2>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-3">{t('patronHomeDelivery.selectGenresYouEnjoyReading')}</p>
        <div className="flex flex-wrap gap-2">
          {GENRE_OPTIONS.map(g => (
            <button
              key={g}
              type="button"
              onClick={() => toggleGenre(g, selectedGenres, setSelectedGenres)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors min-h-[36px] ${
                selectedGenres.includes(g)
                  ? 'bg-sage text-white border-sage'
                  : 'bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream border-sage/30 dark:border-earth-600 hover:border-sage'
              }`}
              aria-pressed={selectedGenres.includes(g)}
              aria-label={`${g} genre`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Excluded Genres */}
      <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-6">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-1">Excluded Genres</h2>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-3">{t('patronHomeDelivery.selectGenresYouWantTo')}</p>
        <div className="flex flex-wrap gap-2">
          {GENRE_OPTIONS.map(g => (
            <button
              key={g}
              type="button"
              onClick={() => toggleGenre(g, excludedGenres, setExcludedGenres)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors min-h-[36px] ${
                excludedGenres.includes(g)
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream border-sage/30 dark:border-earth-600 hover:border-red-400'
              }`}
              aria-pressed={excludedGenres.includes(g)}
              aria-label={`Exclude ${g}`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Favorite Authors */}
      <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-6">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Favorite Authors</h2>
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={authorInput}
            onChange={e => setAuthorInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addAuthor() } }}
            className={inputCls}
            placeholder={t('patronHomeDelivery.typeAnAuthorNameAnd')}
            aria-label="Add favorite author"
          />
          <button
            type="button"
            onClick={addAuthor}
            className="bg-sage text-white px-4 py-2 rounded-lg font-medium hover:bg-sage/90 transition-colors min-h-[44px] shrink-0"
            aria-label="Add author"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        {favoriteAuthors.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {favoriteAuthors.map(a => (
              <span key={a} className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sage/10 dark:bg-sage/20 text-sm text-sage font-medium">
                {a}
                <button
                  type="button"
                  onClick={() => setFavoriteAuthors(favoriteAuthors.filter(x => x !== a))}
                  className="hover:text-red-600 min-w-[20px] min-h-[20px] flex items-center justify-center"
                  aria-label={`Remove ${a}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Fiction / Nonfiction Slider + Content Rating */}
      <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-6 space-y-5">
        <div>
          <label htmlFor="pref-fiction" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            Fiction vs. Nonfiction Preference
          </label>
          <div className="flex items-center gap-3">
            <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 w-20 text-right">Nonfiction</span>
            <input
              id="pref-fiction"
              type="range"
              min={0}
              max={100}
              value={fictionPref}
              onChange={e => setFictionPref(Number(e.target.value))}
              className="flex-1 accent-sage"
              aria-label={`Fiction preference: ${fictionPref}%`}
            />
            <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 w-20">Fiction</span>
          </div>
          <p className="text-center text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
            {fictionPref}% fiction / {100 - fictionPref}% nonfiction
          </p>
        </div>

        <div>
          <label htmlFor="pref-rating" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Content Rating</label>
          <select id="pref-rating" value={contentRating} onChange={e => setContentRating(e.target.value)} className={inputCls}>
            <option value="children">Children</option>
            <option value="young_adult">Young Adult</option>
            <option value="adult">Adult</option>
            <option value="any">Any</option>
          </select>
        </div>
      </div>

      {/* Format toggles */}
      <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-6">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Format Preferences</h2>
        <div className="space-y-3">
          {[
            { id: 'pref-large', label: 'Large print books', checked: largePrint, setter: setLargePrint },
            { id: 'pref-audio', label: 'Audiobooks', checked: audiobooks, setter: setAudiobooks },
            { id: 'pref-short', label: t('patronHomeDelivery.shortBooksUnderPages'), checked: shortBooks, setter: setShortBooks },
          ].map(opt => (
            <label key={opt.id} className="flex items-center gap-3 cursor-pointer min-h-[44px]">
              <input
                id={opt.id}
                type="checkbox"
                checked={opt.checked}
                onChange={e => opt.setter(e.target.checked)}
                className="w-5 h-5 rounded border-sage/30 text-sage focus:ring-sage"
              />
              <span className="text-sm text-lsc-dark dark:text-lsc-cream">{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Notes */}
      <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-6">
        <label htmlFor="pref-notes" className="block text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Additional Notes</label>
        <textarea
          id="pref-notes"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          className={`${inputCls} min-h-[80px]`}
          placeholder={t('patronHomeDelivery.anythingElseWeShouldKnow')}
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="bg-sage text-white px-6 py-3 rounded-lg font-medium hover:bg-sage/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] flex items-center gap-2"
        aria-label="Save reading preferences"
      >
        {saving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
        {saving ? 'Saving...' : 'Save Preferences'}
      </button>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Tab 5: Item Requests
// ---------------------------------------------------------------------------

function RequestsTab() {
  const { t } = useTranslation()
  const [requests, setRequests] = useState<HomeDeliveryItemRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

  const loadRequests = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getMyItemRequests({ limit: 50 })
      setRequests(res.requests)
    } catch {
      toast.error(t('patronHomeDelivery.failedToLoadRequests'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadRequests() }, [loadRequests])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-sage" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Item Requests</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-sage text-white px-4 py-2 rounded-lg font-medium hover:bg-sage/90 transition-colors min-h-[44px] flex items-center gap-2"
          aria-label={showForm ? 'Close request form' : 'New item request'}
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cancel' : 'New Request'}
        </button>
      </div>

      {showForm && (
        <ItemRequestForm
          onSubmitted={(req) => {
            setRequests(prev => [req, ...prev])
            setShowForm(false)
            toast.success('Request submitted!')
          }}
          onCancel={() => setShowForm(false)}
        />
      )}

      {requests.length === 0 && !showForm ? (
        <div className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-8 text-center">
          <ListPlus className="w-12 h-12 text-sage/40 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            No item requests yet. Request specific books, authors, or let us surprise you!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map(req => (
            <div key={req.id} className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      req.request_type === 'surprise_me'
                        ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300'
                        : 'bg-sage/10 text-sage dark:bg-sage/20'
                    }`}>
                      {formatStatus(req.request_type)}
                    </span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      req.priority === 'high'
                        ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                        : req.priority === 'medium'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                    }`}>
                      {req.priority}
                    </span>
                  </div>
                  {req.request_details && (
                    <p className="text-sm text-lsc-dark dark:text-lsc-cream">{req.request_details}</p>
                  )}
                  {req.notes && (
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-1">{req.notes}</p>
                  )}
                  <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
                    Requested {formatDate(req.created_at)}
                  </p>
                </div>
                <div className="shrink-0 ml-3">
                  {req.fulfilled ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 dark:text-green-400">
                      <CheckCircle2 className="w-4 h-4" /> Fulfilled
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                      <Clock className="w-4 h-4" /> Pending
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ItemRequestForm({
  onSubmitted,
  onCancel,
}: {
  onSubmitted: (req: HomeDeliveryItemRequest) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  const [requestType, setRequestType] = useState<HomeDeliveryItemRequest['request_type']>('specific_title')
  const [details, setDetails] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [reqNotes, setReqNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const inputCls = 'w-full px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-sage/50 focus:border-sage min-h-[44px]'

  const detailsPlaceholder: Record<string, string> = {
    specific_title: 'Book title and author (e.g. "The Great Gatsby by F. Scott Fitzgerald")',
    author: 'Author name (e.g. "Toni Morrison")',
    subject: 'Subject or topic (e.g. "World War II history")',
    genre: 'Genre description (e.g. "Cozy mystery with cats")',
    surprise_me: 'Any preferences or guidelines for the surprise (optional)',
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (requestType !== 'surprise_me' && !details.trim()) {
      toast.error(t('patronHomeDelivery.pleaseProvideDetailsForYour'))
      return
    }
    setSubmitting(true)
    try {
      const req = await createItemRequest(clean({
        request_type: requestType,
        request_details: details.trim() || undefined,
        priority,
        notes: reqNotes.trim() || undefined,
      }))
      onSubmitted(req)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border-2 border-sage/20 dark:border-earth-500 bg-cream dark:bg-earth-800 p-6 space-y-4">
      <h3 className="text-md font-semibold text-lsc-dark dark:text-lsc-cream">New Item Request</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="req-type" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Request Type</label>
          <select id="req-type" value={requestType} onChange={e => setRequestType(e.target.value as HomeDeliveryItemRequest['request_type'])} className={inputCls}>
            {REQUEST_TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="req-priority" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Priority</label>
          <select id="req-priority" value={priority} onChange={e => setPriority(e.target.value as 'low' | 'medium' | 'high')} className={inputCls}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="req-details" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
          Details {requestType !== 'surprise_me' && '*'}
        </label>
        <textarea
          id="req-details"
          value={details}
          onChange={e => setDetails(e.target.value)}
          className={`${inputCls} min-h-[60px]`}
          placeholder={detailsPlaceholder[requestType]}
          required={requestType !== 'surprise_me'}
        />
      </div>
      <div>
        <label htmlFor="req-notes" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Notes (optional)</label>
        <input id="req-notes" type="text" value={reqNotes} onChange={e => setReqNotes(e.target.value)} className={inputCls} placeholder="Any additional notes" />
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="bg-sage text-white px-4 py-2 rounded-lg font-medium hover:bg-sage/90 transition-colors disabled:opacity-50 min-h-[44px] flex items-center gap-2"
          aria-label="Submit item request"
        >
          {submitting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Send className="w-4 h-4" />}
          Submit Request
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="border border-sage/30 dark:border-earth-600 text-lsc-dark dark:text-lsc-cream px-4 py-2 rounded-lg font-medium hover:bg-sage/10 transition-colors min-h-[44px]"
          aria-label="Cancel item request"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
