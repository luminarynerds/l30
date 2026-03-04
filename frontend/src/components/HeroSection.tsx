import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, IdCard, Printer, DoorOpen, Wifi } from 'lucide-react'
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

  // Use translated defaults if no props provided
  const displayTitle = title ?? t('home.hero.title')
  const displaySubtitle = subtitle ?? t('home.hero.subtitle')

  // Get subtitle paragraphs - handle both old string format and new object format
  const subtitleOpening = typeof displaySubtitle === 'string'
    ? displaySubtitle
    : displaySubtitle?.opening || ''
  const subtitleOfferings = typeof displaySubtitle !== 'string'
    ? displaySubtitle?.offerings || ''
    : ''
  const subtitleClosing = typeof displaySubtitle !== 'string'
    ? displaySubtitle?.closing || ''
    : ''

  const handleSearch = () => {
    if (onSearch) {
      onSearch(searchQuery)
    }
  }

  const highlights = [
    { icon: IdCard, label: 'Get a Library Card', link: '/guides/library-card' },
    { icon: Printer, label: 'Printing', link: '/guides/wireless-printing' },
    { icon: DoorOpen, label: 'Book a Room', link: '/rooms' },
    { icon: Wifi, label: 'Free WiFi', link: '/wifi' },
  ]

  // Quick chips that navigate directly to relevant pages
  const quickChips = [
    { key: 'digitalResources', label: t('home.hero.chips.digitalResources'), link: '/digital' },
    { key: 'upcomingEvents', label: t('home.hero.chips.upcomingEvents'), link: '/events' },
    { key: 'makerspaceHours', label: t('home.hero.chips.makerspaceHours'), link: '/makerspace' },
  ]

  return (
    <section className="text-center max-w-3xl mx-auto mb-12">
      {/* Small-town flair badge */}
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-lsc-orange/10 dark:bg-lsc-orange/20 text-lsc-orange dark:text-lsc-orange-light text-xs font-semibold tracking-wide uppercase mb-5">
        <span className="w-1.5 h-1.5 rounded-full bg-lsc-orange dark:bg-lsc-orange-light animate-pulse" />
        Celebrating Women's History Month
      </div>

      <h1 className="text-4xl md:text-5xl font-bold text-lsc-dark dark:text-lsc-cream mb-4 font-serif leading-tight">
        {displayTitle.split('<br/>').map((line, i) => (
          <React.Fragment key={i}>
            {line.split(/(<em>.*?<\/em>)/g).map((segment, j) => {
              const emMatch = /^<em>(.*?)<\/em>$/.exec(segment)
              if (emMatch) {
                return (
                  <span key={j} className="text-lsc-orange dark:text-lsc-orange-light animate-hero-shimmer">
                    {emMatch[1]}
                  </span>
                )
              }
              return <React.Fragment key={j}>{segment}</React.Fragment>
            })}
            {i < displayTitle.split('<br/>').length - 1 && <br />}
          </React.Fragment>
        ))}
      </h1>
      <div className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-8 text-lg max-w-2xl mx-auto space-y-3">
        {/* Opening paragraph */}
        {subtitleOpening && (
          <p className="motion-safe:animate-hero-fade-up-0 motion-reduce:opacity-100">
            {subtitleOpening}
          </p>
        )}

        {/* Offerings paragraph */}
        {subtitleOfferings && (
          <p className="motion-safe:animate-hero-fade-up-1 motion-reduce:opacity-100">
            {subtitleOfferings}
          </p>
        )}

        {/* Closing paragraph */}
        {subtitleClosing && (
          <p className="motion-safe:animate-hero-fade-up-2 motion-reduce:opacity-100">
            {subtitleClosing}
          </p>
        )}

        {/* Fallback: if subtitle is still a string (old format), display it */}
        {!subtitleOpening && typeof displaySubtitle === 'string' && (
          <React.Fragment>
            {displaySubtitle.split('<br/>').map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < displaySubtitle.split('<br/>').length - 1 && <br />}
              </React.Fragment>
            ))}
          </React.Fragment>
        )}
      </div>

      {/* Feature highlights */}
      <div className="flex flex-wrap justify-center gap-3 mb-8">
        {highlights.map((item) => (
          <button
            key={item.label}
            onClick={() => navigate(item.link)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 shadow-sm hover:bg-lsc-border/30 dark:hover:bg-earth-700 transition cursor-pointer"
          >
            <item.icon className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{item.label}</span>
          </button>
        ))}
      </div>

      {/* Search bar */}
      <div className="relative max-w-2xl mx-auto">
        <label htmlFor="search" className="sr-only">
          {t('home.hero.searchLabel')}
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          </div>
          <input
            type="search"
            id="search"
            className="block w-full pl-12 pr-32 py-4 rounded-xl border-none shadow-sm bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:outline-none"
            placeholder={t('home.hero.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button
            onClick={handleSearch}
            className="absolute right-2 top-2 bottom-2 px-6 bg-lsc-brown dark:bg-lsc-brown hover:bg-lsc-dark dark:hover:bg-lsc-dark text-white rounded-lg font-medium transition active:scale-95"
          >
            {t('home.hero.searchButton')}
          </button>
        </div>
      </div>

      {showSearchChips && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-lsc-dark/70 dark:text-lsc-cream/70 py-1.5">
            {t('home.hero.tryLabel')}
          </span>
          {quickChips.map((chip) => (
            <button
              key={chip.key}
              onClick={() => navigate(chip.link)}
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-lsc-border dark:bg-earth-700 hover:bg-lsc-border/80 dark:hover:bg-earth-600 text-lsc-brown dark:text-lsc-cream transition"
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export default HeroSection
