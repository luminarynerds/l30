/**
 * Indie Audiobook Catalog Page
 * Browse, search, and filter audiobooks from indie authors
 */

import { useState } from 'react'
import { Search, Filter, Loader2, AlertCircle } from 'lucide-react'
import { useQuery, useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  getAudiobookCatalog,
  borrowAudiobook,
  joinAudiobookWaitlist,
  ContentRating,
} from '@/api/indie-audiobook-api'
import { AudiobookCard } from '@/components/indie/AudiobookCard'
import { Button } from '@/components/ui/Button'
import { clean } from '@/lib/utils'
import { t } from '@/i18n'

export function IndieAudiobookCatalogPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedGenre, setSelectedGenre] = useState<string | undefined>()
  const [contentRating, setContentRating] = useState<ContentRating | undefined>()
  const [minDuration, setMinDuration] = useState<number | undefined>()
  const [maxDuration, setMaxDuration] = useState<number | undefined>()
  const [sortBy, setSortBy] = useState<'newest' | 'rating' | 'duration' | 'trending'>('trending')
  const [currentPage, setCurrentPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)

  // Fetch catalog
  const { data, isLoading, error } = useQuery({
    queryKey: [
      'audiobooks-catalog',
      searchQuery,
      selectedGenre,
      contentRating,
      minDuration,
      maxDuration,
      sortBy,
      currentPage,
    ],
    queryFn: () =>
      getAudiobookCatalog(clean({
        q: searchQuery,
        genre: selectedGenre,
        content_rating: contentRating,
        min_duration: minDuration,
        max_duration: maxDuration,
        sort: sortBy,
        page: currentPage,
        per_page: 20,
      })),
    staleTime: 1000 * 60 * 5, // 5 minutes
  })

  // Borrow mutation
  const borrowMutation = useMutation({
    mutationFn: borrowAudiobook,
    onSuccess: () => {
      toast.success(t('toast.indieAudiobookCatalog.audiobookBorrowedSuccessfully'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('toast.indieAudiobookCatalog.failedToBorrowAudiobook'))
    },
  })

  // Waitlist mutation
  const waitlistMutation = useMutation({
    mutationFn: joinAudiobookWaitlist,
    onSuccess: () => {
      toast.success(t('toast.indieAudiobookCatalog.addedToWaitlist'))
    },
    onError: (error: Error) => {
      toast.error(error.message || t('toast.indie.failedToJoinWaitlist'))
    },
  })

  const handleBorrow = (id: number) => {
    borrowMutation.mutate(id)
  }

  const handleWaitlist = (id: number) => {
    waitlistMutation.mutate(id)
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedGenre(undefined)
    setContentRating(undefined)
    setMinDuration(undefined)
    setMaxDuration(undefined)
    setSortBy('trending')
    setCurrentPage(1)
  }

  return (
    
    <div className="min-h-screen bg-lsc-white dark:bg-lsc-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            Indie Audiobooks
          </h1>
          <p className="text-lsc-dark/60 dark:text-lsc-cream/70">
            Discover audiobooks from independent authors
          </p>
        </div>

        {/* Search and Filter Bar */}
        <div className="mb-8 space-y-4">
          {/* Search Input */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/70" />
              <input
                type="text"
                placeholder={t('placeholder.indieAudiobookCatalog.searchAudiobooksAuthorsNarrators')}
                aria-label={t('aria.indieAudiobookCatalog.searchAudiobooksAuthorsNarrators')}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                className="w-full pl-10 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              />
            </div>
            <Button
              onClick={() => setShowFilters(!showFilters)}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filters
            </Button>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <div className="bg-lsc-cream dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Sort */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Sort By
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      setSortBy(e.target.value as any)
                      setCurrentPage(1)
                    }}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="trending">Trending</option>
                    <option value="newest">Newest</option>
                    <option value="rating">Top Rated</option>
                    <option value="duration">Duration</option>
                  </select>
                </div>

                {/* Genre */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Genre
                  </label>
                  <input
                    type="text"
                    placeholder={t('placeholder.indieAudiobookCatalog.egFiction')}
                    value={selectedGenre || ''}
                    onChange={(e) => {
                      setSelectedGenre(e.target.value || undefined)
                      setCurrentPage(1)
                    }}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500"
                  />
                </div>

                {/* Content Rating */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Rating
                  </label>
                  <select
                    value={contentRating || ''}
                    onChange={(e) => {
                      setContentRating((e.target.value as ContentRating) || undefined)
                      setCurrentPage(1)
                    }}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                  >
                    <option value="">All Ratings</option>
                    <option value="general">General</option>
                    <option value="teen">Teen</option>
                    <option value="mature">Mature</option>
                  </select>
                </div>

                {/* Duration Range */}
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Min Duration (min)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder={t('placeholder.readingLogEntryForm.0')}
                    value={minDuration || ''}
                    onChange={(e) => {
                      setMinDuration(e.target.value ? parseInt(e.target.value) : undefined)
                      setCurrentPage(1)
                    }}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500"
                  />
                </div>
              </div>

              {/* Reset Button */}
              <div className="flex justify-end">
                <Button
                  onClick={handleResetFilters}
                  variant="outline"
                  className="text-lsc-dark dark:text-lsc-cream"
                >
                  Reset Filters
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-lsc-orange mb-4" />
            <p className="text-lsc-dark/60 dark:text-lsc-cream/70">Loading audiobooks...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-800 dark:text-red-200">Error loading audiobooks</h3>
              <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                {error instanceof Error ? error.message : 'An unexpected error occurred'}
              </p>
            </div>
          </div>
        )}

        {/* Results */}
        {data && !isLoading && (
          <>
            {/* Result Count */}
            <div className="mb-4">
              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                Showing {data.items.length} of {data.total} audiobooks
              </p>
            </div>

            {/* Catalog Grid */}
            {data.items.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {data.items.map((audiobook) => (
                  <AudiobookCard
                    key={audiobook.id}
                    id={audiobook.id}
                    title={audiobook.title}
                    {...(audiobook.narrator_name != null ? { narrator_name: audiobook.narrator_name } : {})}
                    {...(audiobook.cover_url != null ? { cover_url: audiobook.cover_url } : {})}
                    {...(audiobook.duration_seconds != null ? { duration_seconds: audiobook.duration_seconds } : {})}
                    {...(audiobook.genre != null ? { genre: audiobook.genre } : {})}
                    {...(audiobook.average_rating != null ? { average_rating: audiobook.average_rating } : {})}
                    rating_count={audiobook.rating_count}
                    available_copies={audiobook.available_copies}
                    total_copies={audiobook.total_copies}
                    onBorrow={handleBorrow}
                    onWaitlist={handleWaitlist}
                    isLoading={borrowMutation.isPending || waitlistMutation.isPending}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-lsc-dark/60 dark:text-lsc-cream/70">
                  No audiobooks found. Try adjusting your search or filters.
                </p>
              </div>
            )}

            {/* Pagination */}
            {data.pages > 1 && (
              <div className="flex items-center justify-center gap-4 pt-8 border-t border-lsc-border dark:border-earth-700">
                <Button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  variant="outline"
                >
                  Previous
                </Button>

                <div className="flex items-center gap-2">
                  {Array.from({ length: data.pages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-8 h-8 rounded text-sm font-medium transition-colors ${
                        currentPage === page
                          ? 'bg-lsc-orange text-white'
                          : 'border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-800'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <Button
                  onClick={() => setCurrentPage(Math.min(data.pages, currentPage + 1))}
                  disabled={currentPage === data.pages}
                  variant="outline"
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  
  )
}

export default IndieAudiobookCatalogPage
