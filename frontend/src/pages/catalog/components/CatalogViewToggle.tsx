import { List, LayoutGrid } from 'lucide-react'
import { clsx } from '@/utils/helpers'

interface CatalogViewToggleProps {
  viewMode: 'list' | 'grid'
  onViewChange: (mode: 'list' | 'grid') => void
  disabled?: boolean
}

export default function CatalogViewToggle({ viewMode, onViewChange, disabled }: CatalogViewToggleProps) {
  return (
    <div
      className={clsx(
        'flex bg-brand-cream/80 dark:bg-earth-800 rounded-lg p-[2px] border border-brand-border dark:border-earth-600',
        disabled && 'opacity-40 pointer-events-none'
      )}
      role="tablist"
      aria-label="View mode"
    >
      <button
        className={clsx(
          'flex items-center justify-center gap-1 px-3 py-[5px] min-h-[36px] rounded-md text-[12px] font-bold transition-all focus-visible:ring-2 focus-visible:ring-brand-accent',
          viewMode === 'list'
            ? 'bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream shadow-sm'
            : 'text-brand-dark/70 dark:text-brand-cream/60 hover:text-brand-dark dark:hover:text-brand-cream'
        )}
        role="tab"
        aria-selected={viewMode === 'list'}
        aria-label="List view"
        onClick={() => onViewChange('list')}
      >
        <List className="w-4 h-4" aria-hidden="true" />
        List
      </button>
      <button
        className={clsx(
          'flex items-center justify-center gap-1 px-3 py-[5px] min-h-[36px] rounded-md text-[12px] font-bold transition-all focus-visible:ring-2 focus-visible:ring-brand-accent',
          viewMode === 'grid'
            ? 'bg-brand-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream shadow-sm'
            : 'text-brand-dark/70 dark:text-brand-cream/60 hover:text-brand-dark dark:hover:text-brand-cream'
        )}
        role="tab"
        aria-selected={viewMode === 'grid'}
        aria-label="Grid view"
        onClick={() => onViewChange('grid')}
      >
        <LayoutGrid className="w-4 h-4" aria-hidden="true" />
        Grid
      </button>
    </div>
  )
}
