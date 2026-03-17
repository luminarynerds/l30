import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, IdCard, Printer, DoorOpen, Wifi, ArrowRight } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'

interface HeroSectionProps {
  title?: string
  subtitle?: string
  onSearch?: (query: string) => void
  showSearchChips?: boolean
}

const HeroSection: React.FC<HeroSectionProps> = ({
  title,
  subtitle,
  onSearch,
  showSearchChips = true,
}) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')

  const displayTitle = title ?? t('home.hero.title')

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
    { icon: IdCard, label: t('home.hero.highlights.getCard'), link: '/card-application' },
    { icon: DoorOpen, label: t('home.hero.highlights.bookSpace'), link: '/rooms' },
    { icon: Wifi, label: t('home.hero.highlights.borrowHotspot'), link: '/catalog?q=hotspot' },
    { icon: Printer, label: t('home.hero.highlights.printScan'), link: '/guides/wireless-printing' },
  ]

  const quickChips = [
    { key: 'digitalResources', label: t('home.hero.chips.digitalResources'), link: '/digital' },
    { key: 'upcomingEvents', label: t('home.hero.chips.upcomingEvents'), link: '/events' },
    { key: 'makerspaceHours', label: t('home.hero.chips.makerspaceHours'), link: '/makerspace' },
  ]

  return (
    <section className="relative max-w-5xl mx-auto pt-8 pb-4">
      {/* Editorial hero */}
      <div className="mb-16 motion-safe:animate-hero-fade-up-0">
        <p className="font-mono text-xs tracking-[0.2em] uppercase text-sage-600 dark:text-brand-accent mb-6 motion-safe:animate-hero-fade-up-0">
          {t('home.hero.tagline')}
        </p>

        <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl text-brand-dark dark:text-brand-cream leading-[1.1] mb-8 motion-safe:animate-hero-fade-up-1">
          {displayTitle.split('<br/>').map((line, i) => (
            <React.Fragment key={i}>
              {line.split(/(<em>.*?<\/em>)/g).map((segment, j) => {
                const emMatch = /^<em>(.*?<\/em>)$/.exec(segment)
                if (emMatch) {
                  return (
                    <span key={j} className="text-sage-600 dark:text-brand-accent italic">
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
            <p className="text-xl md:text-2xl font-serif font-bold text-sage-700 dark:text-brand-accent leading-snug">
              {subtitleOpening}
            </p>
          )}
          {subtitleClosing && (
            <p className="text-base md:text-lg text-earth-500 dark:text-earth-400 leading-relaxed">
              {subtitleClosing}
            </p>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 mb-12 motion-safe:animate-hero-fade-up-2">
        {highlights.map((item) => (
          <button
            key={item.label}
            onClick={() => navigate(item.link)}
            className="group inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/80 dark:bg-earth-800/50 border border-earth-200 dark:border-earth-700/50 hover:border-sage-400 dark:hover:border-brand-accent/40 hover:bg-white dark:hover:bg-earth-800 transition-all duration-300 cursor-pointer"
          >
            <item.icon className="w-4 h-4 text-sage-600 dark:text-brand-accent" aria-hidden="true" />
            <span className="text-sm font-medium text-earth-700 dark:text-earth-200 group-hover:text-brand-dark dark:group-hover:text-brand-cream">{item.label}</span>
            <ArrowRight className="w-3 h-3 text-earth-400 dark:text-earth-500 group-hover:text-sage-600 dark:group-hover:text-brand-accent group-hover:translate-x-0.5 transition-all duration-300" aria-hidden="true" />
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="max-w-2xl motion-safe:animate-hero-fade-up-3">
        <h2 className="font-serif text-xl md:text-2xl text-brand-dark dark:text-brand-cream mb-4">
          {t('home.hero.searchLabel') || 'Explore our collection'}
        </h2>
        <div className="relative">
          <label htmlFor="search" className="sr-only">
            {t('home.hero.searchLabel')}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-earth-500 dark:text-earth-400" />
            </div>
            <input
              type="search"
              id="search"
              className="block w-full pl-14 pr-32 py-5 rounded-2xl border border-earth-200 dark:border-earth-700/50 bg-white dark:bg-earth-800/30 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-sage-500 dark:focus:ring-brand-accent focus:border-sage-400 dark:focus:border-brand-accent/50 focus:outline-none transition-all duration-300"
              placeholder={t('home.hero.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <button
              onClick={handleSearch}
              className="absolute right-3 top-3 bottom-3 px-6 bg-sage-500 dark:bg-brand-accent/90 hover:bg-sage-600 dark:hover:bg-brand-accent text-white dark:text-brand-dark rounded-xl font-medium transition-all duration-300 active:scale-95"
            >
              {t('home.hero.searchButton')}
            </button>
          </div>
        </div>

        {showSearchChips && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs tracking-wider text-earth-500 uppercase">
              {t('home.hero.tryLabel')}
            </span>
            {quickChips.map((chip) => (
              <button
                key={chip.key}
                onClick={() => navigate(chip.link)}
                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-sage-50 dark:bg-brand-accent/10 hover:bg-sage-100 dark:hover:bg-brand-accent/20 text-sage-600 dark:text-brand-accent border border-sage-200 dark:border-brand-accent/10 hover:border-sage-300 dark:hover:border-brand-accent/25 transition-all duration-300"
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default HeroSection
