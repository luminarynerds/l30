import { useState, useRef, useCallback, useEffect } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, AlertCircle, Keyboard } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import toast from 'react-hot-toast'

import { useItemDetail } from './hooks/useItemDetail'
import { useItemActions } from './hooks/useItemActions'
import { useItemReviews } from './hooks/useItemReviews'
import { ItemOverview } from './components/ItemOverview'
import { ItemAvailability } from './components/ItemAvailability'
import { ItemActions } from './components/ItemActions'
import { ItemReviews } from './components/ItemReviews'
import { RelatedItems } from './components/RelatedItems'
import { PlaceHoldModal } from './components/PlaceHoldModal'
import StreamingAvailability from '@/components/StreamingAvailability'
import { Loader2 } from 'lucide-react'

// Text-to-Speech utilities
function speakText(text: string, onEnd?: () => void): void {
  if (!('speechSynthesis' in window)) return

  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = 0.9
  utterance.pitch = 1
  if (onEnd) utterance.onend = onEnd
  window.speechSynthesis.speak(utterance)
}

function stopSpeaking(): void {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}

export default function CatalogItemPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>()
  const { user, token } = useAuth()
  const {
    simplifiedView,
    reduceMotion,
    showImages,
    announceToScreenReader,
  } = useUnifiedAccessibility()

  // Item loading
  const { item, isLoading, error, refetch } = useItemDetail(id ? Number(id) : undefined)

  // Item actions
  const itemActions = useItemActions(token, item?.id, item)

  // Item reviews/similar items
  const itemReviews = useItemReviews(item)

  // Text-to-speech state
  const [isSpeaking, setIsSpeaking] = useState(false)

  // Dropdown and accessibility refs
  const dropdownRef = useRef<HTMLDivElement>(null)
  const addToListButtonRef = useRef<HTMLButtonElement>(null)

  const closeListDropdown = useCallback((restoreFocus: boolean): void => {
    itemActions.setShowListDropdown(false)
    if (restoreFocus) {
      window.setTimeout(() => addToListButtonRef.current?.focus(), 0)
    }
  }, [itemActions])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent): void {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        closeListDropdown(false)
      }
    }
    if (itemActions.showListDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [itemActions.showListDropdown, closeListDropdown])

  useEffect(() => {
    if (!itemActions.showListDropdown) return
    const firstItem = dropdownRef.current?.querySelector<HTMLElement>('[data-list-item]')
    firstItem?.focus()
  }, [itemActions.showListDropdown])

  // Text-to-speech handler
  const handleSpeak = useCallback((): void => {
    if (!item) return

    if (isSpeaking) {
      stopSpeaking()
      setIsSpeaking(false)
      return
    }

    const statusConfig = getStatusConfig(item.status)
    const readingTime = getReadingTimeEstimate(item.page_count, item.item_type)
    const complexity = getComplexityRating(item.page_count, item.item_type)

    const textToSpeak = [
      item.title,
      item.author ? `by ${item.author}` : '',
      formatItemType(item.item_type),
      statusConfig.label,
      statusConfig.description,
      readingTime || '',
      complexity ? complexity.description : '',
      item.description || '',
    ].filter(Boolean).join('. ')

    setIsSpeaking(true)
    speakText(textToSpeak, () => setIsSpeaking(false))
  }, [item, isSpeaking])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }

      switch (e.key) {
        case 'Escape':
          stopSpeaking()
          setIsSpeaking(false)
          closeListDropdown(true)
          break
        case 'r':
          if (!e.ctrlKey && !e.metaKey && item) {
            e.preventDefault()
            handleSpeak()
          }
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [item, handleSpeak, closeListDropdown])

  // Announce page load to screen reader
  useEffect(() => {
    if (item) {
      announceToScreenReader(`Viewing ${item.title}${item.author ? ` by ${item.author}` : ''}`)
    }
  }, [item, announceToScreenReader])

  // Handle dropdown navigation
  const handleListMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      event.preventDefault()
      closeListDropdown(true)
      return
    }

    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return

    const items = Array.from(
      dropdownRef.current?.querySelectorAll<HTMLButtonElement>('[data-list-item]') ?? []
    )
    if (!items.length) return

    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement)
    let nextIndex = currentIndex

    switch (event.key) {
      case 'ArrowDown':
        nextIndex = currentIndex === -1 ? 0 : Math.min(currentIndex + 1, items.length - 1)
        break
      case 'ArrowUp':
        nextIndex = currentIndex === -1 ? items.length - 1 : Math.max(currentIndex - 1, 0)
        break
      case 'Home':
        nextIndex = 0
        break
      case 'End':
        nextIndex = items.length - 1
        break
      default:
        break
    }

    if (nextIndex !== currentIndex) {
      event.preventDefault()
      items[nextIndex]?.focus()
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]" role="status" aria-label="Loading item details">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (error || !item) {
    return (
      <div className="text-center py-12">
        <AlertCircle aria-hidden="true" className="w-16 h-16 mx-auto mb-4 text-red-500 dark:text-red-400" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Item Not Found
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          The catalog item you're looking for doesn't exist or has been removed.
        </p>
        <Link
          to="/catalog"
          className="inline-flex items-center gap-2 text-lsc-orange dark:text-lsc-orange-light hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="w-4 h-4" />
          Back to Catalog
        </Link>
      </div>
    )
  }

  const statusDescriptionId = 'status-description'
  const isStaffUser = user?.role === 'STAFF' || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'

  return (
    <div className="space-y-8">
      {/* Back link */}
      <div className="flex items-center justify-between">
        <Link
          to="/catalog"
          className="inline-flex items-center gap-2 text-lsc-orange dark:text-lsc-orange-light hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="w-4 h-4" />
          Back to Catalog
        </Link>

        {/* Keyboard hints */}
        <div className="hidden sm:flex items-center gap-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
          <Keyboard className="w-3 h-3" aria-hidden="true" />
          <span>Press <kbd className="px-1 py-0.5 bg-lsc-cream dark:bg-lsc-brown rounded">r</kbd> to read aloud</span>
        </div>
      </div>

      {/* Main content */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 md:p-8">
          <ItemOverview
            item={item}
            simplifiedView={simplifiedView}
            showImages={showImages}
            statusDescriptionId={statusDescriptionId}
          />
        </div>

        {/* Details section */}
        <div className="border-t border-lsc-border dark:border-earth-700 bg-lsc-cream dark:bg-lsc-dark/50 p-6 md:p-8">
          <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            Item Details
          </h2>
          <ItemDetailsTable item={item} />
        </div>
      </div>

      {/* Availability section */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
        <ItemAvailability
          item={item}
          isStaffUser={isStaffUser}
          onRequestFromShelf={() => toast.success('Shelf pull request sent to on-duty staff.')}
        />
      </div>

      {/* Action buttons */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
        <ItemActions
          item={item}
          isFavorited={itemActions.isFavorited}
          isLoadingFavorite={itemActions.isLoadingFavorite}
          onToggleFavorite={itemActions.handleToggleFavorite}
          isSpeaking={isSpeaking}
          onSpeak={handleSpeak}
          lists={itemActions.lists}
          listsWithItem={itemActions.listsWithItem}
          onAddToList={itemActions.handleAddToList}
          onCreateNewList={itemActions.handleCreateNewList}
          onCreateListSubmit={itemActions.handleCreateListSubmit}
          onCancelCreateList={itemActions.handleCancelCreateList}
          showListDropdown={itemActions.showListDropdown}
          setShowListDropdown={itemActions.setShowListDropdown}
          showCreateListForm={itemActions.showCreateListForm}
          setShowCreateListForm={itemActions.setShowCreateListForm}
          newListName={itemActions.newListName}
          setNewListName={itemActions.setNewListName}
          creatingList={itemActions.creatingList}
          onPlaceHold={() => itemActions.setShowHoldModal(true)}
          user={user}
          token={token}
          reduceMotion={reduceMotion}
          onListMenuKeyDown={handleListMenuKeyDown}
          dropdownRef={dropdownRef}
          addToListButtonRef={addToListButtonRef}
        />
      </div>

      {/* Streaming availability section */}
      <StreamingAvailability
        catalogItemId={item.id}
        catalogItemTitle={item.title}
      />

      {/* Related items */}
      <RelatedItems items={itemReviews.similarAvailableNow} />

      {/* Similar items section */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Similar Items
        </h2>
        <ItemReviews item={item} />
      </div>

      {/* Hold modal */}
      {itemActions.showHoldModal && (
        <PlaceHoldModal
          item={item}
          onClose={() => itemActions.setShowHoldModal(false)}
          onSuccess={() => refetch()}
        />
      )}
    </div>
  )
}

// Helper functions for item details table
function getStatusConfig(status: string): { label: string; className: string; description: string } {
  const configs: Record<string, { label: string; className: string; description: string }> = {
    available: { label: 'Available', className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200', description: 'Available' },
    checked_out: { label: 'Checked Out', className: 'bg-lsc-cream text-lsc-orange dark:bg-lsc-dark dark:text-lsc-orange-light', description: 'Checked Out' },
    on_hold: { label: 'On Hold', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200', description: 'On Hold' },
    in_transit: { label: 'In Transit', className: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200', description: 'In Transit' },
    lost: { label: 'Lost', className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200', description: 'Lost' },
    damaged: { label: 'Damaged', className: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-200', description: 'Damaged' },
    on_order: { label: 'On Order', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200', description: 'On Order' },
    in_processing: { label: 'In Processing', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200', description: 'In Processing' },
    missing: { label: 'Missing', className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200', description: 'Missing' },
    withdrawn: { label: 'Withdrawn', className: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-200', description: 'Withdrawn' },
    reference: { label: 'Reference', className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200', description: 'Reference' },
    restricted: { label: 'Restricted', className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200', description: 'Restricted' },
  }

  return configs[status] || { label: status, className: 'bg-lsc-cream text-lsc-dark dark:bg-lsc-brown dark:text-lsc-border', description: status }
}

function getReadingTimeEstimate(pageCount: number | null, itemType: string): string | null {
  if (!pageCount) return null
  const wordsPerPage = 250
  const wordsPerMinute = itemType === 'magazine' ? 250 : 200
  const totalMinutes = Math.ceil((pageCount * wordsPerPage) / wordsPerMinute)
  if (totalMinutes < 60) {
    return `About ${totalMinutes} minutes to read`
  } else {
    const hours = Math.floor(totalMinutes / 60)
    const mins = totalMinutes % 60
    return mins > 0 ? `About ${hours} hours ${mins} minutes to read` : `About ${hours} hours to read`
  }
}

function getComplexityRating(pageCount: number | null, itemType: string): { label: string; level: 'easy' | 'medium' | 'complex'; description: string } | null {
  if (!pageCount) return null
  if (itemType === 'magazine') {
    return { label: 'Quick Read', level: 'easy', description: 'Can be read in one sitting (30-60 minutes)' }
  }
  if (pageCount < 150) {
    return { label: `Short (${pageCount} pages)`, level: 'easy', description: `Under 150 pages. Most readers finish in 4-6 hours total.` }
  } else if (pageCount < 400) {
    return { label: `Medium (${pageCount} pages)`, level: 'medium', description: `150-400 pages. Typically takes 1-2 weeks of regular reading.` }
  } else {
    return { label: `Long (${pageCount} pages)`, level: 'complex', description: `Over 400 pages. Plan for 2-4 weeks of reading time.` }
  }
}

function formatItemType(itemType: string): string {
  const types: Record<string, string> = {
    book: 'Book',
    ebook: 'E-Book',
    audiobook: 'Audiobook',
    dvd: 'DVD',
    bluray: 'Blu-ray',
    cd: 'CD',
    vinyl: 'Vinyl',
    magazine: 'Magazine',
    game: 'Video Game',
    equipment: 'Equipment',
    kit: 'Kit',
    other: 'Other',
  }
  return types[itemType] || itemType
}

// Item details table component
function ItemDetailsTable({ item }: { item: any }): React.ReactElement {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {item.isbn && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">ISBN</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.isbn}</dd>
        </div>
      )}
      {item.publisher && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Publisher</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.publisher}</dd>
        </div>
      )}
      {item.publication_year && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Publication Year</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.publication_year}</dd>
        </div>
      )}
      {item.edition && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Edition</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.edition}</dd>
        </div>
      )}
      {item.series_name && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Series</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.series_name}</dd>
        </div>
      )}
      {item.page_count && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Pages</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.page_count}</dd>
        </div>
      )}
      {item.location && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Location</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.location}</dd>
        </div>
      )}
      {item.barcode && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Barcode</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream font-mono text-sm">{item.barcode}</dd>
        </div>
      )}
      <div>
        <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Format</dt>
        <dd className="text-lsc-dark dark:text-lsc-cream">{formatItemType(item.item_type)}</dd>
      </div>
      <div>
        <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Status</dt>
        <dd className="text-lsc-dark dark:text-lsc-cream">{getStatusConfig(item.status).label}</dd>
      </div>
      {item.director && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Director</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.director}</dd>
        </div>
      )}
      {item.actors && (
        <div className="sm:col-span-2">
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Cast</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.actors}</dd>
        </div>
      )}
      {item.runtime_minutes && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Runtime</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{Math.floor(item.runtime_minutes / 60)}h {item.runtime_minutes % 60}m</dd>
        </div>
      )}
      {item.studio && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Studio</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.studio}</dd>
        </div>
      )}
      {item.content_rating && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Rating</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.content_rating}</dd>
        </div>
      )}
      {item.disc_count && item.disc_count > 1 && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Discs</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.disc_count}</dd>
        </div>
      )}
      {item.media_format && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Media Format</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream capitalize">{item.media_format.replace('_', ' ')}</dd>
        </div>
      )}
      {item.artist && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Artist</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.artist}</dd>
        </div>
      )}
      {item.track_count && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Tracks</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.track_count}</dd>
        </div>
      )}
      {item.music_genre && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Genre</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.music_genre}</dd>
        </div>
      )}
      {item.platform && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Platform</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.platform}</dd>
        </div>
      )}
      {item.player_count && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Players</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.player_count}</dd>
        </div>
      )}
      {item.game_genre && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Game Genre</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.game_genre}</dd>
        </div>
      )}
      {item.brand && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Brand</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.brand}</dd>
        </div>
      )}
      {item.model_number && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Model</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.model_number}</dd>
        </div>
      )}
      {item.dimensions && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Dimensions</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.dimensions}</dd>
        </div>
      )}
      {item.material && (
        <div>
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Material</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream">{item.material}</dd>
        </div>
      )}
      {item.kit_contents && (
        <div className="sm:col-span-2 lg:col-span-3">
          <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">Kit Contents</dt>
          <dd className="text-lsc-dark dark:text-lsc-cream whitespace-pre-line">{item.kit_contents}</dd>
        </div>
      )}
    </dl>
  )
}
