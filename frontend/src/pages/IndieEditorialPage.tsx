/* eslint-disable react-hooks/set-state-in-effect */
/**
 * Indie Editorial Page
 * Route: /indie/editorial (public)
 */
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Newspaper, ChevronLeft, ChevronRight, Loader2, AlertCircle, Filter } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import EditorialFeatureCard from '@/components/indie/EditorialFeatureCard'
import { getEditorialFeatures, getEditorialTypes, type EditorialFeatureResponse, type EditorialFeatureTypeResponse } from '@/api/domains/content/indie-engagement-api'
import { t } from '@/i18n'

export default function IndieEditorialPage(): React.ReactElement {
  const [page, setPage] = useState(1)
  const [typeFilter, setTypeFilter] = useState('')

  useEffect(() => {
    document.title = 'From the Library | Indie Editorial'
    return () => { document.title = 'L/30 Library' }
  }, [])

  useEffect(() => { setPage(1) }, [typeFilter])

  const { data: types } = useQuery<EditorialFeatureTypeResponse[]>({
    queryKey: ['indie-editorial-types'],
    queryFn: getEditorialTypes,
    staleTime: 300_000,
  })

  const { data, isLoading, error } = useQuery({
    queryKey: ['indie-editorial', page, typeFilter],
    queryFn: () => getEditorialFeatures(page, typeFilter || undefined),
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const features: EditorialFeatureResponse[] = Array.isArray(data) ? data : (data as any)?.items ?? []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const totalPages = (data as any)?.pages ?? 1

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Unable to Load</h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Please refresh the page or try again later.</p>
      </div>
    )
  }

  return (
    
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link to="/indie/discover" className="text-sm text-lsc-orange hover:underline flex items-center gap-1 mb-2">
            <ChevronLeft className="w-4 h-4" /> Back to Discover
          </Link>
          <h1 className="flex items-center gap-2 text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            <Newspaper className="w-7 h-7 text-lsc-orange" aria-hidden="true" />
            From the Library
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">Staff-curated features, author spotlights, and themed collections.</p>
        </div>
        {types && types.length > 0 && (
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" aria-hidden="true" />
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-800 text-sm text-lsc-dark dark:text-lsc-cream px-3 py-2 focus:ring-2 focus:ring-lsc-orange focus:border-lsc-orange" aria-label={t('aria.indieEditorial.filterByType')}>
              <option value="">All Types</option>
              {types.filter((t) => t.is_active).map((t) => (<option key={t.slug} value={t.slug}>{t.label}</option>))}
            </select>
          </div>
        )}
      </div>

      {features.length === 0 ? (
        <div className="text-center py-16">
          <Newspaper className="w-12 h-12 mx-auto mb-3 text-lsc-dark/20 dark:text-lsc-cream/20" />
          <p className="text-lsc-dark/60 dark:text-lsc-cream/60">No editorial features published yet.{typeFilter && ' Try removing the filter.'}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => (<EditorialFeatureCard key={feature.id} feature={feature} />))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 pt-4">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className={clsx('flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors', page <= 1 ? 'text-lsc-dark/30 dark:text-lsc-cream/60 cursor-not-allowed' : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700')} aria-label={t('aria.account.previousPage')}>
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">Page {page} of {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className={clsx('flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors', page >= totalPages ? 'text-lsc-dark/30 dark:text-lsc-cream/60 cursor-not-allowed' : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700')} aria-label={t('aria.account.nextPage')}>
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  
  )
}
