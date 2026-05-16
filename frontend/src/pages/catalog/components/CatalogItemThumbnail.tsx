/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import {
  BookOpen,
  Headphones,
  Film,
  Disc3,
  Gamepad2,
  Newspaper,
  Smartphone,
  Package,
  Library,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface CatalogItemThumbnailProps {
  title: string
  itemType?: string
  subjects?: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

interface ThemeMatch {
  icon: LucideIcon
  from: string
  to: string
}

const ITEM_TYPE_ICONS: Record<string, LucideIcon> = {
  book: BookOpen,
  ebook: Smartphone,
  audiobook: Headphones,
  dvd: Film,
  bluray: Film,
  cd: Disc3,
  vinyl: Disc3,
  magazine: Newspaper,
  game: Gamepad2,
  equipment: Package,
  kit: Package,
  other: Library,
}

const THEME_KEYWORDS: [string[], { from: string; to: string }][] = [
  [['mystery', 'detective', 'crime', 'thriller', 'suspense'], { from: 'from-blue-500', to: 'to-category-600' }],
  [['romance', 'love', 'heart', 'wedding', 'kiss'], { from: 'from-pink-400', to: 'to-rose-500' }],
  [['science', 'space', 'cosmos', 'physics', 'quantum'], { from: 'from-lsc-rose', to: 'to-cyan-500' }],
  [['history', 'war', 'ancient', 'empire', 'civil'], { from: 'from-status-warning-400', to: 'to-orange-500' }],
  [['cooking', 'recipe', 'food', 'kitchen', 'baking'], { from: 'from-green-400', to: 'to-emerald-500' }],
  [['children', 'kids', 'baby', 'toddler', 'young'], { from: 'from-sky-400', to: 'to-violet-500' }],
  [['fantasy', 'magic', 'dragon', 'wizard', 'quest'], { from: 'from-category-400', to: 'to-lsc-rose/70' }],
  [['horror', 'ghost', 'dark', 'haunted', 'zombie'], { from: 'from-slate-600', to: 'to-gray-800' }],
  [['nature', 'garden', 'animal', 'wildlife', 'plant'], { from: 'from-emerald-400', to: 'to-teal-600' }],
  [['music', 'song', 'band', 'guitar', 'piano'], { from: 'from-fuchsia-400', to: 'to-pink-500' }],
  [['technology', 'computer', 'digital', 'program', 'code'], { from: 'from-cyan-400', to: 'to-blue-600' }],
  [['art', 'painting', 'drawing', 'creative'], { from: 'from-rose-400', to: 'to-orange-500' }],
  [['health', 'wellness', 'fitness', 'exercise', 'yoga'], { from: 'from-lime-400', to: 'to-green-500' }],
  [['travel', 'adventure', 'journey', 'explore'], { from: 'from-teal-400', to: 'to-cyan-600' }],
  [['business', 'finance', 'money', 'market'], { from: 'from-slate-500', to: 'to-blue-700' }],
]

const FALLBACK_GRADIENTS: { from: string; to: string }[] = [
  { from: 'from-orange-400', to: 'to-status-warning-500' },
  { from: 'from-lsc-rose', to: 'to-violet-500' },
  { from: 'from-teal-400', to: 'to-emerald-500' },
  { from: 'from-rose-400', to: 'to-pink-500' },
  { from: 'from-sky-400', to: 'to-blue-500' },
  { from: 'from-status-warning-400', to: 'to-orange-500' },
  { from: 'from-violet-400', to: 'to-category-500' },
]

function getTheme(title: string, itemType?: string, subjects?: string | null): ThemeMatch {
  const icon = ITEM_TYPE_ICONS[itemType || ''] ?? ITEM_TYPE_ICONS['other']!
  const lower = `${title} ${subjects || ''}`.toLowerCase()

  for (const [keywords, gradient] of THEME_KEYWORDS) {
    if (keywords.some((k) => lower.includes(k))) {
      return { icon, ...gradient }
    }
  }

  // Deterministic fallback based on title hash
  const hash = [...title].reduce((h, c) => ((h << 5) - h + c.charCodeAt(0)) | 0, 0)
  const fallback = FALLBACK_GRADIENTS[Math.abs(hash) % FALLBACK_GRADIENTS.length]!
  return { icon, ...fallback }
}

const SIZES = {
  sm: { container: 'h-[120px]', icon: 'w-7 h-7', initial: 'text-5xl' },
  md: { container: 'h-full', icon: 'w-10 h-10', initial: 'text-7xl' },
  lg: { container: 'h-full', icon: 'w-14 h-14', initial: 'text-8xl' },
}

export default function CatalogItemThumbnail({
  title,
  itemType,
  subjects,
  size = 'md',
  className = '',
}: CatalogItemThumbnailProps) {
  const theme = getTheme(title, itemType, subjects)
  const Icon = theme.icon
  const s = SIZES[size]
  const initial = title?.trim()?.charAt(0)?.toUpperCase() ?? '?'

  return (
    <div
      className={`${s.container} ${className} bg-gradient-to-br ${theme.from} ${theme.to} flex items-center justify-center relative overflow-hidden`}
    >
      {/* Pattern overlay */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 80%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }}
      />
      {/* Title initial */}
      <span
        className={`absolute ${s.initial} font-bold text-white/[0.08] select-none leading-none`}
        aria-hidden="true"
      >
        {initial}
      </span>
      <Icon aria-hidden="true" className={`${s.icon} text-white relative z-10 drop-shadow-md`} />
    </div>
  )
}

interface CatalogCoverProps extends CatalogItemThumbnailProps {
  coverUrl: string | null | undefined
  alt: string
  imgClassName?: string
  loading?: 'lazy' | 'eager'
  /**
   * When set, the rendered `<img>` uses the backend cover-proxy
   * (`/api/v1/catalog/covers/{itemId}`) instead of `coverUrl` directly.
   * This keeps patron browsing private (no `Referer` to third-party CDNs)
   * and gives us a single revalidation point if an upstream goes away.
   *
   * `coverUrl` is still used to decide whether there is *any* cover to
   * render at all -- pass `null`/`undefined` to fall back to the
   * generative thumbnail without making a wasted request.
   */
  itemId?: number
}

/**
 * Renders the cover image when present, falling back to the generative
 * `CatalogItemThumbnail` if `coverUrl` is missing OR if the image errors
 * (404, network failure, hotlink block, etc.).
 *
 * Pass `itemId` to route the image request through the backend cover-proxy;
 * this is the right choice for any catalog/shelf surface a patron sees.
 * Direct `coverUrl` rendering is retained for internal/staff contexts where
 * the URL is known-internal already.
 */
export function CatalogCover({
  coverUrl,
  alt,
  title,
  itemType,
  subjects,
  size = 'md',
  className = '',
  imgClassName = 'w-full h-full object-cover',
  loading = 'lazy',
  itemId,
}: CatalogCoverProps) {
  const renderedSrc = itemId !== undefined && coverUrl
    ? `/api/v1/catalog/covers/${itemId}`
    : coverUrl
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const failed = failedUrl !== null && failedUrl === renderedSrc

  if (!renderedSrc || failed) {
    return (
      <CatalogItemThumbnail
        title={title}
        {...(itemType !== undefined && { itemType })}
        {...(subjects !== undefined && { subjects })}
        size={size}
        className={className}
      />
    )
  }

  return (
    <img
      src={renderedSrc}
      alt={alt}
      // The surrounding card/link already conveys title + author + format,
      // so the cover is decorative for assistive tech. Keeping `alt` as a
      // prop preserves the option to opt out for contexts where the image
      // IS the primary identifier (e.g. an image-gallery zoom view).
      aria-hidden={alt === '' ? 'true' : undefined}
      loading={loading}
      onError={() => setFailedUrl(renderedSrc)}
      className={`${imgClassName} ${className}`.trim()}
    />
  )
}
