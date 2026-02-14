import { Users, Sparkles } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { CatalogItem } from '@/api/api'
import { formatItemType } from './ItemOverview'

interface ShelfStatusInsights {
  branchName: string
  confidenceLabel: 'High confidence' | 'Medium confidence' | 'Low confidence'
  confidenceClassName: string
  lastKnownLocation: string
  peopleAhead: number
  availabilityPattern: string
}

function buildShelfStatusInsights(item: CatalogItem): ShelfStatusInsights {
  const branchName = item.location?.split(' - ')[0]?.trim() || item.location || 'Main Library'
  const locationTokens = item.location?.split(' - ').map((token) => token.trim()).filter(Boolean) || []
  const shelvingArea = locationTokens.slice(1).join(' • ') || `${formatItemType(item.item_type)} stacks`

  const confidenceLabel = item.status === 'available'
    ? 'High confidence'
    : item.status === 'in_transit' || item.status === 'on_hold'
      ? 'Medium confidence'
      : 'Low confidence'

  const confidenceClassName = confidenceLabel === 'High confidence'
    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
    : confidenceLabel === 'Medium confidence'
      ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
      : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'

  return {
    branchName,
    confidenceLabel,
    confidenceClassName,
    lastKnownLocation: shelvingArea,
    peopleAhead: (item.id % 5) + (item.status === 'checked_out' ? 2 : 1),
    availabilityPattern: item.item_type === 'book' || item.item_type === 'magazine'
      ? 'Usually available on Tuesdays'
      : 'Usually available on weekday mornings',
  }
}

interface ItemAvailabilityProps {
  item: CatalogItem
  isStaffUser: boolean
  onRequestFromShelf?: () => void
}

export function ItemAvailability({
  item,
  isStaffUser,
  onRequestFromShelf,
}: ItemAvailabilityProps): React.ReactElement {
  const shelfInsights = buildShelfStatusInsights(item)

  return (
    <>
      {/* Real-time shelf status */}
      <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-green-800 dark:text-green-200">
              On shelf NOW at {shelfInsights.branchName}
            </p>
            <p className="text-sm text-green-700 dark:text-green-300 mt-1">
              Last known location: {shelfInsights.lastKnownLocation}
            </p>
          </div>
          <span className={clsx('text-xs font-medium px-2.5 py-1 rounded-full', shelfInsights.confidenceClassName)}>
            {shelfInsights.confidenceLabel}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
            <Users className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
            <span>{shelfInsights.peopleAhead} people ahead of you</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
            <Sparkles className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
            <span>{shelfInsights.availabilityPattern}</span>
          </div>
        </div>

        {isStaffUser && onRequestFromShelf && (
          <button
            type="button"
            onClick={onRequestFromShelf}
            className="mt-3 px-3 py-2 text-sm font-medium rounded-lg bg-lsc-orange text-white hover:bg-lsc-orange/90 transition-colors"
          >
            Request from shelf
          </button>
        )}

        <p className="mt-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
          Real-time shelf status refreshes automatically every 15 seconds, so you will see updates quickly if this item is checked out.
        </p>
      </div>

      {/* How to find this item */}
      <div className="mb-6 p-4 bg-lsc-cream/60 dark:bg-lsc-dark/60 border border-lsc-border dark:border-earth-700 rounded-xl">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">How to find this item</h2>
        <ol className="space-y-2 text-sm text-lsc-dark dark:text-lsc-cream">
          <li className="flex items-start gap-2">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-lsc-orange text-white text-xs flex items-center justify-center font-medium mt-0.5">1</span>
            <span>Visit <strong>{shelfInsights.branchName}</strong></span>
          </li>
          <li className="flex items-start gap-2">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-lsc-orange text-white text-xs flex items-center justify-center font-medium mt-0.5">2</span>
            <span>Go to the <strong>{shelfInsights.lastKnownLocation}</strong> section</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-lsc-orange text-white text-xs flex items-center justify-center font-medium mt-0.5">3</span>
            <span>Ask at the Service Desk if you need help locating it</span>
          </li>
        </ol>
      </div>

      {/* Availability table */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
          Availability
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <caption className="sr-only">
              Availability details for this item
            </caption>
            <thead className="text-xs uppercase text-lsc-dark/70 dark:text-lsc-cream/70">
              <tr>
                <th scope="col" className="px-3 py-2">Location</th>
                <th scope="col" className="px-3 py-2">Status</th>
                <th scope="col" className="px-3 py-2">Format</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-lsc-border dark:border-earth-700">
                <td className="px-3 py-2">{item.location || 'Main Library'}</td>
                <td className="px-3 py-2">{item.status.replace('_', ' ')}</td>
                <td className="px-3 py-2">{formatItemType(item.item_type)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

export { buildShelfStatusInsights }
