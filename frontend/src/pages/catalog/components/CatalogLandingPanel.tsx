import { Link } from 'react-router-dom'
import { Bookmark, BookOpen, ListChecks } from 'lucide-react'
import { type CatalogDisplayItem } from '@/pages/catalog/hooks/useCatalogSearch'
import { useTranslation } from '@/i18n/I18nContext'
import { ExploreIcon, EXPLORE_CARDS } from '@/pages/catalog/utils/catalogLandingConfig'
import CatalogFormatChips from './CatalogFormatChips'
import MoodBrowseRow from './MoodBrowseRow'
import NewArrivalsRow from './NewArrivalsRow'
import StaffPicksSection from './StaffPicksSection'
import CatalogListCard from '@/pages/catalog/components/CatalogListCard'
import CatalogGridCard from '@/pages/catalog/components/CatalogGridCard'

interface CatalogLandingPanelProps {
  filteredItems: CatalogDisplayItem[]
  activeFormat: string | null
  onBrowseFormat: (format: string) => void
  effectiveQuietMode: boolean
  effectiveSimplifiedView: boolean
  effectiveShowImages: boolean
  speakingItemId: number | null
  onSpeak: (text: string, itemId: number) => void
  onStopSpeak: () => void
  viewMode: 'list' | 'grid'
  readingLists: Array<{ id: number; name: string; description?: string; item_count?: number; creator?: { name: string } }> | undefined
  curatedShelves?: Array<{ id: number; title: string; items: Array<{ id: number; title: string; author: string | null; cover_url: string | null }> }> | undefined
  hasData: boolean
}

export default function CatalogLandingPanel({
  filteredItems,
  activeFormat,
  onBrowseFormat,
  effectiveQuietMode,
  effectiveSimplifiedView,
  effectiveShowImages,
  speakingItemId,
  onSpeak,
  onStopSpeak,
  viewMode,
  readingLists,
  curatedShelves,
  hasData,
}: CatalogLandingPanelProps) {
  const { t } = useTranslation()

  const renderListItems = () => {
    if (effectiveQuietMode) {
      return (
        <div className="divide-y divide-lsc-border dark:divide-earth-700 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
          {filteredItems.map((item: CatalogDisplayItem) => (
            <CatalogListCard
              key={`${item.source}-${item.id}`}
              item={item}
              {...(item.source ? { source: item.source } : {})}
              simplifiedView={effectiveSimplifiedView}
              quietMode={effectiveQuietMode}
              showImages={effectiveShowImages}
              isSpeaking={speakingItemId === item.id}
              onSpeak={(text) => onSpeak(text, item.id)}
              onStopSpeak={onStopSpeak}
            />
          ))}
        </div>
      )
    }

    return (
      <div className="flex flex-col gap-3" role="list">
        {filteredItems.map((item: CatalogDisplayItem) => (
          <div key={`${item.source}-${item.id}`} role="listitem">
            <CatalogListCard
              item={item}
              {...(item.source ? { source: item.source } : {})}
              simplifiedView={effectiveSimplifiedView}
              quietMode={effectiveQuietMode}
              showImages={effectiveShowImages}
              isSpeaking={speakingItemId === item.id}
              onSpeak={(text) => onSpeak(text, item.id)}
              onStopSpeak={onStopSpeak}
            />
          </div>
        ))}
      </div>
    )
  }

  const renderGridItems = () => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[18px]" role="list">
      {filteredItems.map((item: CatalogDisplayItem) => (
        <div key={`${item.source}-${item.id}`} role="listitem">
          <CatalogGridCard item={item} {...(item.source ? { source: item.source } : {})} />
        </div>
      ))}
    </div>
  )

  return (
    <div>
      <CatalogFormatChips
        activeFormat={activeFormat}
        onSelect={(format) => onBrowseFormat(format)}
      />
      <MoodBrowseRow quietMode={effectiveQuietMode} />
      {!effectiveQuietMode && (
        <NewArrivalsRow showImages={effectiveShowImages} />
      )}
      {!effectiveQuietMode && (
        <StaffPicksSection showImages={effectiveShowImages} />
      )}

      {!effectiveQuietMode && (
        <div className="mt-8 mb-8">
          <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">{t('catalog.landing.moreToExplore')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {EXPLORE_CARDS.map(card => (
              <Link
                key={card.link}
                to={card.link}
                className="flex items-start gap-3 p-4 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 hover:border-lsc-orange/50 hover:shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              >
                <ExploreIcon name={card.icon} />
                <div>
                  <h3 className="text-sm font-bold text-lsc-dark dark:text-lsc-cream">{t(card.titleKey)}</h3>
                  <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5">{t(card.descKey)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
      {/* Curated shelves */}
      {curatedShelves && curatedShelves.length > 0 && !effectiveQuietMode && (
        <div className="mt-8 mb-8">
          <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2 mb-4">
            <BookOpen className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            Curated Shelves
          </h2>
          <div className="space-y-6">
            {curatedShelves.map((shelf) => (
              <div key={shelf.id}>
                <h3 className="text-sm font-bold text-lsc-dark dark:text-lsc-cream mb-2">{shelf.title}</h3>
                {shelf.items.length > 0 ? (
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {shelf.items.map((item) => (
                      <Link
                        key={item.id}
                        to={`/catalog/${item.id}`}
                        className="flex-shrink-0 w-28 group focus:outline-none focus:ring-2 focus:ring-lsc-orange rounded-lg"
                      >
                        {item.cover_url ? (
                          <img src={item.cover_url} alt="" className="w-28 h-40 object-cover rounded-lg border border-lsc-border dark:border-earth-700 group-hover:border-lsc-orange/50 transition-colors" />
                        ) : (
                          <div className="w-28 h-40 rounded-lg border border-lsc-border dark:border-earth-700 bg-earth-100 dark:bg-earth-800 flex items-center justify-center group-hover:border-lsc-orange/50 transition-colors">
                            <BookOpen className="w-6 h-6 text-earth-400" />
                          </div>
                        )}
                        <p className="text-xs font-medium text-lsc-dark dark:text-lsc-cream mt-1 line-clamp-2">{item.title}</p>
                        {item.author && <p className="text-xs text-earth-500 dark:text-earth-400 line-clamp-1">{item.author}</p>}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-earth-500 dark:text-earth-400">No items yet</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Curated reading lists */}
      {readingLists && readingLists.length > 0 && !effectiveQuietMode && (
        <div className="mt-8 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <ListChecks className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
              {t('catalog.landing.curatedLists') || 'Curated Lists'}
            </h2>
            <Link
              to="/public-reading-lists"
              className="text-xs font-medium text-lsc-orange hover:underline"
            >
              {t('catalog.landing.viewAllLists') || 'View all lists'}
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {readingLists.map((list) => (
              <Link
                key={list.id}
                to={`/public-reading-lists/${list.id}`}
                className="flex items-start gap-3 p-4 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 hover:border-lsc-orange/50 hover:shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              >
                <Bookmark className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-lsc-dark dark:text-lsc-cream truncate" title={list.name}>{list.name}</h3>
                  {list.description && (
                    <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5 line-clamp-2" title={list.description}>{list.description}</p>
                  )}
                  <p className="text-xs text-earth-600 dark:text-earth-400 mt-1">
                    {list.item_count || 0} {t('catalog.landing.items') || 'items'}
                    {list.creator?.name && ` \u00b7 ${list.creator.name}`}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {hasData && filteredItems.length > 0 && (
        <div className="mt-8 pt-6 border-t border-lsc-border dark:border-earth-700">
          <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            {t('catalog.landing.everythingAvailable')}
          </h2>
          {viewMode === 'list' ? renderListItems() : renderGridItems()}
        </div>
      )}
    </div>
  )
}
