// frontend/src/pages/BlogListPage.tsx
import { useState, useEffect } from "react"
import { useQuery } from "@tanstack/react-query"
import { useParams, useSearchParams } from "react-router-dom"
import { Search, Tag as TagIcon, ChevronLeft, ChevronRight } from "lucide-react"
import { getBlogPosts, getBlogTags } from "@/services/blog-api"
import BlogCard from "@/components/BlogCard"

export default function BlogListPage(): React.ReactElement {
  const { tagSlug } = useParams<{ tagSlug?: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTag = tagSlug || searchParams.get("tag") || undefined
  const searchQuery = searchParams.get("q") || ""
  const page = parseInt(searchParams.get("page") || "1", 10)

  const [searchInput, setSearchInput] = useState(searchQuery)

  const { data: postsData, isLoading } = useQuery({
    queryKey: ["blog", "posts", { tag: activeTag, q: searchQuery, page }],
    queryFn: () => getBlogPosts({ tag: activeTag, q: searchQuery || undefined, page, per_page: 12 }),
  })

  const { data: tags } = useQuery({
    queryKey: ["blog", "tags"],
    queryFn: getBlogTags,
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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams(searchParams)
    if (searchInput) {
      params.set("q", searchInput)
    } else {
      params.delete("q")
    }
    params.delete("page")
    setSearchParams(params)
  }

  const handleTagClick = (slug: string) => {
    const params = new URLSearchParams(searchParams)
    if (activeTag === slug) {
      params.delete("tag")
    } else {
      params.set("tag", slug)
    }
    params.delete("page")
    setSearchParams(params)
  }

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams)
    params.set("page", newPage.toString())
    setSearchParams(params)
  }

  const totalPages = postsData ? Math.ceil(postsData.total / postsData.per_page) : 0

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Blog
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-xl mx-auto">
          Practical insights on library technology, vendor strategy, and digital literacy.
        </p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2 max-w-md mx-auto">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40" aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search posts..."
            className="w-full pl-9 pr-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            aria-label="Search blog posts"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-lsc-orange text-white rounded-2xl font-medium hover:bg-lsc-orange/90 transition-colors"
        >
          Search
        </button>
      </form>

      {/* Tags */}
      {tags && tags.length > 0 && (
        <div className="flex flex-wrap gap-2 justify-center" role="list" aria-label="Filter by tag">
          {tags.map((tag) => (
            <button
              key={tag.id}
              role="listitem"
              onClick={() => handleTagClick(tag.slug)}
              className={`flex items-center gap-1 px-3 py-1.5 text-sm rounded-full border transition-colors ${
                activeTag === tag.slug
                  ? "bg-lsc-orange text-white border-lsc-orange"
                  : "border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:border-lsc-orange/40"
              }`}
              aria-pressed={activeTag === tag.slug}
            >
              <TagIcon className="w-3 h-3" aria-hidden="true" />
              {tag.name}
              {tag.post_count != null && (
                <span className="text-xs opacity-70">({tag.post_count})</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-lsc-white dark:bg-earth-800 rounded-2xl border border-lsc-border dark:border-earth-700 p-5 animate-pulse h-48" />
          ))}
        </div>
      )}

      {/* Posts */}
      {postsData && postsData.items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {postsData.items.map((post) => (
            <BlogCard key={post.id} post={post} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {postsData && postsData.items.length === 0 && (
        <div className="text-center py-12 text-lsc-dark/60 dark:text-lsc-cream/60">
          <p>No posts found.</p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav className="flex items-center justify-center gap-4" aria-label="Blog pagination">
          <button
            onClick={() => handlePageChange(page - 1)}
            disabled={page <= 1}
            className="flex items-center gap-1 px-3 py-2 text-sm rounded-xl border border-lsc-border dark:border-earth-700 disabled:opacity-40 hover:border-lsc-orange/40 transition-colors"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Previous
          </button>
          <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= totalPages}
            className="flex items-center gap-1 px-3 py-2 text-sm rounded-xl border border-lsc-border dark:border-earth-700 disabled:opacity-40 hover:border-lsc-orange/40 transition-colors"
            aria-label="Next page"
          >
            Next
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  )
}
