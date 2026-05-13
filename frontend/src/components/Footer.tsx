/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { FooterCarbonBadge } from "./FooterCarbonBadge"
import LanguageSwitcher from "./LanguageSwitcher"
import { useState, useEffect, useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ChevronUp, Heart, Mail, Rss } from 'lucide-react'
import { useBranding } from '@/contexts/BrandingContext'
import { subscribeToNewsletter } from '@/api/marketing-api'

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
import { getIsOpen } from '@/api/domains/content/homepage-content-api'

function formatTo12Hour(time: string): string {
  const parts = time.split(':').map(Number)
  const h = parts[0] ?? 0
  const m = parts[1] ?? 0
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return m === 0 ? `${hour12} ${suffix}` : `${hour12}:${String(m).padStart(2, '0')} ${suffix}`
}

type SubscribeStatus = 'idle' | 'submitting' | 'success' | 'error'

export default function Footer() {
  const branding = useBranding()
  const { t } = useTranslation()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const [showBackToTop, setShowBackToTop] = useState(false)
  const [email, setEmail] = useState('')
  const [subscribeStatus, setSubscribeStatus] = useState<SubscribeStatus>('idle')

  const { data: openStatus } = useQuery({
    queryKey: ['library-is-open'],
    queryFn: getIsOpen,
    staleTime: 60_000,
    refetchInterval: 60_000,
  })

  const libraryStatus = (() => {
    if (!openStatus) return { isOpen: false, statusText: '', statusKey: 'home.hours.closed', statusParams: {} as Record<string, string> }
    if (openStatus.is_open) {
      const time = openStatus.closes_at ? formatTo12Hour(openStatus.closes_at) : ''
      return { isOpen: true, statusText: `Open until ${time}`, statusKey: 'footer.openUntil', statusParams: { time } }
    }
    const time = openStatus.opens_at ? formatTo12Hour(openStatus.opens_at) : ''
    return { isOpen: false, statusText: `Opens at ${time}`, statusKey: 'footer.opensAt', statusParams: { time } }
  })()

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

  const handleSubscribe = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || subscribeStatus === 'submitting') return
    setSubscribeStatus('submitting')
    try {
      await subscribeToNewsletter({ email, consent_source: 'newsletter_form' })
      setSubscribeStatus('success')
      setEmail('')
    } catch {
      setSubscribeStatus('error')
    }
  }, [email, subscribeStatus])

  const mainLinks = [
    ...(isFeatureEnabled('collection_management_enabled') ? [{ to: '/catalog', label: t('navigation.catalog') }] : []),
    ...(isFeatureEnabled('events_enabled') ? [{ to: '/events', label: t('navigation.events') }] : []),
    ...(isFeatureEnabled('collection_management_enabled') ? [{ to: '/digital', label: t('navigation.digitalResources') }] : []),
    ...(isFeatureEnabled('meeting_rooms_enabled') ? [{ to: '/rooms', label: t('navigation.rooms') }] : []),
    { to: '/ask-librarian', label: t('navigation.askALibrarian') },
  ]

  const aboutLinks = [
    { to: '/about', label: t('common.about') },
    { to: '/branches', label: t('navigation.hoursAndLocations') },
    { to: '/help', label: t('footer.helpCenter') },
    { to: '/careers', label: t('footer.careers') },
    ...(isFeatureEnabled('board_features_enabled') ? [{ to: '/board/meetings', label: t('footer.boardMeetings') }] : []),
  ]

  const legalLinks = [
    { to: '/privacy', label: t('footer.privacy') },
    { to: '/terms', label: t('footer.terms') },
    { to: '/accessibility', label: t('footer.accessibility') },
    { to: '/status', label: t('footer.status') },
    ...(isFeatureEnabled('indie_platform_enabled') ? [{ to: '/indie/dmca', label: t('footer.dmcaNotice') }] : []),
  ]

  type SocialLink = { href: string; label: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; verify: boolean }
  const socialLinks: SocialLink[] = [
    ...(branding.bluesky_url ? [{ href: branding.bluesky_url, label: 'Bluesky', icon: BlueskyIcon, verify: true }] : []),
    ...(branding.mastodon_url ? [{ href: branding.mastodon_url, label: 'Mastodon', icon: MastodonIcon, verify: true }] : []),
    { href: '/api/v1/blog/feed', label: t('footer.rss'), icon: Rss, verify: false },
    ...(branding.contact_email ? [{ href: `mailto:${branding.contact_email}`, label: t('footer.emailUs'), icon: Mail, verify: false }] : []),
  ]

  const jsonLd = useMemo(() => {
    const sameAs = [branding.bluesky_url, branding.mastodon_url].filter(Boolean)
    const hasAddress = branding.address_line1 || branding.city
    return {
      '@context': 'https://schema.org',
      '@type': 'Library',
      name: branding.library_name,
      ...(branding.domain ? { url: branding.domain } : {}),
      ...(branding.phone ? { telephone: branding.phone } : {}),
      ...(branding.contact_email ? { email: branding.contact_email } : {}),
      ...(hasAddress
        ? {
            address: {
              '@type': 'PostalAddress',
              ...(branding.address_line1 ? { streetAddress: branding.address_line1 } : {}),
              ...(branding.city ? { addressLocality: branding.city } : {}),
              ...(branding.state ? { addressRegion: branding.state } : {}),
              ...(branding.zip_code ? { postalCode: branding.zip_code } : {}),
            },
          }
        : {}),
      ...(sameAs.length ? { sameAs } : {}),
    }
  }, [branding])

  const phoneHref = branding.phone ? `tel:${branding.phone.replace(/[^+\d]/g, '')}` : ''
  const showAddress = Boolean(branding.address_line1 || branding.address_line2 || branding.city)

  return (
    <>
      <footer
        id="footer"
        className="bg-[#111111] text-[#A8A8A2] border-t border-[#E2E2DE] dark:border-[#333330]"
        role="contentinfo"
        aria-label={t('footer.footerNavigation')}
      >
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <div className="max-w-7xl mx-auto px-4 py-10 sm:py-12">
          {/* Top row: branding + status */}
          <div className="flex flex-wrap items-start justify-between gap-4 sm:gap-6 mb-8 sm:mb-10">
            <address className="not-italic">
              <span className="font-semibold text-base tracking-tight text-white">{t('components.footer.l30Library')}</span>
              <div className="flex items-center gap-2 mt-2">
                <Link
                  to="/branches#hours"
                  className="group inline-flex items-center gap-1.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose"
                  aria-label={t('footer.viewHours')}
                >
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-mono transition-colors ${
                      libraryStatus.isOpen ? 'text-[#4ADE80] group-hover:text-[#6EE7A0]' : 'text-[#E8836A] group-hover:text-[#F4A187]'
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
                </Link>
              </div>
              {branding.phone && (
                <p className="text-xs text-[#908F89] mt-1 font-mono">
                  <a
                    href={phoneHref}
                    className="hover:text-white transition-colors"
                    aria-label={t('footer.callPhone', { phone: branding.phone })}
                  >
                    {branding.phone}
                  </a>
                </p>
              )}
              {showAddress && (
                <p className="text-xs text-[#908F89] mt-1 font-mono not-italic">
                  {branding.address_line1 && <span>{branding.address_line1}</span>}
                  {branding.address_line1 && (branding.address_line2 || branding.city) && <br />}
                  {branding.address_line2
                    ? <span>{branding.address_line2}</span>
                    : (branding.city && (
                        <span>
                          {branding.city}{branding.state ? `, ${branding.state}` : ''}{branding.zip_code ? ` ${branding.zip_code}` : ''}
                        </span>
                      ))}
                </p>
              )}
            </address>

            {socialLinks.length > 0 && (
              <div className="flex items-center gap-1">
                {socialLinks.map(({ href, label, icon: SocialIcon, verify }) => {
                  const isMail = href.startsWith('mailto:')
                  return (
                    <a
                      key={href}
                      href={href}
                      className="p-2 text-[#908F89] hover:text-white transition-colors min-w-[44px] min-h-[44px] inline-flex items-center justify-center"
                      aria-label={label}
                      target={isMail ? undefined : '_blank'}
                      rel={isMail ? undefined : (verify ? 'me noopener noreferrer' : 'noopener noreferrer')}
                    >
                      <SocialIcon aria-hidden="true" className="w-4 h-4" />
                    </a>
                  )
                })}
              </div>
            )}
          </div>

          {/* Link columns */}
          <nav aria-label={t('footer.footerNavigation')}>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8 mb-8 sm:mb-10">
              <div>
                <h2 className="text-xs font-medium uppercase tracking-wider text-[#908F89] mb-3">{t('footer.services')}</h2>
                <ul className="space-y-2">
                  {mainLinks.map(({ to, label }) => (
                    <li key={to}>
                      <Link to={to} className="text-sm text-[#A8A8A2] hover:text-white transition-colors min-h-[44px] inline-flex items-center">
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
                      <Link to={to} className="text-sm text-[#A8A8A2] hover:text-white transition-colors min-h-[44px] inline-flex items-center">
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
                      <Link to={to} className="text-sm text-[#A8A8A2] hover:text-white transition-colors min-h-[44px] inline-flex items-center">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </nav>

          {/* Newsletter signup */}
          <div className="border-t border-[#2A2A28] pt-6 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
              <div className="flex items-center gap-3 sm:flex-1">
                <Mail aria-hidden="true" className="w-5 h-5 text-[#A8A8A2] shrink-0" />
                <div>
                  <p className="text-sm text-white font-medium">{t('footer.stayUpdated')}</p>
                  <p className="text-xs text-[#908F89] mt-0.5">{t('footer.newsletterDesc')}</p>
                </div>
              </div>
              <form onSubmit={handleSubscribe} className="flex gap-2 w-full sm:w-auto sm:max-w-md" noValidate>
                <label htmlFor="footer-newsletter-email" className="sr-only">{t('footer.emailPlaceholder')}</label>
                <input
                  id="footer-newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('footer.emailPlaceholder')}
                  disabled={subscribeStatus === 'submitting'}
                  aria-describedby="footer-newsletter-status"
                  className="flex-1 min-w-0 bg-[#1a1a1a] text-white text-sm px-3 py-2 rounded-lg border border-[#2A2A28] placeholder:text-[#6B6B66] focus:outline-none focus:border-lsc-rose disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={subscribeStatus === 'submitting' || !email}
                  className="px-4 py-2 bg-lsc-rose hover:bg-status-warning-600 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {subscribeStatus === 'submitting' ? t('footer.subscribing') : t('footer.subscribe')}
                </button>
              </form>
            </div>
            <p
              id="footer-newsletter-status"
              role="status"
              aria-live="polite"
              className="text-xs mt-2 min-h-[1rem]"
            >
              {subscribeStatus === 'success' && <span className="text-[#4ADE80]">{t('footer.subscribeSuccess')}</span>}
              {subscribeStatus === 'error' && <span className="text-[#E8836A]">{t('footer.subscribeError')}</span>}
            </p>
          </div>

          {/* Donate callout */}
          <div className="border-t border-[#2A2A28] pt-6 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Heart aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light shrink-0" />
              <p className="text-sm text-[#A8A8A2]">
                {t('footer.donateMessage')}
              </p>
            </div>
            <Link
              to="/donate"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-rose hover:bg-status-warning-600 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              {t('footer.donate')}
            </Link>
          </div>

          {/* Demo notice (gated on branding.is_demo) */}
          {branding.is_demo && (
            <div className="border-t border-[#2A2A28] pt-4 pb-4">
              <p className="text-xs text-[#908F89]">
                {t('footer.demoNotice')}{' '}
                {isFeatureEnabled('collection_management_enabled') && (
                  <Link to="/catalog" className="text-[#A8A8A2] hover:text-white transition-colors underline">
                    {t('footer.exploreAsPatron')}
                  </Link>
                )}
                {isFeatureEnabled('collection_management_enabled') && ' · '}
                <Link to="/demo/dashboard" className="text-[#A8A8A2] hover:text-white transition-colors underline">
                  {t('footer.imADirector')}
                </Link>
              </p>
            </div>
          )}

          {/* Copyright + language + carbon */}
          <div className="border-t border-[#2A2A28] pt-6 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#908F89] font-mono">
              {t('footer.copyright')}
            </p>
            <div className="flex items-center gap-3">
              <LanguageSwitcher />
              <FooterCarbonBadge />
            </div>
          </div>
        </div>
      </footer>

      {/* Back to Top */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-20 right-4 p-2.5 min-w-[44px] min-h-[44px] rounded-lg bg-lsc-white dark:bg-[#111111] text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-[#333330] hover:border-lsc-rose dark:hover:border-[#A86060] shadow-md z-30 transition-all duration-200 ${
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
