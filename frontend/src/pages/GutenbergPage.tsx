import { useState, useMemo } from 'react'
import { useTranslation } from '@/i18n'
import { Link } from 'react-router-dom'

import {
  BookOpen,
  Search,
  Download,
  ExternalLink,
  Globe,
  Clock,
  Heart,
  Users,
  Filter,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Library,
  ScrollText,
  Feather,
  AlertTriangle,
  TrendingDown,
  DollarSign,
  Hammer,
  ArrowRight,
  PenLine,
  ShieldCheck,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'

interface Genre {
  id: string
  name: string
  icon: React.ElementType
  description: string
  sampleTitles: string[]
}

interface FAQ {
  question: string
  answer: string
}

const faqs: FAQ[] = [
  {
    question: 'What is Project Gutenberg?',
    answer: 'Project Gutenberg is the oldest digital library, founded in 1971. It offers over 75,000 free eBooks, primarily works that have entered the public domain in the United States. These are books whose copyright has expired, making them freely available to everyone.',
  },
  {
    question: 'Are these books really free?',
    answer: 'Yes, completely free with no strings attached. These books are in the public domain, which means their copyright has expired. You can download them, read them on any device, share them, and even use them for creative projects.',
  },
  {
    question: 'What formats are available?',
    answer: 'Project Gutenberg offers books in multiple formats including EPUB (works with most e-readers), Kindle-compatible formats, HTML (read in your browser), and plain text. This means you can read on virtually any device.',
  },
  {
    question: 'Do I need a library card?',
    answer: 'No library card needed. Project Gutenberg is completely separate from our library system - it\'s a free public resource available to everyone worldwide. We\'re just helping you discover it.',
  },
  {
    question: 'What happened to Libby / OverDrive?',
    answer: 'We canceled our OverDrive contract. The costs were unsustainable - we were spending more every year and getting less value, a classic enshittification pattern driven by private equity ownership. As a library system, we decided to reinvest those dollars in our community through MakerSpace 3.0 and free resources like Project Gutenberg. For newer digital titles, check out Palace Project.',
  },
  {
    question: 'Can I use these for school projects?',
    answer: 'Absolutely. Public domain texts are perfect for academic use - you can quote them freely, analyze them, and reference them in papers. Just remember to cite your sources properly.',
  },
]

const quickStats = [
  { label: 'Free eBooks', value: '75,000+', icon: BookOpen },
  { label: 'Languages', value: '60+', icon: Globe },
  { label: 'Years Running', value: '54', icon: Clock },
  { label: 'Volunteers Worldwide', value: 'Thousands', icon: Users },
]

function GenreCard({ genre, expanded, onToggle }: {
  genre: Genre
  expanded: boolean
  onToggle: () => void
}): React.ReactElement {
  const Icon = genre.icon
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-start gap-4 text-left"
        aria-expanded={expanded}
        aria-controls={`genre-details-${genre.id}`}
      >
        <div className="w-12 h-12 rounded-xl bg-brand-cream dark:bg-brand-surface flex items-center justify-center flex-shrink-0">
          <Icon className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream">
            {genre.name}
          </h3>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">
            {genre.description}
          </p>
        </div>
        <div className="flex-shrink-0 text-brand-dark/70 dark:text-brand-cream/80">
          {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
        </div>
      </button>

      {expanded && (
        <div id={`genre-details-${genre.id}`} className="px-5 pb-5 pt-0">
          <div className="border-t border-brand-border dark:border-earth-700 pt-5">
            <p className="text-xs font-semibold text-brand-dark dark:text-brand-cream/90 uppercase tracking-wide mb-3">
              Popular Titles
            </p>
            <ul className="space-y-2">
              {genre.sampleTitles.map((title, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  <BookOpen className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{title}</span>
                </li>
              ))}
            </ul>
            <a
              href={`https://www.gutenberg.org/ebooks/bookshelf/${genre.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-4 text-sm font-medium text-brand-accent dark:text-brand-accent-light hover:underline"
            >
              Browse {genre.name} on Gutenberg
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </div>
  )
}

export default function GutenbergPage(): React.ReactElement {
  const { t } = useTranslation()
  const [expandedGenres, setExpandedGenres] = useState<Set<string>>(new Set())

  const genres: Genre[] = useMemo(() => [
    {
      id: 'fiction',
      name: 'Fiction & Literature',
      icon: BookOpen,
      description: 'Classic novels, short stories, and literary masterpieces.',
      sampleTitles: ['Pride and Prejudice', 'A Tale of Two Cities', 'The Adventures of Huckleberry Finn'],
    },
    {
      id: 'poetry',
      name: 'Poetry & Drama',
      icon: Feather,
      description: 'Timeless poetry collections and plays.',
      sampleTitles: ['The Complete Works of Shakespeare', 'Leaves of Grass', 'The Raven and Other Poems'],
    },
    {
      id: 'history',
      name: 'History & Biography',
      icon: ScrollText,
      description: 'Historical accounts, memoirs, and biographies.',
      sampleTitles: ['The Autobiography of Benjamin Franklin', 'The History of the Decline and Fall of the Roman Empire'],
    },
    {
      id: 'philosophy',
      name: 'Philosophy & Religion',
      icon: Sparkles,
      description: 'Works of philosophy, religious texts, and ethical treatises.',
      sampleTitles: ['Meditations by Marcus Aurelius', 'The Republic by Plato', 'Beyond Good and Evil'],
    },
    {
      id: 'science',
      name: 'Science & Nature',
      icon: Globe,
      description: 'Scientific writings, natural history, and exploration.',
      sampleTitles: ['On the Origin of Species', 'The Voyage of the Beagle', 'Principia Mathematica'],
    },
    {
      id: 'children',
      name: 'Children\'s Literature',
      icon: Heart,
      description: 'Classic children\'s books, fairy tales, and adventures for young readers.',
      sampleTitles: ['Alice\'s Adventures in Wonderland', 'Peter Pan', 'The Wonderful Wizard of Oz'],
    },
  ], [t])
  const [searchQuery, setSearchQuery] = useState('')

  const toggleGenre = (id: string): void => {
    setExpandedGenres(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const handleSearch = (e: React.FormEvent): void => {
    e.preventDefault()
    if (searchQuery.trim()) {
      window.open(
        `https://www.gutenberg.org/ebooks/search/?query=${encodeURIComponent(searchQuery)}`,
        '_blank',
        'noopener,noreferrer'
      )
    }
  }

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      {/* Hero Section */}
      <div className="bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-brand-cream dark:bg-earth-800/30 rounded-xl">
              <Library className="w-8 h-8 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
                Project Gutenberg
              </h1>
              <p className="text-lg text-brand-dark/70 dark:text-brand-cream/80">
                70,000+ free eBooks. No waitlists. No library card needed. Yours to keep forever.
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            {quickStats.map((stat) => {
              const Icon = stat.icon
              return (
                <div
                  key={stat.label}
                  className="bg-brand-cream dark:bg-brand-surface/30 rounded-xl p-4 text-center"
                >
                  <Icon className="w-6 h-6 mx-auto text-brand-accent dark:text-brand-accent-light mb-2" aria-hidden="true" />
                  <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{stat.value}</p>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{stat.label}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Why We're Leaving OverDrive */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-start gap-3 mb-6">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/50 rounded-lg flex-shrink-0">
              <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                Why We're Canceling OverDrive
              </h2>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">
                And why Project Gutenberg matters more than ever
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-amber-200 dark:border-amber-800/40">
              <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-900/30 flex items-center justify-center mb-3">
                <TrendingDown className="w-5 h-5 text-red-500 dark:text-red-400" aria-hidden="true" />
              </div>
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Unsustainable Costs</h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                It's impossible to keep up. Each year we spend more and receive less value - the
                costs are climbing at a pace we simply cannot sustain. It's stressful on staff,
                stressful on patrons, and the math doesn't work.
              </p>
            </div>

            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-amber-200 dark:border-amber-800/40">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center mb-3">
                <DollarSign className="w-5 h-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              </div>
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Classic Enshittification</h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                OverDrive is owned by a private equity firm. The pattern is textbook: prices go up,
                licensing terms get worse, and the platform extracts more value from libraries and
                patrons while delivering less. We refuse to keep feeding that cycle.
              </p>
            </div>

            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-amber-200 dark:border-amber-800/40">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center mb-3">
                <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              </div>
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">{t('gutenberg.stewardsOfYourTaxDollars')}</h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                We want to be good stewards of your tax funds, and OverDrive isn't it. Every dollar
                we send to a private equity firm is a dollar that doesn't go back into
                our community.
              </p>
            </div>

            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-amber-200 dark:border-amber-800/40">
              <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-900/30 flex items-center justify-center mb-3">
                <Hammer className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
              </div>
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Reinvesting in Ourselves</h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                As a system, a board, and a community, we decided to reinvest those dollars in
                ourselves - <strong>MakerSpace 3.0</strong>, our <strong>Indie Author</strong> program,
                and free resources like Project Gutenberg.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <Link
              to="/makerspace"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-accent hover:bg-brand-accent/90 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-accent"
            >
              <Hammer className="w-4 h-4" aria-hidden="true" />
              Explore MakerSpace 3.0
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/digital"
              className="inline-flex items-center gap-2 text-sm font-medium text-brand-accent dark:text-brand-accent-light hover:underline"
            >
              View all digital resources
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* Search Section */}
        <section>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
              Search Project Gutenberg
            </h2>
            <form onSubmit={handleSearch} className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" aria-hidden="true" />
                <input
                  type="text"
                  placeholder={t('gutenberg.searchByTitleAuthorOr')}
                  aria-label="Search Project Gutenberg"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-accent dark:focus:ring-offset-earth-800"
              >
                Search
              </button>
            </form>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-3">
              Search opens in a new tab on gutenberg.org
            </p>
          </div>
        </section>

        {/* Quick Start */}
        <section>
          <div className="bg-brand-cream dark:bg-brand-surface/20 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
              Quick Start Guide
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-accent text-white flex items-center justify-center flex-shrink-0 font-bold">
                  1
                </div>
                <div>
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Browse or Search</h3>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                    Use the search above or browse by genre below to find books.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-accent text-white flex items-center justify-center flex-shrink-0 font-bold">
                  2
                </div>
                <div>
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Choose Format</h3>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                    Select EPUB for most e-readers, or HTML to read in your browser.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-brand-accent text-white flex items-center justify-center flex-shrink-0 font-bold">
                  3
                </div>
                <div>
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Download & Enjoy</h3>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                    It's yours to keep forever. No due dates, no fees, no limits.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Browse by Genre */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
            <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
              Browse by Genre
            </h2>
          </div>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
            Explore the classics. Click any genre to see popular titles and browse the collection.
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            {genres.map((genre) => (
              <GenreCard
                key={genre.id}
                genre={genre}
                expanded={expandedGenres.has(genre.id)}
                onToggle={() => toggleGenre(genre.id)}
              />
            ))}
          </div>
        </section>

        {/* Direct Links */}
        <section>
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
            Quick Links
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <a
              href="https://www.gutenberg.org/browse/scores/top"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
            >
              <Sparkles className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
              <div>
                <p className="font-semibold text-brand-dark dark:text-brand-cream">Top 100</p>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Most downloaded books</p>
              </div>
            </a>
            <a
              href="https://www.gutenberg.org/browse/recent/last1"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
            >
              <Clock className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
              <div>
                <p className="font-semibold text-brand-dark dark:text-brand-cream">New Arrivals</p>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Recently added books</p>
              </div>
            </a>
            <a
              href="https://www.gutenberg.org/browse/authors/a"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
            >
              <Users className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
              <div>
                <p className="font-semibold text-brand-dark dark:text-brand-cream">By Author</p>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{t('gutenberg.browseAZByAuthor')}</p>
              </div>
            </a>
            <a
              href="https://www.gutenberg.org/browse/languages/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
            >
              <Globe className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
              <div>
                <p className="font-semibold text-brand-dark dark:text-brand-cream">By Language</p>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Books in 60+ languages</p>
              </div>
            </a>
          </div>
        </section>

        {/* Featured Recommendations */}
        <section>
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
            Staff Picks: Where to Start
          </h2>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
            New to public domain literature? Here are some timeless favorites to get you started.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { title: 'Pride and Prejudice', author: 'Jane Austen', url: 'https://www.gutenberg.org/ebooks/1342', why: 'The original rom-com' },
              { title: 'Frankenstein', author: 'Mary Shelley', url: 'https://www.gutenberg.org/ebooks/84', why: 'Sci-fi before sci-fi existed' },
              { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', url: 'https://www.gutenberg.org/ebooks/64317', why: 'Jazz age classic' },
              { title: 'Dracula', author: 'Bram Stoker', url: 'https://www.gutenberg.org/ebooks/345', why: 'The vampire novel' },
              { title: t('gutenberg.theAdventuresOfSherlockHolmes'), author: 'Arthur Conan Doyle', url: 'https://www.gutenberg.org/ebooks/1661', why: 'Mystery perfected' },
              { title: 'Alice in Wonderland', author: 'Lewis Carroll', url: 'https://www.gutenberg.org/ebooks/11', why: 'Wonderfully weird' },
            ].map((book) => (
              <a
                key={book.title}
                href={book.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream group-hover:text-brand-accent dark:group-hover:text-brand-accent-light transition-colors">
                  {book.title}
                </h3>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">{book.author}</p>
                <p className="text-xs text-brand-accent dark:text-brand-accent-light mt-2 italic">{book.why}</p>
              </a>
            ))}
          </div>
        </section>

        {/* Indie Author Selection */}
        <section>
          <div className="bg-gradient-to-br from-brand-cream to-brand-white dark:from-earth-800 dark:to-brand-surface/20 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <div className="flex items-start gap-3 mb-2">
              <div className="p-2 bg-brand-accent/10 dark:bg-brand-accent/20 rounded-lg flex-shrink-0">
                <PenLine className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                  Indie Author Selection
                </h2>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">
                  Vetted independent authors, right here in our catalog. This is what reinvesting in ourselves looks like.
                </p>
              </div>
            </div>

            <div className="mt-6 grid md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-brand-dark/80 dark:text-brand-cream/90 leading-relaxed">
                  Instead of sending your tax dollars to a private equity firm for digital content we
                  don't own, we're building something better. Our Indie Author program gives
                  independent writers a platform - and gives you access to fresh, diverse voices
                  that no algorithm at a corporate publisher would greenlight.
                </p>
                <p className="text-sm text-brand-dark/80 dark:text-brand-cream/90 leading-relaxed mt-3">
                  Every title is reviewed by library staff before it enters the collection. Between
                  Gutenberg's 70,000 classics, our growing indie catalog, and more resources
                  coming online shortly - we're building a digital collection that actually
                  serves <em>you</em>, not shareholders.
                </p>
              </div>
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
                  <PenLine className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-sm text-brand-dark dark:text-brand-cream">Staff-Vetted Titles</p>
                    <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{t('gutenberg.everyIndieBookIsReviewed')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
                  <Heart className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-sm text-brand-dark dark:text-brand-cream">Support Real Authors</p>
                    <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{t('gutenberg.yourReadsDirectlySupportIndependent')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
                  <Sparkles className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-sm text-brand-dark dark:text-brand-cream">Fresh Voices</p>
                    <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{t('gutenberg.discoverGenresPerspectivesAndStories')}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center mt-6 pt-6 border-t border-brand-border dark:border-earth-700">
              <Link
                to="/indie/discover"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-accent hover:bg-brand-accent/90 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-accent"
              >
                <PenLine className="w-4 h-4" aria-hidden="true" />
                Browse Indie Authors
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/indie"
                className="inline-flex items-center gap-2 text-sm font-medium text-brand-accent dark:text-brand-accent-light hover:underline"
              >
                View full indie catalog
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* What Replaces OverDrive */}
        <section>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
            <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
              Life After OverDrive: Where to Find What You Need
            </h2>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-6">
              With OverDrive ending, here's how to keep reading digitally - without the enshittification.
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-4 bg-brand-cream dark:bg-brand-surface/30 rounded-xl">
                <div className="flex items-center gap-2 mb-3">
                  <Library className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Project Gutenberg</h3>
                </div>
                <p className="text-xs font-semibold text-green-600 dark:text-green-400 mb-2">FREE FOREVER</p>
                <ul className="space-y-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  <li className="flex items-start gap-2">
                    <Download className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>70,000+ classic eBooks you own forever</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Download className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('gutenberg.noWaitlistsNoDueDates')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Download className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('gutenberg.perfectForClassicsAndSchool')}</span>
                  </li>
                </ul>
              </div>
              <div className="p-4 bg-brand-cream dark:bg-brand-surface/30 rounded-xl">
                <div className="flex items-center gap-2 mb-3">
                  <PenLine className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Indie Authors</h3>
                </div>
                <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 mb-2">STAFF-VETTED</p>
                <ul className="space-y-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  <li className="flex items-start gap-2">
                    <PenLine className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('gutenberg.freshTitlesFromIndependentWriters')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <PenLine className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('gutenberg.everyBookReviewedByLibrary')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <PenLine className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('gutenberg.supportAuthorsDirectlyNotMiddlemen')}</span>
                  </li>
                </ul>
                <Link
                  to="/indie/discover"
                  className="inline-flex items-center gap-1 mt-3 text-sm font-medium text-brand-accent dark:text-brand-accent-light hover:underline"
                >
                  Browse indie catalog
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="p-4 bg-brand-cream dark:bg-brand-surface/30 rounded-xl">
                <div className="flex items-center gap-2 mb-3">
                  <BookOpen className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">Palace Project</h3>
                </div>
                <p className="text-xs font-semibold text-green-600 dark:text-green-400 mb-2">{t('gutenberg.freeAmpOpenSource')}</p>
                <ul className="space-y-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  <li className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>eBooks and audiobooks, built by libraries</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('gutenberg.noWaitlistsInstantBorrowing')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('gutenberg.noCorporateMiddlemenOrTracking')}</span>
                  </li>
                </ul>
              </div>
              <div className="p-4 bg-brand-cream dark:bg-brand-surface/30 rounded-xl">
                <div className="flex items-center gap-2 mb-3">
                  <Hammer className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">MakerSpace 3.0</h3>
                </div>
                <p className="text-xs font-semibold text-brand-accent dark:text-brand-accent-light mb-2">{t('gutenberg.whereTheMoneyGoes')}</p>
                <ul className="space-y-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  <li className="flex items-start gap-2">
                    <Hammer className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>3D printing, laser cutting, electronics</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Hammer className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t('gutenberg.mediaStudioAndRecording')}</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Hammer className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Workshops and training</span>
                  </li>
                </ul>
                <Link
                  to="/makerspace"
                  className="inline-flex items-center gap-1 mt-3 text-sm font-medium text-brand-accent dark:text-brand-accent-light hover:underline"
                >
                  Explore MakerSpace 3.0
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section>
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
            Common Questions
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 border border-brand-border dark:border-earth-700"
              >
                <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">
                  {faq.question}
                </h3>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer CTA */}
        <section className="text-center py-8">
          <a
            href="https://www.gutenberg.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-8 py-4 bg-brand-accent hover:bg-brand-accent/90 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-accent dark:focus:ring-offset-brand-dark"
          >
            <Library className="w-5 h-5" aria-hidden="true" />
            Visit Project Gutenberg
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-4 italic">
            "A library, to modify the famous metaphor of Socrates, should be the delivery room for the birth of ideas."
            <br />
            - Norman Cousins
          </p>
        </section>
      </div>
    </div>
  )
}
