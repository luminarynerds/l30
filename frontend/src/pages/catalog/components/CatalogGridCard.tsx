/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, memo } from 'react'
import { Link } from 'react-router-dom'
import { CircleCheck, Clock, Users, Truck, PackageSearch, Shield, MapPin } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { type CatalogItem } from '@/api/api'
import { getSourceLabel } from '@/api/domains/catalog/unified-search-api'
import { clsx } from '@/utils/helpers'
import CatalogItemThumbnail from './CatalogItemThumbnail'
import { FORMAT_ICONS } from './CatalogListCard'
import {
  statusColor,
  statusLabel,
  statusIcon,
  catalogItemLink,
  coverProxyUrl,
  FORMAT_LABELS,
} from '../utils/catalogHelpers'
import { getMoodTags } from '../utils/catalogItemUtils'
import { SHELF_TOP_BORDER_COLORS, SHELF_STATUS_LABELS } from '@/hooks/useShelfStatusMap'
import ShelfBookmark from '@/components/shelf/ShelfBookmark'
import { AddToListDropdown } from '@/components/reading-lists/AddToListDropdown'
import { LexileBadge } from '@/components/LexileBadge'
import type { ShelfStatus } from '@/api/domains/content/reading-status-api'

// ---------------------------------------------------------------------------
// CatalogGridCard
// ---------------------------------------------------------------------------

const STATUS_ICON_MAP: Record<string, typeof Clock> = {
  CircleCheck, Clock, Users, Truck, PackageSearch,
}

function StatusIndicator({ status, className }: { status: string; className?: string }) {
  const iconName = statusIcon(status)
  const Icon = STATUS_ICON_MAP[iconName] || Clock
  const color = statusColor(status)
  const colorClass = {
    green: 'text-status-success-600 dark:text-status-success-400',
    amber: 'text-status-warning-500 dark:text-status-warning-400',
    blue: 'text-status-info-500 dark:text-status-info-400',
  }[color]
  return <Icon className={clsx('w-4 h-4 flex-shrink-0', colorClass, className)} aria-hidden="true" />
}

/** Background colors for source badges (mirrors CatalogListCard). */
const SOURCE_BADGE_COLORS: Record<string, string> = {
  local: 'bg-status-info-100 text-status-info-800 dark:bg-status-info-900/40 dark:text-status-info-300',
  indie: 'bg-category-100 text-category-700 dark:bg-category-900/30 dark:text-category-300',
}

interface CatalogGridCardProps {
  item: CatalogItem
  /** Content source identifier (e.g. 'local', 'indie'). */
  source?: string | undefined
  /** User's shelf status for this item, if any. */
  shelfStatus?: string | undefined
  hasChallengeOrBan?: boolean | undefined
}

export default memo(function CatalogGridCard({ item, source, shelfStatus, hasChallengeOrBan }: CatalogGridCardProps) {
  const { t } = useTranslation()
  const [imageError, setImageError] = useState(false)
  const moods = getMoodTags(item.id, item.subjects ?? null)
  // The backend cover-proxy resolves the actual source (uploaded image or
  // remote ``cover_url``) server-side and serves it from our origin, so we
  // do not leak ``Referer`` to third-party CDNs. The proxy 404s cleanly when
  // there is nothing to serve, which the ``onError`` handler turns into the
  // generative thumbnail below.
  const primaryImage = item.images?.find((img) => img.is_primary) ?? item.images?.[0]
  const hasAnyCover = Boolean(primaryImage?.image_url || item.cover_url)
  const coverSrc = hasAnyCover ? coverProxyUrl(item.id) : null
  const hasCover = coverSrc && !imageError
  const color = statusColor(item.status)
  // Placeholder icon — the cover image is the primary visual

  const shelfBorderClass = shelfStatus
    ? SHELF_TOP_BORDER_COLORS[shelfStatus as ShelfStatus] || ''
    : ''
  const shelfLabel = shelfStatus ? SHELF_STATUS_LABELS[shelfStatus as ShelfStatus] : undefined

  return (
    <Link
      to={catalogItemLink(item.id, item.title, source)}
      state={{ fromCatalog: true }}
      className={clsx(
        'block rounded-xl motion-safe:transition-all motion-safe:duration-150',
        'hover:shadow-lg motion-safe:hover:-translate-y-0.5',
        'focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2',
        'dark:focus:ring-offset-lsc-dark',
        shelfStatus && 'border-t-[3px]',
        shelfBorderClass,
      )}
      aria-label={
        item.author && shelfLabel
          ? t('catalog.card.ariaLabelFull', { title: item.title, author: item.author, status: statusLabel(item.status), shelfLabel })
          : item.author
          ? t('catalog.card.ariaLabelNoShelf', { title: item.title, author: item.author, status: statusLabel(item.status) })
          : shelfLabel
          ? t('catalog.card.ariaLabelNoAuthor', { title: item.title, status: statusLabel(item.status), shelfLabel })
          : t('catalog.card.ariaLabelMinimal', { title: item.title, status: statusLabel(item.status) })
      }
    >
      {/* Cover image with frosted-glass status badge */}
      <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden bg-lsc-border dark:bg-earth-700 shadow-sm mb-2">
        {hasCover ? (
          <img
            src={coverSrc!}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover"
            loading="lazy"
            onError={() => setImageError(true)}
            onLoad={(e) => { const img = e.currentTarget; if (img.naturalWidth <= 1 && img.naturalHeight <= 1) setImageError(true) }}
          />
        ) : (
          <CatalogItemThumbnail title={item.title} itemType={item.item_type} subjects={item.subjects} />
        )}

        {/* Frosted glass status badge — opacity bumped to /95 and amber darkened
            so white text holds WCAG AA contrast over varied cover images. */}
        <span
          className={clsx(
            'absolute bottom-2 left-2 flex items-center gap-1 px-2 py-[3px]',
            'rounded-lg text-xs font-bold text-white backdrop-blur-sm',
            color === 'green' && 'bg-status-success-900/95',
            color === 'amber' && 'bg-status-warning-900/95',
            color === 'blue' && 'bg-status-info-900/95',
          )}
        >
          <StatusIndicator status={item.status} className="w-3.5 h-3.5 !text-white" />
          {statusLabel(item.status)}
        </span>

        {/* Source badge for non-local items */}
        {source && source !== 'local' && (
          <span
            className={clsx(
              'absolute top-2 right-2 px-2 py-[2px] rounded-lg text-[10px] font-bold backdrop-blur-sm',
              SOURCE_BADGE_COLORS[source] || 'bg-lsc-cream text-lsc-dark dark:bg-earth-800/40 dark:text-lsc-cream/70',
            )}
          >
            {getSourceLabel(source)}
          </span>
        )}

        {/* Challenge badge - top-right when no source badge */}
        {hasChallengeOrBan && !(source && source !== 'local') && (
          <span className="absolute top-2 right-2 px-2 py-[2px] rounded-lg text-[10px] font-bold backdrop-blur-sm bg-category-100 text-category-800 dark:bg-category-900/60 dark:text-category-200">
            <Shield className="w-3 h-3 inline mr-0.5" aria-hidden="true" />
            {t('catalog.card.challenged')}
          </span>
        )}

        {/* Shelf bookmark & reading list dropdown - top-left */}
        <div className="absolute top-2 left-2 flex items-center gap-1">
          <ShelfBookmark catalogItemId={item.id} />
          <AddToListDropdown catalogItemId={item.id} />
        </div>
      </div>

      {/* Title & author */}
      <h3 className="text-sm font-bold text-lsc-dark dark:text-lsc-cream leading-snug mb-[1px] line-clamp-2" title={item.title}>
        {item.title}
      </h3>
      {item.author && (
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 truncate" title={item.author}>
          {item.author}
        </p>
      )}
      {item.series_name && (
        <p className="text-[11px] text-lsc-dark/65 dark:text-lsc-cream/65 italic truncate mt-0.5" title={item.series_name}>
          <Link
            to={`/catalog?series_facets=${encodeURIComponent(item.series_name)}`}
            onClick={(e) => e.stopPropagation()}
            data-stops-propagation="true"
            aria-label={`View all in series: ${item.series_name}`}
            className="underline underline-offset-2 hover:text-lsc-rose focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose rounded-sm"
          >
            {item.series_name}{item.series_number ? `, #${item.series_number}` : ''}
          </Link>
        </p>
      )}
      <div className="flex items-center gap-1 mt-0.5 text-xs text-lsc-dark/70 dark:text-lsc-cream/60">
        {FORMAT_ICONS[item.item_type] || FORMAT_ICONS.other}
        <span>{FORMAT_LABELS[item.item_type] || item.item_type}</span>
        {item.is_large_print && <span className="text-[10px] font-medium text-status-warning-600 dark:text-status-warning-400">(LP)</span>}
      </div>
      {moods.length > 0 && (
        <p className="text-[10px] text-category-500 dark:text-category-400 truncate mt-0.5" title={moods.join(' · ')}>
          {moods.join(' · ')}
        </p>
      )}
      {item.lexile_measure && (
        <div className="mt-0.5">
          <LexileBadge measure={item.lexile_measure} compact />
        </div>
      )}
      {(item.call_number || item.location) && (
        <p className="flex items-center gap-1 text-[10px] text-earth-500 dark:text-earth-400 truncate mt-0.5" title={[item.call_number, item.location].filter(Boolean).join(" \u2022 ")}>
          <MapPin className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
          {[item.call_number, item.location].filter(Boolean).join(" \u2022 ")}
        </p>
      )}
    </Link>
  )
})
