import { useEffect } from "react"
import { useParams, Link } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, Calendar, Clock, User, ChevronLeft, ChevronRight } from "lucide-react"
import DOMPurify from "dompurify"
import { getBlogPost, getBlogSeries } from "@/services/blog-api"
import RelatedPosts from "@/components/RelatedPosts"

export default function BlogDetailPage(): React.ReactElement {
  const { slug } = useParams<{ slug: string }>()

  const { data: post, isLoading, error } = useQuery({
    queryKey: ["blog", "post", slug],
    queryFn: () => getBlogPost(slug!),
    enabled: !!slug,
  })

  const { data: seriesPosts } = useQuery({
    queryKey: ["blog", "series", post?.series_name],
    queryFn: () => getBlogSeries(post!.series_name!),
    enabled: !!post?.series_name,
  })

  // RSS feed auto-discovery
  useEffect(() => {
    const link = document.createElement("link")
    link.rel = "alternate"
    link.type = "application/atom+xml"
    link.title = "L30 Library Blog"
    link.href = "/api/v1/blog/feed"
    document.head.appendChild(link)
    return () => {
      document.head.removeChild(link)
    }
  }, [])

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto animate-pulse space-y-4">
        <div className="h-8 bg-lsc-cream dark:bg-earth-800 rounded w-3/4" />
        <div className="h-4 bg-lsc-cream dark:bg-earth-800 rounded w-1/2" />
        <div className="h-64 bg-lsc-cream dark:bg-earth-800 rounded" />
      </div>
    )
  }

  if (error || !post) {
    return (
      <div className="max-w-3xl mx-auto text-center py-12">
        <p className="text-lsc-dark/60 dark:text-lsc-cream/60">Post not found.</p>
        <Link to="/blog" className="text-lsc-orange hover:underline mt-2 inline-block">
          Back to blog
        </Link>
      </div>
    )
  }

  const publishedDate = post.published_at
    ? new Date(post.published_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null

  const currentIndex = seriesPosts?.findIndex((p) => p.slug === post.slug) ?? -1
  const prevPost = currentIndex > 0 ? seriesPosts?.[currentIndex - 1] : null
  const nextPost = currentIndex >= 0 && seriesPosts ? seriesPosts[currentIndex + 1] : null

  const sanitizedBody = DOMPurify.sanitize(post.body)

  return (
    <article className="max-w-3xl mx-auto space-y-8">
      {/* Back link */}
      <Link
        to="/blog"
        className="inline-flex items-center gap-1 text-sm text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-orange transition-colors"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Back to blog
      </Link>

      {/* Header */}
      <header className="space-y-4">
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream leading-tight">
          {post.title}
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
          <span className="flex items-center gap-1.5">
            <User className="w-4 h-4" aria-hidden="true" />
            {post.author_name}
            {post.author_role && `, ${post.author_role}`}
          </span>
          {publishedDate && (
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <time dateTime={post.published_at!}>{publishedDate}</time>
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" aria-hidden="true" />
            {post.read_time_minutes} min read
          </span>
        </div>

        {/* Tags */}
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <Link
                key={tag.id}
                to={`/blog?tag=${tag.slug}`}
                className="px-2.5 py-1 text-xs rounded-full bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-orange/10 transition-colors"
              >
                {tag.name}
              </Link>
            ))}
          </div>
        )}

        {/* Series indicator */}
        {post.series_name && (
          <div className="px-4 py-3 bg-lsc-cream dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 text-sm">
            Part of the series: <strong>{post.series_name}</strong>
            {post.series_order != null && ` (Part ${post.series_order})`}
          </div>
        )}
      </header>

      {/* TL;DR */}
      {post.tldr && (
        <aside className="px-5 py-4 bg-lsc-cream/50 dark:bg-earth-800 rounded-xl border-l-4 border-lsc-orange">
          <p className="text-sm font-medium text-lsc-dark/80 dark:text-lsc-cream/80 mb-1">
            Quick version
          </p>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{post.tldr}</p>
        </aside>
      )}

      {/* Body */}
      <div
        className="prose prose-lg dark:prose-invert max-w-none
          prose-headings:font-serif prose-headings:text-lsc-dark dark:prose-headings:text-lsc-cream
          prose-p:text-lsc-dark/80 dark:prose-p:text-lsc-cream/80
          prose-a:text-lsc-orange hover:prose-a:underline
          prose-blockquote:border-lsc-orange prose-blockquote:text-lsc-dark/70 dark:prose-blockquote:text-lsc-cream/70
          prose-code:bg-lsc-cream dark:prose-code:bg-earth-800 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded"
        dangerouslySetInnerHTML={{ __html: sanitizedBody }}
      />

      {/* Series navigation */}
      {(prevPost || nextPost) && (
        <nav className="flex items-stretch gap-4 pt-6 border-t border-lsc-border dark:border-earth-700" aria-label="Series navigation">
          {prevPost ? (
            <Link
              to={`/blog/${prevPost.slug}`}
              className="flex-1 flex items-center gap-2 p-4 rounded-xl border border-lsc-border dark:border-earth-700 hover:border-lsc-orange/40 transition-colors"
            >
              <ChevronLeft className="w-5 h-5 shrink-0 text-lsc-dark/40" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">Previous in series</p>
                <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">{prevPost.title}</p>
              </div>
            </Link>
          ) : (
            <div className="flex-1" />
          )}
          {nextPost ? (
            <Link
              to={`/blog/${nextPost.slug}`}
              className="flex-1 flex items-center justify-end gap-2 p-4 rounded-xl border border-lsc-border dark:border-earth-700 hover:border-lsc-orange/40 transition-colors text-right"
            >
              <div className="min-w-0">
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">Next in series</p>
                <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">{nextPost.title}</p>
              </div>
              <ChevronRight className="w-5 h-5 shrink-0 text-lsc-dark/40" aria-hidden="true" />
            </Link>
          ) : (
            <div className="flex-1" />
          )}
        </nav>
      )}

      {/* Related posts */}
      <RelatedPosts slug={post.slug} />
    </article>
  )
}
