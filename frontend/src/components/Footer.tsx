import { useState, useEffect, useMemo } from 'react'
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
  Accessibility,
  Globe,
  Send,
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

function getLibraryStatus(): { isOpen: boolean; statusText: string } {
  const now = new Date()
  const day = now.getDay()
  const hour = now.getHours()
  const hours = LIBRARY_HOURS[day as keyof typeof LIBRARY_HOURS]

  if (hour >= hours.open && hour < hours.close) {
    const closingHour = hours.close > 12 ? hours.close - 12 : hours.close
    const period = hours.close >= 12 ? 'PM' : 'AM'
    return {
      isOpen: true,
      statusText: `Closes at ${closingHour} ${period}`,
    }
  } else {
    // Find next opening time
    let nextDay = day
    let daysUntilOpen = 0

    // Check if library opens later today
    if (hour < hours.open) {
      const openingHour = hours.open > 12 ? hours.open - 12 : hours.open
      const period = hours.open >= 12 ? 'PM' : 'AM'
      return {
        isOpen: false,
        statusText: `Opens at ${openingHour} ${period}`,
      }
    }

    // Find next day library is open
    do {
      nextDay = (nextDay + 1) % 7
      daysUntilOpen++
    } while (daysUntilOpen < 7)

    const nextHours = LIBRARY_HOURS[nextDay as keyof typeof LIBRARY_HOURS]
    const openingHour = nextHours.open > 12 ? nextHours.open - 12 : nextHours.open
    const period = nextHours.open >= 12 ? 'PM' : 'AM'
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

    if (daysUntilOpen === 1) {
      return {
        isOpen: false,
        statusText: `Opens tomorrow at ${openingHour} ${period}`,
      }
    }
    return {
      isOpen: false,
      statusText: `Opens ${dayNames[nextDay]} at ${openingHour} ${period}`,
    }
  }
}

// Focus ring style for consistent accessibility
const focusRingClass = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange focus-visible:ring-offset-2 focus-visible:ring-offset-lsc-cream dark:focus-visible:ring-offset-lsc-brown'

export default function Footer() {
  const { t } = useTranslation()
  const [showBackToTop, setShowBackToTop] = useState(false)
  const [email, setEmail] = useState('')
  const [isSubscribing, setIsSubscribing] = useState(false)
  const [subscribeStatus, setSubscribeStatus] = useState<'idle' | 'success' | 'error'>('idle')

  // Get current library status
  const libraryStatus = useMemo(() => getLibraryStatus(), [])

  // Show back to top button when scrolled down
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 400)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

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

  const googleMapsUrl = 'https://www.google.com/maps/search/?api=1&query=123+Main+Street+Little+Schitt+Creek+SN+12345'

  return (
    <>
      <footer
        className="bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream py-10"
        role="contentinfo"
      >
        <div className="max-w-7xl mx-auto px-4">
          {/* Logo and tagline */}
          <div className="mb-8">
            <Link
              to="/"
              className={`inline-flex items-center gap-3 mb-2 rounded-lg ${focusRingClass}`}
            >
              <BookOpen aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
              <span className="text-lg font-serif font-bold">
                {t('header.libraryFullName')}
              </span>
            </Link>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('footer.tagline')}
            </p>
          </div>

          {/* Newsletter signup */}
          <div className="mb-8 p-6 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-2xl">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider mb-1">
                  {t('footer.stayUpdated')}
                </h2>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {t('footer.newsletterDesc')}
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
                  className={`flex-1 md:w-64 px-4 py-2 rounded-xl border border-lsc-border dark:border-lsc-dark/30 bg-white dark:bg-lsc-dark text-sm ${focusRingClass}`}
                  required
                  disabled={isSubscribing}
                />
                <button
                  type="submit"
                  disabled={isSubscribing}
                  className={`px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-50 ${focusRingClass}`}
                >
                  <Send aria-hidden="true" className="w-4 h-4" />
                  <span className="hidden sm:inline">
                    {isSubscribing ? t('footer.subscribing') : t('footer.subscribe')}
                  </span>
                </button>
              </form>
            </div>
            {subscribeStatus === 'success' && (
              <p className="mt-3 text-sm text-green-700 dark:text-green-400">
                {t('footer.subscribeSuccess')}
              </p>
            )}
            {subscribeStatus === 'error' && (
              <p className="mt-3 text-sm text-red-700 dark:text-red-400">
                {t('footer.subscribeError')}
              </p>
            )}
          </div>

          {/* Main grid - now 4 columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
            {/* Contact */}
            <section aria-labelledby="footer-contact-heading">
              <h2
                id="footer-contact-heading"
                className="text-sm font-semibold uppercase tracking-wider mb-3"
              >
                {t('footer.contact')}
              </h2>
              <address className="not-italic space-y-2 text-sm">
                <p className="flex items-start gap-2">
                  <MapPin
                    aria-hidden="true"
                    className="w-4 h-4 mt-0.5 flex-shrink-0 text-lsc-orange"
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
                    <ExternalLink
                      aria-hidden="true"
                      className="inline-block w-3 h-3 ml-1"
                    />
                    <span className="sr-only"> ({t('footer.opensInNewTab')})</span>
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <Phone
                    aria-hidden="true"
                    className="w-4 h-4 flex-shrink-0 text-lsc-orange"
                  />
                  <a
                    href="tel:5551234567"
                    className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    {t('footer.phone')}
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <Mail
                    aria-hidden="true"
                    className="w-4 h-4 flex-shrink-0 text-lsc-orange"
                  />
                  <a
                    href="mailto:howdy@littleschitt.com"
                    className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    {t('footer.email')}
                  </a>
                </p>
              </address>
            </section>

            {/* Hours with open/closed status */}
            <section aria-labelledby="footer-hours-heading">
              <h2
                id="footer-hours-heading"
                className="text-sm font-semibold uppercase tracking-wider mb-3 flex items-center gap-2"
              >
                <Clock aria-hidden="true" className="w-4 h-4" />
                {t('footer.hours')}
              </h2>
              {/* Current status badge */}
              <div className="mb-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                    libraryStatus.isOpen
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      libraryStatus.isOpen ? 'bg-green-500' : 'bg-red-500'
                    }`}
                    aria-hidden="true"
                  />
                  {libraryStatus.isOpen ? t('footer.openNow') : t('footer.closedNow')} · {libraryStatus.statusText}
                </span>
              </div>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between gap-4">
                  <dt>{t('footer.hoursMonThu')}</dt>
                  <dd>{t('footer.timesMonThu')}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>{t('footer.hoursFriSat')}</dt>
                  <dd>{t('footer.timesFriSat')}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>{t('footer.hoursSunday')}</dt>
                  <dd>{t('footer.timesSunday')}</dd>
                </div>
              </dl>
            </section>

            {/* Explore */}
            <nav role="navigation" aria-labelledby="footer-explore-heading">
              <h2
                id="footer-explore-heading"
                className="text-sm font-semibold uppercase tracking-wider mb-3"
              >
                {t('footer.explore')}
              </h2>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/catalog"
                    className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    {t('navigation.catalog')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/events"
                    className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    {t('navigation.events')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/digital"
                    className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    {t('navigation.digitalResources')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about"
                    className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    {t('common.about')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/board"
                    className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    {t('navigation.boardOfDirectors')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/faq"
                    className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    {t('navigation.faq')}
                  </Link>
                </li>
              </ul>
            </nav>

            {/* Quick Actions */}
            <section aria-labelledby="footer-actions-heading">
              <h2
                id="footer-actions-heading"
                className="text-sm font-semibold uppercase tracking-wider mb-3"
              >
                {t('footer.quickActions')}
              </h2>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/register"
                    className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    <CreditCard aria-hidden="true" className="w-4 h-4" />
                    {t('footer.getLibraryCard')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/donate"
                    className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    <Heart aria-hidden="true" className="w-4 h-4" />
                    {t('footer.supportLibrary')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    <Mail aria-hidden="true" className="w-4 h-4" />
                    {t('footer.contactUs')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/privacy"
                    className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    <Shield aria-hidden="true" className="w-4 h-4" />
                    {t('footer.privacyPolicy')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
                  >
                    <FileText aria-hidden="true" className="w-4 h-4" />
                    {t('footer.termsOfService')}
                  </Link>
                </li>
              </ul>
            </section>
          </div>

          {/* Social media & settings bar */}
          <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-6 pb-6">
            <div className="flex flex-col sm:flex-row flex-wrap items-center justify-between gap-4">
              {/* Social media links */}
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium mr-2">{t('footer.followUs')}</span>
                <a
                  href="https://facebook.com/littleschittcreeklibrary"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-2 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 transition-colors ${focusRingClass}`}
                  aria-label={`${t('footer.followOnFacebook')} (${t('footer.opensInNewTab')})`}
                >
                  <Facebook aria-hidden="true" className="w-5 h-5" />
                </a>
                <a
                  href="https://instagram.com/littleschittcreeklibrary"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-2 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 transition-colors ${focusRingClass}`}
                  aria-label={`${t('footer.followOnInstagram')} (${t('footer.opensInNewTab')})`}
                >
                  <Instagram aria-hidden="true" className="w-5 h-5" />
                </a>
                <a
                  href="https://x.com/lsclibrary"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`p-2 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 transition-colors ${focusRingClass}`}
                  aria-label={`${t('footer.followOnX')} (${t('footer.opensInNewTab')})`}
                >
                  <XIcon className="w-5 h-5" />
                </a>
              </div>

              {/* Accessibility & Language */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/accessibility"
                  className={`flex items-center gap-2 px-4 py-2 rounded-2xl bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 transition-colors text-sm ${focusRingClass}`}
                  aria-label={t('header.accessibilitySettings')}
                >
                  <Accessibility aria-hidden="true" className="w-4 h-4" />
                  <span>{t('accessibility.title')}</span>
                </Link>

                <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-lsc-orange/10 dark:bg-lsc-orange-light/20 text-sm">
                  <Globe aria-hidden="true" className="w-4 h-4" />
                  <LanguageSwitcher inline />
                </div>
              </div>
            </div>
          </div>

          {/* Copyright */}
          <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-6">
            <p className="text-xs text-center text-lsc-dark/70 dark:text-lsc-cream/70">
              {t('footer.copyright')}
            </p>
            <p className="text-xs text-center text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
              {t('footer.poweredBy')}
            </p>
          </div>
        </div>
      </footer>

      {/* Back to Top Button */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-20 lg:bottom-8 right-4 p-3 rounded-full bg-lsc-orange text-white shadow-lg transition-all duration-300 z-30 ${focusRingClass} ${
          showBackToTop
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
        aria-label={t('footer.backToTop')}
      >
        <ChevronUp aria-hidden="true" className="w-5 h-5" />
      </button>
    </>
  )
}
