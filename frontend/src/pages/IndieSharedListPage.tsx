/**
 * IndieSharedListPage
 * Public view of a shared reading list. No auth required.
 */
import { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, Loader2, Lock } from 'lucide-react'
import {
  getSharedReadingList,
} from '@/api/domains/content/indie-engagement-api'
import { StaffLayout } from '../components/staff/StaffLayout'

export default function IndieSharedListPage(): React.ReactElement {
  const { shareToken } = useParams<{ shareToken: string }>()

  const { data: list, isLoading, error } = useQuery({
    queryKey: ['shared-list', shareToken],
    queryFn: () => getSharedReadingList(shareToken!),
    enabled: !!shareToken,
  })

  useEffect(() => {
    if (list) {
      document.title = `${list.name} | Shared Reading List`
    }
    return () => { document.title = 'L30 Library' }
  }, [list])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error || !list) {
    return (
      <div className="text-center py-16">
        <Lock className="w-16 h-16 mx-auto mb-4 text-lsc-dark/30 dark:text-lsc-cream/60" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          List Not Found
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          This list may be private or the link may have expired.
        </p>
        <Link to="/indie/discover" className="text-lsc-orange hover:underline">
          Discover indie books
        </Link>
      </div>
    )
  }

  return (
    <StaffLayout title="Shared List">
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center py-6">
        <BookOpen className="w-10 h-10 mx-auto mb-3 text-lsc-orange" />
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          {list.name}
        </h1>
        {list.description && (
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 max-w-xl mx-auto">
            {list.description}
          </p>
        )}
        <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">
          {list.item_count} {list.item_count === 1 ? 'book' : 'books'} in this list
        </p>
      </div>

      {/* Book grid */}
      {list.items.length > 0 ? (
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          {list.items
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((item) => (
              <Link
                key={item.ebook_id}
                to={`/indie/book/${item.slug || item.ebook_id}`}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow overflow-hidden group"
              >
                <div className="aspect-[2/3] bg-lsc-cream dark:bg-earth-700 overflow-hidden">
                  {item.cover_image_url ? (
                    <img
                      src={item.cover_image_url}
                      alt={`Cover of ${item.title}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <BookOpen className="w-12 h-12 text-lsc-orange/30" />
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <h3 className="font-serif font-semibold text-sm text-lsc-dark dark:text-lsc-cream truncate">
                    {item.title}
                  </h3>
                  {item.author_name && (
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 truncate">
                      by {item.author_name}
                    </p>
                  )}
                </div>
              </Link>
            ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl">
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            This list is empty.
          </p>
        </div>
      )}

      {/* CTA to sign in */}
      <div className="text-center py-8 bg-lsc-cream dark:bg-earth-800 rounded-xl">
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
          Want to create your own reading lists?
        </p>
        <Link
          to="/login"
          className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg font-medium hover:bg-lsc-orange/90"
        >
          Sign in to get started
        </Link>
      </div>
    </div>
  </StaffLayout>
  )
}
