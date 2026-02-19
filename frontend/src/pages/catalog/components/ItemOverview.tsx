import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Disc,
  Headphones,
  Film,
  Gamepad2,
  Newspaper,
  Package,
  Smartphone,
  Calendar,
  MapPin,
  Clock,
  BookText,
  Eye,
  AlertTriangle,
  BookMarked,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { CatalogItem } from '@/api/api'

// Format icons mapping
const FORMAT_ICONS: Record<string, { icon: React.ReactNode; label: string }> = {
  book: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'Book' },
  ebook: { icon: <Smartphone className="w-16 h-16" aria-hidden="true" />, label: 'E-Book' },
  audiobook: { icon: <Headphones className="w-16 h-16" aria-hidden="true" />, label: 'Audiobook' },
  dvd: { icon: <Film className="w-16 h-16" aria-hidden="true" />, label: 'DVD' },
  bluray: { icon: <Film className="w-16 h-16" aria-hidden="true" />, label: 'Blu-ray' },
  cd: { icon: <Disc className="w-16 h-16" aria-hidden="true" />, label: 'CD' },
  vinyl: { icon: <Disc className="w-16 h-16" aria-hidden="true" />, label: 'Vinyl' },
  magazine: { icon: <Newspaper className="w-16 h-16" aria-hidden="true" />, label: 'Magazine' },
  game: { icon: <Gamepad2 className="w-16 h-16" aria-hidden="true" />, label: 'Video Game' },
  equipment: { icon: <Package className="w-16 h-16" aria-hidden="true" />, label: 'Equipment' },
  kit: { icon: <Package className="w-16 h-16" aria-hidden="true" />, label: 'Kit' },
  other: { icon: <Package className="w-16 h-16" aria-hidden="true" />, label: 'Other' },
}

// Description component with show more/less toggle
function DescriptionWithToggle({ description }: { description: string }): React.ReactElement {
  const [isExpanded, setIsExpanded] = useState(false)
  const CHAR_LIMIT = 400

  const needsTruncation = description.length > CHAR_LIMIT
  const displayText = needsTruncation && !isExpanded
    ? description.slice(0, CHAR_LIMIT) + '...'
    : description

  return (
    <div className="mb-6">
      <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
        <Eye className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
        Description
      </h2>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/80 leading-relaxed">
        {displayText}
      </p>
      {needsTruncation && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="mt-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline focus:outline-none focus:underline"
        >
          {isExpanded ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  )
}

// Sensory warnings for different media types
const SENSORY_WARNINGS: Record<string, string[]> = {
  dvd: ['Visual warning: May contain flashing lights or rapid scene changes that could affect photosensitive viewers', 'Audio warning: May contain loud or sudden sounds - consider adjusting volume before starting'],
  bluray: ['Visual warning: May contain flashing lights or rapid scene changes that could affect photosensitive viewers', 'Audio warning: May contain loud or sudden sounds - consider adjusting volume before starting'],
  game: ['Visual warning: May contain flashing lights or rapid visual changes', 'Pacing warning: May require quick reactions or include timed challenges'],
  cd: ['Audio content: Headphones recommended for best listening experience'],
  vinyl: ['Audio content: Requires a record player to enjoy', 'Handling note: Handle records by edges only to preserve audio quality'],
  audiobook: ['Audio content: Listening time varies by title - check the runtime in details below'],
}

function getItemIcon(itemType: string): React.ReactNode {
  const format = FORMAT_ICONS[itemType] ?? FORMAT_ICONS.other
  return <span className="text-lsc-orange">{format?.icon}</span>
}

function formatItemType(itemType: string): string {
  return FORMAT_ICONS[itemType]?.label || itemType
}

function getStatusConfig(status: string): { label: string; className: string; description: string } {
  switch (status) {
    case 'available':
      return {
        label: 'Available',
        className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
        description: 'This item is available for checkout right now. You can borrow it today.',
      }
    case 'checked_out':
      return {
        label: 'Checked Out',
        className: 'bg-lsc-cream text-lsc-orange dark:bg-lsc-dark dark:text-lsc-orange-light',
        description: 'Another patron is currently borrowing this item. You can place a hold, and we will email you when it is returned (usually within 3 weeks).',
      }
    case 'on_hold':
      return {
        label: 'On Hold',
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200',
        description: 'This item is reserved for another patron who is waiting to pick it up. You can still place a hold to be next in line.',
      }
    case 'in_transit':
      return {
        label: 'In Transit',
        className: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200',
        description: 'This item is traveling between library locations. It should arrive within 3-5 business days. You can place a hold to reserve it.',
      }
    case 'lost':
      return {
        label: 'Lost',
        className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
        description: 'This copy was not returned and is marked as lost. We may order a replacement. Ask staff if you need this title, and they can help find alternatives.',
      }
    case 'damaged':
      return {
        label: 'Damaged',
        className: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-200',
        description: 'This copy is damaged and being evaluated for repair. Ask a staff member if we have another copy available, or call (555) 123-4567.',
      }
    case 'on_order':
      return {
        label: 'On Order',
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
        description: 'This item has been ordered but not yet received. Check back soon or place a hold to be notified when it arrives.',
      }
    case 'in_processing':
      return {
        label: 'In Processing',
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
        description: 'This item is being cataloged and prepared for the shelf. It will be available soon. You can place a hold to reserve it.',
      }
    case 'missing':
      return {
        label: 'Missing',
        className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
        description: 'This item cannot be located on the shelf. Staff are searching for it. Ask at the desk for help finding alternatives.',
      }
    case 'withdrawn':
      return {
        label: 'Withdrawn',
        className: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-200',
        description: 'This item has been removed from the collection and is no longer available. Ask staff to suggest similar titles.',
      }
    case 'reference':
      return {
        label: 'Reference',
        className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200',
        description: 'This is a reference item and cannot be checked out. It is available for in-library use only. Ask staff for assistance.',
      }
    case 'restricted':
      return {
        label: 'Restricted',
        className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200',
        description: 'This item requires special access. Please ask staff at the reference desk for assistance.',
      }
    default:
      return {
        label: status,
        className: 'bg-lsc-cream text-lsc-dark dark:bg-lsc-brown dark:text-lsc-border',
        description: 'Status information is being updated. Please ask staff for current availability.',
      }
  }
}

function getReadingTimeEstimate(pageCount: number | null, itemType: string): string | null {
  if (!pageCount) return null

  const wordsPerPage = 250
  const wordsPerMinute = itemType === 'magazine' ? 250 : 200
  const totalMinutes = Math.ceil((pageCount * wordsPerPage) / wordsPerMinute)

  if (totalMinutes < 60) {
    return `About ${totalMinutes} minutes to read`
  } else {
    const hours = Math.floor(totalMinutes / 60)
    const mins = totalMinutes % 60
    return mins > 0 ? `About ${hours} hours ${mins} minutes to read` : `About ${hours} hours to read`
  }
}

function getComplexityRating(pageCount: number | null, itemType: string): { label: string; level: 'easy' | 'medium' | 'complex'; description: string } | null {
  if (!pageCount) return null

  if (itemType === 'magazine') {
    return { label: 'Quick Read', level: 'easy', description: 'Can be read in one sitting (30-60 minutes)' }
  }

  if (pageCount < 150) {
    return { label: `Short (${pageCount} pages)`, level: 'easy', description: `Under 150 pages. Most readers finish in 4-6 hours total.` }
  } else if (pageCount < 400) {
    return { label: `Medium (${pageCount} pages)`, level: 'medium', description: `150-400 pages. Typically takes 1-2 weeks of regular reading.` }
  } else {
    return { label: `Long (${pageCount} pages)`, level: 'complex', description: `Over 400 pages. Plan for 2-4 weeks of reading time.` }
  }
}

interface ItemOverviewProps {
  item: CatalogItem
  simplifiedView: boolean
  showImages: boolean | undefined
  statusDescriptionId: string
}

export function ItemOverview({
  item,
  simplifiedView,
  showImages,
  statusDescriptionId,
}: ItemOverviewProps): React.ReactElement {
  const statusConfig = getStatusConfig(item.status)
  const subjects = item.subjects?.split(',').map((s) => s.trim()).filter(Boolean) || []
  const readingTime = getReadingTimeEstimate(item.page_count, item.item_type)
  const complexity = getComplexityRating(item.page_count, item.item_type)
  const sensoryWarnings = SENSORY_WARNINGS[item.item_type]

  return (
    <div className="flex flex-col md:flex-row gap-8">
      {/* Cover image placeholder */}
      {showImages !== false && (
        <div className="flex-shrink-0">
          <div className="w-48 h-64 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center shadow-md">
            {item.cover_url ? (
              <img
                src={item.cover_url}
                alt={`${item.title} cover`}
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              <>
                {getItemIcon(item.item_type)}
                <span className="sr-only">Cover image not available</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Item details */}
      <div className="flex-1 min-w-0">
        {/* Title and badges */}
        <div className="mb-4">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-sm px-3 py-1 bg-lsc-cream dark:bg-lsc-dark text-lsc-orange dark:text-lsc-border rounded-full font-medium flex items-center gap-1">
              {FORMAT_ICONS[item.item_type] ? (
                <span className="scale-[0.3] -my-2 -mx-1">
                  {FORMAT_ICONS[item.item_type]?.icon}
                </span>
              ) : null}
              {formatItemType(item.item_type)}
            </span>
            <span
              className={clsx('text-sm px-3 py-1 rounded-full font-medium', statusConfig.className)}
              aria-describedby={simplifiedView ? 'status-description-sr' : statusDescriptionId}
            >
              {statusConfig.label}
            </span>
            {simplifiedView && (
              <span id="status-description-sr" className="sr-only">
                {statusConfig.description}
              </span>
            )}
          </div>
          <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {item.title}
          </h1>
          {item.author && (
            <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
              by {item.author}
            </p>
          )}
          {item.series_name && (
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mt-2">
              <Link
                to={`/catalog?q=${encodeURIComponent(item.series_name)}`}
                className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium"
              >
                {item.series_name}
              </Link>
              {item.series_number && <span className="ml-2">• {item.series_number}</span>}
            </p>
          )}
        </div>

        {/* Quick info */}
        <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          {item.publication_year && (
            <div className="flex items-center gap-1">
              <Calendar aria-hidden="true" className="w-4 h-4" />
              <span>{item.publication_year}</span>
            </div>
          )}
          {item.location && (
            <div className="flex items-center gap-1">
              <MapPin aria-hidden="true" className="w-4 h-4" />
              <span>{item.location}</span>
            </div>
          )}
        </div>

        {/* Reading time and complexity */}
        {!simplifiedView && (readingTime || complexity) && (
          <div className="flex flex-wrap gap-3 mb-4">
            {readingTime && (
              <span className="text-sm px-3 py-1.5 bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300 rounded-lg flex items-center gap-2">
                <Clock className="w-4 h-4" aria-hidden="true" />
                {readingTime}
              </span>
            )}
            {complexity && (
              <span
                className={clsx(
                  'text-sm px-3 py-1.5 rounded-lg flex items-center gap-2',
                  complexity.level === 'easy' && 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-300',
                  complexity.level === 'medium' && 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-300',
                  complexity.level === 'complex' && 'bg-purple-50 text-purple-600 dark:bg-purple-900/30 dark:text-purple-300'
                )}
                title={complexity.description}
              >
                <BookText className="w-4 h-4" aria-hidden="true" />
                {complexity.label}
              </span>
            )}
          </div>
        )}

        {/* Sensory warnings */}
        {sensoryWarnings && !simplifiedView && (
          <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-medium text-amber-800 dark:text-amber-200 text-sm mb-1">Sensory Information</p>
                <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
                  {sensoryWarnings.map((warning, idx) => (
                    <li key={idx}>• {warning}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Status description */}
        {!simplifiedView && (
          <p
            id={statusDescriptionId}
            className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4 p-3 bg-lsc-cream/50 dark:bg-lsc-dark/50 rounded-lg"
          >
            {statusConfig.description}
          </p>
        )}

        {/* Series context callout */}
        {item.series_name && (
          <div className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-xl">
            <div className="flex items-start gap-3">
              <BookMarked className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-medium text-indigo-900 dark:text-indigo-200 text-sm mb-1">Part of a Series</p>
                <Link
                  to={`/catalog?q=${encodeURIComponent(item.series_name)}`}
                  className="text-indigo-700 dark:text-indigo-300 hover:underline font-medium"
                >
                  {item.series_name}
                  {item.series_number && <span className="ml-2 text-indigo-600 dark:text-indigo-400">• {item.series_number}</span>}
                </Link>
                <p className="text-xs text-indigo-700/80 dark:text-indigo-300/80 mt-1">
                  Click to see other books in this series
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Description */}
        {item.description && <DescriptionWithToggle description={item.description} />}

        {/* Subjects/Genres */}
        {subjects.length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Subjects
            </h2>
            <div className="flex flex-wrap gap-2">
              {subjects.map((subject, index) => (
                <Link
                  key={index}
                  to={`/catalog?q=${encodeURIComponent(subject)}`}
                  className="text-sm px-3 py-1 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 rounded-full hover:bg-lsc-cream dark:hover:bg-lsc-dark transition-colors"
                >
                  {subject}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export { FORMAT_ICONS, SENSORY_WARNINGS, getStatusConfig, formatItemType, getItemIcon, getReadingTimeEstimate, getComplexityRating }
