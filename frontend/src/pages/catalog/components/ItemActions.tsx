import { useRef, useCallback, useEffect } from 'react'
import {
  Heart,
  Loader2,
  Check,
  List,
  Plus,
  Volume2,
  VolumeX,
  Clock,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import ShareButton from '@/components/ShareButton'
import type { CatalogItem, ReadingList } from '@/api/api'

interface ItemActionsProps {
  item: CatalogItem
  isFavorited: boolean
  isLoadingFavorite: boolean
  onToggleFavorite: () => Promise<void>
  isSpeaking: boolean
  onSpeak: () => void
  lists: ReadingList[]
  listsWithItem: Set<number>
  onAddToList: (listId: number) => Promise<void>
  onCreateNewList: () => void
  onCreateListSubmit: () => Promise<void>
  onCancelCreateList: () => void
  showListDropdown: boolean
  setShowListDropdown: (show: boolean) => void
  showCreateListForm: boolean
  setShowCreateListForm: (show: boolean) => void
  newListName: string
  setNewListName: (name: string) => void
  creatingList: boolean
  onPlaceHold: () => void
  user: any
  token: string | null
  reduceMotion: boolean
  onListMenuKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void
  dropdownRef: React.RefObject<HTMLDivElement>
  addToListButtonRef: React.RefObject<HTMLButtonElement>
}

export function ItemActions({
  item,
  isFavorited,
  isLoadingFavorite,
  onToggleFavorite,
  isSpeaking,
  onSpeak,
  lists,
  listsWithItem,
  onAddToList,
  onCreateNewList,
  onCreateListSubmit,
  onCancelCreateList,
  showListDropdown,
  setShowListDropdown,
  showCreateListForm,
  setShowCreateListForm,
  newListName,
  setNewListName,
  creatingList,
  onPlaceHold,
  user,
  token,
  reduceMotion,
  onListMenuKeyDown,
  dropdownRef,
  addToListButtonRef,
}: ItemActionsProps): React.ReactElement {
  return (
    <div className="flex flex-wrap gap-3 mb-6">
      <button
        onClick={onPlaceHold}
        className={clsx(
          'inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium disabled:opacity-50',
          reduceMotion ? 'transition-none' : 'transition-colors'
        )}
      >
        <Clock aria-hidden="true" className="w-5 h-5" />
        Place Hold
      </button>

      {/* Share Button */}
      <ShareButton
        resourceType="book"
        resourceId={item.id}
        title={item.title}
        description={item.description || undefined}
        author={item.author || undefined}
        imageUrl={item.cover_url || undefined}
        variant="default"
        showCount={true}
        platforms={['copy_link', 'facebook', 'twitter', 'email']}
      />

      {/* Text-to-Speech Button */}
      <button
        onClick={onSpeak}
        className={clsx(
          'inline-flex items-center gap-2 px-4 py-3 rounded-xl border font-medium',
          isSpeaking
            ? 'border-lsc-orange bg-lsc-orange/10 text-lsc-orange'
            : 'border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown',
          reduceMotion ? 'transition-none' : 'transition-colors'
        )}
        aria-label={isSpeaking ? 'Stop reading aloud' : 'Read page content aloud'}
      >
        {isSpeaking ? (
          <>
            <VolumeX className="w-5 h-5" aria-hidden="true" />
            Stop
          </>
        ) : (
          <>
            <Volume2 className="w-5 h-5" aria-hidden="true" />
            Read Aloud
          </>
        )}
      </button>

      {/* Favorite Button */}
      {user && token && (
        <button
          onClick={onToggleFavorite}
          disabled={isLoadingFavorite}
          className={clsx(
            'inline-flex items-center gap-2 px-6 py-3 rounded-xl border font-medium',
            isFavorited
              ? 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-900/20 text-rose-500'
              : 'border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown',
            reduceMotion ? 'transition-none' : 'transition-colors'
          )}
          aria-pressed={isFavorited}
          aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
        >
          {isLoadingFavorite ? (
            <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <Heart
              aria-hidden="true"
              className={clsx('w-5 h-5', isFavorited && 'fill-current')}
            />
          )}
          {isFavorited ? 'Favorited' : 'Favorite'}
        </button>
      )}

      {/* Add to List Dropdown */}
      {user && token && (
        <div className="relative" ref={dropdownRef}>
          <button
            ref={addToListButtonRef}
            onClick={() => setShowListDropdown(!showListDropdown)}
            className={clsx(
              'inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown font-medium',
              reduceMotion ? 'transition-none' : 'transition-colors'
            )}
            aria-expanded={showListDropdown}
            aria-haspopup="menu"
            aria-controls="add-to-list-menu"
          >
            <List aria-hidden="true" className="w-5 h-5" />
            Add to List
          </button>

          {/* Dropdown Menu */}
          {showListDropdown && (
            <div
              className="absolute top-full mt-2 left-0 w-64 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl shadow-lg z-10 max-h-80 overflow-y-auto"
              id="add-to-list-menu"
              role="menu"
              aria-label="Select a list"
              onKeyDown={onListMenuKeyDown}
            >
              {lists.length === 0 ? (
                <div className="p-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 text-center">
                  No lists yet
                </div>
              ) : (
                <div className="py-2">
                  {lists.map((list: ReadingList) => {
                    const isInList = listsWithItem.has(list.id)
                    return (
                      <button
                        key={list.id}
                        onClick={() => onAddToList(list.id)}
                        disabled={isInList}
                        data-list-item
                        role="menuitem"
                        className={clsx(
                          'w-full px-4 py-2 text-left flex items-center justify-between hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors',
                          isInList && 'opacity-50 cursor-not-allowed'
                        )}
                      >
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream/80 truncate">
                          {list.name}
                        </span>
                        {isInList && (
                          <Check aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" />
                        )}
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Create New List Option */}
              <div className="border-t border-lsc-border dark:border-earth-700">
                {showCreateListForm ? (
                  <div className="p-3 space-y-2">
                    <input
                      type="text"
                      value={newListName}
                      onChange={(e) => setNewListName(e.target.value)}
                      placeholder="List name..."
                      maxLength={200}
                      disabled={creatingList}
                      autoFocus
                      className="w-full px-3 py-2 text-sm border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent disabled:opacity-50"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newListName.trim()) {
                          onCreateListSubmit()
                        } else if (e.key === 'Escape') {
                          onCancelCreateList()
                        }
                      }}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={onCreateListSubmit}
                        disabled={creatingList || !newListName.trim()}
                        className="flex-1 px-3 py-1.5 bg-lsc-orange text-white text-sm rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
                      >
                        {creatingList ? (
                          <Loader2 aria-hidden="true" className="w-4 h-4 motion-safe:animate-spin" />
                        ) : (
                          <>
                            <Plus aria-hidden="true" className="w-4 h-4" />
                            Create & Add
                          </>
                        )}
                      </button>
                      <button
                        onClick={onCancelCreateList}
                        disabled={creatingList}
                        className="px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={onCreateNewList}
                    data-list-item
                    role="menuitem"
                    className="w-full px-4 py-2 text-left flex items-center gap-2 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors text-sm text-lsc-orange dark:text-lsc-orange-light font-medium"
                  >
                    <Plus aria-hidden="true" className="w-4 h-4" />
                    Create New List
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
