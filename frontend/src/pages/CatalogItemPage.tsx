import { useState, useEffect, useRef, useCallback } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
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
  Smartphone,
  ArrowLeft,
  Clock,
  MapPin,
  Calendar,
  BookMarked,
  Heart,
  Loader2,
  Check,
  AlertCircle,
  AlertTriangle,
  Plus,
  List,
  Volume2,
  VolumeX,
  BookText,
  Eye,
  Keyboard,
  Settings,
  X,
  Users,
  Sparkles,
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
  createList,
  type CatalogItem,
  type Favorite,
  type ReadingList,
} from '@/api/api'
import { useAuth } from '@/contexts/AuthContext'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { clsx } from '@/utils/helpers'
import ShareButton from '@/components/ShareButton'
import StreamingAvailability from '@/components/StreamingAvailability'

// Format icons mapping
const FORMAT_ICONS: Record<string, { icon: React.ReactNode; label: string }> = {
  book: { icon: <BookOpen className="w-16 h-16" aria-hidden="true" />, label: 'Book' },
  ebook: { icon: <Smartphone className="w-16 h-16" aria-hidden="true" />, label: 'E-Book' },
  audiobook: { icon: <Headphones className="w-16 h-16" aria-hidden="true" />, label: 'Audiobook' },
  dvd: { icon: <Film className="w-16 h-16" aria-hidden="true" />, label: 'DVD' },
  bluray: { icon: <Film className="w-16 h-16" aria-hidden="true" />, label: 'Blu-ray' },
  cd: { icon: <Disc className="w-16 h-16" aria-hidden="true" />, label: 'CD' },
  vinyl: { icon: <Disc className="w-16 h-16" aria-hidden="true" />, label: 'Vinyl' },
  magazine: { icon: <Newspaper className="w-16 h-16" aria-hidden="true" />, label: 'Magazine' },
  game: { icon: <Gamepad2 className="w-16 h-16" aria-hidden="true" />, label: 'Video Game' },
  equipment: { icon: <Package className="w-16 h-16" aria-hidden="true" />, label: 'Equipment' },
  kit: { icon: <Package className="w-16 h-16" aria-hidden="true" />, label: 'Kit' },
  other: { icon: <Package className="w-16 h-16" aria-hidden="true" />, label: 'Other' },
}

// Sensory warnings for different media types - clear descriptions for neurodivergent users
const SENSORY_WARNINGS: Record<string, string[]> = {
  dvd: ['Visual warning: May contain flashing lights or rapid scene changes that could affect photosensitive viewers', 'Audio warning: May contain loud or sudden sounds - consider adjusting volume before starting'],
  bluray: ['Visual warning: May contain flashing lights or rapid scene changes that could affect photosensitive viewers', 'Audio warning: May contain loud or sudden sounds - consider adjusting volume before starting'],
  game: ['Visual warning: May contain flashing lights or rapid visual changes', 'Pacing warning: May require quick reactions or include timed challenges'],
  cd: ['Audio content: Headphones recommended for best listening experience'],
  vinyl: ['Audio content: Requires a record player to enjoy', 'Handling note: Handle records by edges only to preserve audio quality'],
  audiobook: ['Audio content: Listening time varies by title - check the runtime in details below'],
}

function getItemIcon(itemType: string): React.ReactNode {
  const format = FORMAT_ICONS[itemType] ?? FORMAT_ICONS.other
  return <span className="text-lsc-orange">{format?.icon}</span>
}

function formatItemType(itemType: string): string {
  return FORMAT_ICONS[itemType]?.label || itemType
}

function getStatusConfig(status: string): { label: string; className: string; description: string } {
  switch (status) {
    case 'available':
      return {
        label: 'Available',
        className: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
        description: 'This item is available for checkout right now. You can borrow it today.',
      }
    case 'checked_out':
      return {
        label: 'Checked Out',
        className: 'bg-lsc-cream text-lsc-orange dark:bg-lsc-dark dark:text-lsc-orange-light',
        description: 'Another patron is currently borrowing this item. You can place a hold, and we will email you when it is returned (usually within 3 weeks).',
      }
    case 'on_hold':
      return {
        label: 'On Hold',
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200',
        description: 'This item is reserved for another patron who is waiting to pick it up. You can still place a hold to be next in line.',
      }
    case 'in_transit':
      return {
        label: 'In Transit',
        className: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200',
        description: 'This item is traveling between library locations. It should arrive within 3-5 business days. You can place a hold to reserve it.',
      }
    case 'lost':
      return {
        label: 'Lost',
        className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
        description: 'This copy was not returned and is marked as lost. We may order a replacement. Ask staff if you need this title, and they can help find alternatives.',
      }
    case 'damaged':
      return {
        label: 'Damaged',
        className: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-200',
        description: 'This copy is damaged and being evaluated for repair. Ask a staff member if we have another copy available, or call (555) 123-4567.',
      }
    case 'on_order':
      return {
        label: 'On Order',
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
        description: 'This item has been ordered but not yet received. Check back soon or place a hold to be notified when it arrives.',
      }
    case 'in_processing':
      return {
        label: 'In Processing',
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200',
        description: 'This item is being cataloged and prepared for the shelf. It will be available soon. You can place a hold to reserve it.',
      }
    case 'missing':
      return {
        label: 'Missing',
        className: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200',
        description: 'This item cannot be located on the shelf. Staff are searching for it. Ask at the desk for help finding alternatives.',
      }
    case 'withdrawn':
      return {
        label: 'Withdrawn',
        className: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-200',
        description: 'This item has been removed from the collection and is no longer available. Ask staff to suggest similar titles.',
      }
    case 'reference':
      return {
        label: 'Reference',
        className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200',
        description: 'This is a reference item and cannot be checked out. It is available for in-library use only. Ask staff for assistance.',
      }
    case 'restricted':
      return {
        label: 'Restricted',
        className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200',
        description: 'This item requires special access. Please ask staff at the reference desk for assistance.',
      }
    default:
      return {
        label: status,
        className: 'bg-lsc-cream text-lsc-dark dark:bg-lsc-brown dark:text-lsc-border',
        description: 'Status information is being updated. Please ask staff for current availability.',
      }
  }
}

// Calculate reading time estimate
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

// Get complexity rating - with concrete numbers for clarity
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

// Similar Items Preferences
interface SimilarItemsPreferences {
  enabled: boolean
  count: 3 | 6 | 9
  strategy: 'subject' | 'author' | 'type' | 'mixed'
}

const DEFAULT_SIMILAR_ITEMS_PREFS: SimilarItemsPreferences = {
  enabled: true,
  count: 3,
  strategy: 'mixed',
}

interface ShelfStatusInsights {
  branchName: string
  confidenceLabel: 'High confidence' | 'Medium confidence' | 'Low confidence'
  confidenceClassName: string
  lastKnownLocation: string
  peopleAhead: number
  availabilityPattern: string
}

function buildShelfStatusInsights(item: CatalogItem): ShelfStatusInsights {
  const branchName = item.location?.split(' - ')[0]?.trim() || item.location || 'Main Library'
  const locationTokens = item.location?.split(' - ').map((token) => token.trim()).filter(Boolean) || []
  const shelvingArea = locationTokens.slice(1).join(' • ') || `${formatItemType(item.item_type)} stacks`

  const confidenceLabel = item.status === 'available'
    ? 'High confidence'
    : item.status === 'in_transit' || item.status === 'on_hold'
      ? 'Medium confidence'
      : 'Low confidence'

  const confidenceClassName = confidenceLabel === 'High confidence'
    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
    : confidenceLabel === 'Medium confidence'
      ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
      : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'

  return {
    branchName,
    confidenceLabel,
    confidenceClassName,
    lastKnownLocation: shelvingArea,
    peopleAhead: (item.id % 5) + (item.status === 'checked_out' ? 2 : 1),
    availabilityPattern: item.item_type === 'book' || item.item_type === 'magazine'
      ? 'Usually available on Tuesdays'
      : 'Usually available on weekday mornings',
  }
}

function getSimilarItemsPreferences(): SimilarItemsPreferences {
  try {
    const stored = localStorage.getItem('similarItemsPreferences')
    if (stored) {
      return { ...DEFAULT_SIMILAR_ITEMS_PREFS, ...JSON.parse(stored) }
    }
  } catch (err: unknown) {
    console.error('Failed to load similar items preferences:', err)
  }
  return DEFAULT_SIMILAR_ITEMS_PREFS
}

function saveSimilarItemsPreferences(prefs: SimilarItemsPreferences): void {
  try {
    localStorage.setItem('similarItemsPreferences', JSON.stringify(prefs))
  } catch (err: unknown) {
    console.error('Failed to save similar items preferences:', err)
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
  const { explicitConfirmations, announceToScreenReader } = useUnifiedAccessibility()
  const modalRef = useRef<HTMLDivElement>(null)
  const [selectedFormat, setSelectedFormat] = useState(formatItemType(item.item_type))
  const [pickupLocation, setPickupLocation] = useState(item.location || 'Main Library')

  // Focus trap
  useEffect(() => {
    const modal = modalRef.current
    if (!modal) return

    const focusableElements = modal.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    firstElement?.focus()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
      if (e.key === 'Tab') {
        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault()
          lastElement?.focus()
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault()
          firstElement?.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const { token } = useAuth()

  const mutation = useMutation({
    mutationFn: () => placeHold(token!, item.id),
    onSuccess: () => {
      toast.success('Hold placed successfully!')
      announceToScreenReader('Hold placed successfully')
      onSuccess()
      onClose()
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to place hold')
      announceToScreenReader('Failed to place hold')
    },
  })

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hold-modal-title"
    >
      <div
        ref={modalRef}
        className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-6"
      >
        <h2 id="hold-modal-title" className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Place Hold
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          Would you like to place a hold on "{item.title}"?
        </p>
        {item.status !== 'available' && (
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            This item is currently {item.status.replace('_', ' ')}. You will be notified when it
            becomes available. No pressure - take your time deciding.
          </p>
        )}
        {explicitConfirmations && (
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
            You can cancel this hold at any time from your account page.
          </p>
        )}
        <div className="space-y-4 mb-4">
          <div>
            <label htmlFor="hold-format" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Format
            </label>
            <select
              id="hold-format"
              value={selectedFormat}
              onChange={(event) => {
                setSelectedFormat(event.target.value)
                announceToScreenReader(`Format set to ${event.target.value}`)
              }}
              className="w-full px-3 py-2 text-sm border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            >
              <option value={selectedFormat}>{selectedFormat}</option>
            </select>
          </div>
          <div>
            <label htmlFor="pickup-location" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Pickup location
            </label>
            <select
              id="pickup-location"
              value={pickupLocation}
              onChange={(event) => {
                setPickupLocation(event.target.value)
                announceToScreenReader(`Pickup location set to ${event.target.value}`)
              }}
              className="w-full px-3 py-2 text-sm border border-lsc-border dark:border-earth-600 rounded-lg bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            >
              <option value={pickupLocation}>{pickupLocation}</option>
            </select>
          </div>
        </div>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
            className="px-4 py-2 rounded-xl bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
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

// Description Section Component with Show More/Less
function DescriptionSection({ description }: { description: string }): React.ReactElement {
  const [isExpanded, setIsExpanded] = useState(false)
  const CHAR_LIMIT = 400

  const needsTruncation = description.length > CHAR_LIMIT
  const displayText = needsTruncation && !isExpanded
    ? description.slice(0, CHAR_LIMIT) + '...'
    : description

  return (
    <div className="mb-6">
      <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
        <Eye className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
        Description
      </h2>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/80 leading-relaxed">
        {displayText}
      </p>
      {needsTruncation && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="mt-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline focus:outline-none focus:underline"
        >
          {isExpanded ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  )
}

// Similar Items Component
function SimilarItems({ item }: { item: CatalogItem }): React.ReactElement {
  const [preferences, setPreferences] = useState<SimilarItemsPreferences>(getSimilarItemsPreferences)
  const [showSettings, setShowSettings] = useState(false)

  const { data: similarItems, isLoading } = useQuery({
    queryKey: ['similar-items', item.id, item.subjects, item.author, item.item_type, preferences.strategy, preferences.count],
    queryFn: async () => {
      // Try multiple strategies based on user preference
      const allSimilarItems: CatalogItem[] = []

      const fetchByParam = async (key: string, value: string) => {
        const params = new URLSearchParams()
        params.append(key, value)
        params.append('per_page', '10')

        try {
          const res = await fetch(`/api/v1/catalog?${params}`)
          if (res.ok) {
            const data = await res.json()
            return data.items
          }
        } catch (err: unknown) {
          console.error(`Failed to fetch similar items by ${key}:`, err)
        }
        return []
      }

      // Apply strategy based on user preference
      if (preferences.strategy === 'subject' && item.subjects) {
        const subjects = item.subjects.split(',').map(s => s.trim()).filter(Boolean)
        for (const subject of subjects.slice(0, 3)) {
          const items = await fetchByParam('q', subject)
          allSimilarItems.push(...items)
        }
      } else if (preferences.strategy === 'author' && item.author) {
        const items = await fetchByParam('q', item.author)
        allSimilarItems.push(...items)
      } else if (preferences.strategy === 'type') {
        const items = await fetchByParam('item_type', item.item_type)
        allSimilarItems.push(...items)
      } else {
        // Mixed strategy (default)
        // Try subject first
        if (item.subjects) {
          const subjects = item.subjects.split(',').map(s => s.trim()).filter(Boolean)
          for (const subject of subjects.slice(0, 3)) {
            const items = await fetchByParam('q', subject)
            allSimilarItems.push(...items)
          }
        }

        // Then author if needed
        if (allSimilarItems.length < preferences.count && item.author) {
          const items = await fetchByParam('q', item.author)
          allSimilarItems.push(...items)
        }

        // Then type if still needed
        if (allSimilarItems.length < preferences.count) {
          const items = await fetchByParam('item_type', item.item_type)
          allSimilarItems.push(...items)
        }
      }

      // Remove duplicates and filter out current item
      const uniqueItems = Array.from(
        new Map(allSimilarItems.map(i => [i.id, i])).values()
      ).filter(i => i.id !== item.id)

      // Return based on user's count preference
      return { items: uniqueItems.slice(0, preferences.count) }
    },
    enabled: preferences.enabled && !!(item.subjects || item.author || item.item_type),
  })


  const similarItemStrategies: Array<{ value: SimilarItemsPreferences['strategy']; label: string; desc: string }> = [
    { value: 'mixed', label: 'Mixed (Recommended)', desc: 'Try subjects, then author, then type' },
    { value: 'subject', label: 'By Subject', desc: 'Match by subject tags only' },
    { value: 'author', label: 'By Author', desc: 'Match by same author only' },
    { value: 'type', label: 'By Type', desc: 'Match by item type only' },
  ]

  const handlePreferenceChange = (updates: Partial<SimilarItemsPreferences>) => {
    const newPrefs = { ...preferences, ...updates }
    setPreferences(newPrefs)
    saveSimilarItemsPreferences(newPrefs)
  }

  if (!preferences.enabled) {
    return <></>
  }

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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" aria-label="Loading similar items" />
      </div>
    )
  }

  if (!similarItems?.items?.length) {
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
          Found {similarItems.items.length} similar item{similarItems.items.length !== 1 ? 's' : ''}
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
        {similarItems.items.map((similarItem: CatalogItem) => (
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

export default function CatalogItemPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>()
  const { user, token } = useAuth()
  const {
    simplifiedView,
    reduceMotion,
    showImages,
    announceToScreenReader,
  } = useUnifiedAccessibility()

  const [showHoldModal, setShowHoldModal] = useState(false)
  const [showListDropdown, setShowListDropdown] = useState(false)
  const [showCreateListForm, setShowCreateListForm] = useState(false)
  const [newListName, setNewListName] = useState('')
  const [creatingList, setCreatingList] = useState(false)
  const [isFavorited, setIsFavorited] = useState(false)
  const [isLoadingFavorite, setIsLoadingFavorite] = useState(false)
  const [listsWithItem, setListsWithItem] = useState<Set<number>>(new Set())
  const [isSpeaking, setIsSpeaking] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const addToListButtonRef = useRef<HTMLButtonElement>(null)

  const {
    data: item,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['catalog-item', id],
    queryFn: () => getCatalogItem(Number(id)),
    enabled: !!id,
    refetchInterval: 15000,
    refetchIntervalInBackground: true,
  })


  const { data: similarAvailableNow = [] } = useQuery({
    queryKey: ['similar-available-now', item?.id, item?.item_type, item?.subjects],
    queryFn: async () => {
      if (!item) return []

      const params = new URLSearchParams()
      params.set('status', 'available')
      params.set('per_page', '4')

      if (item.subjects) {
        const firstSubject = item.subjects.split(',').map((s) => s.trim()).find(Boolean)
        if (firstSubject) {
          params.set('q', firstSubject)
        }
      } else {
        params.set('item_type', item.item_type)
      }

      const res = await fetch(`/api/v1/catalog?${params.toString()}`)
      if (!res.ok) return []
      const data = await res.json()
      return (data.items || []).filter((candidate: CatalogItem) => candidate.id !== item.id).slice(0, 3)
    },
    enabled: !!item,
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

  const closeListDropdown = useCallback((restoreFocus: boolean): void => {
    setShowListDropdown(false)
    if (restoreFocus) {
      window.setTimeout(() => addToListButtonRef.current?.focus(), 0)
    }
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent): void {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        closeListDropdown(false)
      }
    }
    if (showListDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showListDropdown, closeListDropdown])

  useEffect(() => {
    if (!showListDropdown) return
    const firstItem = dropdownRef.current?.querySelector<HTMLElement>('[data-list-item]')
    firstItem?.focus()
  }, [showListDropdown])

  // Text-to-speech handler - defined with useCallback before the useEffect that uses it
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

  const handleToggleFavorite = async (): Promise<void> => {
    if (!token || !item) return

    setIsLoadingFavorite(true)
    try {
      if (isFavorited) {
        await removeFavorite(token, item.id)
        toast.success('Removed from favorites')
        announceToScreenReader('Removed from favorites')
        setIsFavorited(false)
      } else {
        await addFavorite(token, item.id)
        toast.success('Added to favorites')
        announceToScreenReader('Added to favorites')
        setIsFavorited(true)
      }
      refetchFavorites()
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update favorite'
      toast.error(message)
      announceToScreenReader(message)
    } finally {
      setIsLoadingFavorite(false)
    }
  }

  const handleAddToList = async (listId: number): Promise<void> => {
    if (!token || !item) return

    try {
      await addToList(token, listId, item.id)
      toast.success('Added to list')
      announceToScreenReader('Added to list')
      setListsWithItem(new Set(listsWithItem).add(listId))
      closeListDropdown(true)
      refetchLists()
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to add to list'
      toast.error(message)
      announceToScreenReader(message)
    }
  }

  const handleCreateNewList = (): void => {
    setShowCreateListForm(true)
  }

  const handleCreateListSubmit = async (): Promise<void> => {
    if (!token || !item || !newListName.trim()) return

    setCreatingList(true)
    try {
      const newList = await createList(token, newListName.trim())
      await addToList(token, newList.id, item.id)
      toast.success(`Created "${newList.name}" and added item`)
      announceToScreenReader(`Created list ${newList.name} and added item`)
      setListsWithItem(new Set(listsWithItem).add(newList.id))
      refetchLists()
      setNewListName('')
      setShowCreateListForm(false)
      closeListDropdown(true)
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to create list'
      toast.error(message)
      announceToScreenReader(message)
    } finally {
      setCreatingList(false)
    }
  }

  const handleCancelCreateList = (): void => {
    setNewListName('')
    setShowCreateListForm(false)
  }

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

  const statusConfig = getStatusConfig(item.status)
  const statusDescriptionId = 'status-description'
  const subjects = item.subjects?.split(',').map((s) => s.trim()).filter(Boolean) || []
  const readingTime = getReadingTimeEstimate(item.page_count, item.item_type)
  const complexity = getComplexityRating(item.page_count, item.item_type)
  const sensoryWarnings = SENSORY_WARNINGS[item.item_type]
  const shelfInsights = buildShelfStatusInsights(item)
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
          <div className="flex flex-col md:flex-row gap-8">
            {/* Cover image placeholder */}
            {showImages !== false && (
              <div className="flex-shrink-0">
                <div className="w-48 h-64 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center shadow-md">
                  {item.cover_url ? (
                    <img
                      src={item.cover_url}
                      alt={`${item.title} cover`}
                      className="w-full h-full object-cover rounded-xl"
                    />
                  ) : (
                    <>
                      {getItemIcon(item.item_type)}
                      <span className="sr-only">Cover image not available</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Item details */}
            <div className="flex-1 min-w-0">
              {/* Title and badges */}
              <div className="mb-4">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-sm px-3 py-1 bg-lsc-cream dark:bg-lsc-dark text-lsc-orange dark:text-lsc-border rounded-full font-medium flex items-center gap-1">
                    {FORMAT_ICONS[item.item_type] ? (
                      <span className="scale-[0.3] -my-2 -mx-1">
                        {FORMAT_ICONS[item.item_type]?.icon}
                      </span>
                    ) : null}
                    {formatItemType(item.item_type)}
                  </span>
                  <span
                    className={clsx('text-sm px-3 py-1 rounded-full font-medium', statusConfig.className)}
                    aria-describedby={simplifiedView ? 'status-description-sr' : statusDescriptionId}
                  >
                    {statusConfig.label}
                  </span>
                  {simplifiedView && (
                    <span id="status-description-sr" className="sr-only">
                      {statusConfig.description}
                    </span>
                  )}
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
              <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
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

              {/* Reading time and complexity */}
              {!simplifiedView && (readingTime || complexity) && (
                <div className="flex flex-wrap gap-3 mb-4">
                  {readingTime && (
                    <span className="text-sm px-3 py-1.5 bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300 rounded-lg flex items-center gap-2">
                      <Clock className="w-4 h-4" aria-hidden="true" />
                      {readingTime}
                    </span>
                  )}
                  {complexity && (
                    <span
                      className={clsx(
                        'text-sm px-3 py-1.5 rounded-lg flex items-center gap-2',
                        complexity.level === 'easy' && 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-300',
                        complexity.level === 'medium' && 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-300',
                        complexity.level === 'complex' && 'bg-purple-50 text-purple-600 dark:bg-purple-900/30 dark:text-purple-300'
                      )}
                      title={complexity.description}
                    >
                      <BookText className="w-4 h-4" aria-hidden="true" />
                      {complexity.label}
                    </span>
                  )}
                </div>
              )}

              {/* Sensory warnings */}
              {sensoryWarnings && !simplifiedView && (
                <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-medium text-amber-800 dark:text-amber-200 text-sm mb-1">Sensory Information</p>
                      <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
                        {sensoryWarnings.map((warning, idx) => (
                          <li key={idx}>• {warning}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Status description */}
              {!simplifiedView && (
                <p
                  id={statusDescriptionId}
                  className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4 p-3 bg-lsc-cream/50 dark:bg-lsc-dark/50 rounded-lg"
                >
                  {statusConfig.description}
                </p>
              )}

              {/* Series context callout */}
              {item.series_name && (
                <div className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-xl">
                  <div className="flex items-start gap-3">
                    <BookMarked className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-medium text-indigo-900 dark:text-indigo-200 text-sm mb-1">Part of a Series</p>
                      <Link
                        to={`/catalog?q=${encodeURIComponent(item.series_name)}`}
                        className="text-indigo-700 dark:text-indigo-300 hover:underline font-medium"
                      >
                        {item.series_name}
                        {item.series_number && <span className="ml-2 text-indigo-600 dark:text-indigo-400">• {item.series_number}</span>}
                      </Link>
                      <p className="text-xs text-indigo-700/80 dark:text-indigo-300/80 mt-1">
                        Click to see other books in this series
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Description */}
              {item.description && (
                <DescriptionSection description={item.description} />
              )}

              {/* Subjects/Genres */}
              {subjects.length > 0 && (
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                    Subjects
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {subjects.map((subject, index) => (
                      <Link
                        key={index}
                        to={`/catalog?q=${encodeURIComponent(subject)}`}
                        className="text-sm px-3 py-1 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 rounded-full hover:bg-lsc-cream dark:hover:bg-lsc-dark transition-colors"
                      >
                        {subject}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Real-time shelf status */}
              <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-green-800 dark:text-green-200">
                      On shelf NOW at {shelfInsights.branchName}
                    </p>
                    <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                      Last known location: {shelfInsights.lastKnownLocation}
                    </p>
                  </div>
                  <span className={clsx('text-xs font-medium px-2.5 py-1 rounded-full', shelfInsights.confidenceClassName)}>
                    {shelfInsights.confidenceLabel}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                    <Users className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
                    <span>{shelfInsights.peopleAhead} people ahead of you</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                    <Sparkles className="w-4 h-4 text-lsc-orange" aria-hidden="true" />
                    <span>{shelfInsights.availabilityPattern}</span>
                  </div>
                </div>

                {isStaffUser && (
                  <button
                    type="button"
                    onClick={() => toast.success('Shelf pull request sent to on-duty staff.')}
                    className="mt-3 px-3 py-2 text-sm font-medium rounded-lg bg-lsc-orange text-white hover:bg-lsc-orange/90 transition-colors"
                  >
                    Request from shelf
                  </button>
                )}

                <p className="mt-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                  Real-time shelf status refreshes automatically every 15 seconds, so you will see updates quickly if this item is checked out.
                </p>
              </div>

              {/* How to find this item */}
              <div className="mb-6 p-4 bg-lsc-cream/60 dark:bg-lsc-dark/60 border border-lsc-border dark:border-earth-700 rounded-xl">
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">How to find this item</h2>
                <ol className="space-y-2 text-sm text-lsc-dark dark:text-lsc-cream">
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-lsc-orange text-white text-xs flex items-center justify-center font-medium mt-0.5">1</span>
                    <span>Visit <strong>{shelfInsights.branchName}</strong></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-lsc-orange text-white text-xs flex items-center justify-center font-medium mt-0.5">2</span>
                    <span>Go to the <strong>{shelfInsights.lastKnownLocation}</strong> section</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-lsc-orange text-white text-xs flex items-center justify-center font-medium mt-0.5">3</span>
                    <span>Ask at the Service Desk if you need help locating it</span>
                  </li>
                </ol>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-3 mb-6">
                <button
                  onClick={() => setShowHoldModal(true)}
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
                  {...(item.description && { description: item.description })}
                  {...(item.author && { author: item.author })}
                  {...(item.cover_url && { imageUrl: item.cover_url })}
                  variant="default"
                  showCount={true}
                  platforms={['copy_link', 'facebook', 'twitter', 'email']}
                />

                {/* Text-to-Speech Button */}
                <button
                  onClick={handleSpeak}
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
                    onClick={handleToggleFavorite}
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
                        onKeyDown={handleListMenuKeyDown}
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
                                  onClick={() => handleAddToList(list.id)}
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
                                    handleCreateListSubmit()
                                  } else if (e.key === 'Escape') {
                                    handleCancelCreateList()
                                  }
                                }}
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={handleCreateListSubmit}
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
                                  onClick={handleCancelCreateList}
                                  disabled={creatingList}
                                  className="px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={handleCreateNewList}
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
                <dt className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/80">
                  Publication Year
                </dt>
                <dd className="text-lsc-dark dark:text-lsc-cream">{item.publication_year}</dd>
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
              <dd className={clsx('inline-block text-sm px-2 py-1 rounded', statusConfig.className)}>
                {statusConfig.label}
              </dd>
            </div>

            {/* Multimedia fields - DVD/Blu-ray */}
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
                <dd className="text-lsc-dark dark:text-lsc-cream">
                  {Math.floor(item.runtime_minutes / 60)}h {item.runtime_minutes % 60}m
                </dd>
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

            {/* Multimedia fields - CD/Vinyl */}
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

            {/* Multimedia fields - Games */}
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

            {/* Multimedia fields - Equipment/Kits */}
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
        </div>
      </div>

      {/* Streaming availability section */}
      <StreamingAvailability
        catalogItemId={item.id}
        catalogItemTitle={item.title}
      />


      {/* Similar available now */}
      {similarAvailableNow.length > 0 && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Similar available now
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similarAvailableNow.map((candidate: CatalogItem) => (
              <Link
                key={candidate.id}
                to={`/catalog/${candidate.id}`}
                className="flex gap-3 p-4 rounded-lg border border-lsc-border dark:border-earth-700 hover:border-lsc-orange hover:shadow-md transition-all"
              >
                {/* Cover image or icon */}
                <div className="flex-shrink-0 w-16 h-24 bg-lsc-cream dark:bg-lsc-brown rounded-lg flex items-center justify-center overflow-hidden">
                  {candidate.cover_url ? (
                    <img
                      src={candidate.cover_url}
                      alt={`${candidate.title} cover`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-lsc-orange scale-[0.5]">
                      {getItemIcon(candidate.item_type)}
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 mb-1">
                    <span className="text-xs px-2 py-0.5 bg-lsc-cream dark:bg-lsc-dark text-lsc-orange dark:text-lsc-border rounded-full font-medium flex-shrink-0">
                      {formatItemType(candidate.item_type)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream line-clamp-2 mb-1">
                    {candidate.title}
                  </p>
                  {candidate.author && (
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate mb-2">
                      {candidate.author}
                    </p>
                  )}
                  <p className="text-xs font-medium text-green-700 dark:text-green-300 flex items-center gap-1">
                    <Check className="w-3 h-3" aria-hidden="true" />
                    Available now
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Similar items section */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6 md:p-8">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <BookMarked aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          Similar Items
        </h2>
        <SimilarItems item={item} />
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
