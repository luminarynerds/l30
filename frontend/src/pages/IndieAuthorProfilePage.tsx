/**
 * Public Author Profile Page
 * SEO-friendly page for indie authors
 */
import { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  Users,
  Star,
  Loader2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Code,
  Globe,
  BookMarked,
  CheckCircle,
  Clock,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { ShareButton } from '@/components/ShareButton'
import { clsx } from '@/utils/helpers'
import {
  getPublicAuthorDetail,
  getPublicAuthorBooks,
  getAuthorEmbedUrl,
  type BookCard,
  type ContentRating,
} from '@/api/indie-api'

const CONTENT_RATING_LABELS: Record<ContentRating, { label: string; color: string }> = {
  g: { label: 'All Ages', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
  pg: { label: 'PG', color: 'bg-earth-100 text-lsc-orange dark:bg-earth-800 dark:text-lsc-orange-light/80' },
  pg13: { label: '13+', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200' },
  t: { label: 'Teen', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-200' },
  m: { label: '18+', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200' },
  r: { label: 'Restricted', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200' },
  nc17: { label: 'NC-17', color: 'bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-200' },
  e: { label: 'Everyone', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
  e10: { label: 'Everyone 10+', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
  general: { label: 'All Ages', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
  teen: { label: 'Teen', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200' },
  mature: { label: '18+', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200' },
}

function BookCard({ book }: { book: BookCard }): React.ReactElement {
  const ratingInfo = CONTENT_RATING_LABELS[book.content_rating] ?? { label: 'Unrated', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300' }
  const isAvailable = book.available_copies > 0

  return (
    <Link
      to={`/indie/book/${book.slug}`}
      className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow block"
    >
      <div className="flex gap-4">
        <div className="w-20 h-28 bg-lsc-cream dark:bg-lsc-brown rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
          {book.cover_url ? (
            <img
              src={book.cover_url}
              alt={`Cover of ${book.title}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <BookOpen className="w-8 h-8 text-lsc-orange/50" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream truncate">
            {book.title}
          </h3>

          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {book.genre && (
              <span className="text-xs px-2 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/80 rounded">
                {book.genre}
              </span>
            )}
            <span className={clsx('text-xs px-2 py-1 rounded', ratingInfo.color)}>
              {ratingInfo.label}
            </span>
            {isAvailable ? (
              <span className="text-xs px-2 py-1 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200 rounded flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Available
              </span>
            ) : (
              <span className="text-xs px-2 py-1 bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200 rounded flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Waitlist
              </span>
            )}
          </div>

          <div className="flex items-center gap-4 mt-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            {book.average_rating && (
              <span className="flex items-center gap-1">
                <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                {book.average_rating.toFixed(1)} ({book.rating_count})
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {book.total_borrows} borrows
            </span>
          </div>

          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-2 line-clamp-2">
            {book.description}
          </p>
        </div>
      </div>
    </Link>
  )
}

export default function IndieAuthorProfilePage(): React.ReactElement {
  const { slug } = useParams<{ slug: string }>()

  const { data: author, isLoading, error } = useQuery({
    queryKey: ['indie-author', slug],
    queryFn: () => getPublicAuthorDetail(slug!),
    enabled: !!slug,
  })

  const { data: books } = useQuery({
    queryKey: ['indie-author-books', slug],
    queryFn: () => getPublicAuthorBooks(slug!),
    enabled: !!slug,
  })

  // Set page title
  useEffect(() => {
    if (author) {
      document.title = `${author.pen_name} | Indie Author`
    }
    return () => { document.title = 'L30 Library' }
  }, [author])

  const handleCopyEmbed = () => {
    if (!author) return
    const embedCode = `<iframe src="${window.location.origin}${getAuthorEmbedUrl(author.id)}" width="350" height="120" frameborder="0"></iframe>`
    navigator.clipboard.writeText(embedCode)
    toast.success('Embed code copied!')
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error || !author) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Author Not Found
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          This author profile may have been removed or is no longer available.
        </p>
        <Link to="/indie" className="text-lsc-orange hover:underline">
          Browse indie books
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
        {/* Breadcrumb */}
        <nav className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          <Link to="/indie" className="hover:text-lsc-orange hover:underline">Indie Books</Link>
          <span className="mx-2">/</span>
          <span className="text-lsc-dark dark:text-lsc-cream">Authors</span>
          <span className="mx-2">/</span>
          <span className="text-lsc-dark dark:text-lsc-cream">{author.pen_name}</span>
        </nav>

        {/* Author Header */}
        <div className="bg-gradient-to-r from-lsc-orange/10 to-lsc-cream dark:from-lsc-orange/20 dark:to-earth-800 rounded-xl p-6 md:p-8">
          <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
            {/* Avatar */}
            <div className="w-32 h-32 bg-lsc-cream dark:bg-earth-700 rounded-full overflow-hidden flex-shrink-0 shadow-lg">
              {author.profile_image_url ? (
                <img
                  src={author.profile_image_url}
                  alt={author.pen_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl font-serif font-bold text-lsc-orange">
                  {author.pen_name?.charAt(0) ?? '?'}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  {author.pen_name}
                </h1>
                {author.verified && (
                  <ShieldCheck className="w-6 h-6 text-earth-500" aria-label="Verified Author" />
                )}
              </div>

              {/* Stats */}
              <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                <span className="flex items-center gap-1">
                  <BookMarked className="w-4 h-4" />
                  {author.approved_books} {author.approved_books === 1 ? 'book' : 'books'}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  {author.total_borrows} total borrows
                </span>
                {author.verified && (
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-earth-500" />
                    Verified Author
                  </span>
                )}
              </div>

              {/* Bio */}
              {author.bio && (
                <p className="text-lsc-dark/80 dark:text-lsc-cream/80 mb-4 max-w-2xl">
                  {author.bio}
                </p>
              )}

              {/* Links */}
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                {author.website_url && (
                  <a
                    href={author.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm text-lsc-orange hover:underline"
                  >
                    <Globe className="w-4 h-4" />
                    Website
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {author.goodreads_url && (
                  <a
                    href={author.goodreads_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm text-lsc-orange hover:underline"
                  >
                    Goodreads
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {author.amazon_author_url && (
                  <a
                    href={author.amazon_author_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm text-lsc-orange hover:underline"
                  >
                    Amazon
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 items-start">
              {author.id && (
                <ShareButton
                  resourceType="author_profile"
                  resourceId={author.id}
                  title={author.pen_name}
                  {...(author.bio ? { description: author.bio } : {})}
                  {...(author.profile_image_url ? { imageUrl: author.profile_image_url } : {})}
                  variant="compact"
                  showCount={true}
                  platforms={['copy_link', 'bluesky', 'mastodon', 'email']}
                />
              )}
              <button
                onClick={handleCopyEmbed}
                className="p-2 border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-800"
                title="Get Embed Code"
              >
                <Code className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Books Section */}
        <section>
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Books by {author.pen_name}
          </h2>

          {books && books.length > 0 ? (
            <div className="grid gap-4">
              {books.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl">
              <BookOpen className="w-16 h-16 mx-auto mb-4 text-lsc-dark/30 dark:text-lsc-cream/30" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                No books available yet. Check back soon!
              </p>
            </div>
          )}
        </section>
      </div>
  )
}
