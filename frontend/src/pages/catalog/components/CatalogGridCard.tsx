import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'
import { type CatalogItem } from '@/api/api'
import { clsx } from '@/utils/helpers'
import {
  statusColor,
  statusLabel,
  STATUS_BADGE_LABELS,
  ITEM_TYPE_COLORS,
} from '../utils/catalogHelpers'

// ---------------------------------------------------------------------------
// CatalogGridCard
// ---------------------------------------------------------------------------

interface CatalogGridCardProps {
  item: CatalogItem
}

export default function CatalogGridCard({ item }: CatalogGridCardProps) {
  const [imageError, setImageError] = useState(false)
  // Prefer primary uploaded image, then first uploaded image, then cover_url
  const primaryImage = item.images?.find((img) => img.is_primary) ?? item.images?.[0]
  const coverSrc = primaryImage?.image_url || item.cover_url
  const hasCover = coverSrc && !imageError
  const color = statusColor(item.status)
  const badgeLabel = STATUS_BADGE_LABELS[color]
  // Placeholder icon — the cover image is the primary visual

  return (
    <Link
      to={`/catalog/${item.id}`}
      className={clsx(
        'block rounded-2xl transition-all duration-150',
        'hover:-translate-y-0.5 hover:shadow-lg',
        'focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2',
        'dark:focus:ring-offset-lsc-dark',
      )}
      aria-label={`${item.title}${item.author ? ` by ${item.author}` : ''}, ${statusLabel(item.status)}`}
    >
      {/* Cover image with frosted-glass status badge */}
      <div className="relative w-full aspect-[2/3] rounded-2xl overflow-hidden bg-lsc-border dark:bg-earth-700 shadow-sm mb-2">
        {hasCover ? (
          <img
            src={coverSrc!}
            alt=""
            className="w-full h-full object-cover"
            loading="lazy"
            onError={() => setImageError(true)}
          />
        ) : (
          <div
            className={clsx(
              'w-full h-full flex items-center justify-center',
              ITEM_TYPE_COLORS[item.item_type] || ITEM_TYPE_COLORS.other,
            )}
          >
            <BookOpen className="w-9 h-9 text-white/55" aria-hidden="true" />
          </div>
        )}

        {/* Frosted glass status badge */}
        <span
          className={clsx(
            'absolute bottom-2 left-2 flex items-center gap-1 px-2 py-[3px]',
            'rounded-md text-xs font-bold text-white backdrop-blur-sm',
            color === 'green' && 'bg-green-800/85',
            color === 'yellow' && 'bg-amber-700/85',
            color === 'red' && 'bg-red-800/85',
          )}
        >
          <span className="w-2 h-2 rounded-full bg-white flex-shrink-0" />
          {badgeLabel}
        </span>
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
    </Link>
  )
}
