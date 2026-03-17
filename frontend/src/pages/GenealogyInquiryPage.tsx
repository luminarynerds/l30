import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react'
import {
  MessageCircle, CheckCircle2, AlertCircle, Loader, Clock,
  Send, User, Mail, Phone, FileText, HelpCircle, ArrowRight,
  ChevronDown, ChevronUp, Search,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  genealogyInquiriesApi,
  genealogyEnrollmentApi,
  type GenealogyInquiry,
  type CourseEnrollment,
} from '@/api/genealogy-api'
import { useTranslation } from '@/i18n'

// ============================================================================
// Status badge helper
// ============================================================================

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode; description: string }> = {
  new: {
    label: 'Submitted',
    color: 'bg-earth-50 text-brand-accent border-earth-200 dark:bg-earth-800/20 dark:text-brand-accent-light dark:border-earth-700',
    icon: <Send className="w-3.5 h-3.5" />,
    description: 'Your inquiry has been received and is waiting for a genealogist.',
  },
  in_progress: {
    label: 'In Progress',
    color: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800',
    icon: <Search className="w-3.5 h-3.5" />,
    description: 'A genealogist is actively researching your question.',
  },
  responded: {
    label: 'Responded',
    color: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800',
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    description: 'Patricia has responded to your inquiry. Check your email!',
  },
  closed: {
    label: 'Closed',
    color: 'bg-earth-100 text-earth-600 border-earth-200 dark:bg-earth-700 dark:text-earth-300 dark:border-earth-500',
    icon: <FileText className="w-3.5 h-3.5" />,
    description: 'This inquiry has been resolved and closed.',
  },
}

function StatusBadge({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.new
  return (
    <span className={clsx('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium', config.color)}>
      {config.icon}
      {config.label}
    </span>
  )
}

// ============================================================================
// Progress Indicator
// ============================================================================

const STATUS_STEPS = ['new', 'in_progress', 'responded', 'closed']

function InquiryProgressBar({ status }: { status: string }) {
  const currentIdx = STATUS_STEPS.indexOf(status)

  return (
    <div className="flex items-center gap-2 mt-4">
      {STATUS_STEPS.slice(0, 3).map((step, idx) => {
        const isPast = idx < currentIdx
        const isCurrent = idx === currentIdx
        const config = STATUS_CONFIG[step]

        return (
          <div key={step} className="flex items-center flex-1 last:flex-none">
            <div
              className={clsx(
                'flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full transition-colors',
                isPast
                  ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                  : isCurrent
                    ? 'bg-brand-accent/10 text-brand-accent dark:bg-brand-accent/20 dark:text-brand-accent-light'
                    : 'bg-earth-100 text-earth-500 dark:bg-earth-700 dark:text-earth-300'
              )}
            >
              {isPast ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                config.icon
              )}
              {config.label}
            </div>
            {idx < 2 && (
              <ArrowRight
                className={clsx(
                  'w-4 h-4 mx-1 flex-shrink-0',
                  isPast ? 'text-green-400' : 'text-earth-300 dark:text-earth-300'
                )}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ============================================================================
// Inquiry Card (for status tracking)
// ============================================================================

function InquiryCard({ inquiry }: { inquiry: GenealogyInquiry }) {
  const [expanded, setExpanded] = useState(false)
  const config = STATUS_CONFIG[inquiry.status] || STATUS_CONFIG.new

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-5 flex items-start gap-4 text-left hover:bg-brand-cream/50 dark:hover:bg-earth-700/50 transition-colors"
        aria-expanded={expanded}
      >
        <div className="w-10 h-10 rounded-lg bg-brand-accent/10 flex items-center justify-center flex-shrink-0">
          <MessageCircle className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <h3 className="font-semibold text-brand-dark dark:text-brand-cream capitalize">
              {inquiry.research_topic.replace(/-/g, ' ')}
            </h3>
            <StatusBadge status={inquiry.status} />
          </div>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1 line-clamp-1">
            {inquiry.description}
          </p>
          <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-1 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Submitted {new Date(inquiry.created_at).toLocaleDateString()}
          </p>
        </div>
        <div className="flex-shrink-0 text-brand-dark/70 dark:text-brand-cream/70">
          {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-brand-border dark:border-earth-700 p-5 space-y-4">
          {/* Progress bar */}
          <div>
            <p className="text-xs font-semibold text-brand-dark/60 dark:text-brand-cream/70 uppercase tracking-wider mb-2">
              Status Progress
            </p>
            <InquiryProgressBar status={inquiry.status} />
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-2">
              {config.description}
            </p>
          </div>

          {/* Description */}
          <div>
            <p className="text-xs font-semibold text-brand-dark/60 dark:text-brand-cream/70 uppercase tracking-wider mb-1">
              Your Question
            </p>
            <p className="text-sm text-brand-dark/80 dark:text-brand-cream/80 bg-brand-cream/50 dark:bg-earth-700/50 rounded-lg p-3">
              {inquiry.description}
            </p>
          </div>

          {inquiry.current_challenges && (
            <div>
              <p className="text-xs font-semibold text-brand-dark/60 dark:text-brand-cream/70 uppercase tracking-wider mb-1">
                Challenges Mentioned
              </p>
              <p className="text-sm text-brand-dark/80 dark:text-brand-cream/80 bg-brand-cream/50 dark:bg-earth-700/50 rounded-lg p-3">
                {inquiry.current_challenges}
              </p>
            </div>
          )}

          {/* Response from genealogist */}
          {inquiry.response_from_genealogist && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <p className="text-xs font-semibold text-green-800 dark:text-green-200 uppercase tracking-wider mb-2 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Response from Patricia Williams
              </p>
              <p className="text-sm text-green-900 dark:text-green-100 whitespace-pre-wrap">
                {inquiry.response_from_genealogist}
              </p>
              {inquiry.responded_at && (
                <p className="text-xs text-green-700 dark:text-green-300 mt-2">
                  Responded on {new Date(inquiry.responded_at).toLocaleDateString()}
                </p>
              )}
            </div>
          )}

          {inquiry.status === 'new' && (
            <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-3 flex gap-2">
              <Clock className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
              <p className="text-xs text-earth-900 dark:text-earth-200">
                Patricia typically responds within <strong>2 business days</strong> using your preferred contact method ({inquiry.preferred_contact}).
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Submission Form
// ============================================================================

const RESEARCH_TOPICS = [
  { value: 'getting-started', label: 'Getting Started with Genealogy' },
  { value: 'vital-records', label: 'Vital Records (Birth, Marriage, Death)' },
  { value: 'census', label: 'Census Records' },
  { value: 'immigration', label: 'Immigration & Naturalization' },
  { value: 'military', label: 'Military Records' },
  { value: 'land-records', label: 'Land & Property Records' },
  { value: 'dna', label: 'DNA Testing & Interpretation' },
  { value: 'local-resources', label: 'Local & Regional Resources' },
  { value: 'using-databases', label: 'Using Ancestry or FamilySearch' },
  { value: 'roadblock', label: "I'm Stuck (Genealogy Roadblock)" },
  { value: 'other', label: 'Other' },
]

function SubmissionForm({ onSuccess }: { onSuccess: (inquiry: GenealogyInquiry) => void }) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    preferredContact: 'email',
    researchTopic: '',
    description: '',
    currentChallenges: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim() || !formData.researchTopic || !formData.description.trim()) {
      toast.error('Please fill in all required fields.')
      return
    }
    setIsSubmitting(true)
    try {
      const inquiry = await genealogyInquiriesApi.create({
        first_name: formData.firstName,
        last_name: formData.lastName,
        email: formData.email,
        phone: formData.phone || null,
        preferred_contact: formData.preferredContact,
        research_topic: formData.researchTopic,
        description: formData.description,
        current_challenges: formData.currentChallenges || null,
      })
      toast.success('Inquiry submitted! Patricia will respond within 2 business days.')
      onSuccess(inquiry)
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error('Failed to submit your inquiry. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputClass = 'w-full px-4 py-2.5 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent'

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Personal Information */}
      <div>
        <h3 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          Your Information
        </h3>
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1.5">
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                required
                className={inputClass}
                placeholder="Jane"
              />
            </div>
            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1.5">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                required
                className={inputClass}
                placeholder="Smith"
              />
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1.5">
                <span className="flex items-center gap-1">
                  <Mail className="w-4 h-4" />
                  Email <span className="text-red-500">*</span>
                </span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className={inputClass}
                placeholder="jane@example.com"
              />
            </div>
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1.5">
                <span className="flex items-center gap-1">
                  <Phone className="w-4 h-4" />
                  Phone (Optional)
                </span>
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className={inputClass}
                placeholder="(555) 867-5309"
              />
            </div>
          </div>
          <div>
            <label htmlFor="preferredContact" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1.5">
              Preferred Contact Method
            </label>
            <select
              id="preferredContact"
              name="preferredContact"
              value={formData.preferredContact}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="email">Email</option>
              <option value="phone">Phone</option>
              <option value="either">Either works</option>
            </select>
          </div>
        </div>
      </div>

      {/* Research Question */}
      <div className="border-t border-brand-border dark:border-earth-700 pt-6">
        <h3 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          Your Research Question
        </h3>
        <div className="space-y-4">
          <div>
            <label htmlFor="researchTopic" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1.5">
              Topic Area <span className="text-red-500">*</span>
            </label>
            <select
              id="researchTopic"
              name="researchTopic"
              value={formData.researchTopic}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="">-- Select a topic --</option>
              {RESEARCH_TOPICS.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1.5">
              Describe Your Question or Research Goal <span className="text-red-500">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              required
              rows={5}
              className={clsx(inputClass, 'resize-none')}
              placeholder={'Tell Patricia about your research. What are you trying to find? What have you already tried? Include names, dates, and locations if you know them.'}
            />
            <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-1">
              The more detail you provide, the better Patricia can help you.
            </p>
          </div>
          <div>
            <label htmlFor="currentChallenges" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1.5">
              What Has Been Your Biggest Challenge? (Optional)
            </label>
            <textarea
              id="currentChallenges"
              name="currentChallenges"
              value={formData.currentChallenges}
              onChange={handleChange}
              rows={3}
              className={clsx(inputClass, 'resize-none')}
              placeholder="e.g., 'I can't find records before 1900' or 'The name is spelled differently in different records'"
            />
          </div>
        </div>
      </div>

      {/* Accessibility Note */}
      <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4 flex gap-3">
        <HelpCircle className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
        <div className="text-sm text-earth-900 dark:text-earth-200">
          <strong>{'Need help with the form?'}</strong> Call the library at (555) LIBRARY and ask for Patricia. She's happy to take your inquiry by phone.
        </div>
      </div>

      {/* Submit */}
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className={clsx(
            'flex items-center gap-2 px-6 py-3 rounded-lg font-medium text-white transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 dark:focus:ring-offset-earth-800',
            isSubmitting
              ? 'bg-brand-accent/50 cursor-not-allowed'
              : 'bg-brand-accent hover:bg-brand-accent/90'
          )}
          aria-busy={isSubmitting}
        >
          {isSubmitting && <Loader className="w-4 h-4 motion-safe:animate-spin" />}
          <Send className="w-4 h-4" />
          {isSubmitting ? 'Submitting...' : 'Submit Inquiry'}
        </button>
        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
          Response within 2 business days
        </p>
      </div>
    </form>
  )
}

// ============================================================================
// Main Page Component
// ============================================================================

type ActiveTab = 'submit' | 'track'

export default function GenealogyInquiryPage(): React.ReactElement {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()
  const [activeTab, setActiveTab] = useState<ActiveTab>('submit')
  const [myInquiries, setMyInquiries] = useState<GenealogyInquiry[]>([])
  const [myEnrollments, setMyEnrollments] = useState<CourseEnrollment[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [submittedInquiry, setSubmittedInquiry] = useState<GenealogyInquiry | null>(null)

  useEffect(() => {
    if (isAuthenticated && activeTab === 'track') {
      loadMyHistory()
    }
  }, [isAuthenticated, activeTab])

  const loadMyHistory = async () => {
    setIsLoadingHistory(true)
    try {
      const enrollments = await genealogyEnrollmentApi.getMyEnrollments()
      setMyEnrollments(enrollments)
    } catch {
      // Silently fail - user may not have any history
    } finally {
      setIsLoadingHistory(false)
    }
  }

  const handleInquirySubmitted = (inquiry: GenealogyInquiry) => {
    setSubmittedInquiry(inquiry)
    setMyInquiries(prev => [inquiry, ...prev])
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 rounded-full bg-brand-accent/10 dark:bg-brand-accent/20 flex items-center justify-center">
            <MessageCircle className="w-8 h-8 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
          </div>
        </div>
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-brand-dark dark:text-brand-cream">
          Genealogy Research Inquiry
        </h1>
        <p className="text-lg text-brand-dark/70 dark:text-brand-cream/80 max-w-xl mx-auto">
          Submit a research question and get personalized help from Patricia Williams,
          our local history and genealogy specialist.
        </p>
      </div>

      {/* About Patricia */}
      <div className="bg-brand-cream dark:bg-earth-700/50 rounded-xl p-5 border border-brand-border dark:border-earth-700 flex items-start gap-4">
        <div className="w-12 h-12 rounded-full bg-brand-accent/20 flex items-center justify-center flex-shrink-0 text-brand-accent dark:text-brand-accent-light font-serif font-bold text-lg">
          P
        </div>
        <div>
          <h2 className="font-serif font-semibold text-brand-dark dark:text-brand-cream">
            Patricia Williams &mdash; Genealogy Specialist
          </h2>
          <p className="text-sm text-brand-dark/80 dark:text-brand-cream/80 mt-1">
            20+ years experience in local history and genealogy research. Specializes in vital records,
            census research, immigration records, and breaking through "brick walls."
          </p>
        </div>
      </div>

      {/* Success state */}
      {submittedInquiry && (
        <div className="bg-green-50 dark:bg-green-900/20 border-2 border-green-200 dark:border-green-800 rounded-xl p-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-green-900 dark:text-green-100 text-lg mb-1">
                Inquiry Submitted Successfully!
              </h3>
              <p className="text-green-800 dark:text-green-200 text-sm">
                Patricia will respond to your question within <strong>2 business days</strong> via {submittedInquiry.preferred_contact}.
              </p>
              <div className="mt-3">
                <InquiryProgressBar status={submittedInquiry.status} />
              </div>
              <button
                onClick={() => setSubmittedInquiry(null)}
                className="mt-4 text-sm text-green-700 dark:text-green-300 underline hover:no-underline"
              >
                Submit another inquiry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div>
        <div className="border-b border-brand-border dark:border-earth-700 mb-6">
          <nav className="flex gap-1" role="tablist">
            {[
              { id: 'submit' as ActiveTab, label: 'Submit New Inquiry', icon: <Send className="w-4 h-4" /> },
              { id: 'track' as ActiveTab, label: 'My History', icon: <Clock className="w-4 h-4" /> },
            ].map(tab => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors -mb-px',
                  activeTab === tab.id
                    ? 'border-brand-accent text-brand-accent dark:text-brand-accent-light'
                    : 'border-transparent text-brand-dark/60 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream'
                )}
              >
                {tab.icon}
                {tab.label}
                {tab.id === 'track' && myInquiries.length > 0 && (
                  <span className="ml-1 text-xs bg-brand-accent text-white px-1.5 py-0.5 rounded-full">
                    {myInquiries.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Submit Tab */}
        {activeTab === 'submit' && !submittedInquiry && (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <SubmissionForm onSuccess={handleInquirySubmitted} />
          </div>
        )}

        {/* Track Tab */}
        {activeTab === 'track' && (
          <div className="space-y-4">
            {!isAuthenticated ? (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-6 text-center">
                <AlertCircle className="w-10 h-10 text-amber-600 dark:text-amber-400 mx-auto mb-3" />
                <h3 className="font-semibold text-amber-900 dark:text-amber-100 mb-2">
                  Sign In to Track Inquiries
                </h3>
                <p className="text-sm text-amber-800 dark:text-amber-200 mb-4">
                  Log in with your library account to see the status of your genealogy inquiries and course enrollments.
                </p>
                <a
                  href="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2"
                >
                  Sign In
                </a>
              </div>
            ) : isLoadingHistory ? (
              <div className="flex items-center justify-center py-12">
                <Loader className="w-6 h-6 motion-safe:animate-spin text-brand-accent" />
                <span className="ml-3 text-brand-dark/70 dark:text-brand-cream/70">Loading your history...</span>
              </div>
            ) : (
              <>
                {/* Inquiries submitted this session */}
                {myInquiries.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                      Recent Inquiries This Session
                    </h3>
                    {myInquiries.map(inquiry => (
                      <InquiryCard key={inquiry.id} inquiry={inquiry} />
                    ))}
                  </div>
                )}

                {/* Course Enrollments */}
                {myEnrollments.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                      My Course Enrollments
                    </h3>
                    {myEnrollments.map(enrollment => (
                      <div key={enrollment.id} className="bg-brand-white dark:bg-earth-800 rounded-lg border border-brand-border dark:border-earth-700 p-4 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                            Course #{enrollment.course_id}
                          </p>
                          <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                            Enrolled {new Date(enrollment.enrolled_at).toLocaleDateString()}
                          </p>
                        </div>
                        <span className={clsx(
                          'text-xs px-2.5 py-1 rounded-full font-medium',
                          enrollment.status === 'completed'
                            ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300'
                            : 'bg-earth-50 text-brand-accent dark:bg-earth-800/20 dark:text-brand-accent-light'
                        )}>
                          {enrollment.status.charAt(0).toUpperCase() + enrollment.status.slice(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {myInquiries.length === 0 && myEnrollments.length === 0 && (
                  <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
                    <MessageCircle className="w-12 h-12 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-3" />
                    <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
                      No History Yet
                    </h3>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-4">
                      Submit your first genealogy inquiry to get started.
                    </p>
                    <button
                      onClick={() => setActiveTab('submit')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2"
                    >
                      <Send className="w-4 h-4" />
                      Submit an Inquiry
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Help Resources */}
      <div className="grid md:grid-cols-2 gap-4">
        <a
          href="/genealogy/training"
          className="flex items-center gap-4 p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:border-brand-accent dark:hover:border-brand-accent hover:shadow-md transition-all group"
        >
          <div className="w-10 h-10 rounded-lg bg-brand-accent/10 flex items-center justify-center flex-shrink-0 group-hover:bg-brand-accent/20 transition-colors">
            <FileText className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <div>
            <p className="font-semibold text-brand-dark dark:text-brand-cream text-sm">Genealogy Training Courses</p>
            <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">{t('genealogyInquiry.learnResearchSkillsWithFree')}</p>
          </div>
          <ArrowRight className="w-4 h-4 text-brand-dark/40 dark:text-brand-cream/70 ml-auto group-hover:text-brand-accent transition-colors" />
        </a>
        <a
          href="/genealogy/archives"
          className="flex items-center gap-4 p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:border-brand-accent dark:hover:border-brand-accent hover:shadow-md transition-all group"
        >
          <div className="w-10 h-10 rounded-lg bg-brand-accent/10 flex items-center justify-center flex-shrink-0 group-hover:bg-brand-accent/20 transition-colors">
            <Search className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <div>
            <p className="font-semibold text-brand-dark dark:text-brand-cream text-sm">Community Archives</p>
            <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">{t('genealogyInquiry.browseHistoricalRecordsContributedBy')}</p>
          </div>
          <ArrowRight className="w-4 h-4 text-brand-dark/40 dark:text-brand-cream/70 ml-auto group-hover:text-brand-accent transition-colors" />
        </a>
      </div>
    </div>
  )
}
