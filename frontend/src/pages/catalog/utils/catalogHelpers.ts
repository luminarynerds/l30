/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Shared catalog display helpers
 *
 * Centralizes status colors, labels, format metadata, and item-type
 * color mappings so every card variant (grid, list, compact) stays
 * consistent without circular imports.
 */

// ---------------------------------------------------------------------------
// Status helpers
// ---------------------------------------------------------------------------

export type StatusColorName = 'green' | 'amber' | 'blue'

export function statusColor(status: string): StatusColorName {
  switch (status) {
    case 'available':
      return 'green'
    case 'in_transit':
    case 'on_order':
    case 'in_processing':
      return 'blue'
    default:
      return 'amber'
  }
}

export function statusIcon(status: string): string {
  switch (status) {
    case 'available':
      return 'CircleCheck'
    case 'on_hold':
      return 'Users'
    case 'in_transit':
      return 'Truck'
    case 'on_order':
    case 'in_processing':
      return 'PackageSearch'
    default:
      return 'Clock'
  }
}

export function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    available: 'Available',
    checked_out: 'Checked Out',
    on_hold: 'On Hold',
    in_transit: 'In Transit',
    on_order: 'On Order',
    in_processing: 'In Processing',
    missing: 'Missing',
    lost: 'Lost',
    damaged: 'Damaged',
    withdrawn: 'Withdrawn',
    reference: 'Reference Only',
    restricted: 'Restricted',
  }
  return labels[status] || status.replace(/_/g, ' ')
}

/** Badge copy mapped from the three-state status color. */
export const STATUS_BADGE_LABELS: Record<string, string> = {
  green: 'Available',
  amber: 'Checked Out',
  blue: 'In Transit',
}

// ---------------------------------------------------------------------------
// Format / item-type metadata
// ---------------------------------------------------------------------------

export const FORMAT_LABELS: Record<string, string> = {
  book: 'Book',
  audiobook: 'Audiobook',
  ebook: 'E-Book',
  dvd: 'DVD',
  bluray: 'Blu-ray',
  cd: 'CD',
  vinyl: 'Vinyl',
  magazine: 'Magazine',
  game: 'Game',
  equipment: 'Equipment',
  kit: 'Kit',
  other: 'Other',
}

/**
 * Build the backend cover-proxy URL for a catalog item.
 *
 * Patron browsing should never leak `Referer: l30.org/catalog?q=...` to
 * third-party CDNs (Unsplash, placehold.co, Open Library, etc.) -- library
 * patron-record confidentiality is statutory in most jurisdictions. The
 * backend route resolves the upstream URL from the cataloged item, caches
 * the bytes locally, and serves them under our own origin.
 *
 * See `backend/app/api/v1/catalog/covers.py` for the server-side route.
 */
export function coverProxyUrl(itemId: number): string {
  return `/api/v1/catalog/covers/${itemId}`
}

/** Build a descriptive alt text for a catalog item cover image. */
export function buildCoverAlt(title: string, author?: string | null, itemType?: string | null): string {
  const formatLabel = itemType ? FORMAT_LABELS[itemType] || itemType : null
  const parts = [title]
  if (author) parts.push(`by ${author}`)
  if (formatLabel) parts.push(`${formatLabel} cover`)
  else parts.push('cover')
  return parts.join(', ')
}

/** Tailwind background classes for fallback cover placeholders. */
export const ITEM_TYPE_COLORS: Record<string, string> = {
  book: 'bg-lsc-rose/90',
  audiobook: 'bg-category-700',
  ebook: 'bg-earth-800',
  dvd: 'bg-lsc-rose',
  bluray: 'bg-earth-800',
  cd: 'bg-category-800',
  vinyl: 'bg-earth-900',
  magazine: 'bg-earth-500',
  game: 'bg-status-success-700',
  equipment: 'bg-emerald-700',
  kit: 'bg-status-warning-800',
  other: 'bg-earth-600',
}

/** Status dot colors (light + dark mode). */
export const DOT_COLORS = {
  green: 'bg-status-success-600 dark:bg-status-success-400',
  amber: 'bg-status-warning-500 dark:bg-status-warning-400',
  blue: 'bg-status-info-500 dark:bg-status-info-400',
} as const

// ---------------------------------------------------------------------------
// Routing helpers
// ---------------------------------------------------------------------------

/**
 * Build the correct link path for a catalog item based on its source.
 * Indie items route to /indie/book/{slug}-{id}, others to /catalog/{id}.
 */
export function catalogItemLink(id: number, title: string, source?: string): string {
  if (source === 'indie') {
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    return `/indie/book/${slug}-${id}`
  }
  return `/catalog/${id}`
}
