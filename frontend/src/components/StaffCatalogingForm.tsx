import { useRef, useCallback, useEffect } from 'react'
import { Loader2, Check, X, AlertCircle } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import ProgressiveDisclosure from './ProgressiveDisclosure'
import CatalogImageUpload from './catalog/CatalogImageUpload'
import type { CatalogImage } from '@/api/catalog-api'

interface FormData {
  title: string
  author: string
  isbn: string
  item_type: string
  publication_year: string
  publisher: string
  description: string
  subjects: string
  location: string
  barcode: string
  status: string
  // Additional book fields
  edition: string
  page_count: string
  series_name: string
  series_number: string
  is_large_print: boolean
  cover_url: string
  // Multimedia - DVD/Blu-ray
  director: string
  actors: string
  runtime_minutes: string
  media_format: string
  content_rating: string
  disc_count: string
  studio: string
  // Multimedia - CD/Vinyl
  artist: string
  track_count: string
  music_genre: string
  // Multimedia - Games
  platform: string
  player_count: string
  game_genre: string
  // Equipment/Kits
  brand: string
  model_number: string
  dimensions: string
  material: string
  kit_contents: string
}

interface StaffCatalogingFormProps {
  formData: FormData
  isEditing: boolean
  isSaving: boolean
  onSubmit: (e: React.FormEvent) => void
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void
  onClose: () => void
  /** ID of the item being edited (needed for image uploads) */
  editingItemId?: number
  /** Current images on the item */
  images?: CatalogImage[]
  /** Auth token for image upload API calls */
  token?: string
  /** Callback when images are added/deleted */
  onImagesChanged?: () => void
}

const ITEM_TYPES = [
  { value: "book", label: "Book" },
  { value: "audiobook", label: "Audiobook" },
  { value: "ebook", label: "E-Book" },
  { value: "dvd", label: "DVD" },
  { value: "cd", label: "CD" },
  { value: "magazine", label: "Magazine" },
  { value: "game", label: "Game" },
  { value: "other", label: "Other" }
]

const ITEM_STATUSES = [
  { value: "available", label: "Available" },
  { value: "checked_out", label: "Checked Out" },
  { value: "on_hold", label: "On Hold" },
  { value: "in_transit", label: "In Transit" },
  { value: "lost", label: "Lost" },
  { value: "damaged", label: "Damaged" }
]

/**
 * Enhanced Cataloging Form with Progressive Disclosure
 * - Primary fields always visible
 * - Advanced fields in collapsible sections
 * - Auto-save functionality to reduce anxiety
 */
export default function StaffCatalogingForm({
  formData,
  isEditing,
  isSaving,
  onSubmit,
  onChange,
  onClose,
  editingItemId,
  images,
  token,
  onImagesChanged,
}: StaffCatalogingFormProps): React.ReactElement {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const dialogTitleId = 'cataloging-form-title'

  // Handle Escape key
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !isSaving) {
      onClose()
    }
  }, [isSaving, onClose])

  // Focus title input when modal opens
  useEffect(() => {
    titleInputRef.current?.focus()
  }, [])

  return (
    <FocusTrap
      focusTrapOptions={{
        initialFocus: () => titleInputRef.current,
        allowOutsideClick: true,
        escapeDeactivates: false,
        fallbackFocus: () => closeButtonRef.current || document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        role="presentation"
        onKeyDown={handleKeyDown}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={dialogTitleId}
          className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="sticky top-0 bg-brand-white dark:bg-earth-800 px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between z-10">
            <div>
              <h2
                id={dialogTitleId}
                className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream"
              >
                {isEditing ? "Edit Item" : "Add New Item"}
              </h2>
            </div>
            <button
              ref={closeButtonRef}
              onClick={onClose}
              disabled={isSaving}
              className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark/70 dark:text-brand-cream/70 dark:hover:text-brand-border rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent disabled:opacity-50"
              aria-label="Close form"
            >
              <X aria-hidden="true" className="w-5 h-5" />
            </button>
          </div>

        {/* Form */}
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          {/* Primary Fields - Always Visible */}
          <div className="space-y-4 p-4 bg-brand-cream/50 dark:bg-brand-surface/20 rounded-xl border-2 border-brand-accent/30 dark:border-brand-accent/30">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="w-4 h-4 text-brand-accent" aria-hidden="true" />
              <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                Required Information
              </span>
            </div>

            <div>
              <label htmlFor="catalog-title" className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">
                Title <span className="text-red-600" aria-label="required">*</span>
              </label>
              <input
                ref={titleInputRef}
                type="text"
                id="catalog-title"
                name="title"
                value={formData.title}
                onChange={onChange}
                className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                required
                aria-required="true"
                maxLength={255}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="item-type-select" className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">
                  Item Type <span className="text-red-600" aria-label="required">*</span>
                </label>
                <select
                  id="item-type-select"
                  name="item_type"
                  value={formData.item_type}
                  onChange={onChange}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                  required
                  aria-required="true"
                >
                  {ITEM_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="item-status-select" className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">
                  Status
                </label>
                <select
                  id="item-status-select"
                  name="status"
                  value={formData.status}
                  onChange={onChange}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                >
                  {ITEM_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Common Fields - Progressive Disclosure */}
          <ProgressiveDisclosure
            title="Additional Details"
            description="Author, ISBN, publication info (recommended)"
            defaultExpanded={true}
            priority="secondary"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">
                    Author
                  </label>
                  <input
                    type="text"
                    name="author"
                    value={formData.author}
                    onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    maxLength={200}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">
                    ISBN
                  </label>
                  <input
                    type="text"
                    name="isbn"
                    value={formData.isbn}
                    onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="978-0-123456-78-9"
                    maxLength={20}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">
                    Publication Year
                  </label>
                  <input
                    type="number"
                    name="publication_year"
                    value={formData.publication_year}
                    onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="2024"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">
                    Publisher
                  </label>
                  <input
                    type="text"
                    name="publisher"
                    value={formData.publisher}
                    onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    maxLength={255}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={onChange}
                  rows={3}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                  placeholder="Brief description of the item..."
                  maxLength={2000}
                />
              </div>
            </div>
          </ProgressiveDisclosure>

          {/* Advanced Fields - Progressive Disclosure */}
          <ProgressiveDisclosure
            title="Advanced Settings"
            description="Location, barcode, subjects (optional)"
            defaultExpanded={false}
            priority="tertiary"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">
                    Physical Location
                  </label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="e.g., Shelf A3, Section Fiction"
                    maxLength={100}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">
                    Barcode
                  </label>
                  <input
                    type="text"
                    name="barcode"
                    value={formData.barcode}
                    onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="123456789"
                    maxLength={50}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">
                  Subjects/Categories
                </label>
                <input
                  type="text"
                  name="subjects"
                  value={formData.subjects}
                  onChange={onChange}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                  placeholder="e.g., Fiction, Mystery, Thriller"
                  maxLength={500}
                />
                <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                  Separate multiple subjects with commas
                </p>
              </div>
            </div>
          </ProgressiveDisclosure>

          {/* Edition & Series Info */}
          <ProgressiveDisclosure
            title="Edition & Series"
            description="Edition, page count, series, large print"
            defaultExpanded={false}
            priority="tertiary"
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Edition</label>
                  <input type="text" name="edition" value={formData.edition} onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="e.g., 2nd, Revised" maxLength={255} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Page Count</label>
                  <input type="number" name="page_count" value={formData.page_count} onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="320" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Series Name</label>
                  <input type="text" name="series_name" value={formData.series_name} onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="e.g., Harry Potter" maxLength={255} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Series Number</label>
                  <input type="text" name="series_number" value={formData.series_number} onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="e.g., 3" maxLength={50} />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="is-large-print" name="is_large_print"
                  checked={formData.is_large_print || false}
                  onChange={onChange}
                  className="w-4 h-4 rounded border-brand-border text-brand-accent focus:ring-brand-accent" />
                <label htmlFor="is-large-print" className="text-sm font-medium text-brand-dark dark:text-brand-cream/80">Large Print Edition</label>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Cover URL</label>
                <input type="url" name="cover_url" value={formData.cover_url} onChange={onChange}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                  placeholder="https://..." maxLength={2048} />
              </div>
            </div>
          </ProgressiveDisclosure>

          {/* Multimedia Fields - conditionally shown based on item_type */}
          {['dvd', 'cd', 'audiobook'].includes(formData.item_type) && (
            <ProgressiveDisclosure
              title="Video / Audio Details"
              description="Director, actors, runtime, format"
              defaultExpanded={true}
              priority="secondary"
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {['dvd'].includes(formData.item_type) && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Director</label>
                        <input type="text" name="director" value={formData.director} onChange={onChange}
                          className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent" maxLength={255} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Actors</label>
                        <input type="text" name="actors" value={formData.actors} onChange={onChange}
                          className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                          placeholder="Comma-separated" maxLength={1000} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Studio</label>
                        <input type="text" name="studio" value={formData.studio} onChange={onChange}
                          className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent" maxLength={255} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Disc Count</label>
                        <input type="number" name="disc_count" value={formData.disc_count} onChange={onChange}
                          className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent" />
                      </div>
                    </>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Runtime (minutes)</label>
                    <input type="number" name="runtime_minutes" value={formData.runtime_minutes} onChange={onChange}
                      className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Media Format</label>
                    <input type="text" name="media_format" value={formData.media_format} onChange={onChange}
                      className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                      placeholder="e.g., Blu-ray, DVD, CD" maxLength={100} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Content Rating</label>
                    <input type="text" name="content_rating" value={formData.content_rating} onChange={onChange}
                      className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                      placeholder="e.g., PG-13, R, G" maxLength={20} />
                  </div>
                </div>
              </div>
            </ProgressiveDisclosure>
          )}

          {['cd'].includes(formData.item_type) && (
            <ProgressiveDisclosure
              title="Music Details"
              description="Artist, tracks, genre"
              defaultExpanded={true}
              priority="secondary"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Artist</label>
                  <input type="text" name="artist" value={formData.artist} onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent" maxLength={255} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Track Count</label>
                  <input type="number" name="track_count" value={formData.track_count} onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Music Genre</label>
                  <input type="text" name="music_genre" value={formData.music_genre} onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="e.g., Rock, Classical, Jazz" maxLength={100} />
                </div>
              </div>
            </ProgressiveDisclosure>
          )}

          {formData.item_type === 'game' && (
            <ProgressiveDisclosure
              title="Game Details"
              description="Platform, players, genre"
              defaultExpanded={true}
              priority="secondary"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Platform</label>
                  <input type="text" name="platform" value={formData.platform} onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="e.g., PS5, Xbox, Board Game" maxLength={100} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Player Count</label>
                  <input type="text" name="player_count" value={formData.player_count} onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="e.g., 1-4, 2-8" maxLength={50} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Game Genre</label>
                  <input type="text" name="game_genre" value={formData.game_genre} onChange={onChange}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="e.g., Strategy, RPG" maxLength={100} />
                </div>
              </div>
            </ProgressiveDisclosure>
          )}

          {formData.item_type === 'other' && (
            <ProgressiveDisclosure
              title="Equipment / Kit Details"
              description="Brand, model, dimensions, contents"
              defaultExpanded={true}
              priority="secondary"
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Brand</label>
                    <input type="text" name="brand" value={formData.brand} onChange={onChange}
                      className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent" maxLength={255} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Model Number</label>
                    <input type="text" name="model_number" value={formData.model_number} onChange={onChange}
                      className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent" maxLength={100} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Dimensions</label>
                    <input type="text" name="dimensions" value={formData.dimensions} onChange={onChange}
                      className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                      placeholder="e.g., 12x8x4 inches" maxLength={100} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Material</label>
                    <input type="text" name="material" value={formData.material} onChange={onChange}
                      className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent" maxLength={255} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Kit Contents</label>
                  <textarea name="kit_contents" value={formData.kit_contents} onChange={onChange} rows={3}
                    className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    placeholder="List of items included in the kit..." maxLength={2000} />
                </div>
              </div>
            </ProgressiveDisclosure>
          )}

          {/* Image Upload - only visible when editing an existing item */}
          {isEditing && editingItemId && token && onImagesChanged && (
            <ProgressiveDisclosure
              title="Images"
              description={`Manage item images${images && images.length > 0 ? ` (${images.length})` : ''}`}
              defaultExpanded={false}
              priority="secondary"
            >
              <CatalogImageUpload
                itemId={editingItemId}
                images={images || []}
                token={token}
                onImagesChanged={onImagesChanged}
              />
            </ProgressiveDisclosure>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-6 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-xl font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              aria-busy={isSaving}
              className="px-6 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-brand-accent/50 disabled:cursor-not-allowed text-white rounded-xl font-medium flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                <>
                  <Check aria-hidden="true" className="w-4 h-4" />
                  {isEditing ? "Update Item" : "Create Item"}
                </>
              )}
            </button>
          </div>
          </form>
        </div>
      </div>
    </FocusTrap>
  )
}
