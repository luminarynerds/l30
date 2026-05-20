/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * <Cover>: the one place we render a catalog-item cover.
 *
 * Two states:
 *  (a) real cover -> 2:3 tile fed by /api/v1/images/cover/{id} (AVIF/WebP/JPEG
 *      negotiated), with srcset for 200/400/600 widths. `object-fit: cover`
 *      so a misshaped source crops rather than stretches.
 *  (b) no cover -> typographic tile using BrandingContext accent vars + a
 *      format glyph (book/disc/board game/cassette/device). The tile is the
 *      product, not a placeholder; uses the library's own brand colors so
 *      "no cover" reads as "intentional", not "broken".
 *
 * Loading strategy is the caller's call: `eager` + `fetchpriority="high"` for
 * above-fold LCP candidates, default lazy otherwise. We never set both at the
 * same time on the same node.
 */
import { BookOpen, Disc3, Dices, Gamepad2, Headphones, Monitor, Volume2 } from 'lucide-react'

const RESIZE_WIDTHS = [200, 400, 600] as const
type ResizeWidth = (typeof RESIZE_WIDTHS)[number]

export type CoverSize = 'sidebar' | 'carousel' | 'grid'

interface CoverProps {
  itemId: number
  title: string
  itemType?: string | null
  hasCover: boolean
  /**
   * Size preset. Maps to a fixed CSS tile geometry; the resized image is
   * picked from srcset by the browser using the real rendered width.
   */
  size: CoverSize
  /**
   * Use `eager` for the first 1-2 above-fold tiles in a viewport
   * (LCP candidates). Defaults to `lazy`. Set `fetchPriority="high"`
   * on the same call when you want preload-style behavior.
   */
  loading?: 'eager' | 'lazy'
  fetchPriority?: 'high' | 'auto' | 'low'
}

function FormatGlyph({ type, className }: { type: string | null | undefined; className?: string }) {
  const cls = className ?? 'w-10 h-10'
  switch (type) {
    case 'audiobook':
      return <Headphones className={cls} aria-hidden="true" />
    case 'ebook':
      return <Monitor className={cls} aria-hidden="true" />
    case 'dvd':
    case 'bluray':
      return <Disc3 className={cls} aria-hidden="true" />
    case 'cd':
    case 'vinyl':
      return <Volume2 className={cls} aria-hidden="true" />
    case 'game':
      return <Gamepad2 className={cls} aria-hidden="true" />
    case 'boardgame':
      return <Dices className={cls} aria-hidden="true" />
    default:
      return <BookOpen className={cls} aria-hidden="true" />
  }
}

const TILE_CLASSES: Record<CoverSize, string> = {
  // Sidebar 40x60 tile -> SidebarItem
  sidebar: 'w-10 h-[60px]',
  // Carousel 144x216 tile (2:3 instead of the old 144x208 squash)
  carousel: 'w-36 h-[216px]',
  // Grid cards: fixed aspect, fill column width
  grid: 'w-full aspect-[2/3]',
}

const GLYPH_SIZES: Record<CoverSize, string> = {
  sidebar: 'w-5 h-5',
  carousel: 'w-12 h-12',
  grid: 'w-12 h-12',
}

function buildSrcSet(itemId: number): string {
  return RESIZE_WIDTHS.map(
    (w: ResizeWidth) => `/api/v1/images/cover/${itemId}?w=${w} ${w}w`,
  ).join(', ')
}

function buildSizes(size: CoverSize): string {
  switch (size) {
    case 'sidebar':
      return '40px'
    case 'carousel':
      return '144px'
    case 'grid':
      // Matches the 1/2/3-col responsive grid; the real CSS pixel rendered
      // width tracks viewport. 33vw is the worst case at lg+; 50vw at sm-md;
      // 100vw at xs. Browser picks the closest source up.
      return '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'
  }
}

export function Cover({
  itemId,
  title,
  itemType,
  hasCover,
  size,
  loading = 'lazy',
  fetchPriority,
}: CoverProps): React.ReactElement {
  const tile = TILE_CLASSES[size]

  if (!hasCover) {
    // Typographic tile: derives color from BrandingContext-applied accent
    // vars on <html>, so it follows whatever the library has configured.
    // The 2:3 aspect lives in the wrapper class, so this slot reserves its
    // space the same as a real cover -> no CLS when an adjacent card has
    // an image and this one doesn't.
    return (
      <div
        className={`${tile} rounded overflow-hidden flex items-center justify-center text-white relative`}
        style={{
          backgroundColor: 'rgb(var(--accent-rose-rgb))',
          color: 'rgb(var(--accent-rose-text-rgb))',
        }}
        aria-hidden="true"
      >
        <FormatGlyph type={itemType} className={`${GLYPH_SIZES[size]} opacity-90`} />
      </div>
    )
  }

  const src = `/api/v1/images/cover/${itemId}?w=${size === 'sidebar' ? 200 : 400}`
  const imgProps: Record<string, string> = {}
  if (fetchPriority) {
    // React 19 supports `fetchPriority` directly; pass through as an attr
    // string for older type defs to keep the diff small.
    imgProps.fetchpriority = fetchPriority
  }

  return (
    <div className={`${tile} rounded overflow-hidden bg-lsc-cream dark:bg-earth-900 shadow-sm`}>
      <img
        src={src}
        srcSet={buildSrcSet(itemId)}
        sizes={buildSizes(size)}
        alt=""
        loading={loading}
        decoding="async"
        className="w-full h-full object-cover"
        {...imgProps}
      />
      {/* Title is the link's accessible name in the parent; the <img alt="">
          is intentionally empty so SR users hear the title once, not twice.
          We expose `title` here only so it shows on hover (no a11y impact). */}
      <span className="sr-only">{title}</span>
    </div>
  )
}

export default Cover
