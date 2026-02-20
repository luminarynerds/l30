import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChevronUp, Facebook, Instagram, Mail } from 'lucide-react'
import { useTranslation } from '../i18n/I18nContext'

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

export default function Footer() {
  const { t } = useTranslation()

  const [showBackToTop, setShowBackToTop] = useState(false)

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

  const scrollToTop = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }, [])

  const navLinks = [
    { to: '/catalog', label: t('navigation.catalog') },
    { to: '/events', label: t('navigation.events') },
    { to: '/digital', label: t('navigation.digitalResources') },
    { to: '/about', label: t('common.about') },
    { to: '/faq', label: t('navigation.faq') },
    { to: '/ask-librarian', label: t('navigation.askALibrarian') },
    { to: '/donate', label: t('footer.donate') },
    { to: '/board-management', label: t('footer.boardMeetings') },
    { to: '/privacy', label: t('footer.privacy') },
    { to: '/terms', label: t('footer.terms') },
  ]

  const socialLinks = [
    { href: 'https://facebook.com/lakeshorelibrary', label: t('footer.facebook'), icon: Facebook },
    { href: 'https://instagram.com/lakeshorelibrary', label: t('footer.instagram'), icon: Instagram },
    { href: 'mailto:howdy@littleschitt.com', label: t('footer.emailUs'), icon: Mail },
  ]

  return (
    <>
      <footer
        id="footer"
        className="bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream py-6"
        role="contentinfo"
        aria-label={t('footer.footerNavigation')}
      >
        <div className="max-w-7xl mx-auto px-4 space-y-4">
          {/* Row 1: Status badge + contact + social icons */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* Status badge */}
              <span
                className={`inline-flex items-center gap-1.5 text-sm font-medium px-2.5 py-1 rounded-full ${
                  libraryStatus.isOpen
                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                    : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                }`}
                aria-label={libraryStatus.isOpen ? t('footer.libraryOpen') : t('footer.libraryClosed')}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    libraryStatus.isOpen ? 'bg-green-500' : 'bg-red-500'
                  }`}
                  aria-hidden="true"
                />
                {t(libraryStatus.statusKey, libraryStatus.statusParams) || libraryStatus.statusText}
              </span>

              {/* Phone */}
              <a
                href="tel:5551234567"
                className={`text-sm text-lsc-dark/80 dark:text-lsc-cream/80 hover:text-lsc-orange dark:hover:text-lsc-orange motion-safe:transition-colors ${focusRingClass}`}
              >
                (555) 123-4567
              </a>

              {/* Email */}
              <a
                href="mailto:howdy@littleschitt.com"
                className={`text-sm text-lsc-dark/80 dark:text-lsc-cream/80 hover:text-lsc-orange dark:hover:text-lsc-orange motion-safe:transition-colors ${focusRingClass}`}
              >
                howdy@littleschitt.com
              </a>
            </div>

            {/* Social icons */}
            <div className="flex items-center gap-1">
              {socialLinks.map(({ href, label, icon: SocialIcon }) => (
                <a
                  key={href}
                  href={href}
                  className={`p-2.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange motion-safe:transition-colors rounded-lg ${focusRingClass}`}
                  aria-label={label}
                  target={href.startsWith('mailto:') ? undefined : '_blank'}
                  rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                >
                  <SocialIcon aria-hidden="true" className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Row 2: Horizontal nav links */}
          <nav aria-label={t('footer.footerNavigation')}>
            <ul className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5">
              {navLinks.map(({ to, label }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className={`inline-block text-sm px-2 py-2.5 text-lsc-dark/80 dark:text-lsc-cream/80 hover:text-lsc-orange dark:hover:text-lsc-orange motion-safe:transition-colors rounded-lg ${focusRingClass}`}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Row 3: Copyright */}
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 text-center">
            {t('footer.copyright')}
          </p>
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
