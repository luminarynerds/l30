import * as Sentry from "@sentry/browser"
/**
 * Cannabis Information Resource Page
 *
 * Public patron page for the library's cannabis educational resource.
 * Features: strain catalog with search/filter, strain details, educational
 * resources, terpene info, drug interactions, events listing.
 *
 * Age verification (21+) is required to access most content.
 * Educational/youth-appropriate content is available without verification.
 *
 * LEGAL NOTICE: Educational information only. Not medical advice.
 * We do not sell, distribute, or facilitate the acquisition of cannabis.
 */

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Leaf,
  Search,
  AlertTriangle,
  BookOpen,
  GraduationCap,
  Users,
  Shield,
  CheckCircle,
  Info,
  ChevronDown,
  ChevronUp,
  Lock,
  Calendar,
  Loader,
  Star,
  Filter,
  FlaskConical,
  Heart,
  AlertCircle,
  ExternalLink,
  MessageSquare,
  HelpCircle,
  ChevronRight,
  Clock,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { clsx } from '@/utils/helpers'
import { libraryConfig } from '../config/library'
import {
  getAgeVerificationStatus,
  submitAgeVerification,
  searchStrains,
  getPopularStrains,
  getEducationResources,
  getCannabisEvents,
  getTerpeneEducation,
  getDiscussionThreads,
  getFAQ,
  type CannabisStrainSummary,
  type StrainType as ApiStrainType,
  type StrainSearchParams,
  type EducationResource,
  type CannabisEvent,
  type DiscussionThread,
  type StaffQAResponse,
} from '../api/cannabis-api'
import { useTranslation } from '@/i18n'

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

interface StrainTypeInfo {
  id: string
  name: string
  description: string
  effects: string[]
  color: string
  bgColor: string
  darkBgColor: string
}

interface TerpeneInfo {
  name: string
  aroma: string
  effects: string[]
  also_found_in: string[]
}

type TabType = 'strains' | 'terpenes' | 'education' | 'interactions' | 'events' | 'discussions' | 'faq'

const STRAIN_TYPES: StrainTypeInfo[] = [
  {
    id: 'indica',
    name: 'Indica',
    description: 'Known for relaxing, calming effects. Often preferred for evening use, rest, and relaxation.',
    effects: ['Relaxation', 'Sleep Aid', 'Pain Relief', 'Appetite Stimulation', 'Stress Relief'],
    color: 'text-purple-700 dark:text-purple-300',
    bgColor: 'bg-purple-100 dark:bg-purple-900/30',
    darkBgColor: 'bg-purple-50 dark:bg-purple-900/20',
  },
  {
    id: 'sativa',
    name: 'Sativa',
    description: 'Known for uplifting, energizing effects. Often preferred for daytime use, creativity, and focus.',
    effects: ['Energy', 'Creativity', 'Focus', 'Mood Enhancement', 'Sociability'],
    color: 'text-yellow-700 dark:text-yellow-300',
    bgColor: 'bg-yellow-100 dark:bg-yellow-900/30',
    darkBgColor: 'bg-yellow-50 dark:bg-yellow-900/20',
  },
  {
    id: 'hybrid',
    name: 'Hybrid',
    description: 'A combination of Indica and Sativa genetics, offering balanced or targeted effects.',
    effects: ['Balanced Effects', 'Customizable Experience', 'Versatility'],
    color: 'text-green-700 dark:text-green-300',
    bgColor: 'bg-green-100 dark:bg-green-900/30',
    darkBgColor: 'bg-green-50 dark:bg-green-900/20',
  },
]

const DRUG_INTERACTION_WARNINGS = [
  {
    category: 'Blood Thinners',
    examples: 'Warfarin (Coumadin), aspirin, clopidogrel',
    risk: 'High',
    description: 'Cannabis may increase the anticoagulant effects, raising bleeding risk. Monitor closely with healthcare provider.',
  },
  {
    category: 'Sedatives & Sleep Aids',
    examples: 'Benzodiazepines, zolpidem, antihistamines',
    risk: 'Moderate',
    description: 'Combining with cannabis may cause increased sedation, cognitive impairment, and respiratory depression.',
  },
  {
    category: 'Antidepressants & Antipsychotics',
    examples: 'SSRIs, SNRIs, lithium, antipsychotics',
    risk: 'Moderate',
    description: 'Interactions can alter medication effectiveness and may trigger mood episodes. Consult your psychiatrist.',
  },
  {
    category: 'Heart Medications',
    examples: 'Beta-blockers, calcium channel blockers, statins',
    risk: 'Moderate',
    description: 'Cannabis can affect heart rate and blood pressure. Discuss with your cardiologist before use.',
  },
  {
    category: 'Immunosuppressants',
    examples: 'Cyclosporine, tacrolimus',
    risk: 'High',
    description: 'Cannabis may significantly alter blood levels of these medications, risking organ rejection or toxicity.',
  },
  {
    category: 'Seizure Medications',
    examples: 'Phenytoin, clobazam, valproate',
    risk: 'Variable',
    description: 'CBD (cannabidiol) is used medicinally for seizures but interactions with other anti-epileptics are complex.',
  },
]

// ============================================================================
// AGE VERIFICATION GATE
// ============================================================================

interface AgeVerificationGateProps {
  onVerify: () => void
  isSubmitting: boolean
  onSubmit: (birthDate: string) => Promise<void>
}

function AgeVerificationGate({ onVerify, isSubmitting, onSubmit }: AgeVerificationGateProps): React.ReactElement {
  const [birthDate, setBirthDate] = useState('')
  const [error, setError] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [agreedPrivacy, setAgreedPrivacy] = useState(false)

  const handleVerify = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setError('')

    if (!birthDate) {
      setError('Please enter your date of birth')
      return
    }

    if (!agreed || !agreedPrivacy) {
      setError('Please agree to all terms to continue')
      return
    }

    const birth = new Date(birthDate)
    const today = new Date()
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }

    if (age < 21) {
      setError('This content is available to users 21 and older')
      return
    }

    try {
      await onSubmit(birthDate)
      onVerify()
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : 'Verification failed. Please try again.')
    }
  }

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg p-8">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            Age Verification Required
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-2 text-sm">
            Cannabis strain information is restricted to adults 21 years of age or older in compliance with local regulations.
          </p>
        </div>

        {/* Legal notice */}
        <div className="mb-6 p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-600 rounded-lg">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-earth-800 dark:text-brand-accent-light/80">
              This is an educational resource only. The library does not sell, distribute, or facilitate the acquisition of cannabis products.
            </p>
          </div>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          {/* Birth date */}
          <div>
            <label htmlFor="birthdate" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              Date of Birth
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/50 dark:text-brand-cream/70" aria-hidden="true" />
              <input
                type="date"
                id="birthdate"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                disabled={isSubmitting}
                className="w-full pl-10 pr-4 py-3 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent disabled:opacity-50"
              />
            </div>
          </div>

          {/* Terms checkboxes */}
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="agree-terms"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                disabled={isSubmitting}
                className="mt-1 rounded border-brand-border dark:border-earth-700 text-brand-accent focus:ring-brand-accent"
              />
              <label htmlFor="agree-terms" className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                I confirm I am 21 years of age or older and understand this is an educational resource only.
              </label>
            </div>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="agree-privacy"
                checked={agreedPrivacy}
                onChange={(e) => setAgreedPrivacy(e.target.checked)}
                disabled={isSubmitting}
                className="mt-1 rounded border-brand-border dark:border-earth-700 text-brand-accent focus:ring-brand-accent"
              />
              <label htmlFor="agree-privacy" className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                I agree to the library's{' '}
                <a href="/terms" className="text-brand-accent hover:underline" target="_blank" rel="noopener noreferrer">
                  terms of use
                </a>{' '}
                and{' '}
                <a href="/privacy" className="text-brand-accent hover:underline" target="_blank" rel="noopener noreferrer">
                  privacy policy
                </a>
                .
              </label>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 dark:focus:ring-offset-earth-800 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
                Verifying...
              </>
            ) : (
              <>
                <Shield className="w-5 h-5" aria-hidden="true" />
                Verify Age & Continue
              </>
            )}
          </button>
        </form>

        {/* Privacy notice */}
        <div className="mt-6 pt-6 border-t border-brand-border dark:border-earth-700">
          <div className="flex items-start gap-3 text-sm text-brand-dark/70 dark:text-brand-cream/70">
            <Lock className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              Your age verification is stored securely and protected under our privacy policy.
              This is a one-time verification per account session.
            </p>
          </div>
        </div>

        {/* Youth-appropriate content note */}
        <div className="mt-4">
          <p className="text-xs text-center text-brand-dark/50 dark:text-brand-cream/70">
            Some educational content (legal info, safety, prevention) is available without age verification.
          </p>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// STRAIN CARD
// ============================================================================

function StrainCard({ strain }: { strain: CannabisStrainSummary }): React.ReactElement {
  const strainTypeColors: Record<string, string> = {
    indica: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
    sativa: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300',
    hybrid: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
  }

  return (
    <article className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="font-semibold text-brand-dark dark:text-brand-cream">{strain.name}</h3>
        <span className={clsx('px-2 py-1 text-xs font-medium rounded-full capitalize flex-shrink-0', strainTypeColors[strain.strain_type] ?? strainTypeColors.hybrid)}>
          {strain.strain_type}
        </span>
      </div>

      {strain.short_description && (
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3 line-clamp-2">
          {strain.short_description}
        </p>
      )}

      {/* THC/CBD */}
      <div className="flex items-center gap-4 text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-3">
        {strain.thc_max != null && (
          <span className="font-medium">THC: {strain.thc_min ?? 0}–{strain.thc_max}%</span>
        )}
        {strain.cbd_max != null && strain.cbd_max > 0 && (
          <span className="font-medium">CBD: {strain.cbd_min ?? 0}–{strain.cbd_max}%</span>
        )}
      </div>

      {/* Rating */}
      {strain.avg_rating != null && (
        <div className="flex items-center gap-1 mb-3">
          <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" aria-hidden="true" />
          <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">{strain.avg_rating.toFixed(1)}</span>
          <span className="text-sm text-brand-dark/60 dark:text-brand-cream/70">({strain.review_count} reviews)</span>
        </div>
      )}

      {/* Effects */}
      {strain.effects.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {strain.effects.slice(0, 3).map((effect) => (
            <span key={effect} className="px-2 py-0.5 bg-brand-cream dark:bg-brand-surface text-xs rounded-full text-brand-dark/70 dark:text-brand-cream/70 capitalize">
              {effect.replace(/_/g, ' ')}
            </span>
          ))}
          {strain.effects.length > 3 && (
            <span className="px-2 py-0.5 text-xs text-brand-dark/60 dark:text-brand-cream/70">
              +{strain.effects.length - 3} more
            </span>
          )}
        </div>
      )}
    </article>
  )
}

// ============================================================================
// STRAIN TYPE CARD (expandable)
// ============================================================================

function StrainTypeCard({ type, expanded, onToggle }: {
  type: StrainTypeInfo
  expanded: boolean
  onToggle: () => void
}): React.ReactElement {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow border border-brand-border dark:border-earth-700">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-start gap-4 text-left"
        aria-expanded={expanded}
        aria-controls={`strain-type-${type.id}`}
      >
        <div className={clsx('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0', type.bgColor)}>
          <Leaf className={clsx('w-6 h-6', type.color)} aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream">{type.name}</h3>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">{type.description}</p>
        </div>
        <div className="flex-shrink-0 text-brand-dark/50 dark:text-brand-cream/70">
          {expanded ? <ChevronUp className="w-5 h-5" aria-hidden="true" /> : <ChevronDown className="w-5 h-5" aria-hidden="true" />}
        </div>
      </button>
      {expanded && (
        <div id={`strain-type-${type.id}`} className="px-5 pb-5">
          <div className="border-t border-brand-border dark:border-earth-700 pt-4">
            <p className="text-xs font-semibold text-brand-dark/60 dark:text-brand-cream/70 uppercase tracking-wide mb-3">
              Common Effects
            </p>
            <div className="flex flex-wrap gap-2">
              {type.effects.map((effect) => (
                <span key={effect} className={clsx('px-3 py-1 text-sm rounded-full', type.bgColor, type.color)}>
                  {effect}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// TERPENE CARD
// ============================================================================

function TerpeneCard({ terpene }: { terpene: TerpeneInfo }): React.ReactElement {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center flex-shrink-0">
          <FlaskConical className="w-5 h-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
        </div>
        <div>
          <h3 className="font-semibold text-brand-dark dark:text-brand-cream capitalize">{terpene.name}</h3>
          <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 italic">{terpene.aroma}</p>
        </div>
      </div>
      {terpene.effects.length > 0 && (
        <div className="mb-2">
          <p className="text-xs font-medium text-brand-dark/60 dark:text-brand-cream/70 uppercase tracking-wide mb-1">Effects</p>
          <div className="flex flex-wrap gap-1">
            {terpene.effects.slice(0, 4).map((effect) => (
              <span key={effect} className="px-2 py-0.5 bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-300 text-xs rounded-full">
                {effect}
              </span>
            ))}
          </div>
        </div>
      )}
      {terpene.also_found_in.length > 0 && (
        <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
          Also found in: {terpene.also_found_in.slice(0, 3).join(', ')}
        </p>
      )}
    </div>
  )
}

// ============================================================================
// EDUCATION RESOURCE CARD
// ============================================================================

function EducationCard({ resource }: { resource: EducationResource }): React.ReactElement {
  const topicLabels: Record<string, string> = {
    endocannabinoid_system: 'Endocannabinoid System',
    cannabinoids: 'Cannabinoids',
    terpenes: 'Terpenes',
    consumption_methods: 'Consumption Methods',
    dosing: 'Dosing',
    safety: 'Safety',
    legal_status: 'Legal Status',
    medical_research: 'Medical Research',
    history: 'History',
    cultivation_basics: 'Cultivation',
  }

  const typeIcon = resource.resource_type === 'video' ? '▶' : resource.resource_type === 'quiz' ? '?' : '📄'

  return (
    <article className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl bg-earth-100 dark:bg-earth-800/30 flex items-center justify-center flex-shrink-0 text-lg">
          {typeIcon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-sm leading-tight">{resource.title}</h3>
          <div className="flex items-center gap-2 mt-1">
            <span className="px-2 py-0.5 bg-earth-50 dark:bg-earth-800/20 text-brand-accent dark:text-brand-accent-light text-xs rounded-full capitalize">
              {topicLabels[resource.topic] ?? resource.topic.replace(/_/g, ' ')}
            </span>
            {resource.is_youth_appropriate && (
              <span className="px-2 py-0.5 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 text-xs rounded-full">
                All Ages
              </span>
            )}
          </div>
        </div>
      </div>
      {resource.summary && (
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 line-clamp-2 mb-3">{resource.summary}</p>
      )}
      <div className="flex items-center justify-between text-xs text-brand-dark/50 dark:text-brand-cream/70">
        {resource.reading_time_minutes != null && (
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" aria-hidden="true" />
            {resource.reading_time_minutes} min read
          </span>
        )}
        <span className="capitalize">{resource.resource_type}</span>
      </div>
    </article>
  )
}

// ============================================================================
// EVENT CARD
// ============================================================================

function EventCard({ event }: { event: CannabisEvent }): React.ReactElement {
  const startDate = new Date(event.start_time)

  return (
    <article className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex flex-col items-center justify-center flex-shrink-0">
          <span className="text-xs font-bold text-purple-700 dark:text-purple-300 uppercase">
            {startDate.toLocaleDateString('en-US', { month: 'short' })}
          </span>
          <span className="text-lg font-bold text-purple-700 dark:text-purple-300 leading-none">
            {startDate.getDate()}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-sm">{event.title}</h3>
          <div className="flex items-center gap-3 mt-1 text-xs text-brand-dark/60 dark:text-brand-cream/70">
            <span>{startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            {event.is_virtual ? (
              <span className="px-2 py-0.5 bg-earth-50 dark:bg-earth-800/20 text-brand-accent dark:text-brand-accent-light rounded-full">Virtual</span>
            ) : event.location ? (
              <span className="truncate">{event.location}</span>
            ) : null}
          </div>
          {event.spots_remaining != null && event.spots_remaining <= 10 && (
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
              Only {event.spots_remaining} spots remaining
            </p>
          )}
        </div>
      </div>
      {event.description && (
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-3 line-clamp-2">{event.description}</p>
      )}
    </article>
  )
}

// ============================================================================
// DISCUSSION THREAD CARD
// ============================================================================

function DiscussionCard({ thread }: { thread: DiscussionThread }): React.ReactElement {
  const categoryLabels: Record<string, string> = {
    general: 'General',
    medical: 'Medical',
    cultivation: 'Cultivation',
    effects: 'Effects',
    consumption_methods: 'Consumption',
    legality: 'Legality',
    research: 'Research',
    events: 'Events',
    recommendations: 'Recommendations',
  }

  return (
    <article className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 bg-brand-cream dark:bg-brand-surface text-xs rounded-full text-brand-dark/70 dark:text-brand-cream/70 capitalize">
              {categoryLabels[thread.category] ?? thread.category}
            </span>
            {thread.is_pinned && (
              <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 text-xs rounded-full">Pinned</span>
            )}
          </div>
          <h3 className="font-medium text-brand-dark dark:text-brand-cream text-sm truncate">{thread.title}</h3>
          <div className="flex items-center gap-3 mt-1 text-xs text-brand-dark/50 dark:text-brand-cream/70">
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3 h-3" aria-hidden="true" />
              {thread.reply_count} replies
            </span>
            <span>{new Date(thread.last_activity_at).toLocaleDateString()}</span>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-brand-dark/30 dark:text-brand-cream/30 flex-shrink-0 mt-1" aria-hidden="true" />
      </div>
    </article>
  )
}

// ============================================================================
// DRUG INTERACTIONS TAB
// ============================================================================

function DrugInteractionsTab(): React.ReactElement {
  const { t } = useTranslation()
  return (
    <div className="space-y-6">
      {/* Disclaimer */}
      <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold text-red-800 dark:text-red-200 text-sm">Medical Disclaimer</p>
            <p className="text-sm text-red-700 dark:text-red-300 mt-1">
              This information is for educational purposes only and is NOT medical advice. Always consult your
              pharmacist, doctor, or healthcare provider before using cannabis with any prescription or
              over-the-counter medications.
            </p>
          </div>
        </div>
      </div>

      {/* About cannabis interactions */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700">
        <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
          <FlaskConical className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
          How Cannabis Affects Drug Metabolism
        </h2>
        <div className="prose prose-sm text-brand-dark/70 dark:text-brand-cream/80 space-y-3 text-sm">
          <p>
            Cannabis compounds, particularly CBD and THC, can affect how your body metabolizes other medications.
            The liver enzyme system (CYP450) processes many drugs, and cannabinoids can inhibit or accelerate
            these enzymes, potentially raising or lowering drug levels in your bloodstream.
          </p>
          <p>
            CBD is particularly active in this regard and may affect medications that come with a "grapefruit warning"
            since grapefruit and CBD affect some of the same enzymes.
          </p>
        </div>
      </div>

      {/* Interaction categories */}
      <div>
        <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream mb-4">
          Known Interaction Categories
        </h2>
        <div className="grid gap-4">
          {DRUG_INTERACTION_WARNINGS.map((interaction) => {
            const riskColors: Record<string, string> = {
              High: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
              Moderate: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
              Variable: 'bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light',
            }
            return (
              <div key={interaction.category} className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">{interaction.category}</h3>
                  <span className={clsx('px-2 py-1 text-xs font-medium rounded-full flex-shrink-0', riskColors[interaction.risk] ?? riskColors.Variable)}>
                    {interaction.risk} Risk
                  </span>
                </div>
                <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mb-2 italic">{interaction.examples}</p>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{interaction.description}</p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Resources */}
      <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-5 border border-green-200 dark:border-green-700">
        <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
          <ExternalLink className="w-4 h-4 text-green-600 dark:text-green-400" aria-hidden="true" />
          Trusted Resources for Drug Interaction Checks
        </h3>
        <ul className="space-y-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
          <li>
            <a
              href="https://www.drugs.com/drug_interactions.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-green-700 dark:text-green-300 hover:underline flex items-center gap-1"
            >
              Drugs.com Interaction Checker <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </li>
          <li>
            <a
              href="https://medlineplus.gov"
              target="_blank"
              rel="noopener noreferrer"
              className="text-green-700 dark:text-green-300 hover:underline flex items-center gap-1"
            >
              MedlinePlus (National Library of Medicine) <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </li>
          <li>{t('cannabis.consultYourPharmacistTheyHave')}</li>
          <li>{t('cannabis.askYourPrimaryCarePhysician')}</li>
        </ul>
      </div>
    </div>
  )
}

// ============================================================================
// MAIN CANNABIS CONTENT
// ============================================================================

function CannabisContent(): React.ReactElement {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [activeTab, setActiveTab] = useState<TabType>('strains')
  const [expandedTypes, setExpandedTypes] = useState<Set<string>>(new Set())

  // Strains state
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '')
  const [selectedType, setSelectedType] = useState<ApiStrainType | ''>((searchParams.get('type') as ApiStrainType) ?? '')
  const [thcMax, setThcMax] = useState<string>(searchParams.get('thc_max') ?? '')
  const [popularStrains, setPopularStrains] = useState<CannabisStrainSummary[]>([])
  const [searchResults, setSearchResults] = useState<CannabisStrainSummary[]>([])
  const [searchTotal, setSearchTotal] = useState(0)
  const [isSearching, setIsSearching] = useState(false)
  const [isLoadingPopular, setIsLoadingPopular] = useState(true)
  const [hasSearched, setHasSearched] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  // Terpene state
  const [terpenes, setTerpenes] = useState<TerpeneInfo[]>([])
  const [terpenesLoading, setTerpenesLoading] = useState(false)
  const [terpenesError, setTerpenesError] = useState<string | null>(null)

  // Education state
  const [resources, setResources] = useState<EducationResource[]>([])
  const [educationLoading, setEducationLoading] = useState(false)

  // Events state
  const [events, setEvents] = useState<CannabisEvent[]>([])
  const [eventsLoading, setEventsLoading] = useState(false)

  // Discussions state
  const [threads, setThreads] = useState<DiscussionThread[]>([])
  const [threadsLoading, setThreadsLoading] = useState(false)

  // FAQ state
  const [faqItems, setFaqItems] = useState<StaffQAResponse[]>([])
  const [faqLoading, setFaqLoading] = useState(false)
  const [expandedFaq, setExpandedFaq] = useState<Set<number>>(new Set())

  // Load popular strains on mount
  useEffect(() => {
    const load = async () => {
      try {
        const strains = await getPopularStrains(6)
        setPopularStrains(strains)
      } catch {
        // silent - popular strains are nice to have
      } finally {
        setIsLoadingPopular(false)
      }
    }
    load()
  }, [])

  // Load data when tab changes
  useEffect(() => {
    if (activeTab === 'terpenes' && terpenes.length === 0 && !terpenesLoading) {
      setTerpenesLoading(true)
      getTerpeneEducation()
        .then((data) => {
          setTerpenes((data as any).terpenes ?? [])
          setTerpenesError(null)
        })
        .catch(() => {
          setTerpenesError('Failed to load terpene information.')
        })
        .finally(() => setTerpenesLoading(false))
    }

    if (activeTab === 'education' && resources.length === 0 && !educationLoading) {
      setEducationLoading(true)
      getEducationResources(undefined, undefined, 1, 20)
        .then((data) => setResources(data.items))
        .catch((err) => Sentry.captureException(err instanceof Error ? err : new Error(String(err))))
        .finally(() => setEducationLoading(false))
    }

    if (activeTab === 'events' && events.length === 0 && !eventsLoading) {
      setEventsLoading(true)
      getCannabisEvents(undefined, 1, 10)
        .then((data) => setEvents(data))
        .catch((err) => Sentry.captureException(err instanceof Error ? err : new Error(String(err))))
        .finally(() => setEventsLoading(false))
    }

    if (activeTab === 'discussions' && threads.length === 0 && !threadsLoading) {
      setThreadsLoading(true)
      getDiscussionThreads(undefined, 1, 10)
        .then((data) => setThreads(data.items))
        .catch((err) => Sentry.captureException(err instanceof Error ? err : new Error(String(err))))
        .finally(() => setThreadsLoading(false))
    }

    if (activeTab === 'faq' && faqItems.length === 0 && !faqLoading) {
      setFaqLoading(true)
      getFAQ(1, 10)
        .then((data) => setFaqItems(data))
        .catch((err) => Sentry.captureException(err instanceof Error ? err : new Error(String(err))))
        .finally(() => setFaqLoading(false))
    }
  }, [activeTab, terpenes.length, resources.length, events.length, threads.length, faqItems.length, terpenesLoading, educationLoading, eventsLoading, threadsLoading, faqLoading])

  const handleSearch = useCallback(async (e?: React.FormEvent): Promise<void> => {
    e?.preventDefault()
    setIsSearching(true)
    setHasSearched(true)
    setSearchError(null)

    const params = new URLSearchParams()
    if (searchQuery) params.set('q', searchQuery)
    if (selectedType) params.set('type', selectedType)
    if (thcMax) params.set('thc_max', thcMax)
    setSearchParams(params)

    const searchParamsObj: StrainSearchParams = {
      ...(searchQuery ? { query: searchQuery } : {}),
      ...(selectedType ? { strain_type: selectedType } : {}),
      ...(thcMax ? { thc_max: parseFloat(thcMax) } : {}),
      per_page: 12,
      sort_by: 'name',
      sort_order: 'asc',
    }

    try {
      const response = await searchStrains(searchParamsObj)
      setSearchResults(response.items)
      setSearchTotal(response.total)
    } catch {
      setSearchResults([])
      setSearchError('Search failed. Please try again.')
    } finally {
      setIsSearching(false)
    }
  }, [searchQuery, selectedType, thcMax, setSearchParams])

  const toggleType = (id: string) => {
    setExpandedTypes((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleFaq = (id: number) => {
    setExpandedFaq((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const tabs: { id: TabType; label: string; icon: React.ElementType }[] = [
    { id: 'strains', label: 'Strain Catalog', icon: Leaf },
    { id: 'terpenes', label: 'Terpenes', icon: FlaskConical },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'interactions', label: 'Drug Interactions', icon: AlertCircle },
    { id: 'events', label: 'Events', icon: Calendar },
    { id: 'discussions', label: 'Discussions', icon: MessageSquare },
    { id: 'faq', label: 'FAQ', icon: HelpCircle },
  ]

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      {/* Hero Section */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl flex-shrink-0">
              <Leaf className="w-8 h-8 text-green-600 dark:text-green-400" aria-hidden="true" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 flex-wrap mb-2">
                <h1 className="text-3xl md:text-4xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                  Cannabis Information Resource
                </h1>
                <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-sm font-semibold rounded-full">
                  21+
                </span>
              </div>
              <p className="text-lg text-brand-dark/70 dark:text-brand-cream/80">
                Educational cannabis information, strain profiles, research resources, terpene guides, and community discussions.
              </p>
            </div>
          </div>

          {/* Legal disclaimer */}
          <div className="mt-5 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-amber-800 dark:text-amber-200">
                <strong>Educational Resource Only:</strong> This library provides information for educational purposes in a legal jurisdiction.
                We do not sell, distribute, or facilitate the acquisition of cannabis. Nothing here constitutes medical advice.
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
            {[
              { label: 'Strain Profiles', value: '500+', icon: Leaf },
              { label: 'Educational Articles', value: '100+', icon: BookOpen },
              { label: 'Community Members', value: '1,000+', icon: Users },
              { label: 'Age Verified (21+)', value: 'Required', icon: Shield },
            ].map((stat) => (
              <div key={stat.label} className="bg-brand-cream dark:bg-brand-surface/30 rounded-xl p-4 text-center">
                <stat.icon className="w-6 h-6 mx-auto text-green-600 dark:text-green-400 mb-2" aria-hidden="true" />
                <p className="text-xl font-bold text-brand-dark dark:text-brand-cream">{stat.value}</p>
                <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70 mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-1 overflow-x-auto py-1" aria-label="Cannabis resource tabs">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors',
                  activeTab === tab.id
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                    : 'text-brand-dark/60 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream hover:bg-brand-cream dark:hover:bg-brand-surface/30'
                )}
                aria-current={activeTab === tab.id ? 'page' : undefined}
              >
                <tab.icon className="w-4 h-4" aria-hidden="true" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* STRAINS TAB */}
        {activeTab === 'strains' && (
          <div className="space-y-8">
            {/* Search */}
            <section>
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
                <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
                  Search Strains
                </h2>
                <form onSubmit={handleSearch} className="space-y-4">
                  <div className="flex gap-3">
                    <div className="flex-1 relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/50 dark:text-brand-cream/70" aria-hidden="true" />
                      <input
                        type="text"
                        placeholder={t('cannabis.searchByNameEffectsFlavors')}
                        aria-label="Search cannabis strains"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSearching}
                      className="px-5 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {isSearching ? <Loader className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" /> : <Search className="w-5 h-5" aria-hidden="true" />}
                      Search
                    </button>
                  </div>

                  {/* Filters */}
                  <div className="flex flex-wrap items-center gap-3">
                    <Filter className="w-4 h-4 text-brand-dark/50 dark:text-brand-cream/70" aria-hidden="true" />
                    <select
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value as ApiStrainType | '')}
                      aria-label={t('cannabis.filterByStrainType')}
                      className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm focus:ring-2 focus:ring-green-500"
                    >
                      <option value="">All Types</option>
                      <option value="indica">Indica</option>
                      <option value="sativa">Sativa</option>
                      <option value="hybrid">Hybrid</option>
                    </select>
                    <select
                      value={thcMax}
                      onChange={(e) => setThcMax(e.target.value)}
                      aria-label={t('cannabis.filterByMaxThc')}
                      className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm focus:ring-2 focus:ring-green-500"
                    >
                      <option value="">Any THC Level</option>
                      <option value="10">Low THC (&lt;10%)</option>
                      <option value="20">Medium THC (&lt;20%)</option>
                      <option value="30">High THC (&lt;30%)</option>
                    </select>
                    {(searchQuery || selectedType || thcMax) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('')
                          setSelectedType('')
                          setThcMax('')
                          setHasSearched(false)
                          setSearchResults([])
                          setSearchParams(new URLSearchParams())
                        }}
                        className="text-sm text-brand-dark/60 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream underline"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </section>

            {/* Search Results */}
            {hasSearched && (
              <section aria-live="polite">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                    Search Results
                  </h2>
                  {searchTotal > 0 && (
                    <span className="text-sm text-brand-dark/60 dark:text-brand-cream/70">{searchTotal} results</span>
                  )}
                </div>
                {searchError && (
                  <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" aria-hidden="true" />
                    <p className="text-sm text-red-800 dark:text-red-200">{searchError}</p>
                  </div>
                )}
                {isSearching ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader className="w-8 h-8 motion-safe:animate-spin text-green-600 dark:text-green-400" aria-hidden="true" />
                  </div>
                ) : searchResults.length > 0 ? (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {searchResults.map((strain) => <StrainCard key={strain.id} strain={strain} />)}
                  </div>
                ) : (
                  <div className="text-center py-12 text-brand-dark/60 dark:text-brand-cream/70">
                    <Leaf className="w-12 h-12 mx-auto mb-4 opacity-40" aria-hidden="true" />
                    <p className="font-medium">No strains found.</p>
                    <p className="text-sm mt-1">{t('cannabis.tryAdjustingYourSearchTerms')}</p>
                  </div>
                )}
              </section>
            )}

            {/* Popular Strains */}
            {!hasSearched && (
              <section>
                <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">Popular Strains</h2>
                {isLoadingPopular ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader className="w-8 h-8 motion-safe:animate-spin text-green-600 dark:text-green-400" aria-hidden="true" />
                  </div>
                ) : popularStrains.length > 0 ? (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {popularStrains.map((strain) => <StrainCard key={strain.id} strain={strain} />)}
                  </div>
                ) : (
                  <p className="text-center py-8 text-brand-dark/60 dark:text-brand-cream/70">{t('cannabis.noPopularStrainsAvailableYet')}</p>
                )}
              </section>
            )}

            {/* Understanding Strain Types */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
                <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">Understanding Strain Types</h2>
              </div>
              <div className="grid gap-4">
                {STRAIN_TYPES.map((type) => (
                  <StrainTypeCard
                    key={type.id}
                    type={type}
                    expanded={expandedTypes.has(type.id)}
                    onToggle={() => toggleType(type.id)}
                  />
                ))}
              </div>
            </section>

            {/* Responsible Use */}
            <section>
              <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-6 border border-green-200 dark:border-green-700">
                <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
                  Responsible Use Guidelines
                </h2>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 text-sm uppercase tracking-wide">Recommended Practices</h3>
                    <ul className="space-y-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                      {[
                        'Start with low doses and go slow — effects can be delayed',
                        'Consult healthcare providers for medical or therapeutic use',
                        'Store safely away from children, pets, and medications',
                        'Know your local laws regarding possession and use',
                        'Purchase only from licensed dispensaries',
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3 text-sm uppercase tracking-wide">Avoid These Risks</h3>
                    <ul className="space-y-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                      {[
                        'Never drive or operate machinery while impaired',
                        'Avoid mixing with alcohol or other substances',
                        'Do not use if pregnant or breastfeeding',
                        'Keep away from individuals under 21 years old',
                        'Avoid use if you have a personal or family history of psychosis',
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TERPENES TAB */}
        {activeTab === 'terpenes' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">Terpene Guide</h2>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Terpenes are aromatic compounds found in cannabis and many other plants. They contribute to flavor and aroma,
                and may influence the effects of cannabis through what is sometimes called the "entourage effect."
              </p>
            </div>

            {terpenesError && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" aria-hidden="true" />
                <p className="text-sm text-red-800 dark:text-red-200">{terpenesError}</p>
              </div>
            )}

            {terpenesLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader className="w-8 h-8 motion-safe:animate-spin text-green-600 dark:text-green-400" aria-hidden="true" />
              </div>
            ) : terpenes.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {terpenes.map((terpene) => (
                  <TerpeneCard key={terpene.name} terpene={terpene} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
                <FlaskConical className="w-12 h-12 mx-auto mb-4 text-green-600 dark:text-green-400 opacity-40" aria-hidden="true" />
                <p className="text-brand-dark/60 dark:text-brand-cream/70">{t('cannabis.terpeneInformationIsBeingPrepared')}</p>
              </div>
            )}

            {/* Educational note */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">The Entourage Effect</h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                Research suggests that cannabis compounds may work together synergistically — a phenomenon called the
                "entourage effect." Terpenes may modulate how THC and CBD interact with the endocannabinoid system,
                potentially affecting the overall experience. This is an active area of scientific investigation.
              </p>
            </div>
          </div>
        )}

        {/* EDUCATION TAB */}
        {activeTab === 'education' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">Educational Resources</h2>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Curated educational content about cannabis science, safety, legal status, and responsible use.
              </p>
            </div>

            {educationLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader className="w-8 h-8 motion-safe:animate-spin text-green-600 dark:text-green-400" aria-hidden="true" />
              </div>
            ) : resources.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {resources.map((resource) => <EducationCard key={resource.id} resource={resource} />)}
              </div>
            ) : (
              <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
                <GraduationCap className="w-12 h-12 mx-auto mb-4 text-green-600 dark:text-green-400 opacity-40" aria-hidden="true" />
                <p className="text-brand-dark/60 dark:text-brand-cream/70">{t('cannabis.educationalResourcesAreBeingPrepared')}</p>
              </div>
            )}

            {/* Research disclaimer */}
            <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  Cannabis research is evolving rapidly. Information presented here reflects current scientific understanding
                  but may not represent the full body of evidence. Always consult healthcare professionals for medical decisions.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* DRUG INTERACTIONS TAB */}
        {activeTab === 'interactions' && <DrugInteractionsTab />}

        {/* EVENTS TAB */}
        {activeTab === 'events' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">Cannabis Education Events</h2>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Upcoming workshops, seminars, and community events focused on cannabis education.
              </p>
            </div>

            {eventsLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader className="w-8 h-8 motion-safe:animate-spin text-green-600 dark:text-green-400" aria-hidden="true" />
              </div>
            ) : events.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-4">
                {events.map((event) => <EventCard key={event.id} event={event} />)}
              </div>
            ) : (
              <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
                <Calendar className="w-12 h-12 mx-auto mb-4 text-green-600 dark:text-green-400 opacity-40" aria-hidden="true" />
                <p className="text-brand-dark/60 dark:text-brand-cream/70">{t('cannabis.noUpcomingEventsAtThis')}</p>
                <p className="text-sm text-brand-dark/50 dark:text-brand-cream/70 mt-1">{t('cannabis.checkBackSoonForNew')}</p>
              </div>
            )}
          </div>
        )}

        {/* DISCUSSIONS TAB */}
        {activeTab === 'discussions' && (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">Community Discussions</h2>
                <p className="text-brand-dark/70 dark:text-brand-cream/80">
                  Join conversations with other verified patrons about strains, effects, and educational topics.
                  All discussions are moderated.
                </p>
              </div>
            </div>

            {/* Moderation notice */}
            <div className="p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-600 rounded-xl">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                <p className="text-sm text-earth-800 dark:text-brand-accent-light/80">
                  All discussions are reviewed by library staff before publication to ensure respectful, educational content.
                </p>
              </div>
            </div>

            {threadsLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader className="w-8 h-8 motion-safe:animate-spin text-green-600 dark:text-green-400" aria-hidden="true" />
              </div>
            ) : threads.length > 0 ? (
              <div className="space-y-3">
                {threads.map((thread) => <DiscussionCard key={thread.id} thread={thread} />)}
              </div>
            ) : (
              <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 text-green-600 dark:text-green-400 opacity-40" aria-hidden="true" />
                <p className="text-brand-dark/60 dark:text-brand-cream/70">No discussions yet.</p>
                <p className="text-sm text-brand-dark/50 dark:text-brand-cream/70 mt-1">{t('cannabis.beTheFirstToStart')}</p>
              </div>
            )}
          </div>
        )}

        {/* FAQ TAB */}
        {activeTab === 'faq' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">Frequently Asked Questions</h2>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Questions answered by our knowledgeable library staff.
              </p>
            </div>

            {faqLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader className="w-8 h-8 motion-safe:animate-spin text-green-600 dark:text-green-400" aria-hidden="true" />
              </div>
            ) : faqItems.length > 0 ? (
              <div className="space-y-3">
                {faqItems.map((item) => (
                  <div key={item.id} className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
                    <button
                      onClick={() => toggleFaq(item.id)}
                      className="w-full p-5 flex items-start gap-3 text-left"
                      aria-expanded={expandedFaq.has(item.id)}
                    >
                      <HelpCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="flex-1 font-semibold text-brand-dark dark:text-brand-cream">{item.question}</span>
                      {expandedFaq.has(item.id) ? (
                        <ChevronUp className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/70 flex-shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/70 flex-shrink-0" aria-hidden="true" />
                      )}
                    </button>
                    {expandedFaq.has(item.id) && item.answer && (
                      <div className="px-5 pb-5 text-sm text-brand-dark/70 dark:text-brand-cream/80 border-t border-brand-border dark:border-earth-700 pt-4">
                        {item.answer}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              /* Static FAQs fallback */
              <div className="grid md:grid-cols-2 gap-4">
                {[
                  {
                    q: 'What is the Cannabis Information Resource?',
                    a: 'Our cannabis information resource provides educational materials about cannabis strains, terpenes, effects, and responsible use. We do not sell, distribute, or facilitate acquisition of cannabis products.',
                  },
                  {
                    q: 'Why does the library offer this resource?',
                    a: 'Libraries play an important role in providing accurate, unbiased information. As cannabis legalization expands, patrons need reliable educational materials for personal knowledge, medical research, and academic study.',
                  },
                  {
                    q: 'Why is age verification required?',
                    a: 'Access to cannabis information is restricted to patrons 21 and older in compliance with local regulations and our commitment to responsible information access.',
                  },
                  {
                    q: 'Is my privacy protected?',
                    a: 'Yes. Your browsing of cannabis information is protected under the same strict privacy policies governing all library materials. We do not share patron information with third parties.',
                  },
                  {
                    q: 'Can I contribute reviews or join discussions?',
                    a: 'Yes, age-verified patrons (21+) can submit strain reviews and participate in community discussions. All contributions are moderated to ensure accuracy and appropriate content.',
                  },
                  {
                    q: 'Is this medical advice?',
                    a: 'No. All information is for educational purposes only. Always consult a licensed healthcare provider, pharmacist, or physician for medical decisions related to cannabis use.',
                  },
                ].map((faq) => (
                  <div key={faq.q} className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700">
                    <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">{faq.q}</h3>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{faq.a}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Ask a question CTA */}
            <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-5 border border-green-200 dark:border-green-700 text-center">
              <HelpCircle className="w-8 h-8 text-green-600 dark:text-green-400 mx-auto mb-3" aria-hidden="true" />
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Have a Question?</h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4">
                Our knowledgeable library staff can provide general educational information about cannabis.
                Submit a question and we'll respond — answers may be shared as FAQ with your permission.
              </p>
              <a
                href="/ask-librarian"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl transition-colors text-sm"
              >
                Ask a Librarian
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-12 pt-8 border-t border-brand-border dark:border-earth-700 text-center">
          <p className="text-sm text-brand-dark/50 dark:text-brand-cream/70 italic">
            "The mission of the library is to provide educational resources that empower our community."
            <br />
            — {libraryConfig.city}
          </p>
        </footer>
      </div>
    </div>
  )
}

// ============================================================================
// MAIN EXPORT
// ============================================================================

export default function CannabisPage(): React.ReactElement {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()
  const [isVerified, setIsVerified] = useState<boolean | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCheckingStatus, setIsCheckingStatus] = useState(true)

  // Check verification status on mount
  useEffect(() => {
    const checkStatus = async () => {
      // Check localStorage for guest verification
      const localVerified = localStorage.getItem('cannabis_age_verified')
      if (localVerified === 'true') {
        setIsVerified(true)
        setIsCheckingStatus(false)
        return
      }

      // For authenticated users, check API
      if (isAuthenticated) {
        try {
          const status = await getAgeVerificationStatus()
          setIsVerified(status.is_verified)
        } catch {
          setIsVerified(false)
        }
      } else {
        setIsVerified(false)
      }
      setIsCheckingStatus(false)
    }

    checkStatus()
  }, [isAuthenticated])

  const handleSubmitVerification = async (_birthDate: string): Promise<void> => {
    setIsSubmitting(true)
    try {
      if (isAuthenticated) {
        await submitAgeVerification({
          confirm_age_21_plus: true,
          accept_terms: true,
          accept_privacy_policy: true,
        })
      }
      localStorage.setItem('cannabis_age_verified', 'true')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Loading state
  if (isCheckingStatus) {
    return (
      <div className="min-h-screen bg-brand-cream dark:bg-brand-dark flex items-center justify-center">
        <Loader className="w-8 h-8 motion-safe:animate-spin text-green-600 dark:text-green-400" aria-hidden="true" />
      </div>
    )
  }

  // Age gate
  if (!isVerified) {
    return (
      <AgeVerificationGate
        onVerify={() => setIsVerified(true)}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmitVerification}
      />
    )
  }

  return <CannabisContent />
}
