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
        'flex bg-lsc-cream/80 dark:bg-earth-800 rounded-lg p-[2px]',
        disabled && 'opacity-40 pointer-events-none'
      )}
      role="tablist"
      aria-label="View mode"
    >
      <button
        className={clsx(
          'flex items-center justify-center gap-1 px-3 py-[5px] min-h-[32px] rounded-md text-[12px] font-bold transition-all',
          viewMode === 'list'
            ? 'bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream shadow-sm'
            : 'text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream'
        )}
        role="tab"
        aria-selected={viewMode === 'list'}
        aria-label="List view"
        onClick={() => onViewChange('list')}
      >
        <List className="w-[14px] h-[14px]" aria-hidden="true" />
        List
      </button>
      <button
        className={clsx(
          'flex items-center justify-center gap-1 px-3 py-[5px] min-h-[32px] rounded-md text-[12px] font-bold transition-all',
          viewMode === 'grid'
            ? 'bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream shadow-sm'
            : 'text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream'
        )}
        role="tab"
        aria-selected={viewMode === 'grid'}
        aria-label="Grid view"
        onClick={() => onViewChange('grid')}
      >
        <LayoutGrid className="w-[14px] h-[14px]" aria-hidden="true" />
        Grid
      </button>
    </div>
  )
}
