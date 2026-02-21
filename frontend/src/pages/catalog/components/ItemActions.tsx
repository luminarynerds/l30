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
import { Button } from '@/components/ui/Button'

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
      <Button variant="primary"
        onClick={onPlaceHold}
      >
        <Clock aria-hidden="true" className="w-5 h-5" />
        Place Hold
      </Button>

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
      <Button variant="primary"
        onClick={onSpeak}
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
      </Button>

      {/* Favorite Button */}
      {user && token && (
        <Button variant="secondary"
          onClick={onToggleFavorite}
          disabled={isLoadingFavorite}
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
        </Button>
      )}

      {/* Add to List Dropdown */}
      {user && token && (
        <div className="relative" ref={dropdownRef}>
          <Button variant="secondary"
            ref={addToListButtonRef}
            onClick={() => setShowListDropdown(!showListDropdown)}
            aria-expanded={showListDropdown}
            aria-haspopup="menu"
            aria-controls="add-to-list-menu"
          >
            <List aria-hidden="true" className="w-5 h-5" />
            Add to List
          </Button>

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
                      <Button variant="secondary"
                        key={list.id}
                        onClick={() => onAddToList(list.id)}
                        disabled={isInList}
                        data-list-item
                        role="menuitem"
                      >
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream/80 truncate">
                          {list.name}
                        </span>
                        {isInList && (
                          <Check aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0" />
                        )}
                      </Button>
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
                      <Button variant="primary"
                        onClick={onCreateListSubmit}
                        disabled={creatingList || !newListName.trim()}
                      >
                        {creatingList ? (
                          <Loader2 aria-hidden="true" className="w-4 h-4 motion-safe:animate-spin" />
                        ) : (
                          <>
                            <Plus aria-hidden="true" className="w-4 h-4" />
                            Create & Add
                          </>
                        )}
                      </Button>
                      <Button variant="secondary"
                        onClick={onCancelCreateList}
                        disabled={creatingList}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button variant="secondary"
                    onClick={onCreateNewList}
                    data-list-item
                    role="menuitem"
                  >
                    <Plus aria-hidden="true" className="w-4 h-4" />
                    Create New List
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
