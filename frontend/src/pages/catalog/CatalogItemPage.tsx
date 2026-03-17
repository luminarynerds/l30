import { useState, useRef, useCallback, useEffect } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, AlertCircle, Keyboard, BookMarked, Loader2, Volume2, VolumeX, CircleCheck } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'

import { useItemDetail } from './hooks/useItemDetail'
import { useItemActions } from './hooks/useItemActions'
import { useItemReviews } from './hooks/useItemReviews'
import { useRelatedFormats } from './hooks/useRelatedFormats'
import { useHoldPosition } from './hooks/useHoldPosition'
import { getStatusConfig, formatItemType, getReadingTimeEstimate, getComplexityRating } from './utils/catalogItemUtils'
import { ItemHeader } from './components/ItemHeader'
import { FormatTabs } from './components/FormatTabs'
import { ItemActions } from './components/ItemActions'
import { ItemReviews } from './components/ItemReviews'
import { RelatedItems } from './components/RelatedItems'
import { PlaceHoldModal } from './components/PlaceHoldModal'
import { WayfindingModal } from './components/WayfindingModal'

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

  // Related formats
  const { formats } = useRelatedFormats(item)

  // Hold position
  const holdPosition = useHoldPosition(item?.id, token)

  // Text-to-speech state
  const [isSpeaking, setIsSpeaking] = useState(false)

  // Wayfinding modal
  const [showWayfinding, setShowWayfinding] = useState(false)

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
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
      </div>
    )
  }

  if (error || !item) {
    return (
      <div className="text-center py-12">
        <AlertCircle aria-hidden="true" className="w-16 h-16 mx-auto mb-4 text-red-500 dark:text-red-400" />
        <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
          Item Not Found
        </h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          The catalog item you're looking for doesn't exist or has been removed.
        </p>
        <Link
          to="/catalog"
          className="inline-flex items-center gap-2 text-brand-accent dark:text-brand-accent-light hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="w-4 h-4" />
          Back to Catalog
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Back link */}
      <div className="flex items-center justify-between">
        <Link
          to="/catalog"
          className="inline-flex items-center gap-2 text-brand-accent dark:text-brand-accent-light hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="w-4 h-4" />
          Back to Catalog
        </Link>

        {/* Keyboard hints */}
        <div className="hidden sm:flex items-center gap-2 text-xs text-brand-dark/70 dark:text-brand-cream/70">
          <Keyboard className="w-3 h-3" aria-hidden="true" />
          <span>Press <kbd className="px-1 py-0.5 bg-brand-cream dark:bg-brand-surface rounded">r</kbd> to read aloud</span>
        </div>
      </div>

      {/* Main content card */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-2xl shadow-sm overflow-hidden border border-brand-border/60 dark:border-earth-700/80">
        {/* Header section */}
        <div className="p-6 md:p-8">
          <ItemHeader
            item={item}
            simplifiedView={simplifiedView}
            showImages={showImages}
          />

          {/* Also available as */}
          {formats.filter(f => !f.isCurrent).length > 0 && (
            <div className="flex items-center gap-2 mt-3">
              <span className="text-xs font-medium text-earth-500 dark:text-earth-400">Also available as:</span>
              {formats.filter(f => !f.isCurrent).map(alt => (
                <Link
                  key={alt.id}
                  to={`/catalog/${alt.id}`}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium bg-brand-cream dark:bg-earth-800 text-brand-dark dark:text-brand-cream border border-brand-border dark:border-earth-700 hover:border-brand-accent transition-colors"
                >
                  {alt.label}
                  {alt.status === 'available' && <CircleCheck className="w-3 h-3 text-green-600 dark:text-green-400" aria-hidden="true" />}
                </Link>
              ))}
            </div>
          )}

          {/* Promoted read aloud button */}
          <div className="mt-4">
            <button
              onClick={handleSpeak}
              className={clsx(
                'inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors',
                'border border-brand-border dark:border-earth-700 hover:border-brand-accent',
                isSpeaking
                  ? 'bg-brand-accent/10 text-brand-accent border-brand-accent'
                  : 'text-brand-dark dark:text-brand-cream'
              )}
              aria-label={isSpeaking ? 'Stop reading aloud' : 'Read this page aloud'}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4" aria-hidden="true" />}
              {isSpeaking ? 'Stop' : 'Read aloud'}
            </button>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-brand-border dark:border-earth-700" />

        {/* Format tabs + availability */}
        <div className="p-6 md:p-8">
          <FormatTabs
            currentItem={item}
            formats={formats}
            holdPosition={holdPosition}
            onPlaceHold={() => itemActions.setShowHoldModal(true)}
            onOpenWayfinding={() => setShowWayfinding(true)}
            reduceMotion={reduceMotion}
            isLoggedIn={!!user && !!token}
          />
        </div>

        {/* Divider */}
        <div className="border-t border-brand-border dark:border-earth-700" />

        {/* Secondary actions (favorite, share, read aloud, lists) */}
        <div className="p-6 md:p-8">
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
            user={user}
            token={token}
            reduceMotion={reduceMotion}
            onListMenuKeyDown={handleListMenuKeyDown}
            dropdownRef={dropdownRef}
            addToListButtonRef={addToListButtonRef}
          />
        </div>
      </div>

      {/* Similar available now */}
      <RelatedItems items={similarAvailableNow} />

      {/* Similar items section */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
        <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
          <BookMarked aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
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

      {/* Wayfinding modal */}
      <WayfindingModal
        isOpen={showWayfinding}
        onClose={() => setShowWayfinding(false)}
        item={item}
        reduceMotion={reduceMotion}
      />
    </div>
  )
}
