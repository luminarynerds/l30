import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Star, Heart, BookOpen, Search, Loader2, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { useTranslation, t} from '@/i18n'

interface CurationItem {
  id: number
  title: string
  author_pen_name: string
  cover_url: string | null
  is_featured: boolean
  is_staff_pick: boolean
  featured_order: number
  staff_pick_order: number
  average_rating: number | null
  total_borrows: number
  ai_quality_score: number | null
}

interface CurationData {
  featured: CurationItem[]
  staff_picks: CurationItem[]
  all_ebooks: CurationItem[]
}

export default function AdminIndieCurationPage() {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { t: _t } = useTranslation()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery<CurationData>({
    queryKey: ['indie-admin-curation'],
    queryFn: () => api.get(`${API_BASE}/indie/admin/curation`),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ ebookId, updates }: { ebookId: number; updates: Record<string, unknown> }) =>
      api.put(`${API_BASE}/indie/admin/curation/${ebookId}`, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['indie-admin-curation'] })
      toast.success(t('toast.adminIndieCuration.curationUpdated'))
    },
    onError: () => toast.error(t('toast.failedToUpdate')),
  })

  const featured = data?.featured || []
  const staffPicks = data?.staff_picks || []
  const allEbooks = (data?.all_ebooks || []).filter(
    (e) => !search || e.title.toLowerCase().includes(search.toLowerCase()) || e.author_pen_name.toLowerCase().includes(search.toLowerCase())
  )

  const toggleFeatured = (item: CurationItem) => {
    toggleMutation.mutate({
      ebookId: item.id,
      updates: { is_featured: !item.is_featured },
    })
  }

  const toggleStaffPick = (item: CurationItem) => {
    toggleMutation.mutate({
      ebookId: item.id,
      updates: { is_staff_pick: !item.is_staff_pick },
    })
  }

  const BookRow = ({ item, showActions = true }: { item: CurationItem; showActions?: boolean }) => (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700">
      <div className="w-10 h-14 bg-earth-100 dark:bg-earth-700 rounded flex-shrink-0 overflow-hidden">
        {item.cover_url ? (
          <img src={item.cover_url} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-earth-600" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-earth-900 dark:text-earth-100 truncate" title={item.title}>{item.title}</p>
        <p className="text-xs text-earth-600 dark:text-earth-400">{item.author_pen_name}</p>
        <div className="flex gap-3 mt-0.5">
          {item.average_rating != null && (
            <span className="text-xs text-earth-600">{item.average_rating.toFixed(1)} rating</span>
          )}
          <span className="text-xs text-earth-600">{item.total_borrows} borrows</span>
        </div>
      </div>
      {showActions && (
        <div className="flex gap-1 flex-shrink-0">
          <button
            onClick={() => toggleFeatured(item)}
            disabled={toggleMutation.isPending}
            className={`p-2 rounded-lg transition-colors ${
              item.is_featured
                ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'
                : 'bg-earth-100 dark:bg-earth-700 text-earth-600 hover:text-amber-500'
            }`}
            title={item.is_featured ? 'Remove from Featured' : 'Add to Featured'}
          >
            <Star className="w-4 h-4" fill={item.is_featured ? 'currentColor' : 'none'} />
          </button>
          <button
            onClick={() => toggleStaffPick(item)}
            disabled={toggleMutation.isPending}
            className={`p-2 rounded-lg transition-colors ${
              item.is_staff_pick
                ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400'
                : 'bg-earth-100 dark:bg-earth-700 text-earth-600 hover:text-rose-500'
            }`}
            title={item.is_staff_pick ? 'Remove from Staff Picks' : 'Add to Staff Picks'}
          >
            <Heart className="w-4 h-4" fill={item.is_staff_pick ? 'currentColor' : 'none'} />
          </button>
        </div>
      )}
    </div>
  )

  return (
    <AdminShell title="Catalog Curation">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-serif font-bold text-earth-900 dark:text-earth-100">
              Catalog Curation
            </h1>
            <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">
              Manage featured books and staff picks on the indie catalog page
            </p>
          </div>
          <button
            onClick={() => queryClient.invalidateQueries({ queryKey: ['indie-admin-curation'] })}
            className="p-2 rounded-lg bg-earth-100 dark:bg-earth-800 text-earth-600 hover:text-earth-700 dark:hover:text-earth-300 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 text-earth-600 animate-spin" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Featured Books */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <Star className="w-5 h-5 text-amber-500" />
                <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-100">
                  Featured Books
                </h2>
                <span className="text-xs px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded-full">
                  {featured.length}
                </span>
              </div>
              {featured.length === 0 ? (
                <p className="text-sm text-earth-600 italic py-4">
                  No featured books selected. Use the star button below to feature books.
                </p>
              ) : (
                <div className="space-y-2">
                  {featured.map((item) => <BookRow key={item.id} item={item} />)}
                </div>
              )}
            </section>

            {/* Staff Picks */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <Heart className="w-5 h-5 text-rose-500" />
                <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-100">
                  Staff Picks
                </h2>
                <span className="text-xs px-2 py-0.5 bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 rounded-full">
                  {staffPicks.length}
                </span>
              </div>
              {staffPicks.length === 0 ? (
                <p className="text-sm text-earth-600 italic py-4">
                  No staff picks selected. Use the heart button below to add staff picks.
                </p>
              ) : (
                <div className="space-y-2">
                  {staffPicks.map((item) => <BookRow key={item.id} item={item} />)}
                </div>
              )}
            </section>

            {/* Divider */}
            <hr className="border-earth-200 dark:border-earth-700" />

            {/* All Approved eBooks */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-earth-600" />
                  <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-100">
                    All Approved eBooks
                  </h2>
                  <span className="text-xs px-2 py-0.5 bg-earth-100 dark:bg-earth-800 text-earth-600 dark:text-earth-300 rounded-full">
                    {allEbooks.length}
                  </span>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-earth-600" />
                  <input
                    type="text"
                    placeholder={t('placeholder.adminIndieCuration.searchTitlesOrAuthors')}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 pr-3 py-2 text-sm rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100 placeholder-earth-400 w-64 focus:outline-none focus:ring-2 focus:ring-lsc-orange/50"
                  />
                </div>
              </div>
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {allEbooks.map((item) => <BookRow key={item.id} item={item} />)}
                {allEbooks.length === 0 && (
                  <p className="text-sm text-earth-600 italic py-4 text-center">
                    {search ? 'No matching eBooks found.' : 'No approved eBooks yet.'}
                  </p>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </AdminShell>
  )
}
