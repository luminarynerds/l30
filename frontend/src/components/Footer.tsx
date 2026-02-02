import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  MapPin,
  Phone,
  Mail,
  Facebook,
  Instagram,
  Clock,
  ChevronUp,
  ChevronDown,
  Heart,
  CreditCard,
  Shield,
  FileText,
  ExternalLink,
  Accessibility,
  Globe,
  Send,
  Settings,
  X,
  Minus,
  Plus,
  RotateCcw,
  Eye,
  EyeOff,
  Type,
  Sparkles,
} from 'lucide-react'
import { useTranslation } from '../i18n/I18nContext'
import LanguageSwitcher from './LanguageSwitcher'

// Custom X (Twitter) icon since lucide doesn't have the new X logo
function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

// Library hours configuration
const LIBRARY_HOURS = {
  // 0 = Sunday, 1 = Monday, etc.
  0: { open: 13, close: 17 }, // Sunday: 1 PM - 5 PM
  1: { open: 9, close: 20 },  // Monday: 9 AM - 8 PM
  2: { open: 9, close: 20 },  // Tuesday: 9 AM - 8 PM
  3: { open: 9, close: 20 },  // Wednesday: 9 AM - 8 PM
  4: { open: 9, close: 20 },  // Thursday: 9 AM - 8 PM
  5: { open: 10, close: 18 }, // Friday: 10 AM - 6 PM
  6: { open: 10, close: 18 }, // Saturday: 10 AM - 6 PM
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function formatTime(hour: number): string {
  const h = hour > 12 ? hour - 12 : hour
  const period = hour >= 12 ? 'PM' : 'AM'
  return `${h} ${period}`
}

function getLibraryStatus(): { isOpen: boolean; statusText: string; statusKey: string; statusParams: Record<string, string> } {
  const now = new Date()
  const day = now.getDay()
  const hour = now.getHours()
  const hours = LIBRARY_HOURS[day as keyof typeof LIBRARY_HOURS]

  if (hour >= hours.open && hour < hours.close) {
    const time = formatTime(hours.close)
    return {
      isOpen: true,
      statusText: `Open until ${time}`,
      statusKey: 'footer.openUntil',
      statusParams: { time },
    }
  } else {
    // Check if library opens later today
    if (hour < hours.open) {
      const time = formatTime(hours.open)
      return {
        isOpen: false,
        statusText: `Opens at ${time}`,
        statusKey: 'footer.opensAt',
        statusParams: { time },
      }
    }

    // Find next day library is open
    const nextDay = (day + 1) % 7
    const nextHours = LIBRARY_HOURS[nextDay as keyof typeof LIBRARY_HOURS]
    const time = formatTime(nextHours.open)

    if (nextDay === (day + 1) % 7) {
      return {
        isOpen: false,
        statusText: `Opens tomorrow at ${time}`,
        statusKey: 'footer.opensTomorrow',
        statusParams: { time },
      }
    }

    return {
      isOpen: false,
      statusText: `Opens ${DAY_NAMES[nextDay]} at ${time}`,
      statusKey: 'footer.opensOnDay',
      statusParams: { day: DAY_NAMES[nextDay], time },
    }
  }
}

// Footer preferences interface
interface FooterPreferences {
  simplifiedView: boolean
  collapsedByDefault: boolean
  reducedMotion: boolean
  highContrast: boolean
  largerText: boolean
}

const DEFAULT_PREFERENCES: FooterPreferences = {
  simplifiedView: false,
  collapsedByDefault: false,
  reducedMotion: false,
  highContrast: false,
  largerText: false,
}

// Load preferences from localStorage
function loadPreferences(): FooterPreferences {
  try {
    const saved = localStorage.getItem('footerPreferences')
    if (saved) {
      return { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) }
    }
  } catch {
    // Ignore errors
  }
  return DEFAULT_PREFERENCES
}

// Save preferences to localStorage
function savePreferences(prefs: FooterPreferences) {
  try {
    localStorage.setItem('footerPreferences', JSON.stringify(prefs))
  } catch {
    // Ignore errors
  }
}

// Check system preference for reduced motion
function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Enhanced focus ring style for better visibility (4px ring)
const focusRingClass = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lsc-orange focus-visible:ring-offset-4 focus-visible:ring-offset-lsc-cream dark:focus-visible:ring-offset-lsc-brown'

// Collapsible section component
function CollapsibleSection({
  id,
  title,
  icon: Icon,
  isExpanded,
  onToggle,
  children,
  reducedMotion,
  highContrast,
  largerText,
}: {
  id: string
  title: string
  icon?: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  isExpanded: boolean
  onToggle: () => void
  children: React.ReactNode
  reducedMotion: boolean
  highContrast: boolean
  largerText: boolean
}) {
  const { t } = useTranslation()
  const headingId = `footer-${id}-heading`
  const contentId = `footer-${id}-content`

  const textSizeClass = largerText ? 'text-base' : 'text-sm'
  const contrastClass = highContrast ? 'text-lsc-dark dark:text-white' : ''

  return (
    <section aria-labelledby={headingId}>
      <button
        id={headingId}
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls={contentId}
        className={`w-full flex items-center justify-between gap-2 py-3 px-2 -mx-2 rounded-lg ${textSizeClass} font-semibold uppercase tracking-wider ${contrastClass} hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 transition-colors ${focusRingClass}`}
      >
        <span className="flex items-center gap-2">
          {Icon && <Icon aria-hidden className="w-4 h-4" />}
          {title}
        </span>
        {isExpanded ? (
          <ChevronUp aria-hidden className="w-5 h-5" />
        ) : (
          <ChevronDown aria-hidden className="w-5 h-5" />
        )}
        <span className="sr-only">
          {isExpanded ? t('footer.collapseSection', { section: title }) : t('footer.expandSection', { section: title })}
        </span>
      </button>
      <div
        id={contentId}
        role="region"
        aria-labelledby={headingId}
        className={reducedMotion ? '' : 'transition-all duration-200'}
        style={{
          maxHeight: isExpanded ? '500px' : '0',
          opacity: isExpanded ? 1 : 0,
          overflow: 'hidden',
        }}
      >
        <div className="pt-2 pb-4">
          {children}
        </div>
      </div>
    </section>
  )
}

// External link badge component
function ExternalLinkBadge({ className }: { className?: string }) {
  const { t } = useTranslation()
  return (
    <span className={`inline-flex items-center gap-1 text-xs bg-lsc-orange/20 dark:bg-lsc-orange/30 px-1.5 py-0.5 rounded ml-1.5 ${className || ''}`}>
      <ExternalLink aria-hidden className="w-3 h-3" />
      <span>{t('footer.externalLink')}</span>
    </span>
  )
}

// Settings panel component
function SettingsPanel({
  isOpen,
  onClose,
  preferences,
  onPreferencesChange,
  onReset,
}: {
  isOpen: boolean
  onClose: () => void
  preferences: FooterPreferences
  onPreferencesChange: (prefs: FooterPreferences) => void
  onReset: () => void
}) {
  const { t } = useTranslation()

  if (!isOpen) return null

  const togglePreference = (key: keyof FooterPreferences) => {
    onPreferencesChange({ ...preferences, [key]: !preferences[key] })
  }

  return (
    <div
      role="dialog"
      aria-labelledby="footer-settings-title"
      aria-describedby="footer-settings-desc"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-lsc-cream dark:bg-lsc-brown rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 id="footer-settings-title" className="text-xl font-bold flex items-center gap-2">
              <Settings aria-hidden className="w-5 h-5" />
              {t('footer.footerSettings')}
            </h2>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 ${focusRingClass}`}
              aria-label={t('common.close')}
            >
              <X aria-hidden className="w-5 h-5" />
            </button>
          </div>

          <p id="footer-settings-desc" className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
            {t('footer.footerSettingsDesc')}
          </p>

          <div className="space-y-4">
            {/* Simplified View */}
            <label className="flex items-start gap-4 p-4 rounded-xl bg-lsc-orange/5 dark:bg-lsc-orange/10 cursor-pointer hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20">
              <input
                type="checkbox"
                checked={preferences.simplifiedView}
                onChange={() => togglePreference('simplifiedView')}
                className="mt-1 w-5 h-5 rounded border-2 border-lsc-orange text-lsc-orange focus:ring-lsc-orange focus:ring-offset-2"
              />
              <div>
                <div className="flex items-center gap-2 font-medium text-lsc-dark dark:text-lsc-cream">
                  <EyeOff aria-hidden className="w-4 h-4" />
                  {t('footer.showSimplified')}
                </div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  {t('footer.showSimplifiedDesc')}
                </p>
              </div>
            </label>

            {/* Collapse by Default */}
            <label className="flex items-start gap-4 p-4 rounded-xl bg-lsc-orange/5 dark:bg-lsc-orange/10 cursor-pointer hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20">
              <input
                type="checkbox"
                checked={preferences.collapsedByDefault}
                onChange={() => togglePreference('collapsedByDefault')}
                className="mt-1 w-5 h-5 rounded border-2 border-lsc-orange text-lsc-orange focus:ring-lsc-orange focus:ring-offset-2"
              />
              <div>
                <div className="flex items-center gap-2 font-medium text-lsc-dark dark:text-lsc-cream">
                  <Minus aria-hidden className="w-4 h-4" />
                  {t('footer.collapseSections')}
                </div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  {t('footer.collapseSectionsDesc')}
                </p>
              </div>
            </label>

            {/* Reduced Motion */}
            <label className="flex items-start gap-4 p-4 rounded-xl bg-lsc-orange/5 dark:bg-lsc-orange/10 cursor-pointer hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20">
              <input
                type="checkbox"
                checked={preferences.reducedMotion}
                onChange={() => togglePreference('reducedMotion')}
                className="mt-1 w-5 h-5 rounded border-2 border-lsc-orange text-lsc-orange focus:ring-lsc-orange focus:ring-offset-2"
              />
              <div>
                <div className="flex items-center gap-2 font-medium text-lsc-dark dark:text-lsc-cream">
                  <Sparkles aria-hidden className="w-4 h-4" />
                  {t('footer.reducedMotion')}
                </div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  {t('footer.reducedMotionDesc')}
                </p>
              </div>
            </label>

            {/* High Contrast */}
            <label className="flex items-start gap-4 p-4 rounded-xl bg-lsc-orange/5 dark:bg-lsc-orange/10 cursor-pointer hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20">
              <input
                type="checkbox"
                checked={preferences.highContrast}
                onChange={() => togglePreference('highContrast')}
                className="mt-1 w-5 h-5 rounded border-2 border-lsc-orange text-lsc-orange focus:ring-lsc-orange focus:ring-offset-2"
              />
              <div>
                <div className="flex items-center gap-2 font-medium text-lsc-dark dark:text-lsc-cream">
                  <Eye aria-hidden className="w-4 h-4" />
                  {t('footer.highContrast')}
                </div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  {t('footer.highContrastDesc')}
                </p>
              </div>
            </label>

            {/* Larger Text */}
            <label className="flex items-start gap-4 p-4 rounded-xl bg-lsc-orange/5 dark:bg-lsc-orange/10 cursor-pointer hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20">
              <input
                type="checkbox"
                checked={preferences.largerText}
                onChange={() => togglePreference('largerText')}
                className="mt-1 w-5 h-5 rounded border-2 border-lsc-orange text-lsc-orange focus:ring-lsc-orange focus:ring-offset-2"
              />
              <div>
                <div className="flex items-center gap-2 font-medium text-lsc-dark dark:text-lsc-cream">
                  <Type aria-hidden className="w-4 h-4" />
                  {t('footer.largerText')}
                </div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  {t('footer.largerTextDesc')}
                </p>
              </div>
            </label>
          </div>

          <div className="mt-6 pt-4 border-t border-lsc-border dark:border-lsc-dark/30">
            <button
              onClick={onReset}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm hover:bg-lsc-orange/10 dark:hover:bg-lsc-orange/20 ${focusRingClass}`}
            >
              <RotateCcw aria-hidden className="w-4 h-4" />
              {t('footer.resetPreferences')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Footer() {
  const { t } = useTranslation()

  // Load preferences on mount
  const [preferences, setPreferences] = useState<FooterPreferences>(() => loadPreferences())
  const [showBackToTop, setShowBackToTop] = useState(false)
  const [email, setEmail] = useState('')
  const [isSubscribing, setIsSubscribing] = useState(false)
  const [subscribeStatus, setSubscribeStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [showSettings, setShowSettings] = useState(false)
  const [newsletterDismissed, setNewsletterDismissed] = useState(() => {
    try {
      return localStorage.getItem('newsletterDismissed') === 'true'
    } catch {
      return false
    }
  })

  // Section expansion state
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>(() => ({
    contact: !preferences.collapsedByDefault,
    hours: !preferences.collapsedByDefault,
    explore: !preferences.collapsedByDefault,
    quickActions: !preferences.collapsedByDefault,
  }))

  // Determine effective reduced motion (user preference OR system preference)
  const effectiveReducedMotion = preferences.reducedMotion || prefersReducedMotion()

  // Get current library status with softer language
  const libraryStatus = useMemo(() => getLibraryStatus(), [])

  // Save preferences when they change
  useEffect(() => {
    savePreferences(preferences)
  }, [preferences])

  // Update expanded sections when collapsedByDefault changes
  useEffect(() => {
    if (preferences.collapsedByDefault) {
      setExpandedSections({
        contact: false,
        hours: false,
        explore: false,
        quickActions: false,
      })
    } else {
      setExpandedSections({
        contact: true,
        hours: true,
        explore: true,
        quickActions: true,
      })
    }
  }, [preferences.collapsedByDefault])

  // Show back to top button when scrolled down
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 400)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToTop = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: effectiveReducedMotion ? 'auto' : 'smooth',
    })
  }, [effectiveReducedMotion])

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return

    setIsSubscribing(true)
    setSubscribeStatus('idle')

    // Simulate API call - replace with actual implementation
    try {
      await new Promise(resolve => setTimeout(resolve, 1000))
      setSubscribeStatus('success')
      setEmail('')
    } catch {
      setSubscribeStatus('error')
    } finally {
      setIsSubscribing(false)
    }
  }

  const dismissNewsletter = () => {
    setNewsletterDismissed(true)
    try {
      localStorage.setItem('newsletterDismissed', 'true')
    } catch {
      // Ignore
    }
  }

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }))
  }

  const expandAllSections = () => {
    setExpandedSections({
      contact: true,
      hours: true,
      explore: true,
      quickActions: true,
    })
  }

  const collapseAllSections = () => {
    setExpandedSections({
      contact: false,
      hours: false,
      explore: false,
      quickActions: false,
    })
  }

  const resetPreferences = () => {
    setPreferences(DEFAULT_PREFERENCES)
    setExpandedSections({
      contact: true,
      hours: true,
      explore: true,
      quickActions: true,
    })
  }

  const googleMapsUrl = 'https://www.google.com/maps/search/?api=1&query=123+Main+Street+Little+Schitt+Creek+SN+12345'

  // Dynamic classes based on preferences
  const textSizeClass = preferences.largerText ? 'text-base' : 'text-sm'
  const smallTextSizeClass = preferences.largerText ? 'text-sm' : 'text-xs'
  const headingTextSizeClass = preferences.largerText ? 'text-lg' : 'text-base'
  const contrastClass = preferences.highContrast
    ? 'text-lsc-dark dark:text-white'
    : 'text-lsc-dark dark:text-lsc-cream'
  const mutedContrastClass = preferences.highContrast
    ? 'text-lsc-dark/90 dark:text-white/90'
    : 'text-lsc-dark/80 dark:text-lsc-cream/80'

  // Simplified view shows only essential links
  if (preferences.simplifiedView) {
    return (
      <>
        <footer
          id="footer"
          className={`bg-lsc-cream dark:bg-lsc-brown ${contrastClass} py-8`}
          role="contentinfo"
          aria-label={t('footer.footerNavigation')}
        >
          <div className="max-w-7xl mx-auto px-4">
            {/* Simplified logo and essential info */}
            <div className="flex flex-col items-center text-center gap-6">
              <Link
                to="/"
                className={`inline-flex items-center gap-3 rounded-lg ${focusRingClass}`}
              >
                <BookOpen aria-hidden className="w-6 h-6 text-lsc-orange" />
                <span className={`${headingTextSizeClass} font-serif font-bold`}>
                  {t('header.libraryFullName')}
                </span>
              </Link>

              {/* Library Status */}
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${textSizeClass} font-medium ${
                    libraryStatus.isOpen
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                  }`}
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      libraryStatus.isOpen ? 'bg-green-500' : 'bg-amber-500'
                    }`}
                    aria-hidden
                  />
                  {libraryStatus.isOpen ? t('footer.openNow') : t('footer.closedNow')}
                  <span className="mx-1">·</span>
                  {t(libraryStatus.statusKey, libraryStatus.statusParams)}
                </span>
              </div>

              {/* Essential links */}
              <nav aria-label={t('footer.quickActions')} className="flex flex-wrap justify-center gap-4">
                <a
                  href="tel:5551234567"
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-lsc-orange/10 hover:bg-lsc-orange/20 ${focusRingClass}`}
                >
                  <Phone aria-hidden className="w-4 h-4" />
                  {t('footer.phone')}
                </a>
                <a
                  href="mailto:howdy@littleschitt.com"
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-lsc-orange/10 hover:bg-lsc-orange/20 ${focusRingClass}`}
                >
                  <Mail aria-hidden className="w-4 h-4" />
                  {t('footer.email')}
                </a>
                <Link
                  to="/accessibility"
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-lsc-orange/10 hover:bg-lsc-orange/20 ${focusRingClass}`}
                >
                  <Accessibility aria-hidden className="w-4 h-4" />
                  {t('accessibility.title')}
                </Link>
              </nav>

              {/* Settings toggle */}
              <button
                onClick={() => setShowSettings(true)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm hover:bg-lsc-orange/10 ${focusRingClass}`}
                aria-label={t('footer.footerPreferences')}
              >
                <Settings aria-hidden className="w-4 h-4" />
                {t('footer.fullView')}
              </button>

              {/* Copyright */}
              <p className={`${smallTextSizeClass} ${mutedContrastClass}`}>
                {t('footer.copyright')}
              </p>
            </div>
          </div>
        </footer>

        {/* Settings Panel */}
        <SettingsPanel
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          preferences={preferences}
          onPreferencesChange={setPreferences}
          onReset={resetPreferences}
        />

        {/* Back to Top Button */}
        <button
          onClick={scrollToTop}
          className={`fixed bottom-20 lg:bottom-8 right-4 p-3 rounded-full bg-lsc-orange text-white shadow-lg z-30 ${focusRingClass} ${
            effectiveReducedMotion ? '' : 'transition-all duration-300'
          } ${
            showBackToTop
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-4 pointer-events-none'
          }`}
          aria-label={t('footer.backToTop')}
        >
          <ChevronUp aria-hidden className="w-5 h-5" />
        </button>
      </>
    )
  }

  // Full view
  return (
    <>
      <footer
        id="footer"
        className={`bg-lsc-cream dark:bg-lsc-brown ${contrastClass} py-10`}
        role="contentinfo"
        aria-label={t('footer.footerNavigation')}
      >
        <div className="max-w-7xl mx-auto px-4">
          {/* Logo and tagline */}
          <div className="mb-8">
            <Link
              to="/"
              className={`inline-flex items-center gap-3 mb-2 rounded-lg ${focusRingClass}`}
            >
              <BookOpen aria-hidden className="w-6 h-6 text-lsc-orange" />
              <span className={`${headingTextSizeClass} font-serif font-bold`}>
                {t('header.libraryFullName')}
              </span>
            </Link>
            <p className={`${textSizeClass} ${mutedContrastClass}`}>
              {t('footer.tagline')}
            </p>
          </div>

          {/* Newsletter signup - dismissable */}
          {!newsletterDismissed && (
            <div className="mb-8 p-6 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-2xl relative">
              <button
                onClick={dismissNewsletter}
                className={`absolute top-3 right-3 p-1.5 rounded-lg hover:bg-lsc-orange/20 ${focusRingClass}`}
                aria-label={t('common.close')}
              >
                <X aria-hidden className="w-4 h-4" />
              </button>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pr-8">
                <div>
                  <h2 className={`${textSizeClass} font-semibold uppercase tracking-wider mb-1`}>
                    {t('footer.stayUpdated')}
                  </h2>
                  <p className={`${textSizeClass} ${mutedContrastClass}`}>
                    {t('footer.newsletterDesc')}
                  </p>
                  <p className={`${smallTextSizeClass} ${mutedContrastClass} mt-1 italic`}>
                    {t('footer.newsletterOptional')}
                  </p>
                </div>
                <form onSubmit={handleNewsletterSubmit} className="flex gap-2 w-full md:w-auto">
                  <label htmlFor="footer-email" className="sr-only">
                    {t('footer.emailPlaceholder')}
                  </label>
                  <input
                    id="footer-email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder={t('footer.emailPlaceholder')}
                    className={`flex-1 md:w-64 px-4 py-2.5 rounded-xl border border-lsc-border dark:border-lsc-dark/30 bg-white dark:bg-lsc-dark ${textSizeClass} ${focusRingClass}`}
                    required
                    disabled={isSubscribing}
                    aria-describedby="newsletter-hint"
                  />
                  <button
                    type="submit"
                    disabled={isSubscribing}
                    className={`px-4 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl ${textSizeClass} font-medium ${effectiveReducedMotion ? '' : 'transition-colors'} flex items-center gap-2 disabled:opacity-50 ${focusRingClass}`}
                  >
                    <Send aria-hidden className="w-4 h-4" />
                    <span className="hidden sm:inline">
                      {isSubscribing ? t('footer.subscribing') : t('footer.subscribe')}
                    </span>
                  </button>
                </form>
              </div>
              <p id="newsletter-hint" className={`${smallTextSizeClass} ${mutedContrastClass} mt-2`}>
                {t('footer.newsletterWhatHappens')}
              </p>
              {subscribeStatus === 'success' && (
                <p className={`mt-3 ${textSizeClass} text-green-700 dark:text-green-400`} role="status">
                  {t('footer.subscribeSuccess')}
                </p>
              )}
              {subscribeStatus === 'error' && (
                <p className={`mt-3 ${textSizeClass} text-red-700 dark:text-red-400`} role="alert">
                  {t('footer.subscribeError')}
                </p>
              )}
            </div>
          )}

          {/* Expand/Collapse All buttons */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={expandAllSections}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${smallTextSizeClass} hover:bg-lsc-orange/10 ${focusRingClass}`}
            >
              <Plus aria-hidden className="w-3.5 h-3.5" />
              {t('footer.expandAll')}
            </button>
            <button
              onClick={collapseAllSections}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${smallTextSizeClass} hover:bg-lsc-orange/10 ${focusRingClass}`}
            >
              <Minus aria-hidden className="w-3.5 h-3.5" />
              {t('footer.collapseAll')}
            </button>
          </div>

          {/* Main grid - 4 collapsible columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Contact */}
            <CollapsibleSection
              id="contact"
              title={t('footer.contact')}
              isExpanded={expandedSections.contact}
              onToggle={() => toggleSection('contact')}
              reducedMotion={effectiveReducedMotion}
              highContrast={preferences.highContrast}
              largerText={preferences.largerText}
            >
              <address className={`not-italic space-y-3 ${textSizeClass}`}>
                <p className="flex items-start gap-3">
                  <MapPin
                    aria-hidden
                    className="w-5 h-5 mt-0.5 flex-shrink-0 text-lsc-orange"
                  />
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                  >
                    {t('footer.address')}
                    <br />
                    {t('footer.city')}
                    <ExternalLinkBadge />
                    <span className="sr-only"> ({t('footer.opensInNewTab')}) ({t('footer.mapsOpensApp')})</span>
                  </a>
                </p>
                <p className="flex items-center gap-3">
                  <Phone
                    aria-hidden
                    className="w-5 h-5 flex-shrink-0 text-lsc-orange"
                  />
                  <a
                    href="tel:5551234567"
                    className={`hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                  >
                    {t('footer.phone')}
                    <span className="sr-only"> ({t('footer.phoneCallsApp')})</span>
                  </a>
                </p>
                <p className="flex items-center gap-3">
                  <Mail
                    aria-hidden
                    className="w-5 h-5 flex-shrink-0 text-lsc-orange"
                  />
                  <a
                    href="mailto:howdy@littleschitt.com"
                    className={`hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                  >
                    {t('footer.email')}
                    <span className="sr-only"> ({t('footer.emailOpensApp')})</span>
                  </a>
                </p>
              </address>
            </CollapsibleSection>

            {/* Hours with open/closed status */}
            <CollapsibleSection
              id="hours"
              title={t('footer.hours')}
              icon={Clock}
              isExpanded={expandedSections.hours}
              onToggle={() => toggleSection('hours')}
              reducedMotion={effectiveReducedMotion}
              highContrast={preferences.highContrast}
              largerText={preferences.largerText}
            >
              {/* Current status badge - softer colors and language */}
              <div className="mb-4">
                <span
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${textSizeClass} font-medium ${
                    libraryStatus.isOpen
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
                  }`}
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      libraryStatus.isOpen ? 'bg-green-500' : 'bg-amber-500'
                    }`}
                    aria-hidden
                  />
                  {libraryStatus.isOpen ? t('footer.openNow') : t('footer.closedNow')}
                </span>
                <p className={`${smallTextSizeClass} ${mutedContrastClass} mt-2`}>
                  {t(libraryStatus.statusKey, libraryStatus.statusParams)}
                </p>
              </div>
              <dl className={`space-y-2 ${textSizeClass}`}>
                <div className="flex justify-between gap-4 py-1">
                  <dt className="font-medium">{t('footer.hoursMonThu')}</dt>
                  <dd className={mutedContrastClass}>{t('footer.timesMonThu')}</dd>
                </div>
                <div className="flex justify-between gap-4 py-1">
                  <dt className="font-medium">{t('footer.hoursFriSat')}</dt>
                  <dd className={mutedContrastClass}>{t('footer.timesFriSat')}</dd>
                </div>
                <div className="flex justify-between gap-4 py-1">
                  <dt className="font-medium">{t('footer.hoursSunday')}</dt>
                  <dd className={mutedContrastClass}>{t('footer.timesSunday')}</dd>
                </div>
              </dl>
            </CollapsibleSection>

            {/* Explore */}
            <CollapsibleSection
              id="explore"
              title={t('footer.explore')}
              isExpanded={expandedSections.explore}
              onToggle={() => toggleSection('explore')}
              reducedMotion={effectiveReducedMotion}
              highContrast={preferences.highContrast}
              largerText={preferences.largerText}
            >
              <nav role="navigation" aria-label={t('footer.explore')}>
                <ul className={`space-y-2.5 ${textSizeClass}`}>
                  <li>
                    <Link
                      to="/catalog"
                      className={`inline-block hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                    >
                      {t('navigation.catalog')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/events"
                      className={`inline-block hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                    >
                      {t('navigation.events')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/digital"
                      className={`inline-block hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                    >
                      {t('navigation.digitalResources')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/about"
                      className={`inline-block hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                    >
                      {t('common.about')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/board"
                      className={`inline-block hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                    >
                      {t('navigation.boardOfDirectors')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/faq"
                      className={`inline-block hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                    >
                      {t('navigation.faq')}
                    </Link>
                  </li>
                </ul>
              </nav>
            </CollapsibleSection>

            {/* Quick Actions */}
            <CollapsibleSection
              id="quickActions"
              title={t('footer.quickActions')}
              isExpanded={expandedSections.quickActions}
              onToggle={() => toggleSection('quickActions')}
              reducedMotion={effectiveReducedMotion}
              highContrast={preferences.highContrast}
              largerText={preferences.largerText}
            >
              <ul className={`space-y-2.5 ${textSizeClass}`}>
                <li>
                  <Link
                    to="/register"
                    className={`inline-flex items-center gap-2.5 hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                  >
                    <CreditCard aria-hidden className="w-5 h-5" />
                    {t('footer.getLibraryCard')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/donate"
                    className={`inline-flex items-center gap-2.5 hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                  >
                    <Heart aria-hidden className="w-5 h-5" />
                    {t('footer.supportLibrary')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className={`inline-flex items-center gap-2.5 hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                  >
                    <Mail aria-hidden className="w-5 h-5" />
                    {t('footer.contactUs')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/privacy"
                    className={`inline-flex items-center gap-2.5 hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                  >
                    <Shield aria-hidden className="w-5 h-5" />
                    {t('footer.privacyPolicy')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className={`inline-flex items-center gap-2.5 hover:text-lsc-orange ${effectiveReducedMotion ? '' : 'transition-colors'} rounded ${focusRingClass}`}
                  >
                    <FileText aria-hidden className="w-5 h-5" />
                    {t('footer.termsOfService')}
                  </Link>
                </li>
              </ul>
            </CollapsibleSection>
          </div>

          {/* Social media & settings bar */}
          <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-6 pb-6">
            <div className="flex flex-col sm:flex-row flex-wrap items-center justify-between gap-4">
              {/* Social media links with external badges */}
              <div className="flex items-center gap-2">
                <span className={`${textSizeClass} font-medium mr-2`}>{t('footer.followUs')}</span>
                <a
                  href="https://facebook.com/littleschittcreeklibrary"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-2.5 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 ${effectiveReducedMotion ? '' : 'transition-colors'} ${focusRingClass}`}
                  aria-label={`${t('footer.followOnFacebook')} (${t('footer.externalLink')}, ${t('footer.opensInNewTab')})`}
                >
                  <Facebook aria-hidden className="w-5 h-5" />
                </a>
                <a
                  href="https://instagram.com/littleschittcreeklibrary"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-2.5 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 ${effectiveReducedMotion ? '' : 'transition-colors'} ${focusRingClass}`}
                  aria-label={`${t('footer.followOnInstagram')} (${t('footer.externalLink')}, ${t('footer.opensInNewTab')})`}
                >
                  <Instagram aria-hidden className="w-5 h-5" />
                </a>
                <a
                  href="https://x.com/lsclibrary"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-2.5 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 ${effectiveReducedMotion ? '' : 'transition-colors'} ${focusRingClass}`}
                  aria-label={`${t('footer.followOnX')} (${t('footer.externalLink')}, ${t('footer.opensInNewTab')})`}
                >
                  <XIcon className="w-5 h-5" />
                </a>
              </div>

              {/* Accessibility, Language & Settings */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/accessibility"
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 ${effectiveReducedMotion ? '' : 'transition-colors'} ${textSizeClass} ${focusRingClass}`}
                  aria-label={t('header.accessibilitySettings')}
                >
                  <Accessibility aria-hidden className="w-5 h-5" />
                  <span>{t('accessibility.title')}</span>
                </Link>

                <div className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-lsc-orange/10 dark:bg-lsc-orange-light/20 ${textSizeClass}`}>
                  <Globe aria-hidden className="w-5 h-5" />
                  <LanguageSwitcher inline />
                </div>

                {/* Footer Settings Button */}
                <button
                  onClick={() => setShowSettings(true)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 ${effectiveReducedMotion ? '' : 'transition-colors'} ${textSizeClass} ${focusRingClass}`}
                  aria-label={t('footer.footerPreferences')}
                >
                  <Settings aria-hidden className="w-5 h-5" />
                  <span>{t('footer.footerSettings')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Copyright */}
          <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-6">
            <p className={`${smallTextSizeClass} text-center ${mutedContrastClass}`}>
              {t('footer.copyright')}
            </p>
          </div>
        </div>
      </footer>

      {/* Settings Panel */}
      <SettingsPanel
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        preferences={preferences}
        onPreferencesChange={setPreferences}
        onReset={resetPreferences}
      />

      {/* Back to Top Button */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-20 lg:bottom-8 right-4 p-3 rounded-full bg-lsc-orange text-white shadow-lg z-30 ${focusRingClass} ${
          effectiveReducedMotion ? '' : 'transition-all duration-300'
        } ${
          showBackToTop
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
        aria-label={t('footer.backToTop')}
      >
        <ChevronUp aria-hidden className="w-5 h-5" />
      </button>
    </>
  )
}
