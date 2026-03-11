import { BookOpen, Headphones, Film, Gamepad2 } from 'lucide-react'
import { clsx } from '@/utils/helpers'

const FORMATS = [
  { type: 'book', label: 'Books', subtitle: '20 titles', icon: BookOpen },
  { type: 'audiobook', label: 'Audiobooks', subtitle: 'listen', icon: Headphones },
  { type: 'dvd', label: 'Movies', subtitle: 'watch', icon: Film },
  { type: 'game', label: 'Games', subtitle: 'play', icon: Gamepad2 },
] as const

interface CatalogFormatChipsProps {
  activeFormat: string | null
  onSelect: (format: string) => void
}

export default function CatalogFormatChips({ activeFormat, onSelect }: CatalogFormatChipsProps) {
  return (
    <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Browse by format">
      {FORMATS.map(({ type, label, subtitle, icon: Icon }) => {
        const isActive = activeFormat === type
        return (
          <button
            key={type}
            onClick={() => onSelect(isActive ? '' : type)}
            className={clsx(
              'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors',
              'border-2 focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 dark:focus:ring-offset-lsc-dark',
              isActive
                ? 'bg-lsc-orange text-white border-lsc-orange'
                : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border-lsc-border dark:border-earth-700 hover:border-lsc-orange/50'
            )}
            aria-pressed={isActive}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            <span>{label}</span>
            <span className={clsx(
              'text-xs font-normal',
              isActive ? 'text-white/70' : 'text-lsc-dark/50 dark:text-lsc-cream/50'
            )}>
              {subtitle}
            </span>
          </button>
        )
      })}
    </div>
  )
}
