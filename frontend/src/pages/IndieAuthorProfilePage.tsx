/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Public Author Profile Page
 * SEO-friendly page for indie authors
 */
import { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  Users,
  Star,
  Loader2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  UserPlus,
  UserCheck,
  Code,
  Globe,
  BookMarked,
  CheckCircle,
  Clock,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { ShareButton } from '@/components/ShareButton'
import { clsx } from '@/utils/helpers'
import { formatGenre } from '@/utils/format-utils'
import { useAuth } from '@/contexts/AuthContext'
import {
  getPublicAuthorDetail,
  getPublicAuthorBooks,
  getAuthorEmbedUrl,
  type BookCard,
  type ContentRating,
} from '@/api/indie-catalog-api'
import {
  followAuthor,
  unfollowAuthor,
  getFollowStatus,
  getFollowerCount,
  getAuthorUpdates,
} from '@/api/indie-engagement-api'
import AuthorUpdateCard from '@/components/indie/AuthorUpdateCard'
import { t } from '@/i18n'
import { useBranding } from '@/contexts/BrandingContext'

function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return ['http:', 'https:'].includes(parsed.protocol)
  } catch {
    return false
  }
}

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
  ao: { label: 'Adults Only', color: 'bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-200' },
  explicit: { label: 'Explicit', color: 'bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-200' },
  clean: { label: 'Clean', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200' },
  unrated: { label: 'Unrated', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300' },
  not_rated: { label: 'Not Rated', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300' },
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
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream truncate" title={book.title}>
            {book.title}
          </h3>

          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {book.genre && (
              <span className="text-xs px-2 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 rounded">
                {formatGenre(book.genre)}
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

          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 line-clamp-2" title={book.description}>
            {book.description}
          </p>
        </div>
      </div>
    </Link>
  )
}

export default function IndieAuthorProfilePage(): React.ReactElement {
  const branding = useBranding()
  const { slug } = useParams<{ slug: string }>()
  const { user } = useAuth()
  const queryClient = useQueryClient()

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

  // Engagement queries
  const { data: followStatus } = useQuery({
    queryKey: ['follow-status', author?.id],
    queryFn: () => getFollowStatus(author!.id),
    enabled: !!author && !!user,
  })
  const { data: followerCount } = useQuery({
    queryKey: ['follower-count', author?.id],
    queryFn: () => getFollowerCount(author!.id),
    enabled: !!author,
  })
  const { data: authorUpdates } = useQuery({
    queryKey: ['author-updates', author?.id],
    queryFn: () => getAuthorUpdates(author!.id),
    enabled: !!author,
  })

  const followMutation = useMutation({
    mutationFn: () =>
      followStatus?.following ? unfollowAuthor(author!.id) : followAuthor(author!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-status', author?.id] })
      queryClient.invalidateQueries({ queryKey: ['follower-count', author?.id] })
    },
    onError: () => toast.error(t('toast.indieAuthorProfile.couldNotUpdateFollow')),
  })

  // Set page title
  useEffect(() => {
    if (author) {
      document.title = `${author.pen_name} | Indie Author`
    }
    return () => { document.title = branding.library_name }
  }, [author])

  const handleCopyEmbed = () => {
    if (!author) return
    const embedCode = `<iframe src="${window.location.origin}${getAuthorEmbedUrl(author.id)}" width="350" height="120" frameborder="0"></iframe>`
    navigator.clipboard.writeText(embedCode)
    toast.success(t('toast.indieAuthorProfile.embedCodeCopied'))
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
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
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
                  <ShieldCheck className="w-6 h-6 text-earth-600" aria-label={t('aria.indieAuthorProfile.verifiedAuthor')} />
                )}
              </div>

              {/* Stats */}
              <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                <span className="flex items-center gap-1">
                  <BookMarked className="w-4 h-4" />
                  {author.approved_books} {author.approved_books === 1 ? 'book' : 'books'}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  {author.total_borrows} total borrows
                </span>
                {followerCount && followerCount.count > 0 && (
                  <span className="flex items-center gap-1">
                    <UserPlus className="w-4 h-4" />
                    {followerCount.count} {followerCount.count === 1 ? 'follower' : 'followers'}
                  </span>
                )}
                {author.verified && (
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-earth-600" />
                    Verified Author
                  </span>
                )}
              </div>

              {/* Follow button */}
              <div className="flex justify-center md:justify-start mb-4">
                <button
                  onClick={() => {
                    if (!user) { toast.error(t('toast.indieAuthorProfile.signInToFollowAuthors')); return }
                    followMutation.mutate()
                  }}
                  disabled={followMutation.isPending}
                  className={clsx(
                    'flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-colors',
                    followStatus?.following
                      ? 'bg-lsc-orange/10 text-lsc-orange border border-lsc-orange/30 hover:bg-lsc-orange/20'
                      : 'bg-lsc-orange text-white hover:bg-lsc-orange/90'
                  )}
                  aria-label={followStatus?.following ? 'Unfollow author' : 'Follow author'}
                >
                  {followStatus?.following ? (
                    <><UserCheck className="w-4 h-4" /> Following</>
                  ) : (
                    <><UserPlus className="w-4 h-4" /> Follow</>
                  )}
                </button>
              </div>

              {/* Bio */}
              {author.bio && (
                <p className="text-lsc-dark/80 dark:text-lsc-cream/80 mb-4 max-w-2xl">
                  {author.bio}
                </p>
              )}

              {/* Links */}
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                {author.website_url && isSafeUrl(author.website_url) && (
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
                {author.goodreads_url && isSafeUrl(author.goodreads_url) && (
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
                {author.amazon_author_url && isSafeUrl(author.amazon_author_url) && (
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
              <BookOpen className="w-16 h-16 mx-auto mb-4 text-lsc-dark/30 dark:text-lsc-cream/60" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                No books available yet. Check back soon!
              </p>
            </div>
          )}
        </section>

        {/* Recent Updates */}
        {authorUpdates && authorUpdates.length > 0 && (
          <section>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
              Recent Updates
            </h2>
            <div className="space-y-4">
              {authorUpdates.slice(0, 5).map((update) => (
                <AuthorUpdateCard key={update.id} update={update} showAuthor={false} />
              ))}
            </div>
          </section>
        )}
      </div>
  
  )
}
