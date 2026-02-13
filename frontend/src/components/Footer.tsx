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
  Heart,
  CreditCard,
  Shield,
  FileText,
  ExternalLink,
  Send,
  X,
  HelpCircle,
  MessageCircle,
  Laptop,
  Scale,
  Library,
  Handshake,
} from 'lucide-react'
import { useTranslation } from '../i18n/I18nContext'
import { subscribeToNewsletter } from '../api/marketing-api'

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

// Enhanced focus ring style for better visibility (4px ring)
const focusRingClass = 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lsc-orange focus-visible:ring-offset-4 focus-visible:ring-offset-lsc-cream dark:focus-visible:ring-offset-lsc-brown'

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

export default function Footer() {
  const { t } = useTranslation()

  const [showBackToTop, setShowBackToTop] = useState(false)
  const [email, setEmail] = useState('')
  const [isSubscribing, setIsSubscribing] = useState(false)
  const [subscribeStatus, setSubscribeStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [newsletterDismissed, setNewsletterDismissed] = useState(() => {
    return localStorage.getItem('newsletterDismissed') === 'true'
  })

  // Get current library status with softer language
  const libraryStatus = useMemo(() => getLibraryStatus(), [])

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
      behavior: 'smooth',
    })
  }, [])

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return

    setIsSubscribing(true)
    setSubscribeStatus('idle')

    try {
      await subscribeToNewsletter({
        email,
        consent_source: 'newsletter_form',
      })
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
    localStorage.setItem('newsletterDismissed', 'true')
  }

  const googleMapsUrl = 'https://www.google.com/maps/search/?api=1&query=123+Main+Street+Little+Schitt+Creek+SN+12345'

  // Static text and contrast classes
  const textSizeClass = 'text-sm'
  const smallTextSizeClass = 'text-xs'
  const headingTextSizeClass = 'text-base'
  const contrastClass = 'text-lsc-dark dark:text-lsc-cream'
  const mutedContrastClass = 'text-lsc-dark/80 dark:text-lsc-cream/80'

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
            <div className="mb-8 p-6 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-xl relative">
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
                    className={`px-4 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl ${textSizeClass} font-medium transition-colors flex items-center gap-2 disabled:opacity-50 ${focusRingClass}`}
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

          {/* Main grid - 5 columns: Contact, Hours, Explore, Services & Help, Quick Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
            {/* Contact */}
            <section aria-labelledby="footer-contact-heading">
              <h3 id="footer-contact-heading" className={`${textSizeClass} font-semibold uppercase tracking-wider mb-4`}>
                {t('footer.contact')}
              </h3>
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
                    className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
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
                    className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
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
                    className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    {t('footer.email')}
                    <span className="sr-only"> ({t('footer.emailOpensApp')})</span>
                  </a>
                </p>
              </address>
            </section>

            {/* Hours with open/closed status */}
            <section aria-labelledby="footer-hours-heading">
              <h3 id="footer-hours-heading" className={`flex items-center gap-2 ${textSizeClass} font-semibold uppercase tracking-wider mb-4`}>
                <Clock aria-hidden className="w-4 h-4" />
                {t('footer.hours')}
              </h3>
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
            </section>

            {/* Explore */}
            <section aria-labelledby="footer-explore-heading">
              <h3 id="footer-explore-heading" className={`${textSizeClass} font-semibold uppercase tracking-wider mb-4`}>
                {t('footer.explore')}
              </h3>
              <nav role="navigation" aria-label={t('footer.explore')}>
                <ul className={`space-y-2.5 ${textSizeClass}`}>
                  <li>
                    <Link
                      to="/catalog"
                      className={`inline-block hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                    >
                      {t('navigation.catalog')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/events"
                      className={`inline-block hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                    >
                      {t('navigation.events')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/digital"
                      className={`inline-block hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                    >
                      {t('navigation.digitalResources')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/about"
                      className={`inline-block hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                    >
                      {t('common.about')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/board"
                      className={`inline-block hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                    >
                      {t('navigation.boardOfDirectors')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/faq"
                      className={`inline-block hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                    >
                      {t('navigation.faq')}
                    </Link>
                  </li>
                </ul>
              </nav>
            </section>

            {/* Services & Help - Specialized services moved from navigation */}
            <section aria-labelledby="footer-services-heading">
              <h3 id="footer-services-heading" className={`flex items-center gap-2 ${textSizeClass} font-semibold uppercase tracking-wider mb-4`}>
                <HelpCircle aria-hidden className="w-4 h-4" />
                {t('footer.services')}
              </h3>
              <nav role="navigation" aria-label={t('footer.servicesAndHelp')}>
                <ul className={`space-y-2.5 ${textSizeClass}`}>
                  <li>
                    <Link
                      to="/ask-librarian"
                      className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                    >
                      <MessageCircle aria-hidden className="w-4 h-4 flex-shrink-0" />
                      {t('navigation.askALibrarian')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/tech"
                      className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                    >
                      <Laptop aria-hidden className="w-4 h-4 flex-shrink-0" />
                      {t('navigation.techSupport')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/genealogy/ask-genealogist"
                      className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                    >
                      <MessageCircle aria-hidden className="w-4 h-4 flex-shrink-0" />
                      {t('footer.askAGenealogist')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/genealogy/archives"
                      className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                    >
                      <Library aria-hidden className="w-4 h-4 flex-shrink-0" />
                      {t('navigation.communityArchives')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/legal"
                      className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                    >
                      <Scale aria-hidden className="w-4 h-4 flex-shrink-0" />
                      {t('navigation.legalHelp')}
                    </Link>
                  </li>
                </ul>
              </nav>
            </section>

            {/* Quick Actions */}
            <section aria-labelledby="footer-quickactions-heading">
              <h3 id="footer-quickactions-heading" className={`${textSizeClass} font-semibold uppercase tracking-wider mb-4`}>
                {t('footer.quickActions')}
              </h3>
              <ul className={`space-y-2.5 ${textSizeClass}`}>
                <li>
                  <Link
                    to="/register"
                    className={`inline-flex items-center gap-2.5 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    <CreditCard aria-hidden className="w-5 h-5" />
                    {t('footer.getLibraryCard')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/donate"
                    className={`inline-flex items-center gap-2.5 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    <Heart aria-hidden className="w-5 h-5" />
                    {t('footer.supportLibrary')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className={`inline-flex items-center gap-2.5 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    <Mail aria-hidden className="w-5 h-5" />
                    {t('footer.contactUs')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/privacy"
                    className={`inline-flex items-center gap-2.5 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    <Shield aria-hidden className="w-5 h-5" />
                    {t('footer.privacyPolicy')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className={`inline-flex items-center gap-2.5 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    <FileText aria-hidden className="w-5 h-5" />
                    {t('footer.termsOfService')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/careers"
                    className={`inline-flex items-center gap-2.5 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    <Handshake aria-hidden className="w-5 h-5" />
                    {t('footer.careers')}
                  </Link>
                </li>
              </ul>
            </section>
          </div>

          {/* Social media bar */}
          <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-6 pb-6">
            <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-4">
              {/* Social media links with external badges */}
              <div className="flex items-center gap-2">
                <span className={`${textSizeClass} font-medium mr-2`}>{t('footer.followUs')}</span>
                <a
                  href="https://facebook.com/littleschittcreeklibrary"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-2.5 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 transition-colors ${focusRingClass}`}
                  aria-label={`${t('footer.followOnFacebook')} (${t('footer.externalLink')}, ${t('footer.opensInNewTab')})`}
                >
                  <Facebook aria-hidden className="w-5 h-5" />
                </a>
                <a
                  href="https://instagram.com/littleschittcreeklibrary"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-2.5 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 transition-colors ${focusRingClass}`}
                  aria-label={`${t('footer.followOnInstagram')} (${t('footer.externalLink')}, ${t('footer.opensInNewTab')})`}
                >
                  <Instagram aria-hidden className="w-5 h-5" />
                </a>
                <a
                  href="https://x.com/lsclibrary"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-2.5 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 transition-colors ${focusRingClass}`}
                  aria-label={`${t('footer.followOnX')} (${t('footer.externalLink')}, ${t('footer.opensInNewTab')})`}
                >
                  <XIcon className="w-5 h-5" />
                </a>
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

      {/* Back to Top Button */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-20 lg:bottom-8 right-4 p-3 rounded-full bg-lsc-orange text-white shadow-lg z-30 ${focusRingClass} transition-all duration-300 ${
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
