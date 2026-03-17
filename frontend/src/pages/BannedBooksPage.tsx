import { useState } from 'react'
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
import { useTranslation } from '@/i18n'
import { libraryConfig } from '@/config/library'

const INITIAL_FORM: ReconsiderationRequest = {
  title: '',
  author: null,
  isbn: null,
  primary_reason: 'OTHER',
  challenger_complaint: '',
  challenger_name: '',
  challenger_contact: null,
  has_read_material: false,
}

export default function BannedBooksPage() {
  const { t } = useTranslation()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ReconsiderationRequest>({ ...INITIAL_FORM })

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
      setShowForm(false)
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to submit request')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) {
      toast.error(t('bannedBooks.pleaseEnterTheTitleOf'))
      return
    }
    if (!form.challenger_name.trim()) {
      toast.error(t('bannedBooks.pleaseEnterYourName'))
      return
    }
    if (!form.challenger_complaint.trim()) {
      toast.error(t('bannedBooks.pleaseDescribeYourConcern'))
      return
    }
    if (!form.has_read_material) {
      toast.error(t('bannedBooks.youMustConfirmThatYou'))
      return
    }
    submitMutation.mutate(form)
  }

  const getOutcomeIcon = (outcome: ChallengeOutcome) => {
    switch (outcome) {
      case 'RETAINED':
      case 'RETAINED_WITH_CHANGES':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'REMOVED':
        return <XCircle className="w-5 h-5 text-red-600" />
      case 'RESTRICTED':
        return <AlertTriangle className="w-5 h-5 text-yellow-600" />
      case 'WITHDRAWN':
        return <Clock className="w-5 h-5 text-earth-600 dark:text-earth-300" />
      default:
        return <Clock className="w-5 h-5 text-earth-500 dark:text-earth-300" />
    }
  }

  const getOutcomeColor = (outcome: ChallengeOutcome) => {
    switch (outcome) {
      case 'RETAINED':
      case 'RETAINED_WITH_CHANGES':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
      case 'REMOVED':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
      case 'RESTRICTED':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
      case 'WITHDRAWN':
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
          <Shield className="w-10 h-10 text-brand-accent dark:text-brand-accent-light" />
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream">
            Intellectual Freedom & Banned Books
          </h1>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 text-lg max-w-3xl">
          Libraries are bastions of intellectual freedom. We believe in the right to read,
          the freedom of thought, and access to diverse perspectives. Here you can learn
          about our commitment to these values and how we handle challenges to library materials.
        </p>
      </div>

      {/* Mission Statement */}
      <section className="mb-12 bg-brand-accent/10 dark:bg-brand-accent/20 rounded-xl p-6 border border-brand-accent/20">
        <div className="flex items-start gap-4">
          <Scale className="w-8 h-8 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-1" />
          <div>
            <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Our Commitment
            </h2>
            <p className="text-brand-dark/80 dark:text-brand-cream/90">
              {libraryConfig.name} is committed to providing materials that represent
              diverse viewpoints on a wide range of topics. We support the freedom to read and
              oppose censorship. When materials are challenged, we follow a fair and transparent
              review process guided by the American Library Association's Library Bill of Rights.
            </p>
          </div>
        </div>
      </section>

      {/* Statistics */}
      {!statsLoading && stats && (
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
            <h2 className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">
              Challenge Statistics
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-brand-white dark:bg-earth-800 rounded-lg p-4 border border-brand-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-brand-accent dark:text-brand-accent-light">
                {stats.total_challenges}
              </div>
              <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                Total Challenges
              </div>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-lg p-4 border border-brand-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-brand-accent dark:text-brand-accent-light">
                {stats.pending_challenges}
              </div>
              <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                Under Review
              </div>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-lg p-4 border border-brand-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                {stats.resolved_this_year}
              </div>
              <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                Resolved This Year
              </div>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-lg p-4 border border-brand-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                {stats.outcomes?.RETAINED || 0}
              </div>
              <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                Books Retained
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Educational Resources */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
          <h2 className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">
            Learn About Intellectual Freedom
          </h2>
        </div>

        {resourcesLoading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-brand-cream dark:bg-earth-800 rounded-lg" />
            ))}
          </div>
        ) : resources && resources.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {resources.map(resource => (
              <div
                key={resource.id}
                className="bg-brand-white dark:bg-earth-800 rounded-lg p-5 border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-brand-cream dark:bg-earth-700 rounded-lg">
                    {resource.resource_type === 'policy' ? (
                      <FileText className="w-5 h-5 text-brand-accent" />
                    ) : resource.resource_type === 'external_link' ? (
                      <ExternalLink className="w-5 h-5 text-brand-accent" />
                    ) : (
                      <BookOpen className="w-5 h-5 text-brand-accent" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-1">
                      {resource.title}
                    </h3>
                    {resource.description && (
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-2">
                        {resource.description}
                      </p>
                    )}
                    {resource.url && (
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-brand-accent hover:underline inline-flex items-center gap-1"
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
          <div className="bg-brand-cream dark:bg-earth-800 rounded-lg p-6 border border-brand-border dark:border-earth-700">
            <div className="grid md:grid-cols-2 gap-4">
              <a
                href="https://www.ala.org/advocacy/bbooks"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-brand-white dark:bg-earth-700 rounded-lg hover:shadow-md transition-shadow"
              >
                <ExternalLink className="w-5 h-5 text-brand-accent" />
                <div>
                  <div className="font-medium text-brand-dark dark:text-brand-cream">ALA Banned Books</div>
                  <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                    American Library Association resources
                  </div>
                </div>
              </a>
              <a
                href="https://www.ala.org/advocacy/intfreedom/librarybill"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-brand-white dark:bg-earth-700 rounded-lg hover:shadow-md transition-shadow"
              >
                <ExternalLink className="w-5 h-5 text-brand-accent" />
                <div>
                  <div className="font-medium text-brand-dark dark:text-brand-cream">{t('bannedBooks.libraryBillOfRights')}</div>
                  <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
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
          <AlertTriangle className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
          <h2 className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">
            Our Challenge Stories
          </h2>
        </div>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
          Transparency is important to us. Here are some of the challenges our library has faced
          and how we responded. We share these stories to help our community understand our
          commitment to intellectual freedom.
        </p>

        {challengesLoading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-brand-cream dark:bg-earth-800 rounded-lg" />
            ))}
          </div>
        ) : challenges && challenges.length > 0 ? (
          <div className="space-y-4">
            {challenges.map((challenge: BookChallengePublic) => (
              <div
                key={challenge.id}
                className="bg-brand-white dark:bg-earth-800 rounded-lg p-5 border border-brand-border dark:border-earth-700"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      {getOutcomeIcon(challenge.outcome)}
                      <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                        {challenge.public_title || challenge.title}
                      </h3>
                    </div>
                    {challenge.author && (
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-2">
                        by {challenge.author}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 mb-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getOutcomeColor(challenge.outcome)}`}>
                        {CHALLENGE_OUTCOME_LABELS[challenge.outcome]}
                      </span>
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-brand-cream dark:bg-earth-700 text-brand-dark/70 dark:text-brand-cream/80">
                        {CHALLENGE_REASON_LABELS[challenge.primary_reason as ChallengeReason] || challenge.primary_reason}
                      </span>
                    </div>
                    {challenge.public_summary && (
                      <p className="text-sm text-brand-dark/80 dark:text-brand-cream/90 mb-3">
                        {challenge.public_summary}
                      </p>
                    )}
                    {challenge.lessons_learned && (
                      <div className="bg-brand-cream/50 dark:bg-earth-700/50 rounded p-3 mt-3">
                        <p className="text-sm text-brand-dark/80 dark:text-brand-cream/90">
                          <strong>What we learned:</strong> {challenge.lessons_learned}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="text-right text-sm text-brand-dark/60 dark:text-brand-cream/70">
                    <div>{new Date(challenge.date_received).toLocaleDateString()}</div>
                    {challenge.date_resolved && (
                      <div className="text-green-600 dark:text-green-400">
                        Resolved {new Date(challenge.date_resolved).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-brand-cream dark:bg-earth-800 rounded-lg p-8 border border-brand-border dark:border-earth-700 text-center">
            <Shield className="w-12 h-12 text-brand-accent/50 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-brand-dark dark:text-brand-cream mb-2">
              No Public Challenge Stories Yet
            </h3>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">
              We haven't published any challenge stories yet. Check back later to learn
              about how we handle requests to reconsider library materials.
            </p>
          </div>
        )}
      </section>

      {/* Request for Reconsideration */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
          <h2 className="text-2xl font-semibold text-brand-dark dark:text-brand-cream">
            Request for Reconsideration
          </h2>
        </div>
        <div className="bg-brand-white dark:bg-earth-800 rounded-lg p-6 border border-brand-border dark:border-earth-700">
          <p className="text-brand-dark/80 dark:text-brand-cream/90 mb-4">
            If you have concerns about a library material, we encourage you to speak with a
            librarian first. If you would like to submit a formal request for reconsideration,
            you may use the form below or pick up a paper form at the circulation desk.
          </p>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4">
            During the review process, the challenged material will remain available to all patrons.
            You will receive a written response within 30 days.
          </p>

          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors font-medium"
          >
            <FileText className="w-4 h-4" />
            Submit a Request Online
            {showForm ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showForm && (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5 border-t border-brand-border dark:border-earth-700 pt-6">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rc-title" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Title of Material <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="rc-title"
                    type="text"
                    required
                    value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-brand-accent"
                    placeholder="e.g. The Catcher in the Rye"
                  />
                </div>
                <div>
                  <label htmlFor="rc-author" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Author
                  </label>
                  <input
                    id="rc-author"
                    type="text"
                    value={form.author || ''}
                    onChange={e => setForm(f => ({ ...f, author: e.target.value || null }))}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-brand-accent"
                    placeholder="e.g. J.D. Salinger"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rc-isbn" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    ISBN (if known)
                  </label>
                  <input
                    id="rc-isbn"
                    type="text"
                    value={form.isbn || ''}
                    onChange={e => setForm(f => ({ ...f, isbn: e.target.value || null }))}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-brand-accent"
                    placeholder="e.g. 978-0-316-76948-0"
                  />
                </div>
                <div>
                  <label htmlFor="rc-reason" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Primary Reason for Concern <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="rc-reason"
                    required
                    value={form.primary_reason}
                    onChange={e => setForm(f => ({ ...f, primary_reason: e.target.value as ChallengeReason }))}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-brand-accent"
                  >
                    {(Object.entries(CHALLENGE_REASON_LABELS) as [ChallengeReason, string][]).map(
                      ([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="rc-complaint" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Describe Your Concern <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="rc-complaint"
                  required
                  rows={4}
                  value={form.challenger_complaint}
                  onChange={e => setForm(f => ({ ...f, challenger_complaint: e.target.value }))}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-brand-accent"
                  placeholder={t('bannedBooks.pleaseDescribeYourSpecificConcerns')}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rc-name" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Your Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="rc-name"
                    type="text"
                    required
                    value={form.challenger_name}
                    onChange={e => setForm(f => ({ ...f, challenger_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-brand-accent"
                    placeholder="Your full name"
                  />
                </div>
                <div>
                  <label htmlFor="rc-contact" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Contact Information (email or phone)
                  </label>
                  <input
                    id="rc-contact"
                    type="text"
                    value={form.challenger_contact || ''}
                    onChange={e => setForm(f => ({ ...f, challenger_contact: e.target.value || null }))}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-500 rounded-lg bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-brand-accent"
                    placeholder={t('bannedBooks.howCanWeReachYou')}
                  />
                </div>
              </div>

              <div className="flex items-start gap-3">
                <input
                  id="rc-read"
                  type="checkbox"
                  checked={form.has_read_material}
                  onChange={e => setForm(f => ({ ...f, has_read_material: e.target.checked }))}
                  className="mt-1 h-4 w-4 text-brand-accent border-brand-border rounded focus:ring-brand-accent"
                />
                <label htmlFor="rc-read" className="text-sm text-brand-dark/80 dark:text-brand-cream/90">
                  I confirm that I have read or viewed the material in its entirety. <span className="text-red-500">*</span>
                </label>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {submitMutation.isPending ? 'Submitting...' : 'Submit Request'}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowForm(false); setForm({ ...INITIAL_FORM }) }}
                  className="px-4 py-2.5 text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-cream transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Banned Books Week */}
      <section>
        <div className="bg-gradient-to-r from-brand-accent/20 to-brand-surface/20 dark:from-brand-accent/30 dark:to-brand-surface/30 rounded-xl p-6 border border-brand-accent/20">
          <div className="flex items-center gap-3 mb-4">
            <BookOpen className="w-8 h-8 text-brand-accent dark:text-brand-accent-light" />
            <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream">
              Banned Books Week
            </h2>
          </div>
          <p className="text-brand-dark/80 dark:text-brand-cream/90 mb-4">
            Every year during the last week of September, libraries across the country celebrate
            Banned Books Week - an annual event celebrating the freedom to read. Join us for
            special displays, discussions, and events highlighting challenged and banned books.
          </p>
          <a
            href="https://bannedbooksweek.org"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-brand-accent hover:text-brand-accent/80 font-medium"
          >
            Learn more about Banned Books Week <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </section>

      {/* Related Pages */}
      <section>
        <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-4">
          Explore More
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          <Link
            to="/ban-tracker"
            className="group flex items-center gap-4 p-5 bg-white/60 dark:bg-brand-dark/40 rounded-xl border border-brand-surface/10 dark:border-brand-cream/10 hover:border-brand-accent/30 dark:hover:border-brand-accent/30 transition-all hover:shadow-md"
          >
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream group-hover:text-brand-accent transition-colors">
                National Ban Tracker
              </h3>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">
                Track book bans and challenges happening across the country in real time.
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-brand-dark/30 dark:text-brand-cream/30 group-hover:text-brand-accent transition-colors" />
          </Link>
          <Link
            to="/advocacy"
            className="group flex items-center gap-4 p-5 bg-white/60 dark:bg-brand-dark/40 rounded-xl border border-brand-surface/10 dark:border-brand-cream/10 hover:border-brand-accent/30 dark:hover:border-brand-accent/30 transition-all hover:shadow-md"
          >
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <Megaphone className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream group-hover:text-brand-accent transition-colors">
                Take Action
              </h3>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">
                Find your representatives and use letter templates to advocate against book bans.
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-brand-dark/30 dark:text-brand-cream/30 group-hover:text-brand-accent transition-colors" />
          </Link>
        </div>
      </section>
    </div>
  )
}
