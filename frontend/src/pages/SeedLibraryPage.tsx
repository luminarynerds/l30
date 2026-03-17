import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback, useMemo } from 'react'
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
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { clsx } from '@/utils/helpers'
import {
  getAgeVerificationStatus,
  submitAgeVerification,
  searchStrains,
  getPopularStrains,
  type CannabisStrainSummary,
  type StrainType as ApiStrainType,
  type StrainSearchParams,
} from '../api/cannabis-api'
import { useTranslation } from '@/i18n'
import { libraryConfig } from '@/config/library'

interface FAQ {
  question: string
  answer: string
}

interface StrainTypeInfo {
  id: string
  name: string
  description: string
  effects: string[]
}

// strainTypeInfos moved inside SeedLibraryContent component

const faqs: FAQ[] = [
  {
    question: 'What is the Seed Library Cannabis Collection?',
    answer: 'Our cannabis information collection provides educational resources about cannabis strains, their properties, effects, and responsible use. We do not sell, distribute, or facilitate the acquisition of cannabis products. This is an educational resource only.',
  },
  {
    question: 'Why does the library offer this?',
    answer: 'As cannabis legalization expands, libraries play an important role in providing accurate, unbiased information. Many patrons seek reliable educational materials about cannabis for personal knowledge, medical research, or academic study.',
  },
  {
    question: 'Why is age verification required?',
    answer: 'Access to cannabis-related information is restricted to patrons 21 and older in compliance with local regulations and our commitment to responsible information access. Age verification is a one-time process that grants ongoing access.',
  },
  {
    question: 'What kind of information is available?',
    answer: 'Our collection includes strain profiles (genetics, effects, terpene profiles), educational articles about the endocannabinoid system, responsible use guidelines, medical research summaries, and community discussion forums for patrons.',
  },
  {
    question: 'Is my privacy protected?',
    answer: 'Absolutely. Your browsing of cannabis information is protected under the same strict privacy policies that govern all library materials. We do not share patron reading habits with any third parties.',
  },
  {
    question: 'Can I contribute reviews or information?',
    answer: 'Yes, verified patrons (21+) can contribute strain reviews, participate in community discussions, and share educational content. All contributions are moderated to ensure accuracy and appropriate content.',
  },
]

const quickStats = [
  { label: 'Strain Profiles', value: '500+', icon: Leaf },
  { label: 'Educational Articles', value: '100+', icon: BookOpen },
  { label: 'Community Members', value: '1,000+', icon: Users },
  { label: 'Age Verified (21+)', value: 'Required', icon: Shield },
]

interface AgeVerificationGateProps {
  onVerify: () => void
  isSubmitting: boolean
  onSubmit: (birthDate: string) => Promise<void>
}

function AgeVerificationGate({ onVerify, isSubmitting, onSubmit }: AgeVerificationGateProps): React.ReactElement {
  const { t } = useTranslation()
  const [birthDate, setBirthDate] = useState('')
  const [error, setError] = useState('')
  const [agreed, setAgreed] = useState(false)

  const handleVerify = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setError('')

    if (!birthDate) {
      setError('Please enter your date of birth')
      return
    }

    if (!agreed) {
      setError('Please agree to the terms to continue')
      return
    }

    // Client-side age check first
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
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
            Age Verification Required
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-2">
            This content is available to users 21 and older.
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label htmlFor="birthdate" className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              Date of Birth
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" aria-hidden="true" />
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

          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="agree"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              disabled={isSubmitting}
              className="mt-1 rounded border-brand-border dark:border-earth-700 text-brand-accent focus:ring-brand-accent"
            />
            <label htmlFor="agree" className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              I confirm I am 21 years of age or older and understand this is an educational resource. I agree to the library's terms of use and privacy policy.
            </label>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-accent dark:focus:ring-offset-earth-800 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
                Verifying...
              </>
            ) : (
              'Verify Age & Continue'
            )}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-brand-border dark:border-earth-700">
          <div className="flex items-start gap-3 text-sm text-brand-dark/70 dark:text-brand-cream/70">
            <Lock className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              Your age verification is stored securely and protected under our privacy policy.
              This is a one-time verification for your account.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function StrainTypeCard({ strain, expanded, onToggle }: {
  strain: StrainTypeInfo
  expanded: boolean
  onToggle: () => void
}): React.ReactElement {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-start gap-4 text-left"
        aria-expanded={expanded}
        aria-controls={`strain-details-${strain.id}`}
      >
        <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0">
          <Leaf className="w-6 h-6 text-green-600 dark:text-green-400" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream">
            {strain.name}
          </h3>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">
            {strain.description}
          </p>
        </div>
        <div className="flex-shrink-0 text-brand-dark/70 dark:text-brand-cream/80">
          {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
        </div>
      </button>

      {expanded && (
        <div id={`strain-details-${strain.id}`} className="px-5 pb-5 pt-0">
          <div className="border-t border-brand-border dark:border-earth-700 pt-5">
            <p className="text-xs font-semibold text-brand-dark dark:text-brand-cream/90 uppercase tracking-wide mb-3">
              Common Effects
            </p>
            <div className="flex flex-wrap gap-2">
              {strain.effects.map((effect, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-sm rounded-full"
                >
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

function StrainCard({ strain }: { strain: CannabisStrainSummary }): React.ReactElement {
  const strainTypeColors: Record<string, string> = {
    indica: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
    sativa: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300',
    hybrid: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
  }

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="font-semibold text-brand-dark dark:text-brand-cream">{strain.name}</h3>
        <span className={clsx('px-2 py-1 text-xs font-medium rounded-full capitalize', strainTypeColors[strain.strain_type] || strainTypeColors.hybrid)}>
          {strain.strain_type}
        </span>
      </div>

      {strain.short_description && (
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3 line-clamp-2">
          {strain.short_description}
        </p>
      )}

      <div className="flex items-center gap-4 text-sm text-brand-dark/70 dark:text-brand-cream/70">
        {strain.thc_max && (
          <span>THC: {strain.thc_min ?? 0}-{strain.thc_max}%</span>
        )}
        {strain.cbd_max && strain.cbd_max > 0 && (
          <span>CBD: {strain.cbd_min ?? 0}-{strain.cbd_max}%</span>
        )}
      </div>

      {strain.avg_rating && (
        <div className="flex items-center gap-1 mt-3">
          <Star className="w-4 h-4 text-yellow-500 dark:text-yellow-400 fill-yellow-500 dark:fill-yellow-400" aria-hidden="true" />
          <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">{strain.avg_rating.toFixed(1)}</span>
          <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">({strain.review_count} reviews)</span>
        </div>
      )}

      {strain.effects.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-3">
          {strain.effects.slice(0, 3).map((effect) => (
            <span key={effect} className="px-2 py-0.5 bg-brand-cream dark:bg-brand-surface text-xs rounded-full text-brand-dark/70 dark:text-brand-cream/80 capitalize">
              {effect.replace('_', ' ')}
            </span>
          ))}
          {strain.effects.length > 3 && (
            <span className="px-2 py-0.5 text-xs text-brand-dark/70 dark:text-brand-cream/70">
              +{strain.effects.length - 3} more
            </span>
          )}
        </div>
      )}
    </div>
  )
}

function SeedLibraryContent(): React.ReactElement {
  const { t } = useTranslation()

  const strainTypeInfos: StrainTypeInfo[] = useMemo(() => [
    {
      id: 'indica',
      name: 'Indica',
      description: t('seedLibrary.knownForRelaxingCalmingEffects'),
      effects: ['Relaxation', 'Sleep Aid', 'Pain Relief', 'Appetite Stimulation'],
    },
    {
      id: 'sativa',
      name: 'Sativa',
      description: t('seedLibrary.knownForUpliftingEnergizingEffects'),
      effects: ['Energy', 'Creativity', 'Focus', 'Mood Enhancement'],
    },
    {
      id: 'hybrid',
      name: 'Hybrid',
      description: t('seedLibrary.aCombinationOfIndicaAnd'),
      effects: ['Balanced Effects', 'Customizable Experience', 'Variety of Options'],
    },
  ], [t])

  const [searchParams, setSearchParams] = useSearchParams()
  const [expandedStrains, setExpandedStrains] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '')
  const [selectedType, setSelectedType] = useState<ApiStrainType | ''>((searchParams.get('type') as ApiStrainType) || '')
  const [popularStrains, setPopularStrains] = useState<CannabisStrainSummary[]>([])
  const [searchResults, setSearchResults] = useState<CannabisStrainSummary[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isLoadingPopular, setIsLoadingPopular] = useState(true)
  const [hasSearched, setHasSearched] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [popularError, setPopularError] = useState<string | null>(null)

  // Load popular strains on mount
  useEffect(() => {
    const loadPopular = async () => {
      try {
        const strains = await getPopularStrains(6)
        setPopularStrains(strains)
        setPopularError(null)
      } catch (_err) {
        Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
        setPopularError('Failed to load popular strains. Please try again.')
      } finally {
        setIsLoadingPopular(false)
      }
    }
    loadPopular()
  }, [])

  const handleSearch = useCallback(
    async (e?: React.FormEvent, queryOverride?: string, typeOverride?: string): Promise<void> => {
      e?.preventDefault()
      const query = queryOverride ?? searchQuery
      const type = typeOverride ?? selectedType

      setIsSearching(true)
      setHasSearched(true)
      setSearchError(null)

      // Update URL params
      const params = new URLSearchParams()
      if (query) params.set('q', query)
      if (type) params.set('type', type)
      setSearchParams(params)

      try {
        const searchParams: StrainSearchParams = {
          ...(query && { query }),
          ...(type && { strain_type: type as ApiStrainType }),
          per_page: 12,
        }
        const response = await searchStrains(searchParams)
        setSearchResults(response.items)
        setSearchError(null)
      } catch (_err) {
        Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
        setSearchResults([])
        setSearchError('Search failed. Please try again.')
      } finally {
        setIsSearching(false)
      }
    },
    [searchQuery, selectedType, setSearchParams]
  )

  const toggleStrain = (id: string): void => {
    setExpandedStrains(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  // Handle initial search from URL params
  useEffect(() => {
    const query = searchParams.get('q')
    const type = searchParams.get('type') as ApiStrainType | null
    if (query || type) {
      handleSearch(undefined, query || '', type || '')
    }
  }, [handleSearch, searchParams])

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      {/* Hero Section */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
              <Leaf className="w-8 h-8 text-green-600 dark:text-green-400" aria-hidden="true" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <h1 className="text-3xl md:text-4xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                  Seed Library Cannabis Collection
                </h1>
                <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-medium rounded-full">
                  21+
                </span>
              </div>
              <p className="text-lg text-brand-dark/70 dark:text-brand-cream/80">
                Educational cannabis strain information, research resources, and community discussions.
              </p>
            </div>
          </div>

          {/* Legal Disclaimer */}
          <div className="mt-6 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm text-amber-800 dark:text-amber-200">
                <strong>Educational Resource Only:</strong> This library provides information for educational purposes only in a legal jurisdiction.
                We do not sell, distribute, or facilitate the acquisition of cannabis products.
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            {quickStats.map((stat) => {
              const Icon = stat.icon
              return (
                <div
                  key={stat.label}
                  className="bg-brand-cream dark:bg-brand-surface/30 rounded-xl p-4 text-center"
                >
                  <Icon className="w-6 h-6 mx-auto text-green-600 dark:text-green-400 mb-2" aria-hidden="true" />
                  <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{stat.value}</p>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{stat.label}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* Search Section */}
        <section>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
              Search Strains
            </h2>
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" aria-hidden="true" />
                  <input
                    type="text"
                    placeholder={t('seedLibrary.searchByStrainNameEffects')}
                    aria-label="Search cannabis strains"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 dark:focus:ring-offset-earth-800 disabled:opacity-50 flex items-center gap-2"
                >
                  {isSearching ? (
                    <Loader className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="w-5 h-5" aria-hidden="true" />
                  )}
                  Search
                </button>
              </div>
              <div className="flex items-center gap-3">
                <Filter className="w-4 h-4 text-brand-dark/70 dark:text-brand-cream/70" aria-hidden="true" />
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value as ApiStrainType | '')}
                  className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  aria-label={t('seedLibrary.filterByStrainType')}
                >
                  <option value="">All Types</option>
                  <option value="indica">Indica</option>
                  <option value="sativa">Sativa</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
            </form>
          </div>
        </section>

        {/* Search Results */}
        {hasSearched && (
          <section>
            <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
              Search Results
            </h2>
            {searchError && (
              <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" aria-hidden="true" />
                  <p className="text-sm text-red-800 dark:text-red-200">{searchError}</p>
                </div>
              </div>
            )}
            {isSearching ? (
              <div className="flex items-center justify-center py-12">
                <Loader className="w-8 h-8 motion-safe:animate-spin text-green-600 dark:text-green-400" aria-hidden="true" />
              </div>
            ) : searchResults.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {searchResults.map((strain) => (
                  <StrainCard key={strain.id} strain={strain} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-brand-dark/70 dark:text-brand-cream/70">
                <Leaf className="w-12 h-12 mx-auto mb-4 opacity-50" aria-hidden="true" />
                <p>{t('seedLibrary.noStrainsFoundMatchingYour')}</p>
                <p className="text-sm mt-2">{t('seedLibrary.tryAdjustingYourSearchTerms')}</p>
              </div>
            )}
          </section>
        )}

        {/* Popular Strains */}
        {!hasSearched && (
          <section>
            <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
              Popular Strains
            </h2>
            {popularError && (
              <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0" aria-hidden="true" />
                  <p className="text-sm text-red-800 dark:text-red-200">{popularError}</p>
                </div>
              </div>
            )}
            {isLoadingPopular ? (
              <div className="flex items-center justify-center py-12">
                <Loader className="w-8 h-8 motion-safe:animate-spin text-green-600 dark:text-green-400" aria-hidden="true" />
              </div>
            ) : popularStrains.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {popularStrains.map((strain) => (
                  <StrainCard key={strain.id} strain={strain} />
                ))}
              </div>
            ) : (
              <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">
                No popular strains available yet.
              </p>
            )}
          </section>
        )}

        {/* Strain Types */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Leaf className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
            <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
              Understanding Strain Types
            </h2>
          </div>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
            Learn about the three main categories of cannabis strains and their typical effects.
          </p>
          <div className="grid gap-4">
            {strainTypeInfos.map((strain) => (
              <StrainTypeCard
                key={strain.id}
                strain={strain}
                expanded={expandedStrains.has(strain.id)}
                onToggle={() => toggleStrain(strain.id)}
              />
            ))}
          </div>
        </section>

        {/* Educational Resources */}
        <section>
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
            Educational Resources
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-5 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
              <GraduationCap className="w-8 h-8 text-green-600 dark:text-green-400 mb-3" aria-hidden="true" />
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
                Cannabis 101
              </h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
                Beginner-friendly guides to understanding cannabis, the endocannabinoid system, and responsible use.
              </p>
              <button className="text-sm font-medium text-green-600 dark:text-green-400 hover:underline">
                Browse Articles
              </button>
            </div>

            <div className="p-5 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
              <BookOpen className="w-8 h-8 text-green-600 dark:text-green-400 mb-3" aria-hidden="true" />
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
                Terpene Guide
              </h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
                Learn about terpenes - the aromatic compounds that influence cannabis effects and flavors.
              </p>
              <button className="text-sm font-medium text-green-600 dark:text-green-400 hover:underline">
                Explore Terpenes
              </button>
            </div>

            <div className="p-5 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
              <Users className="w-8 h-8 text-green-600 dark:text-green-400 mb-3" aria-hidden="true" />
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
                Community Discussions
              </h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
                Join conversations with other patrons about strains, experiences, and educational topics.
              </p>
              <button className="text-sm font-medium text-green-600 dark:text-green-400 hover:underline">
                Join Discussion
              </button>
            </div>
          </div>
        </section>

        {/* Responsible Use */}
        <section>
          <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-6 border border-green-200 dark:border-green-700">
            <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
              Responsible Use Guidelines
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3">Do</h3>
                <ul className="space-y-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('seedLibrary.startWithLowDosesAnd')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('seedLibrary.consultHealthcareProvidersForMedical')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('seedLibrary.storeSafelyAwayFromChildren')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('seedLibrary.knowYourLocalLawsAnd')}</span>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3">Don't</h3>
                <ul className="space-y-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('seedLibrary.driveOrOperateMachineryWhile')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('seedLibrary.mixWithAlcoholOrOther')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('seedLibrary.useIfPregnantOrBreastfeeding')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('seedLibrary.shareWithMinorsUnderAny')}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section>
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
            Frequently Asked Questions
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700"
              >
                <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
                  {faq.question}
                </h3>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer CTA */}
        <section className="text-center py-8">
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 italic">
            "Knowledge is the seed of liberation."
            <br />
            - {libraryConfig.city}
          </p>
        </section>
      </div>
    </div>
  )
}

export default function SeedLibraryPage(): React.ReactElement {
  const { isAuthenticated } = useAuth()
  const [isVerified, setIsVerified] = useState<boolean | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCheckingStatus, setIsCheckingStatus] = useState(true)

  // Check verification status on mount
  useEffect(() => {
    const checkStatus = async () => {
      // First check localStorage for guests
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
          // If API fails, fall back to localStorage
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
        // Submit to API for authenticated users
        await submitAgeVerification({
          confirm_age_21_plus: true,
          accept_terms: true,
          accept_privacy_policy: true,
        })
      }
      // Also store in localStorage as fallback
      localStorage.setItem('cannabis_age_verified', 'true')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleVerify = (): void => {
    setIsVerified(true)
  }

  // Show loading while checking status
  if (isCheckingStatus) {
    return (
      <div className="min-h-screen bg-brand-cream dark:bg-brand-dark flex items-center justify-center">
        <Loader className="w-8 h-8 motion-safe:animate-spin text-green-600 dark:text-green-400" aria-hidden="true" />
      </div>
    )
  }

  // Show age verification gate if not verified
  if (!isVerified) {
    return (
      <AgeVerificationGate
        onVerify={handleVerify}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmitVerification}
      />
    )
  }

  return <SeedLibraryContent />
}
