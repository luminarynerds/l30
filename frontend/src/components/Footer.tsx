import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChevronUp, Heart, Mail } from 'lucide-react'
import { useLibraryInfo } from '@/contexts/LibraryInfoContext'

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
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'

// Library hours configuration
const LIBRARY_HOURS = {
  0: { open: 9, close: 20 },
  1: { open: 9, close: 20 },
  2: { open: 9, close: 20 },
  3: { open: 9, close: 20 },
  4: { open: 9, close: 20 },
  5: { open: 10, close: 18 },
  6: { open: 10, close: 18 },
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
    return { isOpen: true, statusText: `Open until ${time}`, statusKey: 'footer.openUntil', statusParams: { time } }
  } else {
    if (hour < hours.open) {
      const time = formatTime(hours.open)
      return { isOpen: false, statusText: `Opens at ${time}`, statusKey: 'footer.opensAt', statusParams: { time } }
    }
    const nextDay = (day + 1) % 7
    const nextHours = LIBRARY_HOURS[nextDay as keyof typeof LIBRARY_HOURS]
    const time = formatTime(nextHours.open)
    if (nextDay === (day + 1) % 7) {
      return { isOpen: false, statusText: `Opens tomorrow at ${time}`, statusKey: 'footer.opensTomorrow', statusParams: { time } }
    }
    return { isOpen: false, statusText: `Opens ${DAY_NAMES[nextDay] ?? ''} at ${time}`, statusKey: 'footer.opensOnDay', statusParams: { day: DAY_NAMES[nextDay] ?? '', time } }
  }
}

export default function Footer() {
  const { t } = useTranslation()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const { library } = useLibraryInfo()
  const [showBackToTop, setShowBackToTop] = useState(false)
  const libraryStatus = useMemo(() => getLibraryStatus(), [])

  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 400)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const mainLinks = [
    { to: '/catalog', label: t('navigation.catalog') },
    ...(isFeatureEnabled('events_enabled') ? [{ to: '/events', label: t('navigation.events') }] : []),
    { to: '/digital', label: t('navigation.digitalResources') },
    ...(isFeatureEnabled('meeting_rooms_enabled') ? [{ to: '/rooms', label: t('navigation.rooms') }] : []),
    { to: '/ask-librarian', label: t('navigation.askALibrarian') },
  ]

  const aboutLinks = [
    { to: '/about', label: t('common.about') },
    { to: '/branches', label: t('navigation.hoursAndLocations') },
    { to: '/help', label: 'Help Center' },
    { to: '/careers', label: t('footer.careers') },
    ...(isFeatureEnabled('board_features_enabled') ? [{ to: '/board/meetings', label: t('footer.boardMeetings') }] : []),
  ]

  const legalLinks = [
    { to: '/privacy', label: t('footer.privacy') },
    { to: '/terms', label: t('footer.terms') },
    { to: '/accessibility', label: t('footer.accessibility') },
    { to: '/status', label: t('footer.status') },
    { to: '/indie/dmca', label: t('footer.dmcaNotice') },
  ]

  const socialLinks = [
    ...(library.social.bluesky ? [{ href: library.social.bluesky, label: 'Bluesky', icon: BlueskyIcon }] : []),
    ...(library.social.mastodon ? [{ href: library.social.mastodon, label: 'Mastodon', icon: MastodonIcon }] : []),
    ...(library.social.facebook ? [{ href: library.social.facebook, label: 'Facebook', icon: Mail }] : []),
    { href: `mailto:${library.contact.contact_email || library.contact.email || ''}`, label: t('footer.emailUs'), icon: Mail },
  ]

  return (
    <>
      <footer
        id="footer"
        className="bg-[#111111] text-[#A8A8A2] border-t border-[#E2E2DE] dark:border-[#333330]"
        role="contentinfo"
        aria-label={t('footer.footerNavigation')}
      >
        <div className="max-w-7xl mx-auto px-4 py-10 sm:py-12">
          {/* Top row: branding + status */}
          <div className="flex flex-wrap items-start justify-between gap-4 sm:gap-6 mb-8 sm:mb-10">
            <div>
              <span className="font-semibold text-base tracking-tight" style={{ color: '#FFFFFF' }}>{library.name}</span>
              <div className="flex items-center gap-2 mt-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-mono ${
                    libraryStatus.isOpen ? 'text-[#4ADE80]' : 'text-[#E8836A]'
                  }`}
                  role="status"
                  aria-live="polite"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${libraryStatus.isOpen ? 'bg-[#4ADE80]' : 'bg-[#E8836A]'}`}
                    aria-hidden="true"
                  />
                  {t(libraryStatus.statusKey, libraryStatus.statusParams) || libraryStatus.statusText}
                </span>
              </div>
              <p className="text-xs text-[#908F89] mt-1 font-mono">{library.contact.phone}</p>
            </div>

            <div className="flex items-center gap-1">
              {socialLinks.map(({ href, label, icon: SocialIcon }) => (
                <a
                  key={href}
                  href={href}
                  className="p-2 text-[#908F89] hover:text-white transition-colors"
                  aria-label={label}
                  target={href.startsWith('mailto:') ? undefined : '_blank'}
                  rel={href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                >
                  <SocialIcon aria-hidden="true" className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          <nav aria-label={t('footer.footerNavigation')}>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8 mb-8 sm:mb-10">
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wider text-[#908F89] mb-3">{t('footer.services')}</h2>
                <ul className="space-y-2">
                  {mainLinks.map(({ to, label }) => (
                    <li key={to}>
                      <Link to={to} className="text-sm text-[#A8A8A2] hover:text-white transition-colors">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wider text-[#908F89] mb-3">{t('footer.about')}</h2>
                <ul className="space-y-2">
                  {aboutLinks.map(({ to, label }) => (
                    <li key={to}>
                      <Link to={to} className="text-sm text-[#A8A8A2] hover:text-white transition-colors">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wider text-[#908F89] mb-3">{t('footer.legal')}</h2>
                <ul className="space-y-2">
                  {legalLinks.map(({ to, label }) => (
                    <li key={to}>
                      <Link to={to} className="text-sm text-[#A8A8A2] hover:text-white transition-colors">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </nav>

          {/* Donate callout */}
          <div className="border-t border-[#2A2A28] pt-6 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Heart aria-hidden="true" className="w-5 h-5 text-rose-400 shrink-0" />
              <p className="text-sm text-[#A8A8A2]">
                {t('footer.donateMessage')}
              </p>
            </div>
            <Link
              to="/donate"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              {t('footer.donate')}
            </Link>
          </div>

          {/* Copyright */}
          <div className="border-t border-[#2A2A28] pt-6">
            <p className="text-xs text-[#908F89] font-mono">
              &copy; {new Date().getFullYear()} {library.copyright_holder || library.name}
            </p>
          </div>
        </div>
      </footer>

      {/* Back to Top */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-20 right-4 p-2.5 rounded-lg bg-lsc-white dark:bg-[#111111] text-lsc-dark dark:text-white border border-lsc-border dark:border-[#333330] hover:border-lsc-orange dark:hover:border-[#A86060] shadow-md z-30 transition-all duration-200 ${
          showBackToTop
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
        aria-label={t('footer.backToTop')}
      >
        <ChevronUp aria-hidden="true" className="w-4 h-4" />
      </button>
    </>
  )
}
