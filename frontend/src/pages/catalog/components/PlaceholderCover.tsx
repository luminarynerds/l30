/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { memo } from 'react'
import { FORMAT_LABELS } from '@/pages/catalog/utils/catalogHelpers'

// ---------------------------------------------------------------------------
// PlaceholderCover
//
// Informative text-based cover for catalog items that have no cover image.
// Open-Library style: the real title + author rendered as live text (so it is
// selectable without repeating the surrounding link name) over a stable colored
// background derived from a hash of the item id/title. Replaces the previous
// dark glyph-only tile, which made ~half the grid read as "broken".
//
// Palette is L30's brand family (rose / plum / sage / gold / forest / earth)
// -- never MetisLib's teal/indigo. Each pairing is a solid background + a
// text color chosen for WCAG AA contrast against it.
// ---------------------------------------------------------------------------

interface PlaceholderCoverProps {
  itemId: number
  title: string
  author?: string | null
  itemType?: string | null
  /** List thumbnail, grid tile or responsive detail cover. */
  size?: 'sm' | 'md' | 'lg'
  className?: string
  /** Leave a full row above the lettering for the shelf button. */
  hasBookmarkOverlay?: boolean
}

/** Brand-family background/text pairings (rose / plum / sage / gold / earth --
 *  L30's family, never MetisLib teal/indigo). All backgrounds are deep enough
 *  that the paired text color clears WCAG AA. Tokens are verified against the
 *  tailwind theme: `lsc-rose`, `category-*` (the plum/purple ramp), `forest-*`
 *  (the green/sage ramp), `earth-*`, and the single `lsc-gold`. */
const PALETTE: { bg: string; text: string; accent: string }[] = [
  { bg: 'bg-lsc-rose', text: 'text-white', accent: 'text-white/90' },
  { bg: 'bg-category-700', text: 'text-white', accent: 'text-white/90' },
  { bg: 'bg-category-800', text: 'text-white', accent: 'text-white/90' },
  { bg: 'bg-forest-800', text: 'text-white', accent: 'text-white/90' },
  { bg: 'bg-earth-700', text: 'text-white', accent: 'text-white/90' },
  { bg: 'bg-lsc-gold', text: 'text-earth-900', accent: 'text-earth-900/90' },
]

/** Stable 32-bit string hash (same algorithm CatalogItemThumbnail uses). */
function hashString(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

export default memo(function PlaceholderCover({
  itemId,
  title,
  author,
  itemType,
  size = 'md',
  className = '',
  hasBookmarkOverlay = false,
}: PlaceholderCoverProps) {
  // Deterministic color from a stable key so the same item always renders the
  // same cover across sessions and surfaces. Falls back to the title when the
  // id is missing (indie items can arrive with id 0).
  const key = itemId > 0 ? String(itemId) : title
  const palette = PALETTE[hashString(key) % PALETTE.length]!
  const formatLabel = itemType ? FORMAT_LABELS[itemType] || itemType : null
  const small = size === 'sm'
  const top = hasBookmarkOverlay ? (small ? 'pt-[41px]' : 'pt-12') : 'pt-[11%]'

  return (
    <div
      className={`${className} relative h-full w-full overflow-hidden [container-type:inline-size] ${palette.bg} ${palette.text}`}
      aria-hidden="true"
    >
      <span className="absolute inset-y-0 left-0 w-[6%] border-r border-black/10 bg-black/10" />
      <div className={`relative flex h-full min-h-0 flex-col gap-[4%] pl-[13%] pr-[8%] pb-[9%] ${top}`}>
        {size === 'lg' && formatLabel && (
          <span className={`${palette.accent} truncate text-[length:clamp(9px,5cqw,12px)] font-semibold uppercase tracking-wider`}>
            {formatLabel}
          </span>
        )}
        <div className="min-h-0 flex-1 overflow-hidden">
          <div className="mb-[9%] w-1/3 border-t border-current opacity-60" />
          <p className={`font-serif font-bold leading-[1.1] [overflow-wrap:anywhere] ${small
            ? 'line-clamp-3 text-[13px]'
            : 'line-clamp-5 text-[length:clamp(12px,12cqw,26px)]'}`}>
            {title}
          </p>
        </div>
        {author && (
          <p className={`${palette.accent} shrink-0 leading-tight [overflow-wrap:anywhere] ${small
            ? 'line-clamp-1 text-[10px]'
            : 'line-clamp-2 text-[length:clamp(10px,7cqw,16px)]'}`}>
            {author}
          </p>
        )}
      </div>
    </div>
  )
})
