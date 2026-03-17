import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Headphones,
  Film,
  Disc,
  Newspaper,
  Gamepad2,
  Smartphone,
  Package,
  Volume2,
  VolumeX,
  CircleCheck,
  Clock,
  Users,
  Truck,
  PackageSearch,
} from 'lucide-react'
import { type CatalogItem } from '@/api/api'
import { getSourceLabel } from '@/api/domains/catalog/unified-search-api'
import { clsx } from '@/utils/helpers'
import CatalogItemThumbnail from './CatalogItemThumbnail'
import {
  statusColor,
  statusLabel,
  statusIcon,
  FORMAT_LABELS,
  catalogItemLink,
} from '@/pages/catalog/utils/catalogHelpers'
import { getMoodTags } from '@/pages/catalog/utils/catalogItemUtils'

// Re-export for backwards compat (other files may import from here)
export { statusColor, statusLabel, FORMAT_LABELS }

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

// Format icons (JSX — must live in a .tsx file, not the .ts helpers)
export const FORMAT_ICONS: Record<string, React.ReactNode> = {
  book: <BookOpen className="w-4 h-4" aria-hidden="true" />,
  audiobook: <Headphones className="w-4 h-4" aria-hidden="true" />,
  ebook: <Smartphone className="w-4 h-4" aria-hidden="true" />,
  dvd: <Film className="w-4 h-4" aria-hidden="true" />,
  bluray: <Film className="w-4 h-4" aria-hidden="true" />,
  cd: <Disc className="w-4 h-4" aria-hidden="true" />,
  vinyl: <Disc className="w-4 h-4" aria-hidden="true" />,
  magazine: <Newspaper className="w-4 h-4" aria-hidden="true" />,
  game: <Gamepad2 className="w-4 h-4" aria-hidden="true" />,
  equipment: <Package className="w-4 h-4" aria-hidden="true" />,
  kit: <Package className="w-4 h-4" aria-hidden="true" />,
  other: <Package className="w-4 h-4" aria-hidden="true" />,
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/** Background colors for source badges. */
const SOURCE_BADGE_COLORS: Record<string, string> = {
  local: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  overdrive: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  indie: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  hoopla: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  kanopy: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
}

interface CatalogListCardProps {
  item: CatalogItem
  /** Content source identifier (e.g. 'local', 'indie', 'overdrive'). */
  source?: string
  simplifiedView: boolean
  quietMode: boolean
  showImages: boolean
  isSpeaking: boolean
  onSpeak: (text: string) => void
  onStopSpeak: () => void
}

export default function CatalogListCard({
  item,
  source,
  simplifiedView,
  quietMode,
  showImages,
  isSpeaking,
  onSpeak,
  onStopSpeak,
}: CatalogListCardProps): React.ReactElement {
  const [imageError, setImageError] = useState(false)
  const moods = getMoodTags(item.id, item.subjects ?? null)

  const formatLabel = FORMAT_LABELS[item.item_type] || item.item_type
  const primaryImage = item.images?.find((img) => img.is_primary) ?? item.images?.[0]
  const coverSrc = primaryImage?.image_url || item.cover_url
  const hasCover = coverSrc && !imageError
  const statusText = statusLabel(item.status)

  const speakableText = [
    item.title,
    item.author ? `, by ${item.author}` : '',
    `. ${formatLabel}`,
    item.is_large_print ? ', Large Print edition' : '',
    `. ${item.status === 'available' ? 'Available now' : `Currently ${item.status.replace(/_/g, ' ')}`}`,
    item.description ? `. ${item.description}` : '',
  ].join('')

  return (
    <Link
      to={catalogItemLink(item.id, item.title, source)}
      className="block bg-brand-white dark:bg-earth-800 rounded-2xl border border-brand-border dark:border-earth-700 p-5 hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 dark:focus:ring-offset-brand-dark"
      aria-label={`${item.title}${item.author ? ` by ${item.author}` : ''}, ${formatLabel}${item.is_large_print ? ', Large Print' : ''}, ${statusText}`}
    >
      <div className="flex gap-[18px] items-start">
        {/* Cover image - 80x120, hidden in simplified view or when images disabled */}
        {!simplifiedView && showImages && (
          <div className="w-20 min-w-[80px] h-[120px] rounded-lg flex-shrink-0 overflow-hidden shadow-sm">
            {hasCover ? (
              <img
                src={coverSrc!}
                alt={`Cover of ${item.title}`}
                className="w-full h-full object-cover"
                loading="lazy"
                onError={() => setImageError(true)}
              />
            ) : (
              <CatalogItemThumbnail title={item.title} itemType={item.item_type} size="sm" />
            )}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 min-w-0">
          <h3 className="font-serif text-[17px] font-bold text-brand-dark dark:text-brand-cream leading-tight">
            {item.title}
          </h3>
          <p className="text-[13px] font-bold text-brand-dark/70 dark:text-brand-cream/70 mb-2">
            {item.author || '\u2014'}
          </p>

          {/* Description - hidden in quiet mode */}
          {!quietMode && item.description && (
            <p className="text-[13px] text-brand-dark/75 dark:text-brand-cream/75 line-clamp-2 mb-3">
              {item.description}
            </p>
          )}

          {/* Traffic-light format + status row */}
          <div className="flex flex-wrap gap-x-4 gap-y-[6px] pt-[10px] border-t border-brand-border dark:border-earth-700">
            <div className="flex items-center gap-[6px] text-sm text-brand-dark/80 dark:text-brand-cream/80 font-semibold">
              {FORMAT_ICONS[item.item_type] || FORMAT_ICONS.other}
              <span>
                {formatLabel}
                {item.is_large_print ? ' (LP)' : ''}
              </span>
              <StatusIndicator status={item.status} />
              {!quietMode && (
                <span className="text-sm text-brand-dark/80 dark:text-brand-cream/80 font-medium">
                  {statusText}
                </span>
              )}
            </div>
            {source && source !== 'local' && (
              <span
                className={clsx(
                  'inline-flex items-center px-2 py-[2px] rounded-md text-xs font-semibold',
                  SOURCE_BADGE_COLORS[source] || 'bg-gray-100 text-gray-800 dark:bg-gray-800/40 dark:text-gray-300',
                )}
              >
                {getSourceLabel(source)}
              </span>
            )}
          </div>

          {/* Mood tags - hidden in quiet mode */}
          {!quietMode && moods.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {moods.map(mood => (
                <span key={mood} className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800/30">
                  {mood}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Read-aloud icon button - hidden in quiet mode and simplified view */}
        {!quietMode && !simplifiedView && (
          <button
            className="w-9 h-9 min-w-[36px] flex items-center justify-center rounded-lg text-brand-dark/40 dark:text-brand-cream/40 hover:text-brand-accent hover:bg-brand-accent/10 transition-colors flex-shrink-0 self-start mt-[2px]"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              if (isSpeaking) {
                onStopSpeak()
              } else {
                onSpeak(speakableText)
              }
            }}
            aria-label={isSpeaking ? 'Stop reading aloud' : 'Read item description aloud'}
          >
            {isSpeaking ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </Link>
  )
}
