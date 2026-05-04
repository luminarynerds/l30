import { useState, useMemo, useRef, useEffect } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Link } from 'react-router-dom'
import {
  BookOpen, Shield, Scale, ExternalLink, FileText,
  AlertTriangle, CheckCircle, XCircle, Clock, TrendingUp,
  Send, Loader2, ChevronDown, ChevronUp, ShieldAlert, Megaphone, ChevronRight,
  Phone, MessageCircle, ArrowLeft, ArrowRight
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
import { friendlyErrorMessage } from '@/utils/friendlyError'
import { useBranding } from '@/contexts/BrandingContext'
import { useAccessibility } from '@/features/accessibility/hooks/useAccessibility'

// Form state allows '' for primary_reason so the user must explicitly pick one.
type ReconsiderationFormState = Omit<ReconsiderationRequest, 'primary_reason'> & {
  primary_reason: ChallengeReason | ''
}

const INITIAL_FORM: ReconsiderationFormState = {
  title: '',
  author: null,
  isbn: null,
  primary_reason: '',
  challenger_complaint: '',
  challenger_name: '',
  challenger_contact: null,
  has_read_material: false,
}

const COMPLAINT_MIN_LENGTH = 30
const STORIES_PAGE_SIZE = 5

type StoryOutcomeFilter = 'all' | 'retained' | 'removed' | 'restricted' | 'withdrawn'

// STORY_FILTER_OPTIONS moved inside component for i18n

export default function BannedBooksPage() {
  const branding = useBranding()
  const { t } = useTranslation()
  const { settings } = useAccessibility()
  const STORY_FILTER_OPTIONS: { key: StoryOutcomeFilter; label: string }[] = [
    { key: 'all', label: t('bannedBooks.filterAll') },
    { key: 'retained', label: t('bannedBooks.filterRetained') },
    { key: 'removed', label: t('bannedBooks.filterRemoved') },
    { key: 'restricted', label: t('bannedBooks.filterRestricted') },
    { key: 'withdrawn', label: t('bannedBooks.filterWithdrawn') },
  ]
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ReconsiderationFormState>({ ...INITIAL_FORM })
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [a11yError, setA11yError] = useState('')
  const formSectionRef = useRef<HTMLDivElement | null>(null)

  const [outcomeFilter, setOutcomeFilter] = useState<StoryOutcomeFilter>('all')
  const [yearFilter, setYearFilter] = useState<string>('all')
  const [storyVisibleCount, setStoryVisibleCount] = useState<number>(STORIES_PAGE_SIZE)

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
      setStep(1)
      setA11yError('')
    },
    onError: (error: Error) => {
      toast.error(friendlyErrorMessage(error))
    },
  })

  const reportError = (msg: string) => {
    toast.error(msg)
    setA11yError(msg)
  }

  const validateStep = (which: 1 | 2 | 3): boolean => {
    if (which === 1) {
      if (!form.title.trim()) {
        reportError(t('bannedBooks.pleaseEnterTheTitleOf'))
        return false
      }
      return true
    }
    if (which === 2) {
      if (!form.primary_reason) {
        reportError(t('bannedBooks.pleaseSelectPrimaryReason'))
        return false
      }
      if (!form.challenger_complaint.trim()) {
        reportError(t('bannedBooks.pleaseDescribeYourConcern'))
        return false
      }
      if (form.challenger_complaint.trim().length < COMPLAINT_MIN_LENGTH) {
        reportError(t('bannedBooks.pleaseProvideMinChars', { min: String(COMPLAINT_MIN_LENGTH) }))
        return false
      }
      return true
    }
    // step 3
    if (!form.challenger_name.trim()) {
      reportError(t('bannedBooks.pleaseEnterYourName'))
      return false
    }
    if (!form.has_read_material) {
      reportError(t('bannedBooks.youMustConfirmThatYou'))
      return false
    }
    return true
  }

  const goNext = () => {
    if (!validateStep(step)) return
    setA11yError('')
    setStep(s => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s))
  }
  const goBack = () => {
    setA11yError('')
    setStep(s => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return
    // primary_reason is guaranteed non-empty by validateStep(2)
    submitMutation.mutate({
      ...form,
      primary_reason: form.primary_reason as ChallengeReason,
    })
  }

  const openForm = () => {
    setShowForm(true)
    // Defer so the form node exists before we scroll.
    requestAnimationFrame(() => {
      formSectionRef.current?.scrollIntoView({ behavior: settings.reduceMotion ? 'auto' : 'smooth', block: 'start' })
    })
  }

  const getOutcomeIcon = (outcome: ChallengeOutcome) => {
    switch (outcome) {
      case 'retained':
      case 'retained_with_changes':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'removed':
        return <XCircle className="w-5 h-5 text-red-600" />
      case 'restricted':
        return <AlertTriangle className="w-5 h-5 text-yellow-600" />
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
        return 'bg-green-100 text-green-800 border border-green-300 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700'
      case 'removed':
        return 'bg-red-100 text-red-800 border border-red-300 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700'
      case 'restricted':
        return 'bg-yellow-100 text-yellow-800 border border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-700'
      case 'withdrawn':
        return 'bg-earth-100 text-earth-800 border border-earth-300 dark:bg-earth-900/30 dark:text-earth-300 dark:border-earth-700'
      default:
        return 'bg-earth-100 text-earth-600 border border-earth-300 dark:bg-earth-900/30 dark:text-earth-300 dark:border-earth-700'
    }
  }

  // Available years derived from the data.
  const availableYears = useMemo(() => {
    if (!challenges) return [] as string[]
    const years = new Set<string>()
    for (const c of challenges) {
      if (c.date_received) years.add(String(new Date(c.date_received).getFullYear()))
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a))
  }, [challenges])

  const filteredChallenges = useMemo(() => {
    if (!challenges) return [] as BookChallengePublic[]
    return challenges.filter(c => {
      if (outcomeFilter !== 'all') {
        // Treat retained_with_changes as retained for filter purposes.
        const normalized = c.outcome === 'retained_with_changes' ? 'retained' : c.outcome
        if (normalized !== outcomeFilter) return false
      }
      if (yearFilter !== 'all') {
        if (!c.date_received) return false
        if (String(new Date(c.date_received).getFullYear()) !== yearFilter) return false
      }
      return true
    })
  }, [challenges, outcomeFilter, yearFilter])

  // Reset visible count whenever filters change so we don't carry over a large count.
  useEffect(() => {
    setStoryVisibleCount(STORIES_PAGE_SIZE)
  }, [outcomeFilter, yearFilter])

  const visibleStories = filteredChallenges.slice(0, storyVisibleCount)
  const hasMoreStories = filteredChallenges.length > visibleStories.length

  // Stats outcomes: backend returns lowercase enum values per enum rules,
  // but legacy uppercase keys may still appear in cached responses; check both defensively.
  const retainedCount =
    stats?.outcomes?.retained ??
    stats?.outcomes?.RETAINED ??
    0

  const statsHasData = !!stats && (
    stats.total_challenges > 0 ||
    stats.pending_challenges > 0 ||
    stats.resolved_this_year > 0 ||
    Object.keys(stats.outcomes ?? {}).length > 0
  )

  const stepIndicator = (
    <div className="flex items-center gap-2 mb-6" aria-label={t('bannedBooks.stepNOfTotal', { step: String(step), total: '3' })}>
      {[1, 2, 3].map((s, idx) => (
        <div key={s} className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
              s === step
                ? 'bg-lsc-orange text-white'
                : s < step
                ? 'bg-lsc-orange/30 text-lsc-dark dark:text-lsc-cream'
                : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/60'
            }`}
            aria-current={s === step ? 'step' : undefined}
          >
            {s}
          </div>
          {idx < 2 && (
            <div className={`w-12 h-0.5 ${s < step ? 'bg-lsc-orange/40' : 'bg-lsc-border dark:bg-earth-700'}`} />
          )}
        </div>
      ))}
      <span className="ml-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        {step === 1 ? t('bannedBooks.stepMaterial') : step === 2 ? t('bannedBooks.stepConcern') : t('bannedBooks.stepContact')}
      </span>
    </div>
  )

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="w-10 h-10 text-lsc-orange dark:text-lsc-orange-light" />
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Intellectual Freedom & Banned Books
          </h1>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-lg max-w-3xl">
          Libraries are bastions of intellectual freedom. We believe in the right to read,
          the freedom of thought, and access to diverse perspectives. Here you can learn
          about our commitment to these values and how we handle challenges to library materials.
        </p>
        <div className="mt-5">
          <button
            type="button"
            onClick={openForm}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors font-medium focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          >
            <FileText className="w-4 h-4" />
            {t('bannedBooks.submitARequest')}
          </button>
        </div>
      </div>

      {/* Mission Statement */}
      <section className="mb-12 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-xl p-6 border border-lsc-orange/20">
        <div className="flex items-start gap-4">
          <Scale className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-1" />
          <div>
            <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Our Commitment
            </h2>
            <p className="text-lsc-dark/80 dark:text-lsc-cream/90">
              {branding.library_name} is committed to providing materials that represent
              diverse viewpoints on a wide range of topics. We support the freedom to read and
              oppose censorship. When materials are challenged, we follow a fair and transparent
              review process guided by the American Library Association's Library Bill of Rights.
            </p>
          </div>
        </div>
      </section>

      {/* Our Challenge Stories */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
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
          <>
            {/* Filter chips and year selector */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by outcome">
                {STORY_FILTER_OPTIONS.map(opt => {
                  const active = outcomeFilter === opt.key
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setOutcomeFilter(opt.key)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors focus:ring-2 focus:ring-lsc-orange focus:border-transparent ${
                        active
                          ? 'bg-lsc-orange text-white'
                          : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark/80 dark:text-lsc-cream/80 hover:bg-lsc-orange/20 dark:hover:bg-lsc-orange/20'
                      }`}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
              {availableYears.length > 0 && (
                <div className="flex items-center gap-2 ml-auto">
                  <label htmlFor="story-year" className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {t('bannedBooks.year')}
                  </label>
                  <select
                    id="story-year"
                    value={yearFilter}
                    onChange={e => setYearFilter(e.target.value)}
                    className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    <option value="all">{t('bannedBooks.allYears')}</option>
                    {availableYears.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {filteredChallenges.length === 0 ? (
              <div className="bg-lsc-cream dark:bg-earth-800 rounded-lg p-6 border border-lsc-border dark:border-earth-700 text-center">
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  {t('bannedBooks.noStoriesMatchFilters')}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {visibleStories.map((challenge: BookChallengePublic) => (
                  <div
                    key={challenge.id}
                    className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700"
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
                            {t('bannedBooks.byAuthor', { author: challenge.author })}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2 mb-3">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${getOutcomeColor(challenge.outcome)}`}>
                            {CHALLENGE_OUTCOME_LABELS[challenge.outcome]}
                          </span>
                          <span className="rounded-full px-2.5 py-1 text-xs font-medium bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 border border-lsc-border dark:border-earth-600">
                            {CHALLENGE_REASON_LABELS[challenge.primary_reason as ChallengeReason] || challenge.primary_reason}
                          </span>
                        </div>
                        {challenge.public_summary && (
                          <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 mb-3">
                            {challenge.public_summary}
                          </p>
                        )}
                        {challenge.lessons_learned && (
                          <div className="bg-lsc-cream/50 dark:bg-earth-700/50 rounded p-3 mt-3">
                            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
                              <strong>{t('bannedBooks.whatWeLearned')}</strong> {challenge.lessons_learned}
                            </p>
                          </div>
                        )}
                      </div>
                      <div className="text-right text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        <div>{new Date(challenge.date_received).toLocaleDateString()}</div>
                        {challenge.date_resolved && (
                          <div className="text-green-600 dark:text-green-400">
                            {t('bannedBooks.resolved', { date: new Date(challenge.date_resolved).toLocaleDateString() })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {hasMoreStories && (
                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => setStoryVisibleCount(c => c + STORIES_PAGE_SIZE)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    >
                      {t('bannedBooks.showMore')}
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <p className="text-lsc-dark/80 dark:text-lsc-cream/90">
              {t('bannedBooks.noLocalChallenges')}{' '}
              <Link to="/ban-tracker" className="text-lsc-orange hover:underline font-medium">
                {t('bannedBooks.viewBanTracker')}
              </Link>
              .
            </p>
          </div>
        )}
      </section>

      {/* Related Pages / Take Action */}
      <section className="mb-12">
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
          {t('bannedBooks.exploreMore')}
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          <Link
            to="/ban-tracker"
            className="group flex items-center gap-4 p-5 bg-lsc-white/60 dark:bg-lsc-dark/40 rounded-xl border border-lsc-brown/10 dark:border-lsc-cream/10 hover:border-lsc-orange/30 dark:hover:border-lsc-orange/30 transition-all hover:shadow-md"
          >
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange transition-colors">
                {t('bannedBooks.nationalBanTracker')}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                {t('bannedBooks.nationalBanTrackerDesc')}
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-orange transition-colors" />
          </Link>
          <Link
            to="/advocacy"
            className="group flex items-center gap-4 p-5 bg-lsc-white/60 dark:bg-lsc-dark/40 rounded-xl border border-lsc-brown/10 dark:border-lsc-cream/10 hover:border-lsc-orange/30 dark:hover:border-lsc-orange/30 transition-all hover:shadow-md"
          >
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <Megaphone className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange transition-colors">
                {t('bannedBooks.takeAction')}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                {t('bannedBooks.takeActionDesc')}
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-orange transition-colors" />
          </Link>
        </div>
      </section>

      {/* Statistics — only show when we have data */}
      {statsLoading ? (
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
            <h2 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
              Challenge Statistics
            </h2>
          </div>
          <div className="motion-safe:animate-pulse grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-24 bg-lsc-cream dark:bg-earth-800 rounded-lg" />
            ))}
          </div>
        </section>
      ) : statsHasData ? (
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
            <h2 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
              Challenge Statistics
            </h2>
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60 ml-1">All Time</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">
                {stats!.total_challenges}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Total Challenges
              </div>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">
                {stats!.pending_challenges}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Under Review
              </div>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                {stats!.resolved_this_year}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Resolved This Year
              </div>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                {retainedCount}
              </div>
              <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Books Retained
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Educational Resources */}
      <section className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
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
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-lsc-cream dark:bg-earth-700 rounded-lg">
                    {resource.resource_type === 'policy' ? (
                      <FileText className="w-5 h-5 text-lsc-orange" />
                    ) : resource.resource_type === 'external_link' ? (
                      <ExternalLink className="w-5 h-5 text-lsc-orange" />
                    ) : (
                      <BookOpen className="w-5 h-5 text-lsc-orange" />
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
                        className="text-sm text-lsc-orange hover:underline inline-flex items-center gap-1"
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
          <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <div className="grid md:grid-cols-2 gap-4">
              <a
                href="https://www.ala.org/advocacy/bbooks"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-700 rounded-lg hover:shadow-md transition-shadow"
              >
                <ExternalLink className="w-5 h-5 text-lsc-orange" />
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
                <ExternalLink className="w-5 h-5 text-lsc-orange" />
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

      {/* Request for Reconsideration */}
      <section className="mb-12" ref={formSectionRef}>
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="font-serif text-2xl font-semibold text-lsc-dark dark:text-lsc-cream">
            Request for Reconsideration
          </h2>
        </div>

        {/* Talk to a librarian first — equal-weight option */}
        <div className="mb-4 bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700">
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            {t('bannedBooks.talkToLibrarianFirst')}
          </h3>
          <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 mb-3">
            {t('bannedBooks.talkToLibrarianDesc')}
          </p>
          <div className="flex flex-wrap gap-3 text-sm">
            <a
              href="tel:+1-555-0100"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/20 dark:hover:bg-lsc-orange/20 transition-colors focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            >
              <Phone className="w-4 h-4" /> {t('bannedBooks.callUs')}
            </a>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/20 dark:hover:bg-lsc-orange/20 transition-colors focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            >
              <MessageCircle className="w-4 h-4" /> {t('bannedBooks.contactALibrarian')}
            </Link>
          </div>
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <p className="text-lsc-dark/80 dark:text-lsc-cream/90 mb-4">
            If you would like to submit a formal request for reconsideration, you may use the form
            below or pick up a paper form at the circulation desk.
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
            onClick={() => setShowForm(s => !s)}
            aria-expanded={showForm}
            aria-controls="reconsideration-form"
            className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors font-medium focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          >
            <FileText className="w-4 h-4" />
            {t('bannedBooks.submitRequestOnline')}
            {showForm ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {/* Hidden live region for screen-reader validation announcements */}
          <div role="status" aria-live="polite" className="sr-only">
            {a11yError}
          </div>

          {showForm && (
            <form
              id="reconsideration-form"
              onSubmit={handleSubmit}
              className="mt-6 space-y-5 border-t border-lsc-border dark:border-earth-700 pt-6"
            >
              {stepIndicator}

              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="rc-title" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Title of Material <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="rc-title"
                      type="text"
                      required
                      value={form.title}
                      onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      placeholder={t('placeholder.bannedBooks.egTheCatcherIn')}
                    />
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="rc-author" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Author
                      </label>
                      <input
                        id="rc-author"
                        type="text"
                        value={form.author || ''}
                        onChange={e => setForm(f => ({ ...f, author: e.target.value || null }))}
                        className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                        placeholder={t('placeholder.bannedBooks.egJdSalinger')}
                      />
                    </div>
                    <div>
                      <label htmlFor="rc-isbn" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        ISBN (if known)
                      </label>
                      <input
                        id="rc-isbn"
                        type="text"
                        value={form.isbn || ''}
                        onChange={e => setForm(f => ({ ...f, isbn: e.target.value || null }))}
                        className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                        placeholder={t('placeholder.bannedBooks.eg9780316769480')}
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="rc-reason" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Primary Reason for Concern <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="rc-reason"
                      required
                      value={form.primary_reason}
                      onChange={e => setForm(f => ({ ...f, primary_reason: e.target.value as ChallengeReason | '' }))}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    >
                      <option value="" disabled>{t('bannedBooks.selectAReason')}</option>
                      {(Object.entries(CHALLENGE_REASON_LABELS) as [ChallengeReason, string][]).map(
                        ([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="rc-complaint" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Describe Your Concern <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="rc-complaint"
                      required
                      rows={6}
                      value={form.challenger_complaint}
                      onChange={e => setForm(f => ({ ...f, challenger_complaint: e.target.value }))}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      placeholder={t('bannedBooks.pleaseDescribeYourSpecificConcerns')}
                      aria-describedby="rc-complaint-counter"
                    />
                    <div
                      id="rc-complaint-counter"
                      className={`mt-1 text-xs ${
                        form.challenger_complaint.trim().length < COMPLAINT_MIN_LENGTH
                          ? 'text-lsc-dark/70 dark:text-lsc-cream/60'
                          : 'text-green-600 dark:text-green-400'
                      }`}
                    >
                      {t('bannedBooks.charactersMinimum', { count: String(form.challenger_complaint.trim().length), min: String(COMPLAINT_MIN_LENGTH) })}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="rc-name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Your Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="rc-name"
                        type="text"
                        required
                        value={form.challenger_name}
                        onChange={e => setForm(f => ({ ...f, challenger_name: e.target.value }))}
                        className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                        placeholder={t('placeholder.bannedBooks.yourFullName')}
                      />
                    </div>
                    <div>
                      <label htmlFor="rc-contact" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Contact Information (email or phone)
                      </label>
                      <input
                        id="rc-contact"
                        type="text"
                        value={form.challenger_contact || ''}
                        onChange={e => setForm(f => ({ ...f, challenger_contact: e.target.value || null }))}
                        className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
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
                      className="mt-1 h-4 w-4 text-lsc-orange border-lsc-border rounded focus:ring-lsc-orange"
                    />
                    <label htmlFor="rc-read" className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
                      I confirm that I have read or viewed the material in its entirety. <span className="text-red-500">*</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Step navigation */}
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-lsc-border dark:border-earth-700">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={goBack}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    <ArrowLeft className="w-4 h-4" /> {t('bannedBooks.back')}
                  </button>
                )}
                {step < 3 && (
                  <button
                    type="button"
                    onClick={goNext}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors font-medium focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    {t('bannedBooks.next')} <ArrowRight className="w-4 h-4" />
                  </button>
                )}
                {step === 3 && (
                  <button
                    type="submit"
                    disabled={submitMutation.isPending}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    {submitMutation.isPending ? (
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    {submitMutation.isPending ? t('bannedBooks.submitting') : t('bannedBooks.submitRequest')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { setShowForm(false); setForm({ ...INITIAL_FORM }); setStep(1); setA11yError('') }}
                  className="px-4 py-2.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
                >
                  {t('bannedBooks.cancel')}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Banned Books Week */}
      <section>
        <div className="bg-gradient-to-r from-lsc-orange/20 to-lsc-brown/20 dark:from-lsc-orange/30 dark:to-lsc-brown/30 rounded-xl p-6 border border-lsc-orange/20">
          <div className="flex items-center gap-3 mb-4">
            <BookOpen className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Banned Books Week
            </h2>
          </div>
          <p className="text-sm font-medium text-lsc-orange dark:text-lsc-orange-light mb-2">
            Next: September 20-26, 2026
          </p>
          <p className="text-lsc-dark/80 dark:text-lsc-cream/90 mb-4">
            Every year during the last week of September, libraries across the country celebrate
            Banned Books Week - an annual event celebrating the freedom to read. Join us for
            special displays, discussions, and events highlighting challenged and banned books.
          </p>
          <a
            href="https://bannedbooksweek.org"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-lsc-orange hover:text-lsc-orange/80 font-medium"
          >
            Learn more about Banned Books Week <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </section>
    </div>
  )
}
