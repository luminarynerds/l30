/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen } from 'lucide-react'
import { getNewArrivals } from '@/api/domains/catalog/catalog-api'
import {
  getPublicStaffPicksLists,
  getPublicStaffPicksList,
} from '@/api/domains/content/staff-picks-api'
import { useTranslation } from '@/i18n/I18nContext'

interface ShelfCardItem {
  id: number
  title: string
  author: string | null
  cover_url: string | null
}

interface ShelfProps {
  title: string
  subtitle?: string | null
  items: ShelfCardItem[]
  ariaLabel: string
}

function Shelf({ title, subtitle, items, ariaLabel }: ShelfProps): React.ReactElement {
  return (
    <section aria-label={ariaLabel} className="space-y-5">
      <div className="space-y-1">
        <h2 className="font-serif text-2xl md:text-3xl text-lsc-dark dark:text-lsc-cream">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm text-earth-700 dark:text-earth-400">{subtitle}</p>
        )}
      </div>
      <div className="grid grid-cols-3 gap-3 md:gap-4">
        {items.slice(0, 3).map((item) => (
          <Link
            key={item.id}
            to={`/catalog/${item.id}`}
            className="group block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose focus-visible:ring-offset-2"
          >
            <div className="aspect-[2/3] rounded-lg overflow-hidden bg-lsc-cream dark:bg-earth-700 border border-lsc-border dark:border-earth-700 motion-safe:group-hover:scale-[1.03] motion-safe:transition-transform">
              {item.cover_url ? (
                <img
                  src={item.cover_url}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-lsc-cream to-sage-100 dark:from-earth-700 dark:to-earth-800">
                  <BookOpen className="w-8 h-8 text-lsc-rose/40" aria-hidden="true" />
                </div>
              )}
            </div>
            <p className="mt-2 text-xs md:text-sm font-semibold text-lsc-dark dark:text-lsc-cream line-clamp-2 leading-snug">
              {item.title}
            </p>
            {item.author && (
              <p className="text-xs text-earth-700 dark:text-earth-400 line-clamp-1">
                {item.author}
              </p>
            )}
          </Link>
        ))}
      </div>
    </section>
  )
}

export default function HomeBookShelves(): React.ReactElement | null {
  const { t } = useTranslation()

  const { data: arrivals } = useQuery({
    queryKey: ['home-new-arrivals'],
    queryFn: () => getNewArrivals({ limit: 6, days: 30 }),
    staleTime: 600_000,
  })

  const { data: picksLists } = useQuery({
    queryKey: ['home-staff-picks-lists'],
    queryFn: () => getPublicStaffPicksLists(1),
    staleTime: 600_000,
  })
  const firstList = picksLists?.[0]

  const { data: picksDetail } = useQuery({
    queryKey: ['home-staff-picks-list', firstList?.id],
    queryFn: () => getPublicStaffPicksList(firstList!.id),
    staleTime: 600_000,
    enabled: !!firstList?.id,
  })

  const arrivalItems: ShelfCardItem[] =
    arrivals?.items?.map((i) => ({
      id: i.id,
      title: i.title,
      author: i.author,
      cover_url: i.cover_url,
    })) ?? []

  const pickItems: ShelfCardItem[] =
    picksDetail?.items?.map((i) => ({
      id: i.catalog_item.id,
      title: i.catalog_item.title,
      author: i.catalog_item.author ?? null,
      cover_url: i.catalog_item.cover_url ?? null,
    })) ?? []

  const hasArrivals = arrivalItems.length > 0
  const hasPicks = pickItems.length > 0
  if (!hasArrivals && !hasPicks) return null

  return (
    <section
      aria-label={t('catalog.newArrivals.ariaLabel')}
      className="max-w-6xl mx-auto px-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12">
        {hasArrivals && (
          <Shelf
            title={t('catalog.newArrivals.titleMonth')}
            subtitle={t('catalog.newArrivals.subtitle')}
            items={arrivalItems}
            ariaLabel={t('catalog.newArrivals.ariaLabel')}
          />
        )}
        {hasPicks && picksDetail && (
          <Shelf
            title={picksDetail.title}
            subtitle={picksDetail.description}
            items={pickItems}
            ariaLabel={picksDetail.title}
          />
        )}
      </div>
    </section>
  )
}
