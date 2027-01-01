/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import type { ItemAvailabilityInfo } from '@/hooks/useAvailabilityMap'
import { statusColor, statusLabel, type StatusColorName } from '@/pages/catalog/utils/catalogHelpers'

export interface AvailabilityChip {
  label: string
  status: string
  tone: StatusColorName
}

/** Keep the visible label, icon, quiet view and accessible name in sync. */
export function resolveAvailabilityChip(
  status: string,
  copy: ItemAvailabilityInfo | undefined,
  t: (key: string, fallback: string) => string,
  isHoldable: boolean,
): AvailabilityChip {
  // Special statuses such as reference and reserved take priority over counts.
  if (status !== 'available' && status !== 'checked_out') {
    return { status, label: statusLabel(status), tone: statusColor(status) }
  }

  // Records without barcoded copies still circulate by their title status.
  const counted = copy && copy.total_copies > 0 ? copy : undefined
  const available = counted ? counted.available_copies > 0 : status === 'available'
  const multiple = counted && counted.total_copies > 1
  if (available) {
    const label = multiple
      ? t('catalog.chip.nOfMAvailable', '{available} of {total} available')
        .replace('{available}', String(counted.available_copies))
        .replace('{total}', String(counted.total_copies))
      : t('catalog.chip.available', 'Available')
    return { status: 'available', label, tone: 'green' }
  }

  // A reservation or an unusable copy is not a loan.
  if (counted && counted.on_loan < counted.total_copies) {
    return { status: 'unavailable', label: t('discover.status.unavailable', 'Unavailable'), tone: 'amber' }
  }
  if (multiple) {
    const label = isHoldable
      ? t('catalog.chip.allCopiesOut', 'All copies out · place hold')
      : t('catalog.allCopiesOut', 'All copies out')
    return { status: 'checked_out', label, tone: 'amber' }
  }
  const label = isHoldable
    ? t('catalog.chip.checkedOut', 'Checked out · place hold')
    : t('catalog.checkedOut', 'Checked Out')
  return { status: 'checked_out', label, tone: 'amber' }
}
