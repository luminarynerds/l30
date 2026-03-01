import type { CatalogItem } from '@/api/api'
import { formatItemType } from './ItemOverview'
import { Button } from '@/components/ui/Button'

const UNKNOWN_VALUE = '—'

interface LocationDetails {
  branchName: string
  shelfLocation: string
}

function getLocationDetails(item: CatalogItem): LocationDetails {
  const rawLocation = item.location?.trim() || ''
  const locationTokens = rawLocation.split(' - ').map((token) => token.trim()).filter(Boolean)

  return {
    branchName: locationTokens[0] || UNKNOWN_VALUE,
    shelfLocation: locationTokens.slice(1).join(' • ') || UNKNOWN_VALUE,
  }
}

function formatStatusLabel(status: CatalogItem['status']): string {
  if (!status?.trim()) return UNKNOWN_VALUE
  return status
    .split('_')
    .filter(Boolean)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1))
    .join(' ')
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
  const { branchName, shelfLocation } = getLocationDetails(item)
  const statusLabel = formatStatusLabel(item.status)

  return (
    <>
      <div className="mb-6 p-4 bg-lsc-cream/60 dark:bg-lsc-dark/60 border border-lsc-border dark:border-earth-700 rounded-xl">
        <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
          Location
        </h2>
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="font-medium text-lsc-dark dark:text-lsc-cream">Branch</dt>
            <dd className="text-lsc-dark/80 dark:text-lsc-cream/80">{branchName}</dd>
          </div>
          <div>
            <dt className="font-medium text-lsc-dark dark:text-lsc-cream">Shelf location</dt>
            <dd className="text-lsc-dark/80 dark:text-lsc-cream/80">{shelfLocation}</dd>
          </div>
        </dl>

        {isStaffUser && onRequestFromShelf && (
          <Button
            className="mt-4"
            variant="primary"
            type="button"
            onClick={onRequestFromShelf}
          >
            Request from shelf
          </Button>
        )}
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
            <thead className="text-sm uppercase text-lsc-dark/80 dark:text-lsc-cream/80">
              <tr>
                <th scope="col" className="px-3 py-2">Location</th>
                <th scope="col" className="px-3 py-2">Status</th>
                <th scope="col" className="px-3 py-2">Format</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-lsc-border dark:border-earth-700">
                <td className="px-3 py-2">{item.location?.trim() || UNKNOWN_VALUE}</td>
                <td className="px-3 py-2">{statusLabel}</td>
                <td className="px-3 py-2">{formatItemType(item.item_type)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

export { formatStatusLabel, getLocationDetails }
