/**
 * Indie Editorial Detail Page
 * Route: /indie/editorial/:id (public)
 * Full editorial feature with rendered body, linked author card, linked book cards.
 */
import { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, Loader2, AlertCircle, BookOpen, User, Calendar } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { getEditorialFeature, type EditorialFeatureResponse } from '@/api/domains/content/indie-engagement-api'
import { StaffLayout } from '../components/staff/StaffLayout'

const TYPE_COLORS: Record<string, string> = {
  author_spotlight: 'bg-purple-600',
  staff_interview: 'bg-blue-600',
  themed_collection: 'bg-emerald-600',
  new_author_welcome: 'bg-pink-600',
  seasonal_roundup: 'bg-amber-600',
}

export default function IndieEditorialDetailPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>()
  const featureId = Number(id)

  const { data: feature, isLoading, error } = useQuery<EditorialFeatureResponse>({
    queryKey: ['indie-editorial-detail', featureId],
    queryFn: () => getEditorialFeature(featureId),
    enabled: !isNaN(featureId),
  })

  useEffect(() => {
    if (feature) {
      document.title = `${feature.title} | From the Library`
    }
    return () => { document.title = 'L30 Library' }
  }, [feature])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error || !feature) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Feature Not Found</h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">This editorial feature may have been removed or is not yet published.</p>
        <Link to="/indie/editorial" className="text-lsc-orange hover:underline">Browse all features</Link>
      </div>
    )
  }

  const typeSlug = feature.feature_type?.slug || ''
  const badgeColor = TYPE_COLORS[typeSlug] || 'bg-lsc-orange'

  return (
    <StaffLayout title="Editorial Detail">
    <article className="max-w-3xl mx-auto space-y-8">
      {/* Back link */}
      <Link to="/indie/editorial" className="text-sm text-lsc-orange hover:underline flex items-center gap-1">
        <ChevronLeft className="w-4 h-4" /> All Features
      </Link>

      {/* Hero cover image */}
      {feature.cover_image_url && (
        <div className="relative aspect-[21/9] rounded-xl overflow-hidden bg-lsc-cream dark:bg-earth-700">
          <img src={feature.cover_image_url} alt={`${feature.title}`} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <span className={clsx('absolute top-4 left-4 text-xs font-semibold text-white px-3 py-1 rounded-full', badgeColor)}>
            {feature.feature_type?.label || 'Feature'}
          </span>
        </div>
      )}

      {/* Title block */}
      <header className="space-y-2">
        {!feature.cover_image_url && (
          <span className={clsx('inline-block text-xs font-semibold text-white px-3 py-1 rounded-full mb-2', badgeColor)}>
            {feature.feature_type?.label || 'Feature'}
          </span>
        )}
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream leading-tight">
          {feature.title}
        </h1>
        {feature.subtitle && (
          <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80">{feature.subtitle}</p>
        )}
        {feature.published_at && (
          <div className="flex items-center gap-2 text-sm text-lsc-dark/50 dark:text-lsc-cream/50">
            <Calendar className="w-4 h-4" aria-hidden="true" />
            {new Date(feature.published_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </div>
        )}
      </header>

      {/* Linked author card */}
      {feature.linked_author_name && (
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-lsc-orange/20 flex items-center justify-center flex-shrink-0">
            <User className="w-6 h-6 text-lsc-orange" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Featured Author</p>
            <p className="text-lsc-orange font-semibold">{feature.linked_author_name}</p>
          </div>
          {feature.linked_author_id && (
            <Link to={`/indie/author/${feature.linked_author_id}`} className="ml-auto text-sm text-lsc-orange hover:underline">
              View Profile
            </Link>
          )}
        </div>
      )}

      {/* Body content -- rendered as preformatted whitespace since no markdown lib */}
      <div className="prose prose-lg dark:prose-invert max-w-none text-lsc-dark dark:text-lsc-cream/90 leading-relaxed" style={{ whiteSpace: 'pre-wrap' }}>
        {feature.body}
      </div>

      {/* Linked books */}
      {feature.linked_ebook_ids && feature.linked_ebook_ids.length > 0 && (
        <section>
          <h2 className="flex items-center gap-2 text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            <BookOpen className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            Featured Books
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {feature.linked_ebook_ids.map((ebookId) => (
              <Link key={ebookId} to={`/indie/book/${ebookId}`} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-3 hover:shadow-md transition-shadow text-center">
                <BookOpen className="w-8 h-8 text-lsc-orange/30 mx-auto mb-2" aria-hidden="true" />
                <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">View Book</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Back to list */}
      <div className="pt-4 border-t border-lsc-border dark:border-earth-700">
        <Link to="/indie/editorial" className="text-sm text-lsc-orange hover:underline flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Back to all features
        </Link>
      </div>
    </article>
  </StaffLayout>
  )
}
