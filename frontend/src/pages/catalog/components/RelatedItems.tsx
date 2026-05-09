/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import type { CatalogItem } from '@/api/api'
import { buildCoverAlt } from '@/pages/catalog/utils/catalogHelpers'
import { useTranslation } from '@/i18n/I18nContext'
import { formatItemType } from './ItemOverview'
import CatalogItemThumbnail from './CatalogItemThumbnail'

interface RelatedItemsProps {
  items: CatalogItem[]
}

export function RelatedItems({ items }: RelatedItemsProps): React.ReactElement {
  const { t } = useTranslation()
  if (!items.length) {
    return <></>
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
      <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
        {t('catalog.relatedItems.title')}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((candidate: CatalogItem) => (
          <Link
            key={candidate.id}
            to={`/catalog/${candidate.id}`}
            className="flex gap-3 p-4 rounded-lg border border-lsc-border dark:border-earth-700 hover:border-lsc-orange hover:shadow-md transition-all"
          >
            {/* Cover image or icon */}
            <div className="flex-shrink-0 w-16 h-24 bg-lsc-cream dark:bg-lsc-brown rounded-lg flex items-center justify-center overflow-hidden">
              {(() => {
              const pi = candidate.images?.find((img) => img.is_primary) ?? candidate.images?.[0]
              const src = pi?.image_url || candidate.cover_url
              return src ? (
                <img
                  src={src}
                  alt={buildCoverAlt(candidate.title, candidate.author, candidate.item_type)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <CatalogItemThumbnail title={candidate.title} itemType={candidate.item_type} size="sm" />
              )
              })()}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start gap-2 mb-1">
                <span className="text-xs px-2 py-0.5 bg-lsc-cream dark:bg-lsc-dark text-lsc-orange dark:text-earth-300 rounded-full font-medium flex-shrink-0">
                  {formatItemType(candidate.item_type)}
                </span>
              </div>
              <p className="text-base font-medium text-lsc-dark dark:text-lsc-cream line-clamp-2 mb-1" title={candidate.title}>
                {candidate.title}
              </p>
              {candidate.author && (
                <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 truncate mb-2">
                  {candidate.author}
                </p>
              )}
              <p className="text-sm font-medium text-green-700 dark:text-green-300 flex items-center gap-1">
                <Check className="w-3 h-3" aria-hidden="true" />
                {t('catalog.relatedItems.availableNow')}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
