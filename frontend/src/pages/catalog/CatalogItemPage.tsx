import { useState, useRef, useCallback, useEffect } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, AlertCircle, Keyboard, BookMarked, Loader2 } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import toast from 'react-hot-toast'

import { useItemDetail } from './hooks/useItemDetail'
import { useItemActions } from './hooks/useItemActions'
import { useItemReviews } from './hooks/useItemReviews'
import { ItemOverview, getStatusConfig, formatItemType, getReadingTimeEstimate, getComplexityRating } from './components/ItemOverview'
import { ItemAvailability } from './components/ItemAvailability'
import { ItemDetailsTable } from './components/ItemDetailsTable'
import { ItemActions } from './components/ItemActions'
import { ItemReviews } from './components/ItemReviews'
import { RelatedItems } from './components/RelatedItems'
import { PlaceHoldModal } from './components/PlaceHoldModal'
import VariantCoverGallery, { type VariantCover } from './components/VariantCoverGallery'
import StreamingAvailability from '@/components/StreamingAvailability'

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

  // Item actions (favorites, lists, holds)
  const itemActions = useItemActions(token, item)

  // Similar items
  const { similarAvailableNow } = useItemReviews(item)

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

  // Handle dropdown keyboard navigation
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
    <div className="space-y-6">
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
      <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-sm overflow-hidden border border-lsc-border/60 dark:border-earth-700/80">
        <div className="p-6 md:p-8">
          <ItemOverview
            item={item}
            simplifiedView={simplifiedView}
            showImages={showImages}
            statusDescriptionId={statusDescriptionId}
          />

          {/* Action buttons */}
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

        {/* Details + shelf section */}
        <div className="border-t border-lsc-border dark:border-earth-700 grid grid-cols-1 lg:grid-cols-[280px_1fr]">
          <aside className="bg-lsc-cream/40 dark:bg-lsc-dark/60 p-6 border-b lg:border-b-0 lg:border-r border-lsc-border dark:border-earth-700">
            <h2 className="text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">Item Details</h2>
            <ItemDetailsTable item={item} compact />
            <div className="mt-8 flex items-center justify-between text-lsc-dark dark:text-lsc-cream">
              <span className="text-3xl font-medium">{getStatusConfig(item.status).label}</span>
              <span className={clsx('h-7 w-12 rounded-full relative', item.status === 'available' ? 'bg-green-700/90' : 'bg-orange-500/80')}>
                <span className="absolute right-1 top-1 h-5 w-5 rounded-full bg-white dark:bg-earth-800" />
              </span>
            </div>
          </aside>

          <div className="p-6 md:p-8">
            <ItemAvailability
              item={item}
              isStaffUser={isStaffUser}
              onRequestFromShelf={() => toast.success('Shelf pull request sent to on-duty staff.')}
              compact
            />
          </div>
        </div>
      </div>

      {/* Streaming availability section */}
      <StreamingAvailability
        catalogItemId={item.id}
        catalogItemTitle={item.title}
      />

      {/* Variant Cover Gallery - for graphic novels/comics */}
      {(item.item_type === 'book' || item.subjects?.toLowerCase().includes('comic')) && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
          <VariantCoverGallery
            variants={[
              {
                id: '1',
                type: 'standard',
                artist: 'Jim Lee',
                imageUrl: undefined,
              },
              {
                id: '2',
                type: 'variant',
                artist: 'Greg Capullo',
                printRun: 'Limited to 5,000 copies',
              },
              {
                id: '3',
                type: 'virgin_art',
                artist: 'Arturo Lozzi',
                retailerExclusive: 'Comic Book Store',
              },
              {
                id: '4',
                type: 'photo',
                retailerExclusive: 'Amazon Exclusive',
              },
            ]}
            seriesTitle={item.title}
          />
        </div>
      )}

      {/* Similar available now */}
      <RelatedItems items={similarAvailableNow} />

      {/* Similar items section */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <BookMarked aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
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
