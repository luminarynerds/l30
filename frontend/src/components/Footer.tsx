/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ChevronUp, Heart } from 'lucide-react'
import { FooterCarbonBadge } from './FooterCarbonBadge'
import LanguageSwitcher from './LanguageSwitcher'
import { FooterAddress } from './footer/FooterAddress'
import { FooterSocialLinks } from './footer/FooterSocialLinks'
import { FooterNewsletterForm } from './footer/FooterNewsletterForm'
import { FooterDemoNotice } from './footer/FooterDemoNotice'
import { JsonLdLibrary } from './footer/JsonLdLibrary'
import { useTranslation } from '../i18n/I18nContext'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'

export default function Footer() {
  const { t } = useTranslation()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const [showBackToTop, setShowBackToTop] = useState(false)

  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 400)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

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
    { to: '/transparency', label: t('footer.transparency', 'Transparency') },
  ]

  const legalLinks = [
    { to: '/privacy', label: t('footer.privacy') },
    { to: '/terms', label: t('footer.terms') },
    { to: '/accessibility', label: t('footer.accessibility') },
    { to: '/security', label: t('footer.security', 'Security') },
    { to: '/status', label: t('footer.status') },
    ...(isFeatureEnabled('indie_platform_enabled') ? [{ to: '/indie/dmca', label: t('footer.dmcaNotice') }] : []),
  ]

  const linkColumns = [
    { heading: t('footer.services'), links: mainLinks },
    { heading: t('footer.about'), links: aboutLinks },
    { heading: t('footer.legal'), links: legalLinks },
  ]

  return (
    <>
      <footer
        id="footer"
        className="bg-[#111111] text-[#A8A8A2] border-t border-[#E2E2DE] dark:border-[#333330]"
        role="contentinfo"
        aria-label={t('footer.footerNavigation')}
      >
        <JsonLdLibrary />
        <div className="max-w-7xl mx-auto px-4 py-10 sm:py-12">
          <div className="flex flex-wrap items-start justify-between gap-4 sm:gap-6 mb-8 sm:mb-10">
            <FooterAddress />
            <FooterSocialLinks />
          </div>

          <nav aria-label={t('footer.footerNavigation')}>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8 mb-8 sm:mb-10">
              {linkColumns.map(({ heading, links }) => (
                <div key={heading}>
                  <h2 className="text-xs font-medium uppercase tracking-wider text-[#908F89] mb-3">{heading}</h2>
                  <ul className="space-y-2">
                    {links.map(({ to, label }) => (
                      <li key={to}>
                        <Link to={to} className="text-sm text-[#A8A8A2] hover:text-white transition-colors min-h-[44px] inline-flex items-center">
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </nav>

          <FooterNewsletterForm />

          <div className="border-t border-[#2A2A28] pt-6 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Heart aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light shrink-0" />
              <p className="text-sm text-[#A8A8A2]">{t('footer.donateMessage')}</p>
            </div>
            <Link
              to="/donate"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-rose hover:bg-status-warning-600 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              {t('footer.donate')}
            </Link>
          </div>

          <FooterDemoNotice />

          <div className="border-t border-[#2A2A28] pt-6 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#908F89] font-mono">{t('footer.copyright')}</p>
            <div className="dark flex items-center gap-3">
              <LanguageSwitcher />
              <FooterCarbonBadge />
            </div>
          </div>
        </div>
      </footer>

      <button
        onClick={scrollToTop}
        className={`fixed bottom-20 right-4 p-2.5 min-w-[44px] min-h-[44px] rounded-lg bg-lsc-white dark:bg-[#111111] text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-[#333330] hover:border-lsc-rose dark:hover:border-[#A86060] shadow-md z-30 transition-all duration-200 ${
          showBackToTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
        aria-label={t('footer.backToTop')}
      >
        <ChevronUp aria-hidden="true" className="w-4 h-4" />
      </button>
    </>
  )
}
