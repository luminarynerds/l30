import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleCheck, Clock, Users, Truck, PackageSearch } from 'lucide-react'
import { type CatalogItem } from '@/api/api'
import { getSourceLabel } from '@/api/domains/catalog/unified-search-api'
import { clsx } from '@/utils/helpers'
import CatalogItemThumbnail from './CatalogItemThumbnail'
import {
  statusColor,
  statusLabel,
  statusIcon,
  buildCoverAlt,
  catalogItemLink,
} from '../utils/catalogHelpers'
import { getMoodTags } from '../utils/catalogItemUtils'
import { SHELF_TOP_BORDER_COLORS, SHELF_STATUS_LABELS } from '@/hooks/useShelfStatusMap'
import ShelfBookmark from '@/components/shelf/ShelfBookmark'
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
    green: 'text-green-600 dark:text-green-400',
    amber: 'text-amber-500 dark:text-amber-400',
    blue: 'text-blue-500 dark:text-blue-400',
  }[color]
  return <Icon className={clsx('w-4 h-4 flex-shrink-0', colorClass, className)} aria-hidden="true" />
}

/** Background colors for source badges (mirrors CatalogListCard). */
const SOURCE_BADGE_COLORS: Record<string, string> = {
  local: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  overdrive: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  indie: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  hoopla: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  kanopy: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
}

interface CatalogGridCardProps {
  item: CatalogItem
  /** Content source identifier (e.g. 'local', 'indie', 'overdrive'). */
  source?: string | undefined
  /** User's shelf status for this item, if any. */
  shelfStatus?: string | undefined
}

export default function CatalogGridCard({ item, source, shelfStatus }: CatalogGridCardProps) {
  const [imageError, setImageError] = useState(false)
  const moods = getMoodTags(item.id, item.subjects ?? null)
  // Prefer primary uploaded image, then first uploaded image, then cover_url
  const primaryImage = item.images?.find((img) => img.is_primary) ?? item.images?.[0]
  const coverSrc = primaryImage?.image_url || item.cover_url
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
      className={clsx(
        'block rounded-2xl transition-all duration-150',
        'hover:-translate-y-0.5 hover:shadow-lg',
        'focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2',
        'dark:focus:ring-offset-lsc-dark',
        shelfStatus && 'border-t-[3px]',
        shelfBorderClass,
      )}
      aria-label={`${item.title}${item.author ? ` by ${item.author}` : ''}, ${statusLabel(item.status)}${shelfLabel ? `, ${shelfLabel}` : ''}`}
    >
      {/* Cover image with frosted-glass status badge */}
      <div className="relative w-full aspect-[2/3] rounded-2xl overflow-hidden bg-lsc-border dark:bg-earth-700 shadow-sm mb-2">
        {hasCover ? (
          <img
            src={coverSrc!}
            alt={buildCoverAlt(item.title, item.author, item.item_type)}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={() => setImageError(true)}
          />
        ) : (
          <CatalogItemThumbnail title={item.title} itemType={item.item_type} subjects={item.subjects} />
        )}

        {/* Frosted glass status badge */}
        <span
          className={clsx(
            'absolute bottom-2 left-2 flex items-center gap-1 px-2 py-[3px]',
            'rounded-md text-xs font-bold text-white backdrop-blur-sm',
            color === 'green' && 'bg-green-800/85',
            color === 'amber' && 'bg-amber-700/85',
            color === 'blue' && 'bg-blue-800/85',
          )}
        >
          <StatusIndicator status={item.status} className="w-3.5 h-3.5 !text-white" />
          {statusLabel(item.status)}
        </span>

        {/* Source badge for non-local items */}
        {source && source !== 'local' && (
          <span
            className={clsx(
              'absolute top-2 right-2 px-2 py-[2px] rounded-md text-[10px] font-bold backdrop-blur-sm',
              SOURCE_BADGE_COLORS[source] || 'bg-gray-100 text-gray-800 dark:bg-gray-800/40 dark:text-gray-300',
            )}
          >
            {getSourceLabel(source)}
          </span>
        )}

        {/* Shelf bookmark - top-left */}
        <div className="absolute top-2 left-2">
          <ShelfBookmark catalogItemId={item.id} />
        </div>
      </div>

      {/* Title & author */}
      <h3 className="text-sm font-bold text-lsc-dark dark:text-lsc-cream leading-snug mb-[1px] line-clamp-2">
        {item.title}
      </h3>
      {item.author && (
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 truncate">
          {item.author}
        </p>
      )}
      {moods.length > 0 && (
        <p className="text-[10px] text-purple-500 dark:text-purple-400 truncate mt-0.5">
          {moods.join(' · ')}
        </p>
      )}
    </Link>
  )
}
