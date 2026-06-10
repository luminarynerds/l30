/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-refresh/only-export-components */
import type { CatalogItem } from '@/api/api'
import { getSourceLabel } from '@/api/domains/catalog/unified-search-api'
import { formatItemType } from './ItemOverview'
import { Button } from '@/components/ui/Button'
import { CircleCheck, Clock, Users, Truck, PackageSearch } from 'lucide-react'
import { getStatusConfig } from '@/pages/catalog/utils/catalogItemUtils'
import { useTranslation } from '@/i18n/I18nContext'

const UNKNOWN_VALUE = '—'

const STATUS_ICON_MAP: Record<string, typeof Clock> = {
  CircleCheck, Clock, Users, Truck, PackageSearch,
}

function StatusIcon({ status }: { status: string }) {
  const { icon } = getStatusConfig(status)
  const Icon = STATUS_ICON_MAP[icon] || Clock
  return <Icon className="w-4 h-4 inline-block mr-1 align-text-bottom" aria-hidden="true" />
}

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
  /** Copy-level totals (e.g. summed from /items/{id}/availability). */
  copySummary?: { available: number; total: number }
  /** Content source (e.g. 'local', 'indie'). Defaults to 'local'. */
  source?: string
  onRequestFromShelf?: () => void
}

function isDigitalSource(source: string | undefined): boolean {
  return !!source && source !== 'local'
}

export function ItemAvailability({
  item,
  isStaffUser,
  copySummary,
  source,
  onRequestFromShelf,
}: ItemAvailabilityProps): React.ReactElement {
  const { t } = useTranslation()
  const { branchName, shelfLocation } = getLocationDetails(item)
  const statusLabel = formatStatusLabel(item.status)
  const digital = isDigitalSource(source)

  return (
    <>
      {/* Location section -- only shown for physical (local) items */}
      {!digital && (
        <div className="mb-6 p-4 bg-lsc-cream/60 dark:bg-lsc-dark/60 border border-lsc-border dark:border-earth-700 rounded-xl">
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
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
      )}

      {/* Digital source info -- shown for non-local items */}
      {digital && (
        <div className="mb-6 p-4 bg-lsc-cream/60 dark:bg-lsc-dark/60 border border-lsc-border dark:border-earth-700 rounded-xl">
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
            Source
          </h2>
          <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
            Available digitally via <strong>{getSourceLabel(source!)}</strong>.
          </p>
        </div>
      )}

      {/* Availability table */}
      <div className="mb-6">
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
          Availability
        </h2>
        {/* Copy counts for multi-copy titles. The single status word below is
            the title-level status and reads "Checked Out" even when other
            copies are in; the count is the accurate signal. Single-copy
            items skip it ("1 of 1" is noise). */}
        {!digital && copySummary && copySummary.total > 1 && (
          <p className="mb-2 text-sm font-medium text-lsc-dark dark:text-lsc-cream">
            {t('catalog.availableCopies', { available: copySummary.available, total: copySummary.total })}
          </p>
        )}
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <caption className="sr-only">
              Availability details for this item
            </caption>
            <thead className="text-sm uppercase text-lsc-dark/80 dark:text-lsc-cream/80">
              <tr>
                <th scope="col" className="px-3 py-2">{digital ? 'Source' : 'Location'}</th>
                <th scope="col" className="px-3 py-2">Status</th>
                <th scope="col" className="px-3 py-2">Format</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-lsc-border dark:border-earth-700">
                <td className="px-3 py-2">
                  {digital ? getSourceLabel(source!) : (item.location?.trim() || UNKNOWN_VALUE)}
                </td>
                <td className="px-3 py-2"><StatusIcon status={item.status} />{statusLabel}</td>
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
