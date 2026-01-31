import { useState } from 'react'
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

const genres: Genre[] = [
  {
    id: 'fiction',
    name: 'Fiction & Literature',
    icon: BookOpen,
    description: 'Classic novels, short stories, and literary masterpieces from authors like Jane Austen, Charles Dickens, and Mark Twain.',
    sampleTitles: ['Pride and Prejudice', 'A Tale of Two Cities', 'The Adventures of Huckleberry Finn'],
  },
  {
    id: 'poetry',
    name: 'Poetry & Drama',
    icon: Feather,
    description: 'Timeless poetry collections and plays from Shakespeare, Emily Dickinson, Edgar Allan Poe, and more.',
    sampleTitles: ['The Complete Works of Shakespeare', 'Leaves of Grass', 'The Raven and Other Poems'],
  },
  {
    id: 'history',
    name: 'History & Biography',
    icon: ScrollText,
    description: 'Historical accounts, memoirs, and biographies of influential figures throughout history.',
    sampleTitles: ['The Autobiography of Benjamin Franklin', 'The History of the Decline and Fall of the Roman Empire'],
  },
  {
    id: 'philosophy',
    name: 'Philosophy & Religion',
    icon: Sparkles,
    description: 'Works of philosophy, religious texts, and ethical treatises from great thinkers.',
    sampleTitles: ['Meditations by Marcus Aurelius', 'The Republic by Plato', 'Beyond Good and Evil'],
  },
  {
    id: 'science',
    name: 'Science & Nature',
    icon: Globe,
    description: 'Scientific writings, natural history, and explorations of the natural world.',
    sampleTitles: ['On the Origin of Species', 'The Voyage of the Beagle', 'Principia Mathematica'],
  },
  {
    id: 'children',
    name: 'Children\'s Literature',
    icon: Heart,
    description: 'Classic children\'s books, fairy tales, and adventures for young readers.',
    sampleTitles: ['Alice\'s Adventures in Wonderland', 'Peter Pan', 'The Wonderful Wizard of Oz'],
  },
]

const faqs: FAQ[] = [
  {
    question: 'What is Project Gutenberg?',
    answer: 'Project Gutenberg is the oldest digital library, founded in 1971. It offers over 70,000 free eBooks, primarily works that have entered the public domain in the United States. These are books whose copyright has expired, making them freely available to everyone.',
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
    question: 'Why would I use this instead of Libby?',
    answer: 'Different purposes. Libby has newer titles but with waitlists. Gutenberg has older classics that are always available, always free, and yours to keep forever. Want the latest bestseller? Use Libby. Want to read Moby Dick right now? Gutenberg.',
  },
  {
    question: 'Can I use these for school projects?',
    answer: 'Absolutely. Public domain texts are perfect for academic use - you can quote them freely, analyze them, and reference them in papers. Just remember to cite your sources properly.',
  },
]

const quickStats = [
  { label: 'Free eBooks', value: '70,000+', icon: BookOpen },
  { label: 'Languages', value: '60+', icon: Globe },
  { label: 'Years Running', value: '50+', icon: Clock },
  { label: 'Volunteers Worldwide', value: 'Thousands', icon: Users },
]

function GenreCard({ genre, expanded, onToggle }: {
  genre: Genre
  expanded: boolean
  onToggle: () => void
}): React.ReactElement {
  const Icon = genre.icon
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-start gap-4 text-left"
        aria-expanded={expanded}
        aria-controls={`genre-details-${genre.id}`}
      >
        <div className="w-12 h-12 rounded-2xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
          <Icon className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            {genre.name}
          </h3>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
            {genre.description}
          </p>
        </div>
        <div className="flex-shrink-0 text-lsc-dark/70 dark:text-lsc-cream/80">
          {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
        </div>
      </button>

      {expanded && (
        <div id={`genre-details-${genre.id}`} className="px-5 pb-5 pt-0">
          <div className="border-t border-lsc-border dark:border-earth-700 pt-5">
            <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-3">
              Popular Titles
            </p>
            <ul className="space-y-2">
              {genre.sampleTitles.map((title, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  <BookOpen className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{title}</span>
                </li>
              ))}
            </ul>
            <a
              href={`https://www.gutenberg.org/ebooks/bookshelf/${genre.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-4 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline"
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
  const [expandedGenres, setExpandedGenres] = useState<Set<string>>(new Set())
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
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Hero Section */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <Library className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            </div>
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                Project Gutenberg
              </h1>
              <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80">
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
                  className="bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl p-4 text-center"
                >
                  <Icon className="w-6 h-6 mx-auto text-lsc-orange dark:text-lsc-orange-light mb-2" aria-hidden="true" />
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stat.value}</p>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">{stat.label}</p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* Search Section */}
        <section>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              Search Project Gutenberg
            </h2>
            <form onSubmit={handleSearch} className="flex gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" aria-hidden="true" />
                <input
                  type="text"
                  placeholder="Search by title, author, or subject..."
                  aria-label="Search Project Gutenberg"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange dark:focus:ring-offset-earth-800"
              >
                Search
              </button>
            </form>
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mt-3">
              Search opens in a new tab on gutenberg.org
            </p>
          </div>
        </section>

        {/* Quick Start */}
        <section>
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              Quick Start Guide
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-lsc-orange text-white flex items-center justify-center flex-shrink-0 font-bold">
                  1
                </div>
                <div>
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Browse or Search</h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                    Use the search above or browse by genre below to find books.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-lsc-orange text-white flex items-center justify-center flex-shrink-0 font-bold">
                  2
                </div>
                <div>
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Choose Format</h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                    Select EPUB for most e-readers, or HTML to read in your browser.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-lsc-orange text-white flex items-center justify-center flex-shrink-0 font-bold">
                  3
                </div>
                <div>
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">Download & Enjoy</h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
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
            <Filter className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Browse by Genre
            </h2>
          </div>
          <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">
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
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Quick Links
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <a
              href="https://www.gutenberg.org/browse/scores/top"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
            >
              <Sparkles className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
              <div>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">Top 100</p>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">Most downloaded books</p>
              </div>
            </a>
            <a
              href="https://www.gutenberg.org/browse/recent/last1"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
            >
              <Clock className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
              <div>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">New Arrivals</p>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">Recently added books</p>
              </div>
            </a>
            <a
              href="https://www.gutenberg.org/browse/authors/a"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
            >
              <Users className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
              <div>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">By Author</p>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">Browse A-Z by author</p>
              </div>
            </a>
            <a
              href="https://www.gutenberg.org/browse/languages/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
            >
              <Globe className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
              <div>
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream">By Language</p>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">Books in 60+ languages</p>
              </div>
            </a>
          </div>
        </section>

        {/* Featured Recommendations */}
        <section>
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Staff Picks: Where to Start
          </h2>
          <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">
            New to public domain literature? Here are some timeless favorites to get you started.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { title: 'Pride and Prejudice', author: 'Jane Austen', url: 'https://www.gutenberg.org/ebooks/1342', why: 'The original rom-com' },
              { title: 'Frankenstein', author: 'Mary Shelley', url: 'https://www.gutenberg.org/ebooks/84', why: 'Sci-fi before sci-fi existed' },
              { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', url: 'https://www.gutenberg.org/ebooks/64317', why: 'Jazz age classic' },
              { title: 'Dracula', author: 'Bram Stoker', url: 'https://www.gutenberg.org/ebooks/345', why: 'The vampire novel' },
              { title: 'The Adventures of Sherlock Holmes', author: 'Arthur Conan Doyle', url: 'https://www.gutenberg.org/ebooks/1661', why: 'Mystery perfected' },
              { title: 'Alice in Wonderland', author: 'Lewis Carroll', url: 'https://www.gutenberg.org/ebooks/11', why: 'Wonderfully weird' },
            ].map((book) => (
              <a
                key={book.title}
                href={book.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 hover:shadow-md transition-shadow"
              >
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">
                  {book.title}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{book.author}</p>
                <p className="text-xs text-lsc-orange dark:text-lsc-orange-light mt-2 italic">{book.why}</p>
              </a>
            ))}
          </div>
        </section>

        {/* Comparison Helper */}
        <section>
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              Gutenberg vs. Libby: When to Use What
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Use Project Gutenberg when...</h3>
                <ul className="space-y-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  <li className="flex items-start gap-2">
                    <Download className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>You want to own the book forever</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Download className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>You're reading classics (pre-1928 works)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Download className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>You don't want to wait for holds</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Download className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>You need texts for school or research</span>
                  </li>
                </ul>
              </div>
              <div className="p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Use Libby when...</h3>
                <ul className="space-y-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  <li className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>You want newer releases and bestsellers</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>You prefer audiobooks</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>You want professionally formatted eBooks</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span>You're okay with due dates and holds</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section>
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Common Questions
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700"
              >
                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  {faq.question}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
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
            className="inline-flex items-center gap-2 px-8 py-4 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange dark:focus:ring-offset-lsc-dark"
          >
            <Library className="w-5 h-5" aria-hidden="true" />
            Visit Project Gutenberg
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mt-4 italic">
            "A library, to modify the famous metaphor of Socrates, should be the delivery room for the birth of ideas."
            <br />
            — Norman Cousins
          </p>
        </section>
      </div>
    </div>
  )
}
