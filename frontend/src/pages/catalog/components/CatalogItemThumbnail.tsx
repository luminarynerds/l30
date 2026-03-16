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
  [['mystery', 'detective', 'crime', 'thriller', 'suspense'], { from: 'from-blue-300', to: 'to-purple-400' }],
  [['romance', 'love', 'heart', 'wedding', 'kiss'], { from: 'from-pink-300', to: 'to-rose-400' }],
  [['science', 'space', 'cosmos', 'physics', 'quantum'], { from: 'from-indigo-300', to: 'to-cyan-400' }],
  [['history', 'war', 'ancient', 'empire', 'civil'], { from: 'from-amber-300', to: 'to-orange-400' }],
  [['cooking', 'recipe', 'food', 'kitchen', 'baking'], { from: 'from-green-300', to: 'to-emerald-400' }],
  [['children', 'kids', 'baby', 'toddler', 'young'], { from: 'from-sky-300', to: 'to-violet-400' }],
  [['fantasy', 'magic', 'dragon', 'wizard', 'quest'], { from: 'from-purple-300', to: 'to-indigo-400' }],
  [['horror', 'ghost', 'dark', 'haunted', 'zombie'], { from: 'from-slate-300', to: 'to-gray-400' }],
  [['nature', 'garden', 'animal', 'wildlife', 'plant'], { from: 'from-emerald-300', to: 'to-teal-400' }],
  [['music', 'song', 'band', 'guitar', 'piano'], { from: 'from-fuchsia-300', to: 'to-pink-400' }],
  [['technology', 'computer', 'digital', 'program', 'code'], { from: 'from-cyan-300', to: 'to-blue-400' }],
  [['art', 'painting', 'drawing', 'creative'], { from: 'from-rose-300', to: 'to-orange-400' }],
  [['health', 'wellness', 'fitness', 'exercise', 'yoga'], { from: 'from-lime-300', to: 'to-green-400' }],
  [['travel', 'adventure', 'journey', 'explore'], { from: 'from-teal-300', to: 'to-cyan-400' }],
  [['business', 'finance', 'money', 'market'], { from: 'from-slate-300', to: 'to-blue-400' }],
]

const FALLBACK_GRADIENTS: { from: string; to: string }[] = [
  { from: 'from-orange-300', to: 'to-amber-400' },
  { from: 'from-indigo-300', to: 'to-violet-400' },
  { from: 'from-teal-300', to: 'to-emerald-400' },
  { from: 'from-rose-300', to: 'to-pink-400' },
  { from: 'from-sky-300', to: 'to-blue-400' },
  { from: 'from-amber-300', to: 'to-orange-400' },
  { from: 'from-violet-300', to: 'to-purple-400' },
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
      <Icon aria-hidden="true" className={`${s.icon} text-white relative z-10 drop-shadow-md`} />
    </div>
  )
}
