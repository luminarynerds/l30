import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { useReadingStatus } from '@/hooks/useReadingStatus'
import { useReadingProgress } from '@/hooks/useReadingProgress'
import ProgressBar from './ProgressBar'
import type { ReadingStatusRecord } from '@/api/domains/content/reading-status-api'

interface CurrentlyReadingHeroProps {
  activeFilters?: string[]
}

export default function CurrentlyReadingHero({ activeFilters = [] }: CurrentlyReadingHeroProps) {
  const { allStatuses } = useReadingStatus()
  const { progressMap, handleLogProgress } = useReadingProgress()

  let currentlyReading = allStatuses.filter(
    (s: ReadingStatusRecord) => s.status === 'currently_reading',
  )

  // Apply tag filters
  if (activeFilters.length > 0) {
    currentlyReading = currentlyReading.filter((s: ReadingStatusRecord) =>
      activeFilters.some((tag) => s.personal_tags?.includes(tag)),
    )
  }

  if (currentlyReading.length === 0) {
    return (
      <section aria-label="Currently reading" className="mb-8">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
          Currently Reading
        </h2>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-sm border border-lsc-border/60 dark:border-earth-700/80 p-8 text-center">
          <BookOpen className="w-10 h-10 mx-auto mb-3 text-lsc-dark/30 dark:text-lsc-cream/30" aria-hidden="true" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
            Nothing on the go right now. Pick something from your shelf or browse the catalog!
          </p>
          <div className="flex justify-center gap-3">
            <Link
              to="/catalog"
              className="text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline"
            >
              Browse Catalog
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const handlePageSubmit = (catalogItemId: number, totalPages: number | null) => (page: number) => {
    handleLogProgress(catalogItemId, {
      current_page: page,
      total_pages: totalPages,
    })
  }

  return (
    <section aria-label="Currently reading" className="mb-8">
      <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
        Currently Reading
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {currentlyReading.map((entry: ReadingStatusRecord) => {
          const item = entry.catalog_item
          const progress = progressMap.get(entry.catalog_item_id)
          const percent = progress?.percent ?? 0
          const currentPage = progress?.current_page ?? null
          const totalPages = progress?.total_pages ?? item.page_count ?? null

          return (
            <div
              key={entry.id}
              className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-sm border border-lsc-border/60 dark:border-earth-700/80 p-4 flex gap-3"
            >
              {/* Cover */}
              <Link to={`/catalog/${item.id}`} className="shrink-0">
                {item.cover_url ? (
                  <img
                    src={item.cover_url}
                    alt=""
                    className="w-14 h-20 object-cover rounded-lg"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-14 h-20 bg-earth-100 dark:bg-earth-700 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/30" aria-hidden="true" />
                  </div>
                )}
              </Link>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <Link
                  to={`/catalog/${item.id}`}
                  className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream hover:text-lsc-orange dark:hover:text-lsc-orange-light line-clamp-1"
                >
                  {item.title}
                </Link>
                {item.author && (
                  <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 line-clamp-1">
                    {item.author}
                  </p>
                )}

                {/* Progress bar */}
                <ProgressBar
                  percent={percent}
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageSubmit={handlePageSubmit(entry.catalog_item_id, totalPages)}
                />

                {/* Tag chips */}
                {entry.personal_tags && entry.personal_tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {entry.personal_tags.map((tag: string) => (
                      <span
                        key={tag}
                        className="text-[10px] px-1.5 py-0.5 rounded-full bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
