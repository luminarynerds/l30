/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useRef, useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'
import {
  BookOpen, Shield, Scale, ExternalLink, FileText,
  AlertTriangle, CheckCircle, XCircle, Clock, TrendingUp,
  Send, Loader2, ChevronDown, ChevronUp, ShieldAlert, Megaphone, ChevronRight
} from 'lucide-react'
import {
  getPublicChallenges,
  getPublicStats,
  getIntellectualFreedomResources,
  submitReconsiderationRequest,
  CHALLENGE_OUTCOME_LABELS,
  CHALLENGE_REASON_LABELS,
  type BookChallengePublic,
  type ChallengeOutcome,
  type ChallengeReason,
  type ReconsiderationRequest,
} from '../api/api'
import { useTranslation} from '@/i18n'
import { formatEnumLabel } from '@/utils/format-utils'
import { friendlyErrorMessage } from '@/utils/friendlyError'
import { TurnstileWidget } from '@/components/TurnstileWidget'

const INITIAL_FORM: ReconsiderationRequest = {
  title: '',
  author: null,
  isbn: null,
  primary_reason: '',
  challenger_complaint: '',
  challenger_name: '',
  challenger_contact: null,
  has_read_material: false,
  turnstile_token: null,
}

export default function BannedBooksPage() {
  const { t } = useTranslation()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ReconsiderationRequest>({ ...INITIAL_FORM })
  const [formError, setFormError] = useState<string | null>(null)

  const titleRef = useRef<HTMLInputElement>(null)
  const reasonRef = useRef<HTMLSelectElement>(null)
  const complaintRef = useRef<HTMLTextAreaElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const readRef = useRef<HTMLInputElement>(null)

  const { data: challenges, isLoading: challengesLoading } = useQuery({
    queryKey: ['publicChallenges'],
    queryFn: () => getPublicChallenges(20),
  })

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['publicChallengeStats'],
    queryFn: getPublicStats,
  })

  const { data: resources, isLoading: resourcesLoading } = useQuery({
    queryKey: ['intellectualFreedomResources'],
    queryFn: () => getIntellectualFreedomResources(),
  })

  const submitMutation = useMutation({
    mutationFn: (data: ReconsiderationRequest) => submitReconsiderationRequest(data),
    onSuccess: (response) => {
      toast.success(response.message)
      setForm({ ...INITIAL_FORM })
      setFormError(null)
      setShowForm(false)
    },
    onError: (error: Error) => {
      const msg = friendlyErrorMessage(error)
      toast.error(msg)
      setFormError(msg)
    },
  })

  const failValidation = (
    msg: string,
    ref: React.RefObject<HTMLElement>
  ) => {
    setFormError(msg)
    toast.error(msg)
    setTimeout(() => ref.current?.focus(), 0)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!form.title.trim()) {
      failValidation(t('bannedBooks.pleaseEnterTheTitleOf', 'Please enter the title of the material.'), titleRef)
      return
    }
    if (!form.primary_reason) {
      failValidation(t('bannedBooks.pleaseSelectAReason', 'Please select a primary reason.'), reasonRef)
      return
    }
    if (!form.challenger_complaint.trim()) {
      failValidation(t('bannedBooks.pleaseDescribeYourConcern', 'Please describe your concern.'), complaintRef)
      return
    }
    if (!form.challenger_name.trim()) {
      failValidation(t('bannedBooks.pleaseEnterYourName', 'Please enter your name.'), nameRef)
      return
    }
    if (!form.has_read_material) {
      failValidation(t('bannedBooks.youMustConfirmThatYou', 'Please confirm you have read or viewed the material in its entirety.'), readRef)
      return
    }
    submitMutation.mutate(form)
  }

  const getOutcomeIcon = (outcome: ChallengeOutcome) => {
    switch (outcome) {
      case 'retained':
      case 'retained_with_changes':
        return <CheckCircle className="w-5 h-5 text-status-success-600" />
      case 'removed':
        return <XCircle className="w-5 h-5 text-status-danger-600" />
      case 'restricted':
        return <AlertTriangle className="w-5 h-5 text-status-warning-600" />
      case 'withdrawn':
        return <Clock className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
      default:
        return <Clock className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
    }
  }

  const getOutcomeColor = (outcome: ChallengeOutcome) => {
    switch (outcome) {
      case 'retained':
      case 'retained_with_changes':
        return 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-300'
      case 'removed':
        return 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-300'
      case 'restricted':
        return 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-300'
      case 'withdrawn':
        return 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300'
      default:
        return 'bg-earth-100 text-earth-600 dark:bg-earth-900/30 dark:text-earth-300'
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="w-10 h-10 text-lsc-rose dark:text-lsc-rose-light" />
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Intellectual Freedom & Banned Books
          </h1>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-lg max-w-3xl">
          Libraries are bastions of intellectual freedom. We believe in the right to read,
          the freedom of thought, and access to diverse perspectives. Here you can learn
          about our commitment to these values and how we handle challenges to library materials.
        </p>
      </div>

      {/* Mission Statement */}
      <section className="mb-12 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-xl p-6 border border-lsc-rose/20">
        <div className="flex items-start gap-4">
          <Scale className="w-8 h-8 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-1" />
          <div>
            <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Our Commitment
            </h2>
            <p className="text-lsc-dark/80 dark:text-lsc-cream/90">
              l/30 Community Library is committed to providing materials that represent
              diverse viewpoints on a wide range of topics. We support the freedom to read and
              oppose censorship. When materials are challenged, we follow a fair and transparent
              review process guided by the American Library Association's Library Bill of Rights.
            </p>
          </div>
        </div>
      </section>

      {/* Hero CTA: Read a Banned Book */}
      <section className="mb-12">
        <div className="bg-gradient-to-r from-lsc-rose/20 to-lsc-brown/20 dark:from-lsc-rose/30 dark:to-lsc-brown/30 rounded-xl p-6 border border-lsc-rose/20">
          <div className="flex items-center gap-3 mb-3">
            <BookOpen className="w-8 h-8 text-lsc-rose dark:text-lsc-rose-light" />
            <h2 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
              Read a Banned Book
            </h2>
          </div>
          <p className="text-lsc-dark/80 dark:text-lsc-cream/90 mb-4 max-w-3xl">
            Explore the books our community and others have challenged. Every banned book is a
            story someone tried to silence — and every checkout is a quiet act of support for
            the freedom to read.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/catalog?subject=banned+books"
              className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors font-medium"
            >
              <BookOpen className="w-4 h-4" />
              Browse Banned Books in Our Catalog
            </Link>
            <a
              href="https://www.ala.org/advocacy/bbooks/frequentlychallengedbooks"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-earth-700 rounded-lg hover:shadow-md transition-shadow font-medium"
            >
              View Frequently Challenged Books (ALA)
              <ExternalLink className="w-4 h-4" />
            </a>
            <a
              href="#banned-books-week"
              className="inline-flex items-center gap-2 px-4 py-2 text-lsc-rose dark:text-lsc-rose-light hover:underline font-medium"
            >
              Sign Up for Banned Books Week
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light" />
          <h2 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Challenge Statistics
          </h2>
          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 ml-1">All Time</span>
        </div>
        {statsLoading ? (
          <div className="motion-safe:animate-pulse grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-24 bg-lsc-cream dark:bg-earth-800 rounded-lg" />
            ))}
          </div>
        ) : stats ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-lsc-rose dark:text-lsc-rose-light">
                {stats.total_challenges}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Total Challenges
              </div>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-lsc-rose dark:text-lsc-rose-light">
                {stats.pending_challenges}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Under Review
              </div>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-status-success-600 dark:text-status-success-400">
                {stats.resolved_this_year}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Resolved This Year
              </div>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-status-success-600 dark:text-status-success-400">
                {stats.outcomes?.RETAINED || 0}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Books Retained
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-lg p-6 border border-lsc-border dark:border-earth-700 text-center">
            <TrendingUp className="w-12 h-12 text-lsc-rose/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Statistics Not Available
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              Challenge statistics will be displayed here as data becomes available.
            </p>
          </div>
        )}
      </section>

      {/* Educational Resources */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light" />
          <h2 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Learn About Intellectual Freedom
          </h2>
        </div>

        {resourcesLoading ? (
          <div className="motion-safe:animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-lsc-cream dark:bg-earth-800 rounded-lg" />
            ))}
          </div>
        ) : resources && resources.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {resources.map(resource => (
              <div
                key={resource.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-lg p-5 border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-lsc-cream dark:bg-earth-700 rounded-lg">
                    {resource.resource_type === 'policy' ? (
                      <FileText className="w-5 h-5 text-lsc-rose" />
                    ) : resource.resource_type === 'external_link' ? (
                      <ExternalLink className="w-5 h-5 text-lsc-rose" />
                    ) : (
                      <BookOpen className="w-5 h-5 text-lsc-rose" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
                      {resource.title}
                    </h3>
                    {resource.description && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                        {resource.description}
                      </p>
                    )}
                    {resource.url && (
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-lsc-rose hover:underline inline-flex items-center gap-1"
                        aria-label={`Learn more about ${resource.title}`}
                      >
                        Learn more <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-lg p-6 border border-lsc-border dark:border-earth-700">
            <div className="grid md:grid-cols-2 gap-4">
              <a
                href="https://www.ala.org/advocacy/bbooks"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-700 rounded-lg hover:shadow-md transition-shadow"
              >
                <ExternalLink className="w-5 h-5 text-lsc-rose" />
                <div>
                  <div className="font-medium text-lsc-dark dark:text-lsc-cream">ALA Banned Books</div>
                  <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    American Library Association resources
                  </div>
                </div>
              </a>
              <a
                href="https://www.ala.org/advocacy/intfreedom/librarybill"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-700 rounded-lg hover:shadow-md transition-shadow"
              >
                <ExternalLink className="w-5 h-5 text-lsc-rose" />
                <div>
                  <div className="font-medium text-lsc-dark dark:text-lsc-cream">{t('bannedBooks.libraryBillOfRights')}</div>
                  <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    Core principles of intellectual freedom
                  </div>
                </div>
              </a>
            </div>
          </div>
        )}
      </section>

      {/* Our Challenge Stories */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light" />
          <h2 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Our Challenge Stories
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
          Transparency is important to us. Here are some of the challenges our library has faced
          and how we responded. We share these stories to help our community understand our
          commitment to intellectual freedom.
        </p>

        {challengesLoading ? (
          <div className="motion-safe:animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-lsc-cream dark:bg-earth-800 rounded-lg" />
            ))}
          </div>
        ) : challenges && challenges.length > 0 ? (
          <div className="space-y-4">
            {challenges.map((challenge: BookChallengePublic) => (
              <div
                key={challenge.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-lg p-5 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      {getOutcomeIcon(challenge.outcome)}
                      <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                        {challenge.public_title || challenge.title}
                      </h3>
                    </div>
                    {challenge.author && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                        by {challenge.author}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {(() => {
                        const outcomeKey = formatEnumLabel(challenge.outcome) as ChallengeOutcome
                        const reasonKey = formatEnumLabel(challenge.primary_reason) as ChallengeReason
                        return (
                          <>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getOutcomeColor(outcomeKey)}`}>
                              {CHALLENGE_OUTCOME_LABELS[outcomeKey] || outcomeKey}
                            </span>
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70">
                              {CHALLENGE_REASON_LABELS[reasonKey] || reasonKey}
                            </span>
                          </>
                        )
                      })()}
                    </div>
                    {challenge.catalog_item_id != null && (
                      <div className="mb-3">
                        <Link
                          to={`/catalog/${challenge.catalog_item_id}`}
                          className="inline-flex items-center gap-1 text-sm text-lsc-rose hover:underline"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          View in Catalog
                        </Link>
                      </div>
                    )}
                    {challenge.public_summary && (
                      <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 mb-3">
                        {challenge.public_summary}
                      </p>
                    )}
                    {challenge.lessons_learned && (
                      <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded p-3 mt-3">
                        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
                          <strong>What we learned:</strong> {challenge.lessons_learned}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="text-right text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    <div>{new Date(challenge.date_received).toLocaleDateString()}</div>
                    {challenge.date_resolved && (
                      <div className="text-status-success-600 dark:text-status-success-400">
                        Resolved {new Date(challenge.date_resolved).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-lg p-8 border border-lsc-border dark:border-earth-700 text-center">
            <Shield className="w-12 h-12 text-lsc-rose/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              No Public Challenge Stories Yet
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              We haven't published any challenge stories yet. Check back later to learn
              about how we handle requests to reconsider library materials.
            </p>
          </div>
        )}
      </section>

      {/* Request for Reconsideration */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light" />
          <h2 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Request for Reconsideration
          </h2>
        </div>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg p-6 border border-lsc-border dark:border-earth-700">
          <p className="text-lsc-dark/80 dark:text-lsc-cream/90 mb-4">
            If you have concerns about a library material, we encourage you to speak with a
            librarian first. If you would like to submit a formal request for reconsideration,
            you may use the form below or pick up a paper form at the circulation desk.
          </p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
            During the review process, the challenged material will remain available to all patrons.
            You will receive a written response within 30 days.
          </p>

          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
            You'll need the title of the material and a description of your concern. Takes about 5 minutes.
          </p>
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors font-medium"
          >
            <FileText className="w-4 h-4" />
            Submit a Request Online
            {showForm ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showForm && (
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5 border-t border-lsc-border dark:border-earth-700 pt-6">
              {formError && (
                <div
                  role="alert"
                  aria-live="assertive"
                  data-testid="reconsideration-form-error"
                  className="rounded-lg border border-status-danger-300 bg-status-danger-50 dark:bg-status-danger-900/20 px-4 py-3 text-sm text-status-danger-800 dark:text-status-danger-200"
                >
                  {formError}
                </div>
              )}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rc-title" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Title of Material <span className="text-status-danger-500" aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={titleRef}
                    id="rc-title"
                    type="text"
                    required
                    aria-required="true"
                    maxLength={250}
                    value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-lsc-rose"
                    placeholder={t('placeholder.bannedBooks.egTheCatcherIn')}
                  />
                </div>
                <div>
                  <label htmlFor="rc-author" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Author
                  </label>
                  <input
                    id="rc-author"
                    type="text"
                    maxLength={200}
                    value={form.author || ''}
                    onChange={e => setForm(f => ({ ...f, author: e.target.value || null }))}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-lsc-rose"
                    placeholder={t('placeholder.bannedBooks.egJdSalinger')}
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rc-isbn" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    ISBN (if known)
                  </label>
                  <input
                    id="rc-isbn"
                    type="text"
                    maxLength={20}
                    value={form.isbn || ''}
                    onChange={e => setForm(f => ({ ...f, isbn: e.target.value || null }))}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-lsc-rose"
                    placeholder={t('placeholder.bannedBooks.eg9780316769480')}
                  />
                </div>
                <div>
                  <label htmlFor="rc-reason" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Primary Reason for Concern <span className="text-status-danger-500" aria-hidden="true">*</span>
                  </label>
                  <select
                    ref={reasonRef}
                    id="rc-reason"
                    required
                    aria-required="true"
                    value={form.primary_reason}
                    onChange={e => setForm(f => ({ ...f, primary_reason: e.target.value as ChallengeReason | '' }))}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-lsc-rose"
                  >
                    <option value="" disabled>{t('bannedBooks.selectAReason', 'Select a reason...')}</option>
                    {(Object.entries(CHALLENGE_REASON_LABELS) as [ChallengeReason, string][]).map(
                      ([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="rc-complaint" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Describe Your Concern <span className="text-status-danger-500" aria-hidden="true">*</span>
                </label>
                <textarea
                  ref={complaintRef}
                  id="rc-complaint"
                  required
                  aria-required="true"
                  maxLength={5000}
                  rows={4}
                  value={form.challenger_complaint}
                  onChange={e => setForm(f => ({ ...f, challenger_complaint: e.target.value }))}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-lsc-rose"
                  placeholder={t('bannedBooks.pleaseDescribeYourSpecificConcerns')}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rc-name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Your Name <span className="text-status-danger-500" aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={nameRef}
                    id="rc-name"
                    type="text"
                    required
                    aria-required="true"
                    maxLength={200}
                    value={form.challenger_name}
                    onChange={e => setForm(f => ({ ...f, challenger_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-lsc-rose"
                    placeholder={t('placeholder.bannedBooks.yourFullName')}
                  />
                </div>
                <div>
                  <label htmlFor="rc-contact" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Email for Follow-up
                  </label>
                  <input
                    id="rc-contact"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    maxLength={200}
                    value={form.challenger_contact || ''}
                    onChange={e => setForm(f => ({ ...f, challenger_contact: e.target.value || null }))}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-lsc-rose"
                    placeholder={t('bannedBooks.howCanWeReachYou')}
                  />
                </div>
              </div>

              <div className="flex items-start gap-3">
                <input
                  ref={readRef}
                  id="rc-read"
                  type="checkbox"
                  required
                  aria-required="true"
                  checked={form.has_read_material}
                  onChange={e => setForm(f => ({ ...f, has_read_material: e.target.checked }))}
                  className="mt-1 h-4 w-4 text-lsc-rose border-lsc-border rounded focus:ring-lsc-rose"
                />
                <label htmlFor="rc-read" className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
                  I confirm that I have read or viewed the material in its entirety. <span className="text-status-danger-500" aria-hidden="true">*</span>
                </label>
              </div>

              <TurnstileWidget
                onVerify={token => setForm(f => ({ ...f, turnstile_token: token || null }))}
                className="my-2"
              />

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitMutation.isPending}
                  aria-busy={submitMutation.isPending}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitMutation.isPending ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {submitMutation.isPending ? 'Submitting...' : 'Submit Request'}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowForm(false); setForm({ ...INITIAL_FORM }); setFormError(null) }}
                  className="px-4 py-2.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Banned Books Week */}
      <section id="banned-books-week" className="mb-12 scroll-mt-24">
        <div className="bg-gradient-to-r from-lsc-rose/20 to-lsc-brown/20 dark:from-lsc-rose/30 dark:to-lsc-brown/30 rounded-xl p-6 border border-lsc-rose/20">
          <div className="flex items-center gap-3 mb-4">
            <BookOpen className="w-8 h-8 text-lsc-rose dark:text-lsc-rose-light" />
            <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Banned Books Week
            </h2>
          </div>
          <p className="text-sm font-medium text-lsc-rose dark:text-lsc-rose-light mb-2">
            Next: September 20-26, 2026
          </p>
          <p className="text-lsc-dark/80 dark:text-lsc-cream/90 mb-4">
            Every year during the last week of September, libraries across the country celebrate
            Banned Books Week - an annual event celebrating the freedom to read. Join us for
            special displays, discussions, and events highlighting challenged and banned books.
          </p>
          <div className="flex flex-wrap gap-3 items-center">
            <Link
              to="/programs?q=banned+books+week"
              className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors font-medium"
            >
              <BookOpen className="w-4 h-4" />
              Join Banned Books Week
            </Link>
            <a
              href="https://bannedbooksweek.org"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-lsc-rose hover:text-lsc-rose/80 font-medium"
            >
              Learn more about Banned Books Week <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Related Pages */}
      <section>
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          Explore More
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          <Link
            to="/ban-tracker"
            className="group flex items-center gap-4 p-5 bg-lsc-white/60 dark:bg-lsc-dark/40 rounded-xl border border-lsc-brown/10 dark:border-lsc-cream/10 hover:border-lsc-rose/30 dark:hover:border-lsc-rose/30 transition-all hover:shadow-md"
          >
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-status-danger-100 dark:bg-status-danger-900/30 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6 text-status-danger-600 dark:text-status-danger-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors">
                National Ban Tracker
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                Track book bans and challenges happening across the country in real time.
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-rose transition-colors" />
          </Link>
          <Link
            to="/advocacy"
            className="group flex items-center gap-4 p-5 bg-lsc-white/60 dark:bg-lsc-dark/40 rounded-xl border border-lsc-brown/10 dark:border-lsc-cream/10 hover:border-lsc-rose/30 dark:hover:border-lsc-rose/30 transition-all hover:shadow-md"
          >
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-status-warning-100 dark:bg-status-warning-900/30 flex items-center justify-center">
              <Megaphone className="w-6 h-6 text-status-warning-600 dark:text-status-warning-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors">
                Take Action
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                Find your representatives and use letter templates to advocate against book bans.
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-rose transition-colors" />
          </Link>
        </div>
      </section>
    </div>
  )
}
