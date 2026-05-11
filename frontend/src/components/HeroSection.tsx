/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Search, IdCard, Printer, DoorOpen, Wifi, ArrowRight, BookOpen } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { useBranding } from '@/contexts/BrandingContext'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'

interface HeroSectionProps {
  title?: string
  subtitle?: string
  onSearch?: (query: string) => void
  showSearchChips?: boolean
}

const HeroSection: React.FC<HeroSectionProps> = ({
  title,
  subtitle: _subtitle,
  onSearch,
  showSearchChips = true,
}) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const branding = useBranding()
  const { isFeatureEnabled } = useOrganizationFeatures()

  const displayTitle = branding.hero_title || title || t('home.hero.title')

  const subtitleOpening = t('home.hero.subtitle.opening') as string
  const subtitleClosing = t('home.hero.subtitle.closing') as string

  const handleSearch = () => {
    if (onSearch) {
      onSearch(searchQuery)
    } else if (searchQuery.trim()) {
      navigate(`/catalog?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  const highlights = [
    ...(isFeatureEnabled('front_desk_enabled') ? [{ icon: IdCard, label: t('home.hero.highlights.getCard'), link: '/get-started' }] : []),
    ...(isFeatureEnabled('meeting_rooms_enabled') ? [{ icon: DoorOpen, label: t('home.hero.highlights.bookSpace'), link: '/rooms' }] : []),
    ...(isFeatureEnabled('collection_management_enabled') ? [{ icon: Wifi, label: t('home.hero.highlights.borrowHotspot'), link: '/catalog?q=hotspot' }] : []),
    ...(isFeatureEnabled('front_desk_enabled') ? [{ icon: Printer, label: t('home.hero.highlights.printScan'), link: '/tech' }] : []),
  ]

  const quickChips = [
    ...(isFeatureEnabled('collection_management_enabled') ? [{ key: 'digitalResources', label: t('home.hero.chips.digitalResources'), link: '/digital' }] : []),
    ...(isFeatureEnabled('events_enabled') ? [{ key: 'upcomingEvents', label: t('home.hero.chips.upcomingEvents'), link: '/events' }] : []),
    ...(isFeatureEnabled('makerspace_enabled') ? [{ key: 'makerspaceHours', label: t('home.hero.chips.makerspaceHours'), link: '/makerspace' }] : []),
  ]

  return (
    <section className="relative max-w-5xl mx-auto pt-8 pb-4 px-6 rounded-2xl bg-gradient-to-b from-lsc-cream/30 via-lsc-cream/10 to-brand-50/40 dark:from-lsc-dark dark:via-lsc-dark dark:to-lsc-brown/60">
      {/* Decorative corner illustration */}
      <div className="absolute top-4 right-4 w-32 h-32 md:w-48 md:h-48 opacity-[0.06] dark:opacity-[0.04] pointer-events-none" aria-hidden="true">
        <svg viewBox="0 0 120 120" fill="currentColor" className="w-full h-full text-lsc-dark dark:text-lsc-cream">
          <path d="M20 100V20c0-5.5 4.5-10 10-10h25c2.8 0 5 2.2 5 5v80c0 2.8-2.2 5-5 5H30c-5.5 0-10-4.5-10-10z" />
          <path d="M65 100V20c0-5.5 4.5-10 10-10h25c2.8 0 5 2.2 5 5v80c0 2.8-2.2 5-5 5H75c-5.5 0-10-4.5-10-10z" opacity="0.7" />
          <path d="M25 95V25c0-2.8 2.2-5 5-5h20v80H30c-2.8 0-5-2.2-5-5z" opacity="0.4" />
        </svg>
      </div>

      {/* Editorial hero */}
      <div className="mb-16 motion-safe:animate-hero-fade-up-0">
        <p className="font-mono text-xs tracking-[0.2em] uppercase text-sage-600 dark:text-lsc-orange mb-6 motion-safe:animate-hero-fade-up-0">
          {t('home.hero.tagline')}
        </p>

        <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl text-lsc-dark dark:text-lsc-cream leading-[1.1] mb-8 motion-safe:animate-hero-fade-up-1">
          {displayTitle.split('<br/>').map((line, i) => (
            <React.Fragment key={i}>
              {line.split(/(<em>.*?<\/em>)/g).map((segment, j) => {
                const emMatch = /^<em>(.*?<\/em>)$/.exec(segment)
                if (emMatch?.[1]) {
                  return (
                    <span key={j} className="text-sage-600 dark:text-lsc-orange italic">
                      {emMatch[1].replace(/<\/em>$/, '')}
                    </span>
                  )
                }
                return <React.Fragment key={j}>{segment}</React.Fragment>
              })}
              {i < displayTitle.split('<br/>').length - 1 && <br />}
            </React.Fragment>
          ))}
        </h1>

        <div className="max-w-2xl space-y-4 motion-safe:animate-hero-fade-up-2">
          {subtitleOpening && (
            <p className="text-xl md:text-2xl font-serif font-bold text-lsc-dark/70 dark:text-lsc-cream/70 leading-snug">
              {subtitleOpening}
            </p>
          )}
          {subtitleClosing && (
            <p className="text-base md:text-lg text-earth-600 dark:text-earth-400 leading-relaxed">
              {subtitleClosing}
            </p>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 mb-12 motion-safe:animate-hero-fade-up-2">
        {highlights.map((item) => (
          <Link
            key={item.label}
            to={item.link}
            className="group inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-lsc-white/80 dark:bg-earth-800/50 border border-lsc-border dark:border-earth-700/50 hover:border-sage-400 dark:hover:border-lsc-orange/40 hover:bg-lsc-white dark:hover:bg-earth-800 motion-safe:transition-colors duration-300 no-underline"
          >
            <item.icon className="w-4 h-4 text-sage-600 dark:text-lsc-orange" aria-hidden="true" />
            <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 group-hover:text-lsc-dark dark:group-hover:text-lsc-cream">{item.label}</span>
            <ArrowRight className="w-3 h-3 text-earth-600 dark:text-earth-600 group-hover:text-sage-600 dark:group-hover:text-lsc-orange motion-safe:group-hover:translate-x-0.5 motion-safe:transition-all duration-300" aria-hidden="true" />
          </Link>
        ))}
      </div>

      {/* Search */}
      <div className="max-w-2xl motion-safe:animate-hero-fade-up-3">
        <h2 className="font-serif text-xl md:text-2xl text-lsc-dark dark:text-lsc-cream mb-4">
          {t('home.hero.searchLabel') || 'Explore our collection'}
        </h2>
        <div className="relative">
          <label htmlFor="search" className="sr-only">
            {t('home.hero.searchLabel')}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-earth-600 dark:text-earth-400" aria-hidden="true" />
            </div>
            <input
              type="search"
              id="search"
              className="block w-full pl-14 pr-32 py-5 rounded-xl border border-lsc-border dark:border-earth-700/50 bg-lsc-white dark:bg-earth-800/30 text-lsc-dark dark:text-lsc-cream placeholder:text-earth-600 dark:placeholder:text-earth-400 focus:ring-2 focus:ring-sage-500 dark:focus:ring-lsc-orange focus:border-sage-400 dark:focus:border-lsc-orange/50 focus:outline-none motion-safe:transition-colors duration-300"
              placeholder={t('home.hero.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <button
              onClick={handleSearch}
              type="button"
              className="absolute right-3 top-3 bottom-3 px-6 bg-lsc-dark dark:bg-lsc-cream hover:bg-lsc-dark/90 dark:hover:bg-lsc-cream/90 text-white dark:text-lsc-dark rounded-xl font-medium motion-safe:transition-colors duration-300 motion-safe:active:scale-95"
            >
              {t('home.hero.searchButton')}
            </button>
          </div>
        </div>

        {showSearchChips && (
          <div className="mt-4 pb-4 lg:pb-0 flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs tracking-wider text-lsc-dark dark:text-earth-300 uppercase">
              {t('home.hero.tryLabel')}
            </span>
            {quickChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => navigate(chip.link)}
                className="text-xs font-medium px-3 py-2.5 min-h-[44px] rounded-lg bg-lsc-white dark:bg-earth-800 hover:bg-sage-100 dark:hover:bg-earth-700 text-lsc-dark dark:text-earth-200 border border-sage-200 dark:border-earth-600 hover:border-sage-300 dark:hover:border-earth-500 motion-safe:transition-colors duration-300"
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Seasonal reading program callout */}
      <div className="mt-8 p-4 rounded-xl bg-sage-50/50 dark:bg-sage-900/20 border border-sage-200/50 dark:border-sage-800/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-sage-100 dark:bg-sage-800/40 flex items-center justify-center flex-shrink-0">
            <BookOpen className="w-5 h-5 text-sage-600 dark:text-sage-400" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
              {t('home.hero.readingProgram.title') || 'Summer Reading Challenge'}
            </p>
            <p className="text-xs text-earth-600 dark:text-earth-400 mt-0.5">
              {t('home.hero.readingProgram.subtitle') || 'Sign up for our summer reading program and earn prizes all season long.'}
            </p>
          </div>
          <Link
            to="/programs"
            className="flex-shrink-0 text-xs font-medium px-3 py-2 rounded-lg bg-sage-600 dark:bg-sage-700 text-white hover:bg-sage-700 dark:hover:bg-sage-600 transition-colors"
          >
            {t('home.hero.readingProgram.cta') || 'Sign Up'}
          </Link>
        </div>
      </div>
    </section>
  )
}

export default HeroSection
