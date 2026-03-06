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
  [['mystery', 'detective', 'crime', 'thriller', 'suspense'], { from: 'from-blue-800', to: 'to-purple-900' }],
  [['romance', 'love', 'heart', 'wedding', 'kiss'], { from: 'from-pink-400', to: 'to-rose-600' }],
  [['science', 'space', 'cosmos', 'physics', 'quantum'], { from: 'from-indigo-500', to: 'to-cyan-600' }],
  [['history', 'war', 'ancient', 'empire', 'civil'], { from: 'from-amber-500', to: 'to-orange-700' }],
  [['cooking', 'recipe', 'food', 'kitchen', 'baking'], { from: 'from-green-500', to: 'to-emerald-700' }],
  [['children', 'kids', 'baby', 'toddler', 'young'], { from: 'from-sky-400', to: 'to-violet-500' }],
  [['fantasy', 'magic', 'dragon', 'wizard', 'quest'], { from: 'from-purple-500', to: 'to-indigo-700' }],
  [['horror', 'ghost', 'dark', 'haunted', 'zombie'], { from: 'from-slate-600', to: 'to-gray-900' }],
  [['nature', 'garden', 'animal', 'wildlife', 'plant'], { from: 'from-emerald-400', to: 'to-teal-700' }],
  [['music', 'song', 'band', 'guitar', 'piano'], { from: 'from-fuchsia-400', to: 'to-pink-600' }],
  [['technology', 'computer', 'digital', 'program', 'code'], { from: 'from-cyan-400', to: 'to-blue-600' }],
  [['art', 'painting', 'drawing', 'creative'], { from: 'from-rose-400', to: 'to-orange-500' }],
  [['health', 'wellness', 'fitness', 'exercise', 'yoga'], { from: 'from-lime-400', to: 'to-green-600' }],
  [['travel', 'adventure', 'journey', 'explore'], { from: 'from-teal-400', to: 'to-cyan-700' }],
  [['business', 'finance', 'money', 'market'], { from: 'from-slate-500', to: 'to-blue-800' }],
]

const FALLBACK_GRADIENTS: { from: string; to: string }[] = [
  { from: 'from-orange-400', to: 'to-amber-600' },
  { from: 'from-indigo-400', to: 'to-violet-600' },
  { from: 'from-teal-400', to: 'to-emerald-600' },
  { from: 'from-rose-400', to: 'to-pink-600' },
  { from: 'from-sky-400', to: 'to-blue-600' },
  { from: 'from-amber-400', to: 'to-orange-600' },
  { from: 'from-violet-400', to: 'to-purple-600' },
]

function getTheme(title: string, itemType?: string): ThemeMatch {
  const icon = ITEM_TYPE_ICONS[itemType || ''] || ITEM_TYPE_ICONS.other
  const lower = title.toLowerCase()

  for (const [keywords, gradient] of THEME_KEYWORDS) {
    if (keywords.some((k) => lower.includes(k))) {
      return { icon, ...gradient }
    }
  }

  // Deterministic fallback based on title hash
  const hash = [...title].reduce((h, c) => ((h << 5) - h + c.charCodeAt(0)) | 0, 0)
  const fallback = FALLBACK_GRADIENTS[Math.abs(hash) % FALLBACK_GRADIENTS.length]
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
  size = 'md',
  className = '',
}: CatalogItemThumbnailProps) {
  const theme = getTheme(title, itemType)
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
      <Icon aria-hidden="true" className={`${s.icon} text-white/90 relative z-10 drop-shadow-sm`} />
    </div>
  )
}
