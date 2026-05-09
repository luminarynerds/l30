/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
// frontend/src/pages/BlogListPage.tsx
import { useState, useEffect, useRef, useCallback } from "react"
import { useQuery } from "@tanstack/react-query"
import { useSearchParams } from "react-router-dom"
import { Search, Tag as TagIcon, ChevronLeft, ChevronRight } from "lucide-react"
import { getBlogPosts, getBlogTags } from "@/services/blog-api"
import BlogCard from "@/components/BlogCard"
import { usePageMeta } from "@/hooks/usePageMeta"
import { useBranding } from '@/contexts/BrandingContext'
import { useTranslation } from '@/i18n/I18nContext'

export default function BlogListPage(): React.ReactElement {
  const branding = useBranding()
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTag = searchParams.get("tag") || undefined
  const searchQuery = searchParams.get("q") || ""
  const page = parseInt(searchParams.get("page") || "1", 10)

  const [searchInput, setSearchInput] = useState(searchQuery)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  usePageMeta({
    title: "Blog",
    description: `Practical insights on library technology, vendor strategy, and digital literacy from the ${branding.library_short_name} team.`,
    canonicalPath: "/blog",
  })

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
    link.title = `${branding.library_short_name} Blog`
    link.href = "/api/v1/blog/feed"
    document.head.appendChild(link)
    return () => {
      document.head.removeChild(link)
    }
  }, [])

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchInput(value)
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        const params = new URLSearchParams(searchParams)
        if (value.trim()) {
          params.set("q", value.trim())
        } else {
          params.delete("q")
        }
        params.delete("page")
        setSearchParams(params)
      }, 300)
    },
    [searchParams, setSearchParams]
  )

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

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
          {t('blog.pageTitle')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-xl mx-auto">
          {t('blog.pageSubtitle')}
        </p>
      </div>

      {/* Search -- live debounced */}
      <div className="max-w-md mx-auto">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70" aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={t('blog.searchPlaceholder')}
            className="w-full pl-9 pr-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            aria-label="Search blog posts"
          />
        </div>
      </div>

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
            <div key={i} className="bg-lsc-white dark:bg-earth-800 rounded-2xl border border-lsc-border dark:border-earth-700 p-5 motion-safe:animate-pulse h-48" />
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
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/60">
          <p>{t('blog.noPosts')}</p>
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
            {t('blog.previous')}
          </button>
          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
            {t('blog.pageOf', { page, totalPages })}
          </span>
          <button
            onClick={() => handlePageChange(page + 1)}
            disabled={page >= totalPages}
            className="flex items-center gap-1 px-3 py-2 text-sm rounded-xl border border-lsc-border dark:border-earth-700 disabled:opacity-40 hover:border-lsc-orange/40 transition-colors"
            aria-label="Next page"
          >
            {t('blog.next')}
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  )
}
