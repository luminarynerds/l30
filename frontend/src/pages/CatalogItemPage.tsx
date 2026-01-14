import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  BookOpen,
  Disc,
  Headphones,
  Film,
  Gamepad2,
  Newspaper,
  Package,
  ArrowLeft,
  Clock,
  MapPin,
  Calendar,
  BookMarked,
  Heart,
  Loader2,
  Check,
  AlertCircle,
  Plus,
  List,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { 
  getCatalogItem, 
  placeHold, 
  getMyFavorites,
  addFavorite,
  removeFavorite,
  getMyLists,
  addToList,
  type CatalogItem,
  type Favorite,
  type ReadingList,
} from '@/services/api'
import { useAuth } from '@/contexts/AuthContext'

function clsx(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

function getItemIcon(itemType: string): React.ReactNode {
  const iconClass = 'w-16 h-16 text-lsc-orange'
  switch (itemType) {
    case 'book':
    case 'ebook':
      return <BookOpen className={iconClass} aria-hidden="true" />
    case 'audiobook':
      return <Headphones className={iconClass} aria-hidden="true" />
    case 'dvd':
      return <Film className={iconClass} aria-hidden="true" />
    case 'cd':
      return <Disc className={iconClass} aria-hidden="true" />
    case 'magazine':
      return <Newspaper className={iconClass} aria-hidden="true" />
    case 'game':
      return <Gamepad2 className={iconClass} aria-hidden="true" />
    default:
      return <Package className={iconClass} aria-hidden="true" />
  }
}

function formatItemType(itemType: string): string {
  const typeLabels: Record<string, string> = {
    book: 'Book',
    audiobook: 'Audiobook',
    ebook: 'E-Book',
    dvd: 'DVD',
    cd: 'CD',
    magazine: 'Magazine',
    game: 'Game',
    other: 'Other',
  }
  return typeLabels[itemType] || itemType
}

function getStatusConfig(status: string): { label: string; className: string } {
  switch (status) {
    case 'available':
      return {
        label: 'Available',
        className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
      }
    case 'checked_out':
      return {
        label: 'Checked Out',
        className: 'bg-lsc-cream text-lsc-orange dark:bg-lsc-dark dark:text-lsc-orange/50',
      }
    case 'on_hold':
      return {
        label: 'On Hold',
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200',
      }
    case 'in_transit':
      return {
        label: 'In Transit',
        className: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200',
      }
    case 'lost':
      return {
        label: 'Lost',
        className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
      }
    case 'damaged':
      return {
        label: 'Damaged',
        className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-600',
      }
    default:
      return {
        label: status,
        className: 'bg-lsc-cream text-lsc-dark dark:bg-lsc-brown dark:text-lsc-border',
      }
  }
}

function PlaceHoldModal({
  item,
  onClose,
  onSuccess,
}: {
  item: CatalogItem
  onClose: () => void
  onSuccess: () => void
}): React.ReactElement {
  const mutation = useMutation({
    mutationFn: () => placeHold(item.id),
    onSuccess: () => {
      toast.success('Hold placed successfully!')
      onSuccess()
      onClose()
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to place hold')
    },
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full p-6">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Place Hold
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          Would you like to place a hold on "{item.title}"?
        </p>
        {item.status !== 'available' && (
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-4">
            This item is currently {item.status.replace('_', ' ')}. You will be notified when it
            becomes available.
          </p>
        )}
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="px-4 py-2 rounded-2xl bg-lsc-orange hover:bg-lsc-orange text-white font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Placing Hold...
              </>
            ) : (
              <>
                <Check aria-hidden="true" className="w-4 h-4" />
                Confirm Hold
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function CatalogItemPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>()
  const { user, token } = useAuth()
  const [showHoldModal, setShowHoldModal] = useState(false)
  const [showListDropdown, setShowListDropdown] = useState(false)
  const [isFavorited, setIsFavorited] = useState(false)
  const [isLoadingFavorite, setIsLoadingFavorite] = useState(false)
  const [listsWithItem, setListsWithItem] = useState<Set<number>>(new Set())
  const dropdownRef = useRef<HTMLDivElement>(null)

  const {
    data: item,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['catalog-item', id],
    queryFn: () => getCatalogItem(Number(id)),
    enabled: !!id,
  })

  // Fetch favorites and lists
  const { data: favorites = [], refetch: refetchFavorites } = useQuery({
    queryKey: ['my-favorites', token],
    queryFn: () => getMyFavorites(token!),
    enabled: !!token && !!user,
  })

  const { data: lists = [], refetch: refetchLists } = useQuery({
    queryKey: ['my-lists', token],
    queryFn: () => getMyLists(token!),
    enabled: !!token && !!user,
  })

  // Check if current item is favorited
  useEffect(() => {
    if (item && favorites) {
      const favorited = favorites.some((fav: Favorite) => fav.catalog_item_id === item.id)
      setIsFavorited(favorited)
    }
  }, [item, favorites])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent): void {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowListDropdown(false)
      }
    }
    if (showListDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showListDropdown])

  const handleToggleFavorite = async (): Promise<void> => {
    if (!token || !item) return
    
    setIsLoadingFavorite(true)
    try {
      if (isFavorited) {
        await removeFavorite(token, item.id)
        toast.success('Removed from favorites')
        setIsFavorited(false)
      } else {
        await addFavorite(token, item.id)
        toast.success('Added to favorites')
        setIsFavorited(true)
      }
      refetchFavorites()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update favorite')
    } finally {
      setIsLoadingFavorite(false)
    }
  }

  const handleAddToList = async (listId: number): Promise<void> => {
    if (!token || !item) return

    try {
      await addToList(token, listId, item.id)
      toast.success('Added to list')
      setListsWithItem(new Set(listsWithItem).add(listId))
      refetchLists()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to add to list')
    }
  }

  const handleCreateNewList = (): void => {
    toast('Create new lists in your Account page', { icon: '📝' })
    setShowListDropdown(false)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-lsc-orange dark:text-lsc-orange" aria-label="Loading" />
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
          className="inline-flex items-center gap-2 text-lsc-orange dark:text-lsc-orange hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="w-4 h-4" />
          Back to Catalog
        </Link>
      </div>
    )
  }

  const statusConfig = getStatusConfig(item.status)
  const subjects = item.subjects?.split(',').map((s) => s.trim()).filter(Boolean) || []

  return (
    <div className="space-y-8">
      {/* Back link */}
      <Link
        to="/catalog"
        className="inline-flex items-center gap-2 text-lsc-orange dark:text-lsc-orange hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="w-4 h-4" />
        Back to Catalog
      </Link>

      {/* Main content */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row gap-8">
            {/* Cover image placeholder */}
            <div className="flex-shrink-0">
              <div className="w-48 h-64 bg-lsc-cream dark:bg-lsc-brown rounded-2xl flex items-center justify-center shadow-md">
                {getItemIcon(item.item_type)}
              </div>
            </div>

            {/* Item details */}
            <div className="flex-1 min-w-0">
              {/* Title and badges */}
              <div className="mb-4">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-sm px-3 py-1 bg-lsc-cream dark:bg-lsc-dark text-lsc-orange dark:text-lsc-border rounded-full font-medium">
                    {formatItemType(item.item_type)}
                  </span>
                  <span className={clsx('text-sm px-3 py-1 rounded-full font-medium', statusConfig.className)}>
                    {statusConfig.label}
                  </span>
                </div>
                <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  {item.title}
                </h1>
                {item.author && (
                  <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                    by {item.author}
                  </p>
                )}
              </div>

              {/* Quick info */}
              <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">
                {item.publication_year && (
                  <div className="flex items-center gap-1">
                    <Calendar aria-hidden="true" className="w-4 h-4" />
                    <span>{item.publication_year}</span>
                  </div>
                )}
                {item.location && (
                  <div className="flex items-center gap-1">
                    <MapPin aria-hidden="true" className="w-4 h-4" />
                    <span>{item.location}</span>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-3 mb-6">
                <button
                  onClick={() => setShowHoldModal(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-lsc-orange hover:bg-lsc-orange text-white font-medium transition-colors"
                >
                  <Clock aria-hidden="true" className="w-5 h-5" />
                  Place Hold
                </button>

                {/* Favorite Button */}
                {user && token && (
                  <button
                    onClick={handleToggleFavorite}
                    disabled={isLoadingFavorite}
                    className={clsx(
                      'inline-flex items-center gap-2 px-6 py-3 rounded-2xl border font-medium transition-colors',
                      isFavorited
                        ? 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-900/20 text-rose-500'
                        : 'border-lsc-border dark:border-earth-700 text-lsc-dark/50 dark:text-lsc-dark/50 hover:bg-lsc-cream dark:hover:bg-lsc-brown'
                    )}
                  >
                    {isLoadingFavorite ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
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
                      onClick={() => setShowListDropdown(!showListDropdown)}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown font-medium transition-colors"
                    >
                      <List aria-hidden="true" className="w-5 h-5" />
                      Add to List
                    </button>

                    {/* Dropdown Menu */}
                    {showListDropdown && (
                      <div className="absolute top-full mt-2 left-0 w-64 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-2xl shadow-lg z-10 max-h-80 overflow-y-auto">
                        {lists.length === 0 ? (
                          <div className="p-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/80 text-center">
                            No lists yet
                          </div>
                        ) : (
                          <div className="py-2">
                            {lists.map((list: ReadingList) => {
                              const isInList = listsWithItem.has(list.id)
                              return (
                                <button
                                  key={list.id}
                                  onClick={() => handleAddToList(list.id)}
                                  disabled={isInList}
                                  className={clsx(
                                    'w-full px-4 py-2 text-left flex items-center justify-between hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors',
                                    isInList && 'opacity-50 cursor-not-allowed'
                                  )}
                                >
                                  <span className="text-sm text-lsc-dark dark:text-lsc-cream/80 truncate">
                                    {list.name}
                                  </span>
                                  {isInList && (
                                    <Check aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange flex-shrink-0" />
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        )}
                        
                        {/* Create New List Option */}
                        <div className="border-t border-lsc-border dark:border-earth-700">
                          <button
                            onClick={handleCreateNewList}
                            className="w-full px-4 py-2 text-left flex items-center gap-2 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors text-sm text-lsc-orange dark:text-lsc-orange font-medium"
                          >
                            <Plus aria-hidden="true" className="w-4 h-4" />
                            Create New List
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Description */}
              {item.description && (
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                    Description
                  </h2>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              )}

              {/* Subjects/Genres */}
              {subjects.length > 0 && (
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                    Subjects
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {subjects.map((subject, index) => (
                      <span
                        key={index}
                        className="text-sm px-3 py-1 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 rounded-full"
                      >
                        {subject}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Details section */}
        <div className="border-t border-lsc-border dark:border-earth-700 bg-lsc-cream dark:bg-lsc-dark/50 p-6 md:p-8">
          <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            Item Details
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {item.isbn && (
              <div>
                <dt className="text-sm font-medium text-lsc-dark/60 dark:text-lsc-cream/80">ISBN</dt>
                <dd className="text-lsc-dark dark:text-lsc-cream">{item.isbn}</dd>
              </div>
            )}
            {item.publisher && (
              <div>
                <dt className="text-sm font-medium text-lsc-dark/60 dark:text-lsc-cream/80">Publisher</dt>
                <dd className="text-lsc-dark dark:text-lsc-cream">{item.publisher}</dd>
              </div>
            )}
            {item.publication_year && (
              <div>
                <dt className="text-sm font-medium text-lsc-dark/60 dark:text-lsc-cream/80">
                  Publication Year
                </dt>
                <dd className="text-lsc-dark dark:text-lsc-cream">{item.publication_year}</dd>
              </div>
            )}
            {item.page_count && (
              <div>
                <dt className="text-sm font-medium text-lsc-dark/60 dark:text-lsc-cream/80">Pages</dt>
                <dd className="text-lsc-dark dark:text-lsc-cream">{item.page_count}</dd>
              </div>
            )}
            {item.location && (
              <div>
                <dt className="text-sm font-medium text-lsc-dark/60 dark:text-lsc-cream/80">Location</dt>
                <dd className="text-lsc-dark dark:text-lsc-cream">{item.location}</dd>
              </div>
            )}
            {item.barcode && (
              <div>
                <dt className="text-sm font-medium text-lsc-dark/60 dark:text-lsc-cream/80">Barcode</dt>
                <dd className="text-lsc-dark dark:text-lsc-cream font-mono text-sm">{item.barcode}</dd>
              </div>
            )}
            <div>
              <dt className="text-sm font-medium text-lsc-dark/60 dark:text-lsc-cream/80">Format</dt>
              <dd className="text-lsc-dark dark:text-lsc-cream">{formatItemType(item.item_type)}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-lsc-dark/60 dark:text-lsc-cream/80">Status</dt>
              <dd className={clsx('inline-block text-sm px-2 py-1 rounded', statusConfig.className)}>
                {statusConfig.label}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Similar items placeholder */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <BookMarked aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />
          Similar Items
        </h2>
        <p className="text-lsc-dark/60 dark:text-lsc-cream/80 text-center py-8">
          Similar item recommendations coming soon.
        </p>
      </div>

      {/* Hold modal */}
      {showHoldModal && (
        <PlaceHoldModal
          item={item}
          onClose={() => setShowHoldModal(false)}
          onSuccess={() => refetch()}
        />
      )}
    </div>
  )
}
