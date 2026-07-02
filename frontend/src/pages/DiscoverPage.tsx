/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Discover — the library's front door. Leads with New Arrivals, offers
 * reader-shelf doorways, and routes to /picks (curation) and /catalog
 * (full browse) rather than duplicating either in-page.
 */
import { useQuery } from '@tanstack/react-query'
import CatalogShelf from '@/pages/catalog/components/CatalogShelf'
import { getNewArrivals } from '@/api/domains/catalog/catalog-api'
import { t } from '@/i18n'

export default function DiscoverPage(): React.ReactElement {
  const { data: arrivals } = useQuery({
    queryKey: ['discover-new-arrivals'],
    queryFn: () => getNewArrivals({ limit: 12, days: 30 }),
    staleTime: 5 * 60 * 1000,
  })

  const arrivalItems = (arrivals?.items ?? []).map((i) => ({
    id: i.id,
    title: i.title,
    author: i.author,
    item_type: i.item_type,
    status: i.status,
    cover_url: i.cover_url,
    page_count: i.page_count,
  }))

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 md:py-12 space-y-12">
      <header className="space-y-2">
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Discover
        </h1>
        <p className="text-earth-600 dark:text-cream-400 max-w-2xl">
          {t('discover.intro', 'Start here. See what just landed, follow a reader shelf, or head straight to the full catalog.')}
        </p>
      </header>

      {/* New Arrivals — CatalogShelf returns null when empty, so no dead band. */}
      <CatalogShelf title={t('discover.newArrivals', 'New Arrivals')} items={arrivalItems} />
    </div>
  )
}
