import React, { useState } from 'react'
import { Search } from 'lucide-react'

interface HeroSectionProps {
  title?: string
  subtitle?: string
  onSearch?: (query: string) => void
  showSearchChips?: boolean
}

const HeroSection: React.FC<HeroSectionProps> = ({
  title = 'What are you looking for?',
  subtitle = 'Books, movies, free wifi, a quiet place to work, help with something—we\'re here for it all. Everything\'s free with a library card.',
  onSearch,
  showSearchChips = true,
}) => {
  const [searchQuery, setSearchQuery] = useState('')

  const handleSearch = () => {
    if (onSearch) {
      onSearch(searchQuery)
    }
  }

  const quickChips = [
    'Digital Resources',
    'Upcoming Events',
    'Makerspace Hours',
  ]

  return (
    <section className="text-center max-w-3xl mx-auto mb-20">
      <h1 className="text-4xl md:text-5xl font-bold text-lsc-dark dark:text-lsc-cream mb-4 font-serif">
        {title}
      </h1>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-8 text-lg">
        {subtitle}
      </p>

      <div className="relative max-w-2xl mx-auto">
        <label htmlFor="search" className="sr-only">
          Search catalog
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-lsc-dark/50 dark:text-lsc-cream/60" />
          </div>
          <input
            type="search"
            id="search"
            className="block w-full pl-12 pr-32 py-4 rounded-xl border-none shadow-sm bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:outline-none"
            placeholder="Try searching for a book title, author, or topic..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button
            onClick={handleSearch}
            className="absolute right-2 top-2 bottom-2 px-6 bg-lsc-brown dark:bg-lsc-brown hover:bg-lsc-dark dark:hover:bg-lsc-dark text-white rounded-lg font-medium transition active:scale-95"
          >
            Search
          </button>
        </div>
      </div>

      {showSearchChips && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-lsc-dark/60 dark:text-lsc-cream/60 py-1.5">
            Try:
          </span>
          {quickChips.map((chip) => (
            <button
              key={chip}
              onClick={() => {
                setSearchQuery(chip)
              }}
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-lsc-border dark:bg-earth-700 hover:bg-lsc-border/80 dark:hover:bg-earth-600 text-lsc-brown dark:text-lsc-cream transition"
            >
              {chip}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export default HeroSection
