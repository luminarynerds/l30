/**
 * Public Book Detail Page
 * SEO-friendly page for individual indie ebooks
 */
import { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  User,
  Star,
  Clock,
  Users,
  AlertCircle,
  CheckCircle,
  Loader2,
  Share2,
  ExternalLink,
  BookMarked,
  Calendar,
  Globe,
  Tag,
  ShieldCheck,
  Copy,
  Code,
  Rss,
  ShoppingCart,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getPublicBookDetail,
  getPublicBookReviews,
  getPublicBookRecommendations,
  borrowEbook,
  joinWaitlist,
  getBookEmbedUrl,
  generateSlug,
  type BookDetailPublic,
  type BookCard,
  type PublicReview,
  type ContentRating,
} from '@/api/indie-api'
import { useTranslation } from '@/i18n'

const CONTENT_RATING_LABELS: Record<ContentRating, { label: string; color: string }> = {
  general: { label: 'All Ages', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
  teen: { label: '13+', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200' },
  mature: { label: '18+', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200' },
}

function StarRating({ rating }: { rating: number }): React.ReactElement {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={clsx(
            'w-4 h-4',
            star <= rating ? 'text-yellow-500 fill-yellow-500' : 'text-earth-300'
          )}
        />
      ))}
    </div>
  )
}

function RecommendationCard({ book }: { book: BookCard }): React.ReactElement {
  const ratingInfo = CONTENT_RATING_LABELS[book.content_rating] ?? { label: 'Unrated', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300' }
  return (
    <Link
      to={`/indie/book/${book.slug}`}
      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-3 hover:shadow-md transition-shadow block"
    >
      <div className="flex gap-3">
        <div className="w-12 h-16 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center flex-shrink-0 overflow-hidden">
          {book.cover_url ? (
            <img src={book.cover_url} alt={`Cover of ${book.title}`} className="w-full h-full object-cover" />
          ) : (
            <BookOpen className="w-5 h-5 text-lsc-orange/50" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-sm text-lsc-dark dark:text-lsc-cream truncate">
            {book.title}
          </h4>
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
            by {book.author_pen_name}
          </p>
          <div className="flex items-center gap-2 mt-1">
            {book.average_rating && (
              <span className="flex items-center gap-0.5 text-xs">
                <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                {book.average_rating.toFixed(1)}
              </span>
            )}
            <span className={clsx('text-xs px-1.5 py-0.5 rounded', ratingInfo.color)}>
              {ratingInfo.label}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}

function ReviewCard({ review }: { review: PublicReview }): React.ReactElement {
  return (
    <div className="bg-lsc-cream/50 dark:bg-earth-800 rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <StarRating rating={review.rating} />
        <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
          {new Date(review.created_at).toLocaleDateString()}
        </span>
      </div>
      {review.review_text && (
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
          {review.review_text}
        </p>
      )}
      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
        - {review.reviewer_name}
      </p>
    </div>
  )
}

export default function IndieBookDetailPage(): React.ReactElement {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: book, isLoading, error } = useQuery({
    queryKey: ['indie-book', slug],
    queryFn: () => getPublicBookDetail(slug!),
    enabled: !!slug,
  })

  const { data: reviews } = useQuery({
    queryKey: ['indie-book-reviews', slug],
    queryFn: () => getPublicBookReviews(slug!),
    enabled: !!slug,
  })

  const { data: recommendations } = useQuery({
    queryKey: ['indie-book-recommendations', slug],
    queryFn: () => getPublicBookRecommendations(slug!),
    enabled: !!slug,
  })

  const borrowMutation = useMutation({
    mutationFn: borrowEbook,
    onSuccess: (data) => {
      toast.success(`Successfully borrowed "${data.ebook_title}"!`)
      queryClient.invalidateQueries({ queryKey: ['indie-book', slug] })
    },
    onError: (error: unknown) => {
      toast.error(error.message || 'Failed to borrow ebook')
    },
  })

  const waitlistMutation = useMutation({
    mutationFn: joinWaitlist,
    onSuccess: (data) => {
      toast.success(`Added to waitlist (position ${data.position})`)
    },
    onError: (error: unknown) => {
      toast.error(error.message || 'Failed to join waitlist')
    },
  })

  const handleShare = async () => {
    const url = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({
          title: book?.title,
          text: `Check out "${book?.title}" by ${book?.author_pen_name}`,
          url,
        })
      } catch {
        // User cancelled or share failed
      }
    } else {
      await navigator.clipboard.writeText(url)
      toast.success(t('indieBookDetail.linkCopiedToClipboard'))
    }
  }

  const handleCopyEmbed = () => {
  // Set page title
  useEffect(() => {
    if (book) {
      document.title = `${book.title} by ${book.author_pen_name} | Indie Books`
    }
    return () => { document.title = 'LSC Library' }
  }, [book])

    if (!book) return
    const embedCode = `<iframe src="${window.location.origin}${getBookEmbedUrl(book.id)}" width="400" height="180" frameborder="0"></iframe>`
    navigator.clipboard.writeText(embedCode)
    toast.success('Embed code copied!')
  }

  // Set page title
  useEffect(() => {
    if (book) {
      document.title = `${book.title} by ${book.author_pen_name} | Indie Books`
    }
    return () => { document.title = 'LSC Library' }
  }, [book])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error || !book) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Book Not Found
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          This book may have been removed or is no longer available.
        </p>
        <Link to="/indie" className="text-lsc-orange hover:underline">
          Browse other books
        </Link>
      </div>
    )
  }

  const ratingInfo = CONTENT_RATING_LABELS[book.content_rating] ?? { label: 'Unrated', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300' }
  const isAvailable = book.available_copies > 0

  return (
    <div className="max-w-5xl mx-auto space-y-8">
        {/* Breadcrumb */}
        <nav className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          <Link to="/indie" className="hover:text-lsc-orange hover:underline">Indie Books</Link>
          {book.genre && (
            <>
              <span className="mx-2">/</span>
              <Link to={`/indie/genre/${encodeURIComponent(book.genre)}`} className="hover:text-lsc-orange hover:underline">
                {book.genre}
              </Link>
            </>
          )}
          <span className="mx-2">/</span>
          <span className="text-lsc-dark dark:text-lsc-cream">{book.title}</span>
        </nav>

        {/* Main Content */}
        <div className="grid md:grid-cols-3 gap-8">
          {/* Cover and Actions */}
          <div className="space-y-4">
            <div className="aspect-[2/3] bg-lsc-cream dark:bg-lsc-brown rounded-xl overflow-hidden shadow-lg">
              {book.cover_url ? (
                <img
                  src={book.cover_url}
                  alt={`Cover of ${book.title}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <BookOpen className="w-24 h-24 text-lsc-orange/30" />
                </div>
              )}
            </div>

            {/* Availability */}
            <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                {isAvailable ? (
                  <span className="flex items-center gap-2 text-green-600 dark:text-green-400 font-medium">
                    <CheckCircle className="w-5 h-5" />
                    Available Now
                  </span>
                ) : (
                  <span className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-medium">
                    <Clock className="w-5 h-5" />
                    Join Waitlist
                  </span>
                )}
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {book.available_copies}/{book.total_copies} copies
                </span>
              </div>

              {user ? (
                isAvailable ? (
                  <button
                    onClick={() => borrowMutation.mutate(book.id)}
                    disabled={borrowMutation.isPending}
                    className="w-full py-3 bg-lsc-orange text-white rounded-xl font-medium hover:bg-lsc-orange/90 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {borrowMutation.isPending ? (
                      <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                    ) : (
                      <BookMarked className="w-5 h-5" />
                    )}
                    Borrow for {book.borrow_duration_days} days
                  </button>
                ) : (
                  <button
                    onClick={() => waitlistMutation.mutate(book.id)}
                    disabled={waitlistMutation.isPending}
                    className="w-full py-3 border-2 border-lsc-orange text-lsc-orange rounded-xl font-medium hover:bg-lsc-orange/10 disabled:opacity-50"
                  >
                    Join Waitlist
                  </button>
                )
              ) : (
                <Link
                  to="/login"
                  className="block w-full py-3 bg-lsc-orange text-white rounded-xl font-medium text-center hover:bg-lsc-orange/90"
                >
                  Sign in to Borrow
                </Link>
              )}

              {book.purchase_url && (
                <a
                  href={book.purchase_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full mt-3 py-3 border-2 border-green-600 text-green-700 dark:border-green-500 dark:text-green-400 rounded-xl font-medium hover:bg-green-50 dark:hover:bg-green-900/20 flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-5 h-5" />
                  Buy Now
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>

            {/* Share & Embed */}
            <div className="flex gap-2">
              <button
                onClick={handleShare}
                className="flex-1 py-2 border border-lsc-border dark:border-earth-700 rounded-lg flex items-center justify-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-800"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
              <button
                onClick={handleCopyEmbed}
                className="flex-1 py-2 border border-lsc-border dark:border-earth-700 rounded-lg flex items-center justify-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-800"
              >
                <Code className="w-4 h-4" />
                Embed
              </button>
            </div>
          </div>

          {/* Book Details */}
          <div className="md:col-span-2 space-y-6">
            {/* Title and Author */}
            <div>
              <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                {book.title}
              </h1>
              <Link
                to={`/indie/author/${generateSlug(book.author_pen_name, book.author_id)}`}
                className="inline-flex items-center gap-2 text-lg text-lsc-orange hover:underline"
              >
                <User className="w-5 h-5" />
                {book.author_pen_name}
                {book.author_verified && (
                  <ShieldCheck className="w-4 h-4 text-earth-500" title="Verified Author" />
                )}
              </Link>
            </div>

            {/* Stats Row */}
            <div className="flex flex-wrap items-center gap-4">
              {book.average_rating && (
                <div className="flex items-center gap-2">
                  <StarRating rating={Math.round(book.average_rating)} />
                  <span className="font-medium text-lsc-dark dark:text-lsc-cream">{book.average_rating.toFixed(1)}</span>
                  <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                    ({book.rating_count} reviews)
                  </span>
                </div>
              )}
              <span className="flex items-center gap-1 text-lsc-dark/70 dark:text-lsc-cream/70">
                <Users className="w-4 h-4" />
                {book.total_borrows} borrows
              </span>
              <span className={clsx('px-3 py-1 rounded-full text-sm font-medium', ratingInfo.color)}>
                {ratingInfo.label}
              </span>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap gap-2">
              {book.genre && (
                <Link
                  to={`/indie/genre/${encodeURIComponent(book.genre)}`}
                  className="px-3 py-1 bg-lsc-cream dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream rounded-full text-sm hover:bg-lsc-orange/20"
                >
                  {book.genre}
                </Link>
              )}
              {book.subjects?.map((subject) => (
                <span key={subject} className="px-3 py-1 bg-lsc-cream/50 dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-full text-xs">
                  {subject}
                </span>
              ))}
            </div>

            {/* Content Warnings */}
            {book.content_warnings.length > 0 && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 mb-2">
                  <AlertCircle className="w-5 h-5" />
                  <span className="font-medium">Content Warnings</span>
                </div>
                <p className="text-sm text-amber-700/80 dark:text-amber-400/80">
                  {book.content_warnings.join(', ')}
                </p>
              </div>
            )}

            {/* Description */}
            <div>
              <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
                About This Book
              </h2>
              <div className="prose dark:prose-invert max-w-none">
                <p className="text-lsc-dark/80 dark:text-lsc-cream/80 whitespace-pre-wrap">
                  {book.description}
                </p>
              </div>
            </div>

            {/* Book Details Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl p-4">
              {book.word_count && (
                <div>
                  <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Word Count</div>
                  <div className="font-medium text-lsc-dark dark:text-lsc-cream">{book.word_count.toLocaleString()}</div>
                </div>
              )}
              <div>
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Language</div>
                <div className="font-medium text-lsc-dark dark:text-lsc-cream flex items-center gap-1">
                  <Globe className="w-3 h-3" />
                  {book.language.toUpperCase()}
                </div>
              </div>
              {book.publication_year && (
                <div>
                  <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Published</div>
                  <div className="font-medium text-lsc-dark dark:text-lsc-cream flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {book.publication_year}
                  </div>
                </div>
              )}
              {book.isbn && (
                <div>
                  <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">ISBN</div>
                  <div className="font-medium text-sm text-lsc-dark dark:text-lsc-cream">{book.isbn}</div>
                </div>
              )}
            </div>

            {/* Author Info */}
            {book.author_bio && (
              <div className="bg-lsc-cream/50 dark:bg-earth-800 rounded-xl p-4">
                <h3 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
                  About the Author
                </h3>
                <div className="flex gap-4">
                  {book.author_profile_image && (
                    <img
                      src={book.author_profile_image}
                      alt={book.author_pen_name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  )}
                  <div className="flex-1">
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 line-clamp-3">
                      {book.author_bio}
                    </p>
                    <Link
                      to={`/indie/author/${generateSlug(book.author_pen_name, book.author_id)}`}
                      className="text-sm text-lsc-orange hover:underline mt-2 inline-block"
                    >
                      View all books by {book.author_pen_name}
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Reviews Section */}
        {reviews && reviews.length > 0 && (
          <section>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              Reader Reviews
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {reviews.slice(0, 4).map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          </section>
        )}

        {/* Recommendations */}
        {recommendations && recommendations.length > 0 && (
          <section>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              You Might Also Like
            </h2>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
              {recommendations.map((rec) => (
                <RecommendationCard key={rec.id} book={rec} />
              ))}
            </div>
          </section>
        )}
      </div>
  )
}
