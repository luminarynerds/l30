/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BookOpen, ChevronLeft, ChevronRight, Star,
  Loader2, Sparkles, Headphones, Monitor, Disc3, Gamepad2,
} from 'lucide-react'
import { type CatalogItem } from '@/api/catalog-api'
import { getPublicStaffPicksLists, getPublicStaffPicksList } from '@/api/staff-picks-api'
import { fetchApi } from '@/api/fetchApi'

const ITEM_TYPE_FILTERS = [
  { value: '', label: 'All Genres' },
  { value: 'book', label: 'Books' },
  { value: 'audiobook', label: 'Audiobooks' },
  { value: 'ebook', label: 'E-Books' },
  { value: 'dvd', label: 'DVDs' },
  { value: 'game', label: 'Games' },
]

const SLIDE_COLORS = [
  'bg-lsc-rose',
  'bg-[#4A6E66]',
  'bg-[#7d5aaf]',
  'bg-lsc-rose-dark',
  'bg-[#7BA098]',
]

function itemTypeIcon(type: string) {
  switch (type) {
    case 'audiobook': return <Headphones className="w-3.5 h-3.5" aria-hidden="true" />
    case 'ebook': return <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
    case 'dvd': case 'bluray': case 'cd': case 'vinyl':
      return <Disc3 className="w-3.5 h-3.5" aria-hidden="true" />
    case 'game': return <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
    default: return <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
  }
}

function FeaturedSlide({ item, color }: { item: CatalogItem; color: string }) {
  return (
    <div className={`${color} rounded-xl p-6 flex gap-6 min-w-0 h-64 snap-center shrink-0 w-full md:w-[calc(50%-0.5rem)]`}>
      <Link
        to={`/catalog/${item.id}`}
        className="shrink-0 w-36 h-52 -mb-4 rounded-lg shadow-lg overflow-hidden bg-white/10 hover:scale-[1.02] transition-transform focus-ring"
      >
        {item.cover_url ? (
          <img
            src={item.cover_url}
            alt={`${item.title}${item.author ? ` by ${item.author}` : ''}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="w-12 h-12 text-white/40" aria-hidden="true" />
          </div>
        )}
      </Link>

      <div className="flex flex-col min-w-0 text-white py-1">
        <h3 className="font-serif font-bold text-lg leading-tight truncate">
          <Link to={`/catalog/${item.id}`} className="hover:underline decoration-2 underline-offset-2">
            {item.title}
          </Link>
        </h3>
        {item.author && (
          <p className="text-white/80 text-sm mt-1 truncate">by {item.author}</p>
        )}

        {item.description && (
          <p className="text-white/70 text-sm mt-3 line-clamp-3 leading-relaxed">
            {item.description}
          </p>
        )}

        <Link
          to={`/catalog/${item.id}`}
          className="mt-auto inline-flex self-start items-center gap-2 px-4 py-2 bg-white text-lsc-dark text-sm font-semibold rounded-full hover:bg-white/90 transition-colors"
        >
          View Details
        </Link>
      </div>
    </div>
  )
}

function BookCard({ item }: { item: CatalogItem }) {
  return (
    <Link
      to={`/catalog/${item.id}`}
      className="group bg-lsc-white dark:bg-earth-800 rounded-xl shadow-soft-sm hover:shadow-soft-md transition-all overflow-hidden flex flex-col focus-ring"
    >
      <div className="relative h-48 bg-lsc-cream dark:bg-earth-900 overflow-hidden">
        {item.cover_url ? (
          <img
            src={item.cover_url}
            alt=""
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="w-12 h-12 text-lsc-rose/30" aria-hidden="true" />
          </div>
        )}
        {item.status === 'available' && (
          <span className="absolute top-2 right-2 text-xs px-2 py-1 bg-forest-600 text-white rounded-full font-medium">
            Available
          </span>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream leading-tight truncate group-hover:text-lsc-rose transition-colors">
          {item.title}
        </h3>
        {item.author && (
          <p className="text-sm text-earth-500 dark:text-cream-400 mt-1 truncate">{item.author}</p>
        )}

        {item.description && (
          <p className="text-sm text-earth-500 dark:text-cream-400 mt-2 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        )}

        <div className="flex items-center gap-2 mt-auto pt-3">
          <span className="inline-flex items-center gap-1 text-xs px-2 py-1 bg-lsc-cream dark:bg-earth-900 text-earth-600 dark:text-cream-400 rounded-full">
            {itemTypeIcon(item.item_type)}
            {item.item_type}
          </span>
        </div>
      </div>
    </Link>
  )
}

function SidebarItem({ item, note }: { item: { id: number; title: string; author: string | null; cover_url?: string | null }; note?: string | null }) {
  return (
    <Link
      to={`/catalog/${item.id}`}
      className="flex gap-3 group py-2 focus-ring rounded-lg"
    >
      <div className="w-10 h-14 rounded bg-lsc-cream dark:bg-earth-900 overflow-hidden shrink-0">
        {item.cover_url ? (
          <img src={item.cover_url} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-lsc-rose/30" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate group-hover:text-lsc-rose transition-colors">
          {item.title}
        </p>
        {item.author && (
          <p className="text-xs text-earth-500 dark:text-cream-400 truncate">{item.author}</p>
        )}
        {note && (
          <p className="text-xs text-earth-400 dark:text-cream-500 italic truncate mt-0.5">{note}</p>
        )}
      </div>
    </Link>
  )
}

export default function DiscoverPage(): React.ReactElement {
  const [activeFilter, setActiveFilter] = useState('')
  const [slideIndex, setSlideIndex] = useState(0)

  // New arrivals for featured carousel
  const { data: featured, isLoading: featuredLoading } = useQuery({
    queryKey: ['discover-featured'],
    queryFn: () => fetchApi('/catalog?is_new=true&per_page=5'),
    staleTime: 5 * 60 * 1000,
  })

  // Browseable grid. Over-fetched (per_page=20) because we filter out
  // carousel + staff-pick IDs client-side and still want a full-looking grid
  // of ~12 cards. Backend has no exclude_ids param yet; this keeps the change
  // self-contained to a single component.
  const { data: browse, isLoading: browseLoading } = useQuery({
    queryKey: ['discover-browse', activeFilter],
    queryFn: () => {
      const params = new URLSearchParams({ per_page: '20' })
      if (activeFilter) params.append('item_type', activeFilter)
      return fetchApi(`/catalog?${params}`)
    },
    staleTime: 5 * 60 * 1000,
  })

  // Staff picks (public endpoint, no auth needed)
  const { data: staffPicksLists } = useQuery({
    queryKey: ['discover-staff-picks-lists'],
    queryFn: () => getPublicStaffPicksLists(3),
    staleTime: 10 * 60 * 1000,
  })

  const firstListId = staffPicksLists?.[0]?.id
  const { data: staffPicksDetail } = useQuery({
    queryKey: ['discover-staff-picks', firstListId],
    queryFn: () => getPublicStaffPicksList(firstListId!),
    enabled: !!firstListId,
    staleTime: 10 * 60 * 1000,
  })

  // Cross-rail dedup: staff picks have editorial priority; New Arrivals
  // carousel removes any ID also surfaced in the staff-pick rail. Browse grid
  // then removes anything in either rail. Editions (book + audiobook of the
  // same title) keep both IDs — dedup is by catalog id only, not by title.
  const { featuredItems, browseItems } = useMemo(() => {
    const rawFeatured: CatalogItem[] = featured?.items || []
    const rawBrowse: CatalogItem[] = browse?.items || []
    const staffPickIds = new Set<number>(
      (staffPicksDetail?.items || []).map((p) => p.catalog_item.id),
    )
    const dedupedFeatured = rawFeatured.filter((it) => !staffPickIds.has(it.id))
    const featuredIds = new Set<number>(dedupedFeatured.map((it) => it.id))
    const dedupedBrowse = rawBrowse
      .filter((it) => !featuredIds.has(it.id) && !staffPickIds.has(it.id))
      .slice(0, 12)
    return { featuredItems: dedupedFeatured, browseItems: dedupedBrowse }
  }, [featured, browse, staffPicksDetail])

  const canPrev = slideIndex > 0
  const canNext = slideIndex < Math.max(0, featuredItems.length - 2)

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Discover
        </h1>
        <p className="text-earth-500 dark:text-cream-400 mt-1">
          Staff picks, new arrivals, and what your neighbors are reading
        </p>
      </div>

      {/* Featured Carousel */}
      <section aria-label="New arrivals">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-lsc-rose" aria-hidden="true" />
            New Arrivals
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setSlideIndex(Math.max(0, slideIndex - 1))}
              disabled={!canPrev}
              aria-label="Previous featured items"
              className="p-2 rounded-full border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream disabled:opacity-30 hover:bg-lsc-cream dark:hover:bg-earth-800 transition-colors focus-ring"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setSlideIndex(Math.min(featuredItems.length - 2, slideIndex + 1))}
              disabled={!canNext}
              aria-label="Next featured items"
              className="p-2 rounded-full border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream disabled:opacity-30 hover:bg-lsc-cream dark:hover:bg-earth-800 transition-colors focus-ring"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {featuredLoading ? (
          <div className="flex items-center justify-center h-64 text-earth-400">
            <Loader2 className="w-8 h-8 animate-spin" aria-label="Loading featured items" />
          </div>
        ) : featuredItems.length > 0 ? (
          <div className="overflow-hidden">
            <div
              className="flex gap-4 transition-transform duration-300 ease-in-out"
              style={{ transform: `translateX(-${slideIndex * 52}%)` }}
            >
              {featuredItems.map((item, i) => (
                <FeaturedSlide
                  key={item.id}
                  item={item}
                  color={SLIDE_COLORS[i % SLIDE_COLORS.length] ?? ''}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center text-earth-400 dark:text-cream-500 bg-lsc-cream dark:bg-earth-900 rounded-xl">
            <p>Check back soon for new arrivals</p>
          </div>
        )}
      </section>

      {/* Main content + sidebar */}
      <div className="flex gap-8">
        <section className="flex-1 min-w-0" aria-label="Browse catalog">
          <div className="flex items-center gap-2 border-b border-lsc-border dark:border-earth-700 pb-3 mb-6 overflow-x-auto scrollbar-hide">
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream shrink-0 mr-2">
              Browse
            </h2>
            <div role="tablist" className="flex gap-1">
              {ITEM_TYPE_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  role="tab"
                  aria-selected={activeFilter === filter.value}
                  onClick={() => setActiveFilter(filter.value)}
                  className={`text-sm px-3 py-1.5 rounded-full whitespace-nowrap transition-colors focus-ring ${
                    activeFilter === filter.value
                      ? 'bg-lsc-rose text-white font-medium'
                      : 'text-earth-600 dark:text-cream-400 hover:bg-lsc-cream dark:hover:bg-earth-800'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {browseLoading ? (
            <div className="flex items-center justify-center h-48 text-earth-400">
              <Loader2 className="w-8 h-8 animate-spin" aria-label="Loading catalog" />
            </div>
          ) : browseItems.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" role="tabpanel">
              {browseItems.map((item) => (
                <BookCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-earth-400 dark:text-cream-500" role="tabpanel">
              <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-40" aria-hidden="true" />
              <p>No items found in this category</p>
            </div>
          )}

          {browseItems.length > 0 && (
            <div className="mt-8 text-center">
              <Link
                to="/catalog"
                className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-rose hover:bg-lsc-rose/90 text-white font-medium rounded-xl transition-colors focus-ring"
              >
                View Full Catalog
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>

        {/* Sidebar */}
        <aside className="hidden lg:block w-72 shrink-0 space-y-8">
          <section aria-label="Staff picks">
            <h3 className="text-sm font-bold uppercase tracking-wider text-earth-500 dark:text-cream-400 mb-4 flex items-center gap-2">
              <Star className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
              {staffPicksDetail?.title || 'Staff Picks'}
            </h3>
            <div className="space-y-1">
              {staffPicksDetail?.items?.length ? (
                staffPicksDetail.items.slice(0, 5).map((pick) => (
                  <SidebarItem
                    key={pick.id}
                    item={{
                      id: pick.catalog_item.id,
                      title: pick.catalog_item.title,
                      author: pick.catalog_item.author,
                    }}
                    note={pick.staff_notes}
                  />
                ))
              ) : (
                <p className="text-sm text-earth-400 dark:text-cream-500 italic">
                  Our librarians are curating picks — check back soon
                </p>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
