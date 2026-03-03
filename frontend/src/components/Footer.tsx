import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChevronUp, Mail } from 'lucide-react'

const BlueskyIcon = ({ className, ...props }: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} {...props}>
    <path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.785 2.627 3.601 3.476 6.153 3.13-4.4.647-8.28 2.757-3.6 9.42C7.5 28 17.5 18.5 12 10.8Zm0 0c1.087-2.114 4.046-6.053 6.798-7.995C21.434.944 22.439 1.266 23.098 1.565 23.861 1.908 24 3.08 24 3.768c0 .69-.378 5.65-.624 6.479-.785 2.627-3.601 3.476-6.153 3.13 4.4.647 8.28 2.757 3.6 9.42C16.5 28 6.5 18.5 12 10.8Z" />
  </svg>
)

const MastodonIcon = ({ className, ...props }: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} {...props}>
    <path d="M23.268 5.313c-.35-2.578-2.617-4.61-5.304-5.004C17.51.242 15.792 0 11.813 0h-.03c-3.98 0-4.835.242-5.288.309C3.882.692 1.496 2.518.917 5.127.64 6.412.61 7.837.661 9.143c.074 1.874.088 3.745.26 5.611.118 1.24.325 2.47.62 3.68.55 2.237 2.777 4.098 4.96 4.857 2.336.792 4.849.923 7.256.38.265-.061.527-.132.786-.213.585-.184 1.27-.39 1.774-.753a.057.057 0 0 0 .023-.043v-1.809a.052.052 0 0 0-.02-.041.053.053 0 0 0-.046-.01 20.282 20.282 0 0 1-4.709.547c-2.73 0-3.463-1.284-3.674-1.818a5.593 5.593 0 0 1-.319-1.433.053.053 0 0 1 .066-.054 19.648 19.648 0 0 0 4.636.536c.562 0 1.124-.012 1.68-.047 2.11-.134 4.356-.413 4.737-3.636.015-.13.032-.263.032-.398 0-.12.048-2.585-.003-3.393ZM19.636 13.19H16.64V7.564c0-1.19-.494-1.793-1.488-1.793-1.097 0-1.646.717-1.646 2.134v2.926h-2.976V7.905c0-1.417-.55-2.134-1.646-2.134-.994 0-1.489.604-1.489 1.793v5.625H4.364V7.362c0-1.19.303-2.135.91-2.834.627-.7 1.447-1.058 2.464-1.058 1.177 0 2.067.45 2.654 1.35L12 6.878l1.608-2.058c.587-.9 1.477-1.35 2.654-1.35 1.017 0 1.837.359 2.464 1.058.607.7.91 1.644.91 2.834v5.828Z" />
  </svg>
)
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
    { to: '/board/meetings', label: t('footer.boardMeetings') },
    { to: '/privacy', label: t('footer.privacy') },
    { to: '/status', label: t('footer.status') },
  ]

  const socialLinks = [
    { href: 'https://bsky.app/profile/littleschitt.com', label: 'Bluesky', icon: BlueskyIcon },
    { href: 'https://mastodon.social/@littleschitt', label: 'Mastodon', icon: MastodonIcon },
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
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 text-center">
            {t('footer.copyright')}
          </p>
        </div>
      </footer>

      {/* Back to Top Button */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-20 right-4 p-3 rounded-full bg-lsc-orange text-white shadow-lg z-30 ${focusRingClass} transition-all duration-300 ${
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
