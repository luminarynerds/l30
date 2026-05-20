/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useId, useCallback, memo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CircleCheck, Clock, Users, Truck, PackageSearch, Shield, MapPin, Award } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { type CatalogItem, getCatalogItem } from '@/api/api'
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
import { PlaceHoldModal } from './PlaceHoldModal'
import { useAuth } from '@/contexts/AuthContext'
import type { ShelfStatus } from '@/api/domains/content/reading-status-api'

const NON_HOLDABLE_STATUSES = new Set(['withdrawn', 'lost', 'damaged'])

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
  /** Unified-search relevance score; surfaced as a chip when `?debug=1` is in the URL. */
  relevanceScore?: number | undefined
}

export default memo(function CatalogGridCard({ item, source, shelfStatus, hasChallengeOrBan, relevanceScore }: CatalogGridCardProps) {
  const { t } = useTranslation()
  const [imageError, setImageError] = useState(false)
  const [searchParams] = useSearchParams()
  const debugMode = searchParams.get('debug') === '1'
  const [showHoldModal, setShowHoldModal] = useState(false)
  const { user } = useAuth()
  const canPlaceHold = !!user && !NON_HOLDABLE_STATUSES.has(item.status)
  const moods = getMoodTags(item.id, item.subjects ?? null)

  // Prefetch item detail on hover/focus. See CatalogListCard for rationale.
  const queryClient = useQueryClient()
  const prefetchItem = useCallback(() => {
    queryClient.prefetchQuery({
      queryKey: ['catalog-item', item.id],
      queryFn: () => getCatalogItem(item.id),
      staleTime: 5 * 60 * 1000,
    })
  }, [queryClient, item.id])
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

  // ids for aria-labelledby. See spec 2026-05-16-l30-catalog-card-improvements-design.md
  // for the WCAG rationale (2.5.3 / 4.1.2 / 1.3.1).
  const titleId = useId()
  const authorId = useId()
  const statusId = useId()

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
        (item.author && shelfLabel
          ? t('catalog.card.ariaLabelFull', { title: item.title, author: item.author, status: statusLabel(item.status), shelfLabel })
          : item.author
          ? t('catalog.card.ariaLabelNoShelf', { title: item.title, author: item.author, status: statusLabel(item.status) })
          : shelfLabel
          ? t('catalog.card.ariaLabelNoAuthor', { title: item.title, status: statusLabel(item.status), shelfLabel })
          : t('catalog.card.ariaLabelMinimal', { title: item.title, status: statusLabel(item.status) }))
        + (moods.length > 0 ? t('catalog.card.ariaLabelMoodSuffix', { moods: moods.join(' · ') }) : '')
      }
    >
      {/* Visually-hidden status text used for the link's accessible name. */}
      <span id={statusId} className="sr-only">
        {statusLabel(item.status)}
        {shelfLabel ? `, ${shelfLabel}` : ''}
      </span>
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
            // Solid backgrounds (no /95) so contrast vs. arbitrary cover art
            // is deterministic — WCAG 1.4.3 Contrast (Minimum, AA).
            color === 'green' && 'bg-status-success-900',
            color === 'amber' && 'bg-status-warning-900',
            color === 'blue' && 'bg-status-info-900',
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
      {debugMode && relevanceScore != null && (
        <div className="mb-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-fuchsia-100 dark:bg-fuchsia-900/40 text-fuchsia-700 dark:text-fuchsia-200 text-[10px] font-mono" title="Unified search ts_rank (debug=1)">
          rank {relevanceScore.toFixed(3)}
        </div>
      )}
      <h3 id={titleId} className="text-sm font-bold text-lsc-dark dark:text-lsc-cream leading-snug mb-[1px] line-clamp-2" title={item.title}>
        {item.title}
      </h3>
      {item.author && (
        <p id={authorId} className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 truncate" title={item.author}>
          {item.author}
        </p>
      )}
      <div className="flex items-center gap-1 mt-0.5 text-xs text-lsc-dark/70 dark:text-lsc-cream/60" aria-hidden="true">
        {FORMAT_ICONS[item.item_type] || FORMAT_ICONS.other}
        <span>{FORMAT_LABELS[item.item_type] || item.item_type}</span>
        {item.is_large_print && <span className="text-[10px] font-medium text-status-warning-600 dark:text-status-warning-400">(LP)</span>}
      </div>
      {item.staff_pick && (
        <span
          className="inline-flex items-center gap-1 mt-1 px-2 py-[2px] rounded-full text-[10px] font-semibold bg-category-50 text-category-700 dark:bg-category-900/30 dark:text-category-300 border border-category-200 dark:border-category-800/30"
          title={t('catalog.card.staffPick', 'Staff Pick')}
          aria-hidden="true"
        >
          <Award className="w-3 h-3" aria-hidden="true" />
          {t('catalog.card.staffPick', 'Staff Pick')}
        </span>
      )}
      {moods.length > 0 && (
        <p className="text-[10px] text-category-600 dark:text-category-400 truncate mt-0.5" title={moods.join(' · ')}>
          {moods.join(' · ')}
        </p>
      )}
      {item.lexile_measure && (
        <div className="mt-0.5" aria-hidden="true">
          <LexileBadge measure={item.lexile_measure} compact />
        </div>
      )}
      {(item.call_number || item.location) && (
        <p aria-hidden="true" className="flex items-center gap-1 text-[10px] text-earth-600 dark:text-earth-400 truncate mt-0.5" title={[item.call_number, item.location].filter(Boolean).join(" \u2022 ")}>
          <MapPin className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
          {[item.call_number, item.location].filter(Boolean).join(" \u2022 ")}
        </p>
      )}
      {canPlaceHold && (
        <button
          type="button"
          className="mt-2 w-full h-8 px-3 flex items-center justify-center rounded-lg text-xs font-semibold border border-lsc-rose text-lsc-rose hover:bg-lsc-rose hover:text-lsc-white transition-colors"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setShowHoldModal(true)
          }}
          aria-label={t('catalog.card.placeHoldFor', 'Place hold on this item')}
          title={t('catalog.card.placeHold', 'Place hold')}
        >
          {t('catalog.card.placeHold', 'Place hold')}
        </button>
      )}
      {showHoldModal && (
        <PlaceHoldModal
          item={item}
          onClose={() => setShowHoldModal(false)}
          onSuccess={() => setShowHoldModal(false)}
        />
      )}
    </Link>
  )
})
