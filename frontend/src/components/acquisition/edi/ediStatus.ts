/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Helpers for deriving EDI provenance state from a list of transactions
 * belonging to a single PO. Kept separate so it's easy to unit-test.
 */
import type { EDITransaction } from '@/api/domains/admin/edi-api'

export type EDIBadgeVariant = 'failed' | 'received' | 'sent'

export interface EDIBadgeDescriptor {
  variant: EDIBadgeVariant
  /** translation key suffix under acquisitionsEdi.badge.* */
  labelKey: 'failed' | 'received' | 'sent'
  /** safe English fallback for the t() defaultValue */
  fallback: string
}

/**
 * Returns the badge descriptor for a PO based on its EDI transactions,
 * or `null` when no transactions exist (manual vendor — show nothing).
 *
 * Precedence (per spec):
 *   1. any tx with status === 'failed' → Failed
 *   2. any inbound desadv tx → Received
 *   3. any outbound orders tx with status === 'sent' → Sent
 *   4. else: null
 */
export function deriveEDIBadge(transactions: EDITransaction[]): EDIBadgeDescriptor | null {
  if (transactions.length === 0) return null

  if (transactions.some((tx) => tx.status === 'failed')) {
    return { variant: 'failed', labelKey: 'failed', fallback: 'EDI · Failed' }
  }

  if (transactions.some((tx) => tx.message_type === 'desadv' && tx.direction === 'inbound')) {
    return { variant: 'received', labelKey: 'received', fallback: 'EDI · Received' }
  }

  if (
    transactions.some(
      (tx) =>
        tx.message_type === 'orders' &&
        tx.direction === 'outbound' &&
        tx.status === 'sent',
    )
  ) {
    return { variant: 'sent', labelKey: 'sent', fallback: 'EDI · Sent' }
  }

  return null
}

/**
 * Groups a flat transaction list by purchase_order_id.
 * Skips transactions that aren't bound to a PO.
 */
export function groupTransactionsByPO(
  transactions: EDITransaction[],
): Map<number, EDITransaction[]> {
  const map = new Map<number, EDITransaction[]>()
  for (const tx of transactions) {
    if (tx.purchase_order_id == null) continue
    const existing = map.get(tx.purchase_order_id)
    if (existing) existing.push(tx)
    else map.set(tx.purchase_order_id, [tx])
  }
  return map
}
