import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Settings, X, BookOpen, Loader2 } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import type { CatalogItem } from '@/api/api'
import { useItemReviews, type SimilarItemsPreferences } from '../hooks/useItemReviews'

const FORMAT_ICONS: Record<string, { icon: React.ReactNode; label: string }> = {
  book: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'Book' },
  ebook: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'E-Book' },
  audiobook: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'Audiobook' },
  dvd: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'DVD' },
  bluray: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'Blu-ray' },
  cd: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'CD' },
  vinyl: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'Vinyl' },
  magazine: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'Magazine' },
  game: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'Video Game' },
  equipment: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'Equipment' },
  kit: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'Kit' },
  other: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'Other' },
}

interface ItemReviewsProps {
  item: CatalogItem
}

export function ItemReviews({ item }: ItemReviewsProps): React.ReactElement {
  const { preferences, showSettings, setShowSettings, similarItems, isLoading, handlePreferenceChange } = useItemReviews(item)

  const similarItemStrategies: Array<{ value: SimilarItemsPreferences['strategy']; label: string; desc: string }> = [
    { value: 'mixed', label: 'Mixed (Recommended)', desc: 'Try subjects, then author, then type' },
    { value: 'subject', label: 'By Subject', desc: 'Match by subject tags only' },
    { value: 'author', label: 'By Author', desc: 'Match by same author only' },
    { value: 'type', label: 'By Type', desc: 'Match by item type only' },
  ]

  const renderSettingsPanel = () => (
    <div className="mb-4 p-4 bg-lsc-cream dark:bg-lsc-dark rounded-xl border border-lsc-border dark:border-earth-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">Similar Items Settings</h3>
        <button
          onClick={() => setShowSettings(false)}
          className="p-1 rounded hover:bg-lsc-white dark:hover:bg-earth-800 transition-colors"
          aria-label="Close settings"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-4">
        {/* Number of items */}
        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            Number of items to show
          </label>
          <div className="flex gap-2">
            {[3, 6, 9].map((count) => (
              <button
                key={count}
                onClick={() => handlePreferenceChange({ count: count as 3 | 6 | 9 })}
                className={clsx(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  preferences.count === count
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10'
                )}
              >
                {count}
              </button>
            ))}
          </div>
        </div>

        {/* Matching strategy */}
        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            Matching strategy
          </label>
          <div className="grid grid-cols-2 gap-2">
            {similarItemStrategies.map((strategy) => (
              <button
                key={strategy.value}
                onClick={() => handlePreferenceChange({ strategy: strategy.value })}
                className={clsx(
                  'p-3 rounded-lg text-left text-sm transition-colors',
                  preferences.strategy === strategy.value
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/10'
                )}
              >
                <div className="font-medium">{strategy.label}</div>
                <div className={clsx(
                  'text-xs mt-1',
                  preferences.strategy === strategy.value
                    ? 'text-white/90'
                    : 'text-lsc-dark/60 dark:text-lsc-cream/60'
                )}>
                  {strategy.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Toggle similar items */}
        <div className="pt-4 border-t border-lsc-border dark:border-earth-700">
          <button
            onClick={() => handlePreferenceChange({ enabled: false })}
            className="w-full px-4 py-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors text-sm font-medium"
          >
            Hide Similar Items Section
          </button>
        </div>
      </div>
    </div>
  )

  if (!preferences.enabled) {
    return <></>
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" aria-label="Loading similar items" />
      </div>
    )
  }

  if (!similarItems?.length) {
    return (
      <div>
        <div className="flex items-center justify-between mb-4">
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            No similar items found at this time.
          </p>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
            aria-label="Similar items settings"
          >
            <Settings className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          </button>
        </div>
        {showSettings && renderSettingsPanel()}
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          Found {similarItems.length} similar item{similarItems.length !== 1 ? 's' : ''}
        </p>
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 rounded-lg hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
          aria-label="Similar items settings"
        >
          <Settings className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
        </button>
      </div>

      {showSettings && renderSettingsPanel()}

      <div className={clsx(
        'grid gap-4',
        preferences.count === 3 && 'grid-cols-1 sm:grid-cols-3',
        preferences.count === 6 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        preferences.count === 9 && 'grid-cols-1 sm:grid-cols-3'
      )}>
        {similarItems.map((similarItem: CatalogItem) => (
          <Link
            key={similarItem.id}
            to={`/catalog/${similarItem.id}`}
            className="block p-4 bg-lsc-cream dark:bg-lsc-dark rounded-xl hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-lsc-orange"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-lsc-white dark:bg-earth-800 rounded flex items-center justify-center flex-shrink-0">
                {FORMAT_ICONS[similarItem.item_type] ? (
                  <span className="text-lsc-orange scale-[0.4]">
                    {FORMAT_ICONS[similarItem.item_type]?.icon}
                  </span>
                ) : (
                  <BookOpen className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-sm text-lsc-dark dark:text-lsc-cream truncate">
                  {similarItem.title}
                </h3>
                {similarItem.author && (
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
                    {similarItem.author}
                  </p>
                )}
                <span className={clsx(
                  'inline-block mt-1 text-xs px-2 py-0.5 rounded',
                  similarItem.status === 'available'
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                    : 'bg-lsc-cream text-lsc-orange dark:bg-lsc-brown dark:text-lsc-orange-light'
                )}>
                  {similarItem.status === 'available' ? 'Available' : similarItem.status.replace('_', ' ')}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
