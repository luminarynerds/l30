import { Link } from 'react-router-dom'
import { Settings, X, BookOpen, Loader2 } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useTranslation } from '@/i18n/I18nContext'
import type { CatalogItem } from '@/api/api'
import { useItemReviews, type SimilarItemsPreferences } from '../hooks/useItemReviews'
import { Button } from '@/components/ui/Button'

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
  const { t } = useTranslation()
  const { preferences, showSettings, setShowSettings, similarItems, isLoading, handlePreferenceChange } = useItemReviews(item)

  const similarItemStrategies: Array<{ value: SimilarItemsPreferences['strategy']; label: string; desc: string }> = [
    { value: 'mixed', label: t('catalog.similarItems.strategyMixed'), desc: t('catalog.similarItems.strategyMixedDesc') },
    { value: 'subject', label: t('catalog.similarItems.strategySubject'), desc: t('catalog.similarItems.strategySubjectDesc') },
    { value: 'author', label: t('catalog.similarItems.strategyAuthor'), desc: t('catalog.similarItems.strategyAuthorDesc') },
    { value: 'type', label: t('catalog.similarItems.strategyType'), desc: t('catalog.similarItems.strategyTypeDesc') },
  ]

  const renderSettingsPanel = () => (
    <div className="mb-4 p-4 bg-lsc-cream dark:bg-lsc-dark rounded-xl border border-lsc-border dark:border-earth-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('catalog.similarItems.similarItemsSettings')}</h3>
        <Button variant="tertiary" size="sm"
          onClick={() => setShowSettings(false)}
          aria-label={t('catalog.closeFilters')}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="space-y-4">
        {/* Number of items */}
        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            {t('catalog.similarItems.numberOfItems')}
          </label>
          <div className="flex gap-2">
            {[3, 6, 9].map((count) => (
              <Button variant="primary"
                key={count}
                onClick={() => handlePreferenceChange({ count: count as 3 | 6 | 9 })}
              >
                {count}
              </Button>
            ))}
          </div>
        </div>

        {/* Matching strategy */}
        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            {t('catalog.similarItems.matchingStrategy')}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {similarItemStrategies.map((strategy) => (
              <Button variant="primary"
                key={strategy.value}
                onClick={() => handlePreferenceChange({ strategy: strategy.value })}
              >
                <div className="font-medium">{strategy.label}</div>
                <div className={clsx(
                  'text-sm mt-1',
                  preferences.strategy === strategy.value
                    ? 'text-white/90'
                    : 'text-lsc-dark/80 dark:text-lsc-cream/80'
                )}>
                  {strategy.desc}
                </div>
              </Button>
            ))}
          </div>
        </div>

        {/* Toggle similar items */}
        <div className="pt-4 border-t border-lsc-border dark:border-earth-700">
          <Button variant="danger"
            onClick={() => handlePreferenceChange({ enabled: false })}
          >
            {t('catalog.similarItems.hideSimilarItems')}
          </Button>
        </div>
      </div>
    </div>
  )

  if (!preferences.enabled) {
    return (
      <div className="text-center py-4">
        <button
          onClick={() => handlePreferenceChange({ enabled: true })}
          className="text-sm text-earth-600 dark:text-earth-400 hover:text-lsc-orange dark:hover:text-lsc-orange transition-colors underline underline-offset-2"
        >
          {t('catalog.similarItems.showSimilarItems')}
        </button>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" aria-label={t('catalogItem.loadingSimilarItems')} />
      </div>
    )
  }

  if (!similarItems?.length) {
    return (
      <div>
        <div className="flex items-center justify-between mb-4">
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            {t('catalog.similarItems.noSimilarItems')}
          </p>
          <Button variant="secondary" size="sm"
            onClick={() => setShowSettings(!showSettings)}
            aria-label={t('catalog.similarItems.similarItemsSettings')}
            title="Customize how similar items are matched and displayed"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span className="text-xs">Customize</span>
          </Button>
        </div>
        {showSettings && renderSettingsPanel()}
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
          {t('catalog.similarItems.foundSimilar', { count: similarItems.length })}
        </p>
        <Button variant="secondary" size="sm"
          onClick={() => setShowSettings(!showSettings)}
          aria-label={t('catalog.similarItems.similarItemsSettings')}
          title="Customize how similar items are matched and displayed"
        >
          <Settings className="w-4 h-4" aria-hidden="true" />
          <span className="text-xs">Customize</span>
        </Button>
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
                <h3 className="font-medium text-base text-lsc-dark dark:text-lsc-cream truncate">
                  {similarItem.title}
                </h3>
                {similarItem.author && (
                  <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80 truncate">
                    {similarItem.author}
                  </p>
                )}
                <span className={clsx(
                  'inline-block mt-1 text-sm px-2 py-0.5 rounded',
                  similarItem.status === 'available'
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                    : 'bg-lsc-cream text-lsc-orange dark:bg-lsc-brown dark:text-lsc-orange-light'
                )}>
                  {similarItem.status === 'available' ? t('catalog.available') : similarItem.status.replace('_', ' ')}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
