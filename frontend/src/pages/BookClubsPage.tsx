import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users, BookOpen, Calendar, Search, Filter, MessageCircle,
  ArrowRight, MapPin
} from 'lucide-react'
import { EmptyState } from '../components/ui/EmptyState'

const SAMPLE_GENRES = ['Fiction', 'Mystery', 'Sci-Fi', 'Non-Fiction', 'Biography', 'History']

export default function BookClubsPage(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
          Book Clubs
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
          Join a community of readers. Discuss books, share perspectives, and make new friends.
        </p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search book clubs..."
            aria-label="Search book clubs"
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedGenre(null)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
              !selectedGenre
                ? 'bg-lsc-orange text-white'
                : 'bg-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/80 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange'
            }`}
          >
            <Filter className="w-4 h-4" />
            All
          </button>
          {SAMPLE_GENRES.map((genre) => (
            <button
              key={genre}
              onClick={() => setSelectedGenre(genre)}
              className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                selectedGenre === genre
                  ? 'bg-lsc-orange text-white'
                  : 'bg-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/80 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange'
              }`}
            >
              {genre}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      <EmptyState
        icon={Users}
        title="Book clubs are coming soon"
        description="We're setting up book club spaces where you can join discussions, share thoughts, and connect with fellow readers."
        primaryAction={{ label: 'Browse Catalog', href: '/catalog' }}
        secondaryAction={{ label: 'View Events', href: '/events' }}
        size="lg"
      />

      {/* How It Works */}
      <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-4">
          How Book Clubs Work
        </h2>
        <div className="grid sm:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-12 h-12 rounded-xl bg-lsc-orange/10 flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6 text-lsc-orange" />
            </div>
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">Browse & Join</h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              Find a club that matches your reading interests and join with one click.
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 rounded-xl bg-lsc-orange/10 flex items-center justify-center mx-auto mb-3">
              <MessageCircle className="w-6 h-6 text-lsc-orange" />
            </div>
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">Discuss</h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              Share your thoughts in discussion threads and chat live during meetings.
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 rounded-xl bg-lsc-orange/10 flex items-center justify-center mx-auto mb-3">
              <Calendar className="w-6 h-6 text-lsc-orange" />
            </div>
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-1">Meet</h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              Attend in-person or virtual meetings at your convenience.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
