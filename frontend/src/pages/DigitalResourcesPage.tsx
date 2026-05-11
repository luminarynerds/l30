/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Monitor, Newspaper, Languages,
  ScrollText, Music, AlertCircle, ChevronDown, ChevronUp,
  Sparkles, Clock, Zap, ExternalLink, Shield, Search,
  ClipboardCheck,
  ArrowRight, Library, BookOpen, Headphones, Play, X, Info, Star,
  Smartphone, Download,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import ExitStrategySection from '@/components/ExitStrategySection'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useBranding } from '@/contexts/BrandingContext'
import { useAuth } from '@/contexts/AuthContext'
import DigitalActivityPanel from '@/components/DigitalActivityPanel'

// Enhanced Resource interface with new fields for better user guidance
interface Resource {
  name: string
  description: string
  icon: React.ElementType
  badge?: string
  badgeColor?: string
  details?: string
  link?: string // Internal link to dedicated page
  // New accessibility and UX fields
  timeEstimate?: string // e.g., "5 minutes"
  difficulty?: 'easy' | 'medium' | 'advanced'
  accountRequirements?: string // e.g., "Library card number only"
  deviceSupport?: string // e.g., "Desktop + Mobile"
  features?: string[] // Key features list
  offlineAccess?: boolean // Can access offline
  downloadLimits?: string // e.g., "5 per week"
  noSignupRequired?: boolean // True when no account/library card needed
  tryItUrl?: string // URL for inline preview (no-signup resources only)
  inLibraryOnly?: boolean // Resource only available on library computers
  // Transparency fields
  privacyPolicyUrl?: string // Link to vendor's privacy policy
  // Getting started + data removal info
  usageGuide?: {
    service: string
    getStarted: string[] // Steps to start using
    dataRemoval: string // How to remove your data when done
    alternativePromo?: {
      title: string
      description: string
      link: string
    }
  }
}

// startHereResources and otherResources moved inside DigitalResourcesPage component

interface ServiceStatusEntry {
  name: string
  status: 'operational' | 'degraded' | 'down'
  last_checked: string
}

// useCaseGuide and faqs moved inside DigitalResourcesPage component for i18n

// localStorage-backed favorites for digital resources
function useFavorites(): {
  favorites: Set<string>
  toggle: (name: string) => void
} {
  const { user } = useAuth()
  const storageKey = user?.id ? `l30-digital-favs-${user.id}` : 'l30-digital-favs'

  const [favorites, setFavorites] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(storageKey)
      return stored ? new Set(JSON.parse(stored)) : new Set()
    } catch {
      return new Set()
    }
  })

  const toggle = useCallback((name: string) => {
    setFavorites(prev => {
      const next = new Set(prev)
      if (next.has(name)) {
        next.delete(name)
      } else {
        next.add(name)
      }
      try {
        localStorage.setItem(storageKey, JSON.stringify([...next]))
      } catch { /* quota exceeded */ }
      return next
    })
  }, [storageKey])

  return { favorites, toggle }
}

// Sort resources so favorites float to the top (stable order otherwise)
function sortByFavorites(resources: Resource[], favorites: Set<string>): Resource[] {
  if (favorites.size === 0) return resources
  return [...resources].sort((a, b) => {
    const aFav = favorites.has(a.name) ? 0 : 1
    const bFav = favorites.has(b.name) ? 0 : 1
    return aFav - bFav
  })
}

function formatTimeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime()
  const mins = Math.round(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins === 1) return '1 minute ago'
  if (mins < 60) return `${mins} minutes ago`
  const hrs = Math.round(mins / 60)
  if (hrs === 1) return '1 hour ago'
  return `${hrs} hours ago`
}

// Helper to sanitize IDs by removing spaces and special characters
function sanitizeId(text: string): string {
  return text.replace(/[^a-zA-Z0-9\s-]/g, '').replace(/\s+/g, '-').toLowerCase()
}

// ResourceCard component - Enhanced with metadata, features, and exit strategy
function ResourceCard({ resource, expanded, onToggle, isFavorite, onToggleFavorite, serviceStatus }: {
  resource: Resource
  expanded: boolean
  onToggle: () => void
  isFavorite?: boolean
  onToggleFavorite?: () => void
  serviceStatus?: ServiceStatusEntry
}): React.ReactElement {
  const { t } = useTranslation()
  const resourceId = sanitizeId(resource.name)
  const [showPreview, setShowPreview] = useState(false)
  const [iframeLoaded, setIframeLoaded] = useState(false)

  const handleTryIt = useCallback(() => {
    setShowPreview(true)
    setIframeLoaded(false)
  }, [])

  const handleClosePreview = useCallback(() => {
    setShowPreview(false)
    setIframeLoaded(false)
  }, [])

  return (
    <div id={`resource-card-${resourceId}`} className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-start gap-4 text-left"
        aria-expanded={expanded}
        aria-controls={`resource-details-${resourceId}`}
      >
        <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
          <resource.icon className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              {resource.name}
            </h3>
            {serviceStatus && (
              <span
                title={`${serviceStatus.status === 'operational' ? 'Service operational' : serviceStatus.status === 'degraded' ? 'Service degraded' : 'Service down'} \u2014 Last checked ${formatTimeAgo(serviceStatus.last_checked)}`}
                className={clsx(
                  'inline-block w-2.5 h-2.5 rounded-full flex-shrink-0',
                  serviceStatus.status === 'operational' && 'bg-lsc-green',
                  serviceStatus.status === 'degraded' && 'bg-yellow-500',
                  serviceStatus.status === 'down' && 'bg-red-600',
                )}
                aria-label={`${resource.name} service ${serviceStatus.status}`}
              />
            )}
            {resource.badge && (
              <span className={clsx('text-xs font-medium', resource.badgeColor)}>
                {resource.badge}
              </span>
            )}
          </div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            {resource.description}
          </p>

          {/* Quick metadata in collapsed view */}
          {(resource.timeEstimate || resource.difficulty || resource.offlineAccess === true || resource.noSignupRequired) && (
            <div className="flex flex-wrap items-center gap-2 mt-3">
              {resource.timeEstimate && (
                <div className="flex items-center gap-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                  <Clock className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  <span>{t('digitalResources.readyIn', { time: resource.timeEstimate })}</span>
                </div>
              )}
              {resource.difficulty && (
                <span
                  aria-label={`${t('digitalResources.difficulty.label')}: ${t(`digitalResources.difficulty.${resource.difficulty}`)}`}
                  className={clsx(
                    'rounded-full px-2.5 py-1 text-xs font-medium',
                    resource.difficulty === 'easy' && 'bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-200',
                    resource.difficulty === 'medium' && 'bg-lsc-orange/15 text-lsc-orange dark:text-lsc-orange-light',
                    resource.difficulty === 'advanced' && 'bg-lsc-cream dark:bg-lsc-brown/40 text-lsc-dark dark:text-lsc-cream',
                  )}
                >
                  {t(`digitalResources.difficulty.${resource.difficulty}`)}
                </span>
              )}
              {resource.offlineAccess === true && (
                <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium bg-lsc-cream dark:bg-lsc-brown/40 text-lsc-dark/80 dark:text-lsc-cream/80">
                  {t('digitalResources.chipOffline')}
                </span>
              )}
              {resource.noSignupRequired && (
                <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium bg-lsc-cream dark:bg-lsc-brown/40 text-lsc-dark/80 dark:text-lsc-cream/80">
                  {t('digitalResources.chipNoSignup')}
                </span>
              )}
            </div>
          )}

          {/* Compact decision-making metadata */}
          {(resource.deviceSupport || resource.downloadLimits || (!resource.noSignupRequired && resource.accountRequirements)) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
              {resource.deviceSupport && (
                <span className="inline-flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                  {resource.deviceSupport}
                </span>
              )}
              {resource.downloadLimits && (
                <span className="inline-flex items-center gap-1">
                  <Download className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                  {resource.downloadLimits}
                </span>
              )}
              {!resource.noSignupRequired && resource.accountRequirements && (
                <span className="inline-flex items-center gap-1">
                  <ClipboardCheck className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                  {resource.accountRequirements}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          {onToggleFavorite && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => { e.stopPropagation(); onToggleFavorite() }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onToggleFavorite() } }}
              className={clsx(
                'p-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange',
                isFavorite
                  ? 'text-lsc-orange dark:text-lsc-orange-light'
                  : 'text-lsc-dark/30 dark:text-lsc-cream/30 hover:text-lsc-orange/70 dark:hover:text-lsc-orange-light/70'
              )}
              aria-label={isFavorite ? `Remove ${resource.name} from favorites` : `Add ${resource.name} to favorites`}
              aria-pressed={isFavorite}
            >
              <Star className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
            </span>
          )}
          <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
          </span>
        </div>
      </button>

      {/* Expanded content with all details */}
      <div id={`resource-details-${resourceId}`} className="px-5 pb-5 pt-0" hidden={!expanded}>
        {expanded && (
          <div className="border-t border-lsc-border dark:border-earth-700 pt-5 space-y-5">

            {/* Main description */}
            {resource.details && (
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{resource.details}</p>
              </div>
            )}

            {/* Link to dedicated page if available */}
            {resource.link && (
              <Link
                to={resource.link}
                className="inline-flex items-center gap-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline"
              >
                {t('digitalResources.explore', { name: resource.name })}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}

            {/* Try It Now preview for no-signup resources */}
            {resource.noSignupRequired && resource.tryItUrl && (
              <div className="space-y-3">
                {resource.inLibraryOnly && (
                  <div className="flex items-start gap-2 p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <Info className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {t('digitalResources.inLibraryOnlyNote')}
                    </p>
                  </div>
                )}
                {!showPreview ? (
                  <button
                    type="button"
                    onClick={handleTryIt}
                    className={clsx(
                      'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                      'bg-lsc-orange text-lsc-white hover:bg-lsc-orange/90',
                      'focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-earth-800',
                    )}
                  >
                    <Play className="w-4 h-4" aria-hidden="true" />
                    {t('digitalResources.tryItNow')}
                  </button>
                ) : (
                  <div className="rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2 bg-lsc-cream dark:bg-earth-900 border-b border-lsc-border dark:border-earth-700">
                      <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                        {resource.name}
                      </span>
                      <button
                        type="button"
                        onClick={handleClosePreview}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-white dark:hover:bg-earth-700 rounded-lg transition-colors"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        {t('digitalResources.closePreview')}
                      </button>
                    </div>
                    <div className="relative" style={{ height: '28rem' }}>
                      {!iframeLoaded && (
                        <div className="absolute inset-0 flex items-center justify-center bg-lsc-white dark:bg-earth-800">
                          <div className="text-center space-y-2">
                            <div className="w-6 h-6 border-2 border-lsc-orange border-t-transparent rounded-full motion-safe:animate-spin mx-auto" />
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              {t('digitalResources.loadingPreview')}
                            </p>
                          </div>
                        </div>
                      )}
                      <iframe
                        src={resource.tryItUrl}
                        title={resource.name}
                        className="w-full h-full border-0"
                        sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                        onLoad={() => setIframeLoaded(true)}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick facts grid */}
            {(resource.accountRequirements || resource.deviceSupport || resource.downloadLimits) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {resource.accountRequirements && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      {t('digitalResources.accountSetup')}
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{resource.accountRequirements}</p>
                  </div>
                )}
                {resource.deviceSupport && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      {t('digitalResources.worksOn')}
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{resource.deviceSupport}</p>
                  </div>
                )}
                {resource.downloadLimits && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      {t('digitalResources.limits')}
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{resource.downloadLimits}</p>
                  </div>
                )}
                {resource.offlineAccess !== undefined && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      {t('digitalResources.offlineAccess')}
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                      {resource.offlineAccess ? t('digitalResources.availableAfterDownload') : t('digitalResources.streamingOnly')}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Features list */}
            {resource.features && resource.features.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-2">
                  {t('digitalResources.keyFeatures')}
                </p>
                <ul className="space-y-1">
                  {resource.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      <Zap className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Privacy & Transparency section */}
            {resource.privacyPolicyUrl && (() => {
              const isExternal = resource.privacyPolicyUrl.startsWith('http')
              return (
              <div className="p-4 bg-earth-50 dark:bg-earth-800/50 rounded-lg border border-lsc-border dark:border-earth-700">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="flex-1 space-y-2">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide">
                      {t('digitalResources.privacyAndData')}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {t('digitalResources.thirdPartyPrivacy')}{' '}
                      <a
                        href={resource.privacyPolicyUrl}
                        {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        className="inline-flex items-center gap-1 text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium"
                      >
                        {t('digitalResources.readTheirPrivacyPolicy')}
                        {isExternal && <ExternalLink className="w-3 h-3" aria-hidden="true" />}
                      </a>
                    </p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                      {t('digitalResources.dontLikeWhatYouSee')}{' '}
                      <a
                        href="/contact?subject=Vendor%20Privacy%20Concern"
                        className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium"
                      >
                        {t('digitalResources.tellUs')}
                      </a>
                      {t('digitalResources.tellUsVendorPrivacy')}
                    </p>
                  </div>
                </div>
              </div>
              )
            })()}

            {/* Exit strategy section - transparency and empowerment */}
            {resource.usageGuide && (
              <ExitStrategySection
                service={resource.usageGuide.service}
                cancelSteps={resource.usageGuide.getStarted}
                timeline={resource.usageGuide.dataRemoval}
                {...(resource.usageGuide.alternativePromo ? { alternativePromo: resource.usageGuide.alternativePromo } : {})}
                defaultExpanded={false}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}


export default function DigitalResourcesPage(): React.ReactElement {
  const branding = useBranding()
  const [serviceStatuses, setServiceStatuses] = useState<Map<string, ServiceStatusEntry>>(new Map())

  useEffect(() => {
    let cancelled = false
    fetch('/api/v1/digital-resources/status')
      .then(r => { if (!r.ok) throw new Error('status fetch failed'); return r.json() })
      .then((data: { services: ServiceStatusEntry[] }) => {
        if (cancelled) return
        const map = new Map<string, ServiceStatusEntry>()
        for (const svc of data.services) map.set(svc.name, svc)
        setServiceStatuses(map)
      })
      .catch(() => {
        // Silently ignore - indicators just won't show
      })
    return () => { cancelled = true }
  }, [])

  usePageTitle('Digital Resources', `Access free digital resources including ebooks, databases, and online learning tools at ${branding.library_short_name}.`)
  const { t } = useTranslation()
  const { favorites, toggle: toggleFavorite } = useFavorites()
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set(['MetisLibrary']))
  const [faqSearch, setFaqSearch] = useState('')
  const useCaseGuide = useMemo(() => [
    { need: t('digitalResources.useCaseGuide.sharedEbookLending'), service: 'MetisLibrary', note: t('digitalResources.useCaseGuide.multiLibraryIndieCatalog') },
    { need: t('digitalResources.useCaseGuide.musicToKeep'), service: 'Freegal Music', note: t('digitalResources.useCaseGuide.fiveDownloadsWeekYoursForever') },
    { need: t('digitalResources.useCaseGuide.newspapersMagazines'), service: 'PressReader', note: t('digitalResources.useCaseGuide.sevenThousandPlusPublications') },
    { need: t('digitalResources.useCaseGuide.learnALanguage'), service: 'Mango Languages', note: t('digitalResources.useCaseGuide.seventyPlusLanguages') },
    { need: t('digitalResources.useCaseGuide.productReviews'), service: 'Consumer Reports', note: t('digitalResources.useCaseGuide.unbiasedTesting') },
  ], [t])

  const faqGroupOrder = [
    t('digitalResources.faqGroupGettingStarted'),
    t('digitalResources.faqGroupPrivacyData'),
    t('digitalResources.faqGroupAboutServices'),
  ]

  const faqs = useMemo(() => [
    {
      question: t('digitalResources.faq.q1'),
      answer: t('digitalResources.faq.a1'),
      group: t('digitalResources.faqGroupGettingStarted'),
    },
    {
      question: t('digitalResources.faq.q3'),
      answer: t('digitalResources.faq.a3'),
      group: t('digitalResources.faqGroupGettingStarted'),
    },
    {
      question: t('digitalResources.faq.q10'),
      answer: t('digitalResources.faq.a10'),
      group: t('digitalResources.faqGroupGettingStarted'),
    },
    {
      question: t('digitalResources.faq.q8'),
      answer: t('digitalResources.faq.a8'),
      group: t('digitalResources.faqGroupGettingStarted'),
    },
    {
      question: t('digitalResources.faq.q5'),
      answer: t('digitalResources.faq.a5'),
      linkText: t('digitalResources.faq.a5LinkText'),
      linkHref: '/about/ai-policy',
      group: t('digitalResources.faqGroupPrivacyData'),
    },
    {
      question: t('digitalResources.faq.q6'),
      answer: t('digitalResources.faq.a6'),
      group: t('digitalResources.faqGroupPrivacyData'),
    },
    {
      question: t('digitalResources.faq.q2'),
      answer: t('digitalResources.faq.a2'),
      group: t('digitalResources.faqGroupAboutServices'),
    },
    {
      question: t('digitalResources.faq.q4'),
      answer: t('digitalResources.faq.a4'),
      group: t('digitalResources.faqGroupAboutServices'),
    },
    {
      question: t('digitalResources.faq.q7'),
      answer: t('digitalResources.faq.a7'),
      group: t('digitalResources.faqGroupAboutServices'),
    },
    {
      question: t('digitalResources.faq.q9'),
      answer: t('digitalResources.faq.a9'),
      linkText: t('digitalResources.faq.a9LinkText'),
      linkHref: '/about/digital-transition',
      group: t('digitalResources.faqGroupAboutServices'),
    },
  ], [t])

  const filteredFaqs = useMemo(() => {
    if (!faqSearch.trim()) return faqs
    const query = faqSearch.toLowerCase()
    return faqs.filter(faq =>
      faq.question.toLowerCase().includes(query) ||
      faq.answer.toLowerCase().includes(query)
    )
  }, [faqs, faqSearch])

  const startHereResources: Resource[] = useMemo(() => [
    {
      name: 'MetisLibrary',
      description: t('digitalResources.metisLibrary.description'),
      icon: Library,
      link: '/indie/discover',
      details: t('digitalResources.metisLibrary.details'),
      timeEstimate: t('digitalResources.metisLibrary.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.metisLibrary.accountRequirements'),
      deviceSupport: t('digitalResources.metisLibrary.deviceSupport'),
      features: [
        t('digitalResources.metisLibrary.feature1'),
        t('digitalResources.metisLibrary.feature2'),
        t('digitalResources.metisLibrary.feature3'),
        t('digitalResources.metisLibrary.feature4'),
        t('digitalResources.metisLibrary.feature5'),
        t('digitalResources.metisLibrary.feature6'),
      ],
      offlineAccess: true,
      downloadLimits: t('digitalResources.metisLibrary.downloadLimits'),
      privacyPolicyUrl: '/privacy',
      usageGuide: {
        service: 'MetisLibrary',
        getStarted: [
          t('digitalResources.metisLibrary.guideStep1'),
          t('digitalResources.metisLibrary.guideStep2'),
          t('digitalResources.metisLibrary.guideStep3'),
        ],
        dataRemoval: t('digitalResources.metisLibrary.dataRemoval'),
      },
    },
    {
      name: 'Palace Project',
      description: t('digitalResources.palaceProject.description'),
      icon: Headphones,
      badge: 'App',
      badgeColor: 'text-green-600 dark:text-green-400',
      details: t('digitalResources.palaceProject.details'),
      timeEstimate: t('digitalResources.palaceProject.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.palaceProject.accountRequirements'),
      deviceSupport: t('digitalResources.palaceProject.deviceSupport'),
      features: [
        t('digitalResources.palaceProject.feature1'),
        t('digitalResources.palaceProject.feature2'),
        t('digitalResources.palaceProject.feature3'),
        t('digitalResources.palaceProject.feature4'),
        t('digitalResources.palaceProject.feature5'),
      ],
      offlineAccess: true,
      downloadLimits: t('digitalResources.palaceProject.downloadLimits'),
      usageGuide: {
        service: 'Palace Project',
        getStarted: [
          t('digitalResources.palaceProject.guideStep1'),
          t('digitalResources.palaceProject.guideStep2'),
          t('digitalResources.palaceProject.guideStep3'),
        ],
        dataRemoval: t('digitalResources.palaceProject.dataRemoval'),
      },
    },
    {
      name: 'Project Gutenberg',
      description: t('digitalResources.projectGutenberg.description'),
      icon: BookOpen,
      details: t('digitalResources.projectGutenberg.details'),
      timeEstimate: t('digitalResources.projectGutenberg.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.projectGutenberg.accountRequirements'),
      deviceSupport: t('digitalResources.projectGutenberg.deviceSupport'),
      features: [
        t('digitalResources.projectGutenberg.feature1'),
        t('digitalResources.projectGutenberg.feature2'),
        t('digitalResources.projectGutenberg.feature3'),
        t('digitalResources.projectGutenberg.feature4'),
      ],
      offlineAccess: true,
      noSignupRequired: true,
      tryItUrl: 'https://www.gutenberg.org',
      downloadLimits: t('digitalResources.projectGutenberg.downloadLimits'),
      usageGuide: {
        service: 'Project Gutenberg',
        getStarted: [
          t('digitalResources.projectGutenberg.guideStep1'),
          t('digitalResources.projectGutenberg.guideStep2'),
          t('digitalResources.projectGutenberg.guideStep3'),
        ],
        dataRemoval: t('digitalResources.projectGutenberg.dataRemoval'),
      },
    },

  ], [t])

  const otherResources: Resource[] = useMemo(() => [
    {
      name: 'Freegal Music',
      description: t('digitalResources.streamAndDownloadMillionsOf'),
      icon: Music,
      details: t('digitalResources.freegalMusic.details'),
      timeEstimate: t('digitalResources.freegalMusic.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.freegalMusic.accountRequirements'),
      deviceSupport: t('digitalResources.freegalMusic.deviceSupport'),
      features: [t('digitalResources.freegalMusic.feature1'), t('digitalResources.freegalMusic.feature2'), t('digitalResources.freegalMusic.feature3'), t('digitalResources.freegalMusic.feature4'), t('digitalResources.freegalMusic.feature5')],
      offlineAccess: true,
      downloadLimits: t('digitalResources.freegalMusic.downloadLimits'),
      privacyPolicyUrl: 'https://www.freegalmusic.com/privacy-policy',
      usageGuide: {
        service: 'Freegal Music',
        getStarted: [t('digitalResources.freegalMusic.guideStep1'), t('digitalResources.freegalMusic.guideStep2'), t('digitalResources.freegalMusic.guideStep3')],
        dataRemoval: t('digitalResources.freegalMusic.dataRemoval'),
      },
    },
    {
      name: 'PressReader',
      description: t('digitalResources.pressReader.description'),
      icon: Newspaper,
      details: t('digitalResources.pressReader.details'),
      timeEstimate: t('digitalResources.pressReader.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.pressReader.accountRequirements'),
      deviceSupport: t('digitalResources.pressReader.deviceSupport'),
      features: [t('digitalResources.pressReader.feature1'), t('digitalResources.pressReader.feature2'), t('digitalResources.pressReader.feature3'), t('digitalResources.pressReader.feature4'), t('digitalResources.pressReader.feature5')],
      offlineAccess: true,
      privacyPolicyUrl: 'https://help.pressreader.com/hc/en-us/articles/205818089-Privacy-Policy',
      usageGuide: {
        service: 'PressReader',
        getStarted: [t('digitalResources.pressReader.guideStep1'), t('digitalResources.pressReader.guideStep2'), t('digitalResources.pressReader.guideStep3')],
        dataRemoval: t('digitalResources.pressReader.dataRemoval'),
      },
    },
    {
      name: 'Consumer Reports',
      description: t('digitalResources.unbiasedProductReviewsAndRatings'),
      icon: ClipboardCheck,
      details: t('digitalResources.consumerReports.details'),
      timeEstimate: t('digitalResources.consumerReports.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.consumerReports.accountRequirements'),
      deviceSupport: t('digitalResources.consumerReports.deviceSupport'),
      features: [t('digitalResources.consumerReports.feature1'), t('digitalResources.consumerReports.feature2'), t('digitalResources.consumerReports.feature3'), t('digitalResources.consumerReports.feature4')],
      offlineAccess: false,
      privacyPolicyUrl: 'https://www.consumerreports.org/customerservice/privacy-policy/',
      usageGuide: {
        service: 'Consumer Reports',
        getStarted: [t('digitalResources.consumerReports.guideStep1'), t('digitalResources.consumerReports.guideStep2'), t('digitalResources.consumerReports.guideStep3')],
        dataRemoval: t('digitalResources.consumerReports.dataRemoval'),
      },
    },
    {
      name: 'Mango Languages',
      description: t('digitalResources.learnLanguagesWithConversationBased'),
      icon: Languages,
      details: t('digitalResources.mangoLanguages.details'),
      timeEstimate: t('digitalResources.mangoLanguages.timeEstimate'),
      difficulty: 'medium',
      accountRequirements: t('digitalResources.mangoLanguages.accountRequirements'),
      deviceSupport: t('digitalResources.mangoLanguages.deviceSupport'),
      features: [t('digitalResources.mangoLanguages.feature1'), t('digitalResources.mangoLanguages.feature2'), t('digitalResources.mangoLanguages.feature3'), t('digitalResources.mangoLanguages.feature4'), t('digitalResources.mangoLanguages.feature5')],
      offlineAccess: true,
      privacyPolicyUrl: 'https://mangolanguages.com/legal/privacy-policy/',
      usageGuide: {
        service: 'Mango Languages',
        getStarted: [t('digitalResources.mangoLanguages.guideStep1'), t('digitalResources.mangoLanguages.guideStep2'), t('digitalResources.mangoLanguages.guideStep3')],
        dataRemoval: t('digitalResources.mangoLanguages.dataRemoval'),
      },
    },
    {
      name: 'Ancestry Library Edition',
      description: t('digitalResources.billionsOfGenealogyRecordsFor'),
      icon: ScrollText,
      badge: t('digitalResources.ancestryLibrary.badge'),
      badgeColor: 'text-lsc-orange dark:text-lsc-orange-light',
      details: t('digitalResources.ancestryLibrary.details'),
      timeEstimate: t('digitalResources.ancestryLibrary.timeEstimate'),
      difficulty: 'medium',
      accountRequirements: t('digitalResources.ancestryLibrary.accountRequirements'),
      deviceSupport: t('digitalResources.ancestryLibrary.deviceSupport'),
      features: [t('digitalResources.ancestryLibrary.feature1'), t('digitalResources.ancestryLibrary.feature2'), t('digitalResources.ancestryLibrary.feature3'), t('digitalResources.ancestryLibrary.feature4'), t('digitalResources.ancestryLibrary.feature5')],
      offlineAccess: false,
      noSignupRequired: true,
      tryItUrl: 'https://www.ancestrylibrary.com',
      inLibraryOnly: true,
      privacyPolicyUrl: 'https://www.ancestrylibrary.com/c/legal/privacystatement',
      usageGuide: {
        service: 'Ancestry Library Edition',
        getStarted: [
          t('digitalResources.ancestryLibrary.guideStep1'),
          t('digitalResources.ancestryLibrary.guideStep2'),
          t('digitalResources.ancestryLibrary.guideStep3'),
        ],
        dataRemoval: t('digitalResources.ancestryLibrary.dataRemoval'),
      },
    },
  ], [t])

  const toggleItem = (name: string): void => {
    setExpandedItems(prev => {
      const next = new Set(prev)
      if (next.has(name)) {
        next.delete(name)
      } else {
        next.add(name)
      }
      return next
    })
  }

  const openAndScrollTo = (name: string): void => {
    setExpandedItems(prev => {
      if (prev.has(name)) return prev
      const next = new Set(prev)
      next.add(name)
      return next
    })
    const targetId = `resource-card-${sanitizeId(name)}`
    // Defer until after the expansion paint
    requestAnimationFrame(() => {
      const el = document.getElementById(targetId)
      if (!el) return
      const prefersReducedMotion = typeof window !== 'undefined'
        && typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' })
    })
  }

  return (
    <StandardPageLayout
      title={t('digitalResources.digitalAccessForEveryone')}
      subtitle={t('digitalResources.everyResourceOnThisPage')}
      icon={Monitor}
    >

      {/* Patron digital activity summary - visible to logged-in users */}
      <DigitalActivityPanel />

      {/* Use-case guide - replaces the old single-option decision helper */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 text-center">
          {t('digitalResources.useCaseGuide.heading')}
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {useCaseGuide.map(item => (
            <div key={item.need} className="flex items-baseline gap-2 p-2 rounded-lg hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20">
              <dt className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">
                {item.need}
              </dt>
              <span className="border-b border-dotted border-lsc-dark/30 dark:border-lsc-cream/30 flex-1 min-w-4" aria-hidden="true" />
              <dd className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => openAndScrollTo(item.service)}
                  className="hover:text-lsc-orange dark:hover:text-lsc-orange-light underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-lsc-orange rounded"
                >
                  {item.service}
                </button>
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 text-center mt-4">
          {t('digitalResources.useCaseGuide.noSingleVendorNote')}
        </p>
      </div>

      {/* Start Here */}
      <section aria-labelledby="essentials-heading">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 id="essentials-heading" className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {t('digitalResources.theEssentials')}
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
          {t('digitalResources.theEssentialsDesc')}
        </p>
        <div className="space-y-3">
          {sortByFavorites(startHereResources, favorites).map(resource => (
            <ResourceCard
              key={resource.name}
              resource={resource}
              expanded={expandedItems.has(resource.name)}
              onToggle={() => toggleItem(resource.name)}
              isFavorite={favorites.has(resource.name)}
              onToggleFavorite={() => toggleFavorite(resource.name)}
              serviceStatus={serviceStatuses.get(resource.name)}
            />
          ))}
        </div>
      </section>

      {/* Everything Else */}
      <section aria-labelledby="go-deeper-heading">
        <h2 id="go-deeper-heading" className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('digitalResources.goDeeper')}
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
          {t('digitalResources.goDeeperDesc')}
        </p>
        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mb-6 italic">
          {t('digitalResources.goDeeperGrant')}
        </p>
        <div className="space-y-3">
          {sortByFavorites(otherResources, favorites).map(resource => (
            <ResourceCard
              key={resource.name}
              resource={resource}
              expanded={expandedItems.has(resource.name)}
              onToggle={() => toggleItem(resource.name)}
              isFavorite={favorites.has(resource.name)}
              onToggleFavorite={() => toggleFavorite(resource.name)}
              serviceStatus={serviceStatuses.get(resource.name)}
            />
          ))}
        </div>
      </section>

      {/* Reassurance for overwhelmed users */}
      <div className="text-center py-4">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic">
          {t('digitalResources.reassurance')}
        </p>
      </div>

      {/* Transparency note - streamlined */}
      <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-800 rounded-xl p-4 flex gap-3">
        <AlertCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-lsc-dark dark:text-lsc-cream/90">
            <strong>{t('digitalResources.aboutOurNumbers')}</strong> {t('digitalResources.aboutOurNumbersText')}
          </p>
        </div>
      </div>

      {/* Open Content Philosophy */}
      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-5">
        <div className="flex gap-4">
          <Shield aria-hidden="true" className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-3">
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {t('digitalResources.whyWeChoseOpenContent')}
            </h2>
            <div className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 space-y-3">
              <p>
                <strong>{t('digitalResources.wePrioritizeOpenSourceIndie')}</strong> {t('digitalResources.openContentMetisDesc')}
              </p>
              <p>
                <strong>{t('digitalResources.ourPositionOnAiContent')}</strong> {t('digitalResources.openContentAiDesc')}{' '}
                <Link to="/about/ai-policy" className="text-green-700 dark:text-green-300 hover:underline font-medium">
                  {t('digitalResources.readFullAiPosition')} &rarr;
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Migration notice for patrons looking for old services */}
      <div className="bg-lsc-cream dark:bg-lsc-brown/20 border border-lsc-border dark:border-earth-700 rounded-xl p-5">
        <div className="flex gap-4">
          <AlertCircle aria-hidden="true" className="w-6 h-6 text-lsc-dark/70 dark:text-lsc-cream/70 flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                {t('digitalResources.lookingForOldPlatforms')}
              </h2>
              <span className="text-xs font-medium text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900/40 px-2 py-0.5 rounded-full">
                {t('digitalResources.transitionCompleted')}
              </span>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              {t('digitalResources.oldPlatformExplanation')}
            </p>

            <p className="text-sm mt-2">
              <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50 italic mr-2">{t('digitalResources.completedMarch2026')}</span>
              <Link to="/about/digital-transition" className="text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline">
                {t('digitalResources.readFullTransitionPlan')} &rarr;
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Honest Answers */}
      <section aria-labelledby="faq-heading">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <AlertCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            <h2 id="faq-heading" className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {t('digitalResources.faqHeading')}
            </h2>
          </div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {t('digitalResources.faqSubheading')}
          </p>
        </div>

        {/* FAQ search */}
        <div className="relative max-w-md mx-auto mb-8">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40" aria-hidden="true" />
          <input
            type="text"
            value={faqSearch}
            onChange={e => setFaqSearch(e.target.value)}
            placeholder={t('digitalResources.faqSearchPlaceholder')}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-lsc-white dark:bg-earth-900 border border-lsc-border dark:border-earth-700 text-sm text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          />
        </div>

        {filteredFaqs.length === 0 ? (
          <p className="text-center text-sm text-lsc-dark/70 dark:text-lsc-cream/70 py-8">
            {t('digitalResources.faqNoResults')}
          </p>
        ) : (
          <div className="space-y-8">
            {faqGroupOrder
              .filter(group => filteredFaqs.some(faq => faq.group === group))
              .map(group => (
              <div key={group}>
                <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                  {group}
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  {filteredFaqs.filter(faq => faq.group === group).map(faq => (
                    <div
                      key={faq.question}
                      id={`faq-${sanitizeId(faq.question)}`}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 text-left"
                    >
                      <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                        {faq.question}
                      </h4>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {faq.answer}
                        {'linkHref' in faq && faq.linkHref && (
                          <>
                            {' '}
                            <Link to={faq.linkHref} className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium" aria-label={'linkText' in faq && faq.linkText ? undefined : `Learn more about ${faq.question}`}>
                              {'linkText' in faq && faq.linkText ? faq.linkText : t('digitalResources.learnMore')} &rarr;
                            </Link>
                          </>
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Need help? */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
          Need Help Getting Started?
        </h2>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          These services are new and we're happy to walk you through any of them. Stop by the reference desk, call us, or{' '}
          <a href="/contact" className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium">
            send us a message
          </a>.
          We also offer free one-on-one tutorials for any digital service.
        </p>
      </div>

    </StandardPageLayout>
  )
}
