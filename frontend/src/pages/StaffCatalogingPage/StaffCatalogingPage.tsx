import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { searchCatalog, CatalogItem, CatalogSearchResult, checkDuplicates, DuplicateCandidate, bulkUpdateCatalogItems, fetchCoverForItem, listCatalogImages, CatalogImage as CatalogImageType } from "../api/catalog-api"
import { searchZ3950, Z3950SearchResult } from "../api/cataloging-api"
import { CatalogItemCreate, createCatalogItem, updateCatalogItem, deleteCatalogItem } from "../api/staff-api/catalog"
import BulkOperationsPanel, { BulkAction, useBulkSelection } from "../components/staff/BulkOperationsPanel"
import CatalogImageUpload from "../components/catalog/CatalogImageUpload"
import { PrintableBarcode } from "../components/print"
import { Search, Plus, Edit, Trash2, X, Loader2, Book, Disc, Headphones, Newspaper, Film, Gamepad2, Package, Check, AlertTriangle, ChevronLeft, ChevronRight, Library, AlertCircle, ExternalLink, Image, RefreshCw, MapPin, Tag } from "lucide-react"
import toast from "react-hot-toast"
import WorkflowNextStep from "../components/WorkflowNextStep"

const CATALOGING_DRAFT_KEY = 'lsc_cataloging_draft'

const ITEM_TYPES = [
  { value: "book", label: "Book", icon: Book },
  { value: "audiobook", label: "Audiobook", icon: Headphones },
  { value: "ebook", label: "E-Book", icon: Book },
  { value: "dvd", label: "DVD", icon: Film },
  { value: "bluray", label: "Blu-ray", icon: Film },
  { value: "cd", label: "CD", icon: Disc },
  { value: "vinyl", label: "Vinyl", icon: Disc },
  { value: "magazine", label: "Magazine", icon: Newspaper },
  { value: "game", label: "Video Game", icon: Gamepad2 },
  { value: "equipment", label: "Equipment", icon: Package },
  { value: "kit", label: "Kit", icon: Package },
  { value: "other", label: "Other", icon: Package },
]

// All 12 item statuses grouped by category
const ITEM_STATUSES = [
  // Available
  { value: "available", label: "Available", group: "Available" },
  // Circulation
  { value: "checked_out", label: "Checked Out", group: "Circulation" },
  { value: "on_hold", label: "On Hold", group: "Circulation" },
  { value: "in_transit", label: "In Transit", group: "Circulation" },
  // Acquisitions
  { value: "on_order", label: "On Order", group: "Acquisitions" },
  { value: "in_processing", label: "In Processing", group: "Acquisitions" },
  // Lost
  { value: "missing", label: "Missing", group: "Lost" },
  { value: "lost", label: "Lost", group: "Lost" },
  { value: "lost_by_patron", label: "Lost by Patron", group: "Lost" },
  { value: "lost_in_transit", label: "Lost in Transit", group: "Lost" },
  { value: "claims_returned", label: "Claims Returned", group: "Lost" },
  // Damaged
  { value: "damaged", label: "Damaged", group: "Damaged" },
  { value: "damaged_repairable", label: "Damaged - Repairable", group: "Damaged" },
  { value: "damaged_withdrawn", label: "Damaged - Withdrawn", group: "Damaged" },
  { value: "in_mending", label: "In Mending", group: "Damaged" },
  // Collection
  { value: "withdrawn", label: "Withdrawn", group: "Collection" },
  { value: "reference", label: "Reference", group: "Collection" },
  { value: "restricted", label: "Restricted", group: "Collection" },
]

interface FormData {
  title: string; author: string; isbn: string; item_type: string; publication_year: string; publisher: string;
  description: string; subjects: string; location: string; barcode: string; status: string; cover_url: string;
  edition: string; page_count: string; series_name: string; series_number: string; is_large_print: boolean;
  director: string; actors: string; runtime_minutes: string; media_format: string; content_rating: string;
  disc_count: string; studio: string;
  artist: string; track_count: string; music_genre: string;
  platform: string; player_count: string; game_genre: string;
  brand: string; model_number: string; dimensions: string; material: string; kit_contents: string;
}

const emptyForm: FormData = {
  title: "", author: "", isbn: "", item_type: "book", publication_year: "", publisher: "",
  description: "", subjects: "", location: "", barcode: "", status: "available", cover_url: "",
  edition: "", page_count: "", series_name: "", series_number: "", is_large_print: false,
  director: "", actors: "", runtime_minutes: "", media_format: "", content_rating: "",
  disc_count: "", studio: "",
  artist: "", track_count: "", music_genre: "",
  platform: "", player_count: "", game_genre: "",
  brand: "", model_number: "", dimensions: "", material: "", kit_contents: "",
}

export default function StaffCatalogingPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<CatalogSearchResult | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null)
  const [formData, setFormData] = useState<FormData>(emptyForm)
  const [isSaving, setIsSaving] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<CatalogItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Duplicate detection state
  const [duplicates, setDuplicates] = useState<DuplicateCandidate[]>([])
  const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false)
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false)
  const duplicateCheckTimeout = useRef<NodeJS.Timeout | null>(null)

  // Z39.50 state
  const [showZ3950Search, setShowZ3950Search] = useState(false)
  const [z3950Results, setZ3950Results] = useState<Z3950SearchResult[]>([])
  const [isSearchingZ3950, setIsSearchingZ3950] = useState(false)

  // Cover fetch state
  const [isFetchingCover, setIsFetchingCover] = useState(false)

  // Catalog images state
  const [catalogImages, setCatalogImages] = useState<CatalogImageType[]>([])

  // Bulk action modal state (replaces window.prompt)
  const [bulkModal, setBulkModal] = useState<{
    type: 'status' | 'location'
    ids: number[]
  } | null>(null)
  const [bulkModalValue, setBulkModalValue] = useState("")
  const [isBulkUpdating, setIsBulkUpdating] = useState(false)

  // Draft autosave state
  const [draftRestored, setDraftRestored] = useState(false)
  const draftSaveTimeout = useRef<NodeJS.Timeout | null>(null)

  // Bulk selection
  const { selectedIds, setSelectedIds, toggleSelection, isSelected, selectedCount } = useBulkSelection()

  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Autosave form draft to localStorage (debounced)
  useEffect(() => {
    if (!showAddForm || editingItem) return
    // Only save if there's meaningful data
    const hasData = formData.title || formData.author || formData.isbn
    if (!hasData) {
      localStorage.removeItem(CATALOGING_DRAFT_KEY)
      return
    }
    if (draftSaveTimeout.current) clearTimeout(draftSaveTimeout.current)
    draftSaveTimeout.current = setTimeout(() => {
      localStorage.setItem(CATALOGING_DRAFT_KEY, JSON.stringify(formData))
    }, 1000)
    return () => {
      if (draftSaveTimeout.current) clearTimeout(draftSaveTimeout.current)
    }
  }, [formData, showAddForm, editingItem])

  // Warn before navigating away with unsaved form data
  useEffect(() => {
    if (!showAddForm) return
    const hasData = formData.title || formData.author || formData.isbn
    if (!hasData) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [showAddForm, formData.title, formData.author, formData.isbn])

  const handleSearch = useCallback(async (page = 1) => {
    if (!token) return
    setIsSearching(true)
    try {
      const result = await searchCatalog({ query: searchQuery, page, per_page: 20 })
      setSearchResults(result)
      setCurrentPage(page)
      setSelectedIds([]) // Clear selection on new search
    } catch {
      toast.error("Search failed")
    } finally {
      setIsSearching(false)
    }
  }, [token, searchQuery, setSelectedIds])

  useEffect(() => {
    if (token && isAuthenticated && user?.role !== "PATRON") handleSearch(1)
  }, [token, isAuthenticated, user])

  // Duplicate check with debounce
  const checkForDuplicates = useCallback(async () => {
    if (!token || (!formData.isbn && !formData.title)) {
      setDuplicates([])
      return
    }

    setIsCheckingDuplicates(true)
    try {
      const result = await checkDuplicates(token, {
        ...(formData.isbn ? { isbn: formData.isbn } : {}),
        ...(formData.title ? { title: formData.title } : {}),
        ...(formData.author ? { author: formData.author } : {}),
        exclude_id: editingItem?.id,
      })
      setDuplicates(result.duplicates)
      if (result.has_duplicates) {
        setShowDuplicateWarning(true)
      }
    } catch {
      // Silent fail - don't block user
    } finally {
      setIsCheckingDuplicates(false)
    }
  }, [token, formData.isbn, formData.title, formData.author, editingItem?.id])

  // Trigger duplicate check when ISBN or title changes
  useEffect(() => {
    if (duplicateCheckTimeout.current) {
      clearTimeout(duplicateCheckTimeout.current)
    }
    if (formData.isbn || formData.title) {
      duplicateCheckTimeout.current = setTimeout(checkForDuplicates, 500)
    } else {
      setDuplicates([])
    }
    return () => {
      if (duplicateCheckTimeout.current) clearTimeout(duplicateCheckTimeout.current)
    }
  }, [formData.isbn, formData.title, formData.author, checkForDuplicates])

  // Z39.50 search
  const handleZ3950Search = async () => {
    if (!formData.isbn && !formData.title) {
      toast.error("Enter an ISBN or title to search")
      return
    }
    setIsSearchingZ3950(true)
    try {
      const result = await searchZ3950({
        ...(formData.isbn ? { isbn: formData.isbn } : {}),
        ...(formData.title ? { title: formData.title } : {}),
        ...(formData.author ? { author: formData.author } : {}),
        source: 'loc',
        max_results: 5,
      })
      setZ3950Results(result.results)
      if (result.results.length === 0) {
        toast(result.hint || "No records found in Library of Congress")
      }
    } catch {
      toast.error("Z39.50 search failed")
    } finally {
      setIsSearchingZ3950(false)
    }
  }

  // Import Z39.50 record into form
  const importZ3950Record = (record: Z3950SearchResult) => {
    setFormData(prev => ({
      ...prev,
      title: record.title || prev.title,
      author: record.author || prev.author,
      isbn: record.isbn || prev.isbn,
      publisher: record.publisher || prev.publisher,
      publication_year: record.publication_year?.toString() || prev.publication_year,
      description: record.description || prev.description,
      subjects: record.subjects?.join(", ") || prev.subjects,
    }))
    setShowZ3950Search(false)
    setZ3950Results([])
    toast.success("Record imported from Library of Congress")
  }

  // Fetch cover for current item
  const handleFetchCover = async () => {
    if (!token || !editingItem?.id) return
    setIsFetchingCover(true)
    try {
      const updated = await fetchCoverForItem(token, editingItem.id)
      if (updated.cover_url) {
        setFormData(prev => ({ ...prev, cover_url: updated.cover_url || "" }))
        toast.success("Cover fetched successfully")
      } else {
        toast("No cover found for this item")
      }
    } catch {
      toast.error("Failed to fetch cover")
    } finally {
      setIsFetchingCover(false)
    }
  }

  // Load images for the editing item
  const loadCatalogImages = useCallback(async (itemId: number) => {
    try {
      const result = await listCatalogImages(itemId)
      setCatalogImages(result.images)
    } catch {
      setCatalogImages([])
    }
  }, [])

  const handleImagesChanged = useCallback(() => {
    if (editingItem?.id) {
      loadCatalogImages(editingItem.id)
      // Also refresh the search results to pick up any image changes
      handleSearch(currentPage)
    }
  }, [editingItem?.id, loadCatalogImages, handleSearch, currentPage])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleSearch(1)
  }

  const openAddForm = () => {
    // Try to restore a saved draft
    const savedDraft = localStorage.getItem(CATALOGING_DRAFT_KEY)
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft) as FormData
        setFormData({ ...emptyForm, ...parsed })
        setDraftRestored(true)
        setShowZ3950Search(false) // Skip import panel if restoring draft
      } catch {
        setFormData(emptyForm)
        setDraftRestored(false)
        setShowZ3950Search(true)
      }
    } else {
      setFormData(emptyForm)
      setDraftRestored(false)
      setShowZ3950Search(true) // Show Z39.50 import by default for new items
    }
    setEditingItem(null)
    setDuplicates([])
    setShowDuplicateWarning(false)
    setShowAddForm(true)
  }

  const openEditForm = (item: CatalogItem) => {
    setFormData({
      title: item.title || "", author: item.author || "", isbn: item.isbn || "", item_type: item.item_type || "book",
      publication_year: item.publication_year?.toString() || "", publisher: item.publisher || "",
      description: item.description || "", subjects: item.subjects || "", location: item.location || "",
      barcode: item.barcode || "", status: item.status || "available", cover_url: item.cover_url || "",
      edition: (item as Record<string, unknown>).edition as string || "",
      page_count: (item as Record<string, unknown>).page_count ? String((item as Record<string, unknown>).page_count) : "",
      series_name: (item as Record<string, unknown>).series_name as string || "",
      series_number: (item as Record<string, unknown>).series_number as string || "",
      is_large_print: !!(item as Record<string, unknown>).is_large_print,
      director: item.director || "", actors: item.actors || "", runtime_minutes: item.runtime_minutes?.toString() || "",
      media_format: item.media_format || "", content_rating: item.content_rating || "",
      disc_count: item.disc_count?.toString() || "", studio: item.studio || "",
      artist: item.artist || "", track_count: item.track_count?.toString() || "", music_genre: item.music_genre || "",
      platform: item.platform || "", player_count: item.player_count || "", game_genre: item.game_genre || "",
      brand: item.brand || "", model_number: item.model_number || "", dimensions: item.dimensions || "",
      material: item.material || "", kit_contents: item.kit_contents || "",
    })
    setEditingItem(item)
    setCatalogImages(item.images || [])
    loadCatalogImages(item.id)
    setDuplicates([])
    setShowDuplicateWarning(false)
    setShowAddForm(true)
  }

  const closeForm = () => {
    setShowAddForm(false)
    setEditingItem(null)
    setFormData(emptyForm)
    setCatalogImages([])
    setDuplicates([])
    setShowDuplicateWarning(false)
    setShowZ3950Search(false)
    setZ3950Results([])
    setDraftRestored(false)
    localStorage.removeItem(CATALOGING_DRAFT_KEY)
  }

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const target = e.target
    const { name } = target
    const value = target instanceof HTMLInputElement && target.type === 'checkbox' ? target.checked : target.value
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleGenerateBarcode = () => {
    const charset = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    const randomChars = Array.from({ length: 8 }, () => {
      const randomIndex = Math.floor(Math.random() * charset.length)
      return charset[randomIndex]
    }).join("")

    setFormData((prev) => ({ ...prev, barcode: `LSC-${randomChars}` }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token) return
    if (!formData.title.trim()) {
      toast.error("Title is required")
      return
    }

    // Warn about duplicates but allow proceeding
    if (duplicates.length > 0 && !showDuplicateWarning) {
      setShowDuplicateWarning(true)
      return
    }

    setIsSaving(true)
    try {
      const payload: CatalogItemCreate = { title: formData.title.trim(), item_type: formData.item_type }
      if (formData.author.trim()) payload.author = formData.author.trim()
      if (formData.isbn.trim()) payload.isbn = formData.isbn.trim()
      if (formData.publication_year) payload.publication_year = parseInt(formData.publication_year)
      if (formData.publisher.trim()) payload.publisher = formData.publisher.trim()
      if (formData.description.trim()) payload.description = formData.description.trim()
      if (formData.subjects.trim()) payload.subjects = formData.subjects.trim()
      if (formData.location.trim()) payload.location = formData.location.trim()
      if (formData.barcode.trim()) payload.barcode = formData.barcode.trim()
      if (formData.status) payload.status = formData.status
      if (formData.cover_url.trim()) payload.cover_url = formData.cover_url.trim()
      if (formData.edition.trim()) payload.edition = formData.edition.trim()
      if (formData.page_count) payload.page_count = parseInt(formData.page_count)
      if (formData.series_name.trim()) payload.series_name = formData.series_name.trim()
      if (formData.series_number.trim()) payload.series_number = formData.series_number.trim()
      if (formData.is_large_print) payload.is_large_print = true
      if (formData.director.trim()) payload.director = formData.director.trim()
      if (formData.actors.trim()) payload.actors = formData.actors.trim()
      if (formData.runtime_minutes) payload.runtime_minutes = parseInt(formData.runtime_minutes)
      if (formData.media_format) payload.media_format = formData.media_format
      if (formData.content_rating) payload.content_rating = formData.content_rating
      if (formData.disc_count) payload.disc_count = parseInt(formData.disc_count)
      if (formData.studio.trim()) payload.studio = formData.studio.trim()
      if (formData.artist.trim()) payload.artist = formData.artist.trim()
      if (formData.track_count) payload.track_count = parseInt(formData.track_count)
      if (formData.music_genre.trim()) payload.music_genre = formData.music_genre.trim()
      if (formData.platform.trim()) payload.platform = formData.platform.trim()
      if (formData.player_count.trim()) payload.player_count = formData.player_count.trim()
      if (formData.game_genre.trim()) payload.game_genre = formData.game_genre.trim()
      if (formData.brand.trim()) payload.brand = formData.brand.trim()
      if (formData.model_number.trim()) payload.model_number = formData.model_number.trim()
      if (formData.dimensions.trim()) payload.dimensions = formData.dimensions.trim()
      if (formData.material.trim()) payload.material = formData.material.trim()
      if (formData.kit_contents.trim()) payload.kit_contents = formData.kit_contents.trim()

      if (editingItem) {
        await updateCatalogItem(token, editingItem.id, payload)
        toast.success("Item updated")
      } else {
        await createCatalogItem(token, payload)
        toast.success("Item created")
      }
      closeForm()
      handleSearch(currentPage)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!token || !deleteConfirm) return
    setIsDeleting(true)
    try {
      await deleteCatalogItem(token, deleteConfirm.id)
      toast.success("Item deleted")
      setDeleteConfirm(null)
      handleSearch(currentPage)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed")
    } finally {
      setIsDeleting(false)
    }
  }

  // Bulk modal submit handler
  const handleBulkModalSubmit = async () => {
    if (!bulkModal || !bulkModalValue.trim() || !token) return
    setIsBulkUpdating(true)
    try {
      const updatePayload = bulkModal.type === 'status'
        ? { status: bulkModalValue }
        : { location: bulkModalValue.trim() }
      const result = await bulkUpdateCatalogItems(token, bulkModal.ids, updatePayload)
      await handleSearch(currentPage)
      if (result.failure_count === 0) {
        toast.success(`Updated ${result.success_count} items`)
      } else {
        toast.error(`${result.failure_count} items failed to update`)
      }
    } catch {
      toast.error("Bulk update failed")
    } finally {
      setIsBulkUpdating(false)
      setBulkModal(null)
      setBulkModalValue("")
    }
  }

  // Bulk actions
  const bulkActions: BulkAction[] = [
    {
      id: 'change-status',
      label: 'Change Status',
      icon: <Tag className="w-4 h-4" />,
      description: 'Update status for selected items',
      onExecute: async (ids) => {
        setBulkModal({ type: 'status', ids })
        setBulkModalValue("")
        return { success: true, successCount: 0, failureCount: 0, message: "Select a status" }
      },
      confirmMessage: (count) => `Change status for ${count} selected items?`,
    },
    {
      id: 'change-location',
      label: 'Change Location',
      icon: <MapPin className="w-4 h-4" />,
      description: 'Update location for selected items',
      onExecute: async (ids) => {
        setBulkModal({ type: 'location', ids })
        setBulkModalValue("")
        return { success: true, successCount: 0, failureCount: 0, message: "Enter a location" }
      },
    },
  ]

  const getTypeIcon = (type: string) => {
    const f = ITEM_TYPES.find((t) => t.value === type)
    const I = f?.icon || Package
    return <I aria-hidden="true" className="w-4 h-4" />
  }

  const getStatusBadge = (status: string) => {
    const f = ITEM_STATUSES.find((s) => s.value === status)
    const label = f?.label || status
    const group = f?.group || "Available"
    const c = group === "Available" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
      : group === "Circulation" ? "bg-earth-100 text-lsc-orange dark:bg-earth-800/30 dark:text-lsc-orange-light"
      : group === "Acquisitions" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
      : group === "Lost" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
      : group === "Collection" ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400"
      : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
    return <span className={`px-2 py-0.5 text-xs font-medium rounded ${c}`}>{label}</span>
  }

  if (authLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" /></div>
  if (!user || user.role === "PATRON") return <></>

  return (
    <StaffLayout title="Catalog Management" subtitle="Add, edit, and manage library items">
          <div className="flex items-center justify-end">
            <button onClick={openAddForm} className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl font-medium transition-colors">
              <Plus aria-hidden="true" className="w-4 h-4" />Add Item
            </button>
          </div>

          <WorkflowNextStep
            currentStage="Cataloging"
            nextStage="Circulation"
            hint="Cataloged items are ready for the shelves."
            nextPath="/staff/circulation"
            prevStage="Acquisitions"
            prevPath="/staff/acquisition"
          />

          {/* Search */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, author, ISBN, or barcode..."
                aria-label="Search by title, author, ISBN, or barcode"
                className="flex-1 px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:outline-none" />
              <button type="submit" disabled={isSearching}
                className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-xl font-medium flex items-center gap-2 transition-colors">
                {isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}
                Search
              </button>
            </form>
          </div>

          {/* Bulk Operations */}
          {searchResults && searchResults.items.length > 0 && (
            <BulkOperationsPanel
              selectedIds={selectedIds}
              totalItems={searchResults.total}
              actions={bulkActions}
              onSelectionChange={setSelectedIds}
              allItemIds={searchResults.items.map(item => item.id)}
              pageItemIds={searchResults.items.map(item => item.id)}
              itemLabel="items"
              showSelectionBadge={true}
            />
          )}

          {/* Results Table */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-lsc-cream dark:bg-lsc-brown/50">
                  <tr>
                    <th className="px-4 py-3 text-left w-10">
                      <input type="checkbox"
                        checked={searchResults?.items.length === selectedCount && selectedCount > 0}
                        onChange={(e) => {
                          if (e.target.checked && searchResults) {
                            setSelectedIds(searchResults.items.map(i => i.id))
                          } else {
                            setSelectedIds([])
                          }
                        }}
                        className="rounded border-lsc-border dark:border-earth-700"
                      />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Title</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Author</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Type</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">ISBN/Barcode</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/80 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                  {isSearching ? (
                    <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange mx-auto" /></td></tr>
                  ) : !searchResults || searchResults.items.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-12 text-center text-lsc-dark/70 dark:text-lsc-cream/70">No items found</td></tr>
                  ) : searchResults.items.map((item) => (
                    <tr key={item.id} className={`hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 ${isSelected(item.id) ? 'bg-lsc-orange/5 dark:bg-lsc-orange/10' : ''}`}>
                      <td className="px-4 py-3">
                        <input type="checkbox" checked={isSelected(item.id)} onChange={() => toggleSelection(item.id)}
                          className="rounded border-lsc-border dark:border-earth-700" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {item.cover_url && (
                            <img src={item.cover_url} alt={`Cover of ${item.title}`} className="w-8 h-10 object-cover rounded shadow-sm" />
                          )}
                          <div>
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate max-w-xs">{item.title}</p>
                            {item.publication_year && <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{item.publication_year}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/80 truncate max-w-xs">{item.author || "-"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
                          {getTypeIcon(item.item_type)}
                          <span className="text-sm">{ITEM_TYPES.find((t) => t.value === item.item_type)?.label || item.item_type}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">{getStatusBadge(item.status)}</td>
                      <td className="px-4 py-3 font-mono text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{item.isbn || item.barcode || "-"}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => openEditForm(item)} className="p-2 text-lsc-dark/70 hover:text-lsc-orange dark:text-lsc-cream/70 dark:hover:text-lsc-orange hover:bg-lsc-cream dark:hover:bg-lsc-dark/20 rounded-xl" title="Edit">
                            <Edit aria-hidden="true" className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleteConfirm(item)} className="p-2 text-lsc-dark/70 hover:text-red-600 dark:text-lsc-cream/70 dark:hover:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-xl" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {searchResults && searchResults.pages > 1 && (
              <div className="px-4 py-3 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between">
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Page {currentPage} of {searchResults.pages} ({searchResults.total} items)</p>
                <div className="flex items-center gap-2">
                  <button onClick={() => handleSearch(currentPage - 1)} disabled={currentPage <= 1} className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 disabled:opacity-50 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-lg">
                    <ChevronLeft aria-hidden="true" className="w-5 h-5" />
                  </button>
                  <button onClick={() => handleSearch(currentPage + 1)} disabled={currentPage >= searchResults.pages} className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 disabled:opacity-50 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-lg">
                    <ChevronRight aria-hidden="true" className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </div>

      {/* Add/Edit Form Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between z-10">
              <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{editingItem ? "Edit Item" : "Add New Item"}</h2>
              <button onClick={closeForm} className="p-2 text-lsc-dark/70 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-lsc-border rounded-xl focus:outline-none focus:ring-2 focus:ring-lsc-orange">
                <X aria-hidden="true" className="w-5 h-5" />
              </button>
            </div>

            {/* Z39.50 Import Panel */}
            {showZ3950Search && !editingItem && (
              <div className="px-6 py-5 bg-earth-50 dark:bg-earth-800/20 border-b border-earth-200 dark:border-earth-700">
                <div className="flex items-center gap-2 mb-2">
                  <Library className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                  <h3 className="text-lg font-semibold text-earth-800 dark:text-lsc-orange-light/80">
                    Import from Library of Congress
                  </h3>
                </div>
                <p className="text-sm text-lsc-orange dark:text-lsc-orange-light mb-4">
                  Save time by importing catalog data. Enter an ISBN or title to search.
                </p>

                {/* Quick search within the import panel */}
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={formData.isbn || formData.title}
                    onChange={(e) => {
                      const val = e.target.value
                      // If it looks like an ISBN (digits/dashes), put it in isbn; otherwise title
                      if (/^[\d\-X]+$/.test(val.replace(/\s/g, ''))) {
                        setFormData(prev => ({ ...prev, isbn: val, title: '' }))
                      } else {
                        setFormData(prev => ({ ...prev, title: val, isbn: '' }))
                      }
                    }}
                    placeholder="Enter ISBN (e.g., 978-0-123456-78-9) or title..."
                    className="flex-1 px-4 py-2.5 rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:outline-none"
                    autoFocus
                  />
                  <button onClick={handleZ3950Search} disabled={isSearchingZ3950 || (!formData.isbn && !formData.title)}
                    className="px-4 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-earth-400 text-white rounded-lg flex items-center gap-2 font-medium transition-colors">
                    {isSearchingZ3950 ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search className="w-4 h-4" />}
                    Search
                  </button>
                </div>

                {z3950Results.length > 0 && (
                  <div className="space-y-2 max-h-48 overflow-y-auto mb-3">
                    {z3950Results.map((record, idx) => (
                      <div key={idx} className="p-3 bg-white dark:bg-earth-800 rounded-lg flex items-start justify-between gap-3 border border-earth-200 dark:border-earth-700">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{record.title}</p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            {record.author} {record.publication_year && `(${record.publication_year})`}{record.edition && ` — ${record.edition}`}
                          </p>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                            {[record.publisher, record.isbn && `ISBN: ${record.isbn}`, record.lc_call_number].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <button onClick={() => importZ3950Record(record)}
                          className="px-3 py-1.5 text-sm bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg flex items-center gap-1 flex-shrink-0 transition-colors">
                          <Check className="w-3 h-3" />
                          Import
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowZ3950Search(false)}
                  className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:underline"
                >
                  Skip, enter details manually
                </button>
              </div>
            )}

            {/* Duplicate Warning */}
            {duplicates.length > 0 && (
              <div className="px-6 py-4 bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-amber-800 dark:text-amber-300">Potential Duplicate{duplicates.length > 1 ? 's' : ''} Found</p>
                    <p className="text-sm text-amber-700 dark:text-amber-400 mb-2">
                      {duplicates.length} existing item{duplicates.length > 1 ? 's match' : ' matches'} your entry. Review before saving.
                    </p>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {duplicates.map(dup => (
                        <div key={dup.id} className="flex items-center justify-between p-2 bg-white dark:bg-earth-800 rounded border border-amber-200 dark:border-amber-700">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate">{dup.title}</p>
                            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                              {dup.author} {dup.isbn && `| ISBN: ${dup.isbn}`} | {Math.round(dup.match_confidence * 100)}% match ({dup.match_type})
                            </p>
                          </div>
                          <a href={`/catalog/${dup.id}`} target="_blank" rel="noopener noreferrer"
                            className="p-1.5 text-amber-600 hover:text-amber-700 dark:text-amber-400">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                      ))}
                    </div>
                    {showDuplicateWarning && (
                      <p className="mt-2 text-sm text-amber-800 dark:text-amber-300 font-medium">
                        Click Save again to create anyway, or modify your entry.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Draft restored notice */}
              {draftRestored && (
                <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <p className="text-sm text-green-800 dark:text-green-300 flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    Draft restored from your last session.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFormData(emptyForm)
                      setDraftRestored(false)
                      setShowZ3950Search(true)
                      localStorage.removeItem(CATALOGING_DRAFT_KEY)
                    }}
                    className="text-sm text-green-700 dark:text-green-400 hover:underline font-medium"
                  >
                    Discard draft
                  </button>
                </div>
              )}

              {/* Re-open import option */}
              {!showZ3950Search && !editingItem && (
                <button
                  type="button"
                  onClick={() => setShowZ3950Search(true)}
                  className="flex items-center gap-2 text-sm text-lsc-orange dark:text-lsc-orange-light hover:underline"
                >
                  <Library className="w-4 h-4" />
                  Import from Library of Congress instead
                </button>
              )}

              {/* Cover Preview */}
              {(editingItem || formData.cover_url) && (
                <div className="flex items-start gap-4 p-4 bg-lsc-cream/50 dark:bg-lsc-brown/20 rounded-xl">
                  {formData.cover_url ? (
                    <img src={formData.cover_url} alt="Cover preview" className="w-20 h-28 object-cover rounded shadow-sm" />
                  ) : (
                    <div className="w-20 h-28 bg-lsc-border dark:bg-earth-700 rounded flex items-center justify-center">
                      <Image className="w-8 h-8 text-lsc-dark/30 dark:text-lsc-cream/30" />
                    </div>
                  )}
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Cover Image URL</label>
                    <input type="url" name="cover_url" value={formData.cover_url} onChange={handleFormChange}
                      className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange text-sm"
                      placeholder="https://example.com/cover.jpg" />
                    {editingItem && (
                      <button type="button" onClick={handleFetchCover} disabled={isFetchingCover}
                        className="mt-2 px-3 py-1.5 text-sm bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-border dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg flex items-center gap-2 transition-colors">
                        {isFetchingCover ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                        Auto-fetch Cover
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Image Upload */}
              {editingItem && token && (
                <div className="p-4 bg-lsc-cream/50 dark:bg-lsc-brown/20 rounded-xl">
                  <CatalogImageUpload
                    itemId={editingItem.id}
                    images={catalogImages}
                    token={token}
                    onImagesChanged={handleImagesChanged}
                  />
                </div>
              )}

              {/* Essential Fields */}
              <fieldset className="border border-lsc-border dark:border-earth-700 rounded-xl p-4">
                <legend className="text-sm font-semibold text-lsc-orange px-2">Essential</legend>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Title *</label>
                    <input type="text" name="title" value={formData.title} onChange={handleFormChange}
                      className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Author</label>
                    <input type="text" name="author" value={formData.author} onChange={handleFormChange}
                      className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">ISBN</label>
                    <div className="relative">
                      <input type="text" name="isbn" value={formData.isbn} onChange={handleFormChange}
                        className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream font-mono focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                        placeholder="978-0-123456-78-9" />
                      {isCheckingDuplicates && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          <Loader2 className="w-4 h-4 motion-safe:animate-spin text-lsc-orange" />
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Type</label>
                    <select name="item_type" value={formData.item_type} onChange={handleFormChange}
                      className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange">
                      {ITEM_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Status</label>
                    <select name="status" value={formData.status} onChange={handleFormChange}
                      className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange">
                      {["Available", "Circulation", "Acquisitions", "Lost", "Damaged", "Collection"].map(group => (
                        <optgroup key={group} label={group}>
                          {ITEM_STATUSES.filter(s => s.group === group).map((s) => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                </div>
              </fieldset>

              {/* Physical / Location Details */}
              <details className="border border-lsc-border dark:border-earth-700 rounded-xl" open={!!editingItem || !!formData.barcode || !!formData.location}>
                <summary className="text-sm font-semibold text-lsc-orange px-4 py-3 cursor-pointer hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 rounded-xl select-none">
                  Physical &amp; Location Details
                </summary>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 px-4 pb-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Location</label>
                    <input type="text" name="location" value={formData.location} onChange={handleFormChange}
                      className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" placeholder="e.g., Shelf A3" />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80">Barcode</label>
                      <button
                        type="button"
                        onClick={handleGenerateBarcode}
                        className="text-xs font-medium text-lsc-orange hover:text-lsc-orange/80"
                      >
                        Auto-generate
                      </button>
                    </div>
                    <input type="text" name="barcode" value={formData.barcode} onChange={handleFormChange}
                      className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream font-mono focus:outline-none focus:ring-2 focus:ring-lsc-orange" />
                    {formData.barcode.trim() && (
                      <div className="mt-3 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-cream/30 dark:bg-earth-700/30 p-3">
                        <p className="mb-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Print preview</p>
                        <PrintableBarcode value={formData.barcode.trim()} format="code128" width={240} height={60} />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Year</label>
                    <input type="number" name="publication_year" value={formData.publication_year} onChange={handleFormChange}
                      className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" placeholder="2024" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Publisher</label>
                    <input type="text" name="publisher" value={formData.publisher} onChange={handleFormChange}
                      className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" />
                  </div>
                </div>
              </details>

              {/* Description & Subjects */}
              <details className="border border-lsc-border dark:border-earth-700 rounded-xl" open={!!editingItem || !!formData.description || !!formData.subjects}>
                <summary className="text-sm font-semibold text-lsc-orange px-4 py-3 cursor-pointer hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 rounded-xl select-none">
                  Description &amp; Subjects
                </summary>
                <div className="grid grid-cols-1 gap-4 px-4 pb-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Subjects</label>
                    <input type="text" name="subjects" value={formData.subjects} onChange={handleFormChange}
                      className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange"
                      placeholder="Fiction, Mystery, Thriller (comma-separated)" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Description</label>
                    <textarea name="description" value={formData.description} onChange={handleFormChange} rows={3}
                      className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream resize-none focus:outline-none focus:ring-2 focus:ring-lsc-orange" />
                  </div>
                </div>
              </details>

              {/* Media-specific Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* Multimedia fields - DVD/Blu-ray */}
                {(formData.item_type === "dvd" || formData.item_type === "bluray") && (<>
                  <div className="md:col-span-2 pt-4 border-t border-lsc-border dark:border-earth-700"><p className="text-sm font-semibold text-lsc-orange">DVD/Blu-ray Details</p></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Director</label><input type="text" name="director" value={formData.director} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Studio</label><input type="text" name="studio" value={formData.studio} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div className="md:col-span-2"><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Cast</label><input type="text" name="actors" value={formData.actors} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" placeholder="Comma-separated" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Runtime (min)</label><input type="number" name="runtime_minutes" value={formData.runtime_minutes} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Rating</label><select name="content_rating" value={formData.content_rating} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange"><option value="">Select...</option><option value="G">G</option><option value="PG">PG</option><option value="PG-13">PG-13</option><option value="R">R</option><option value="NC-17">NC-17</option><option value="Unrated">Unrated</option></select></div>
                </>)}

                {/* Multimedia fields - CD/Vinyl */}
                {(formData.item_type === "cd" || formData.item_type === "vinyl") && (<>
                  <div className="md:col-span-2 pt-4 border-t border-lsc-border dark:border-earth-700"><p className="text-sm font-semibold text-lsc-orange">Music Details</p></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Artist</label><input type="text" name="artist" value={formData.artist} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Genre</label><input type="text" name="music_genre" value={formData.music_genre} onChange={handleFormChange} placeholder="Rock, Jazz, etc." className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Tracks</label><input type="number" name="track_count" value={formData.track_count} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Content</label><select name="content_rating" value={formData.content_rating} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange"><option value="">Select...</option><option value="Explicit">Explicit</option><option value="Clean">Clean</option></select></div>
                </>)}

                {/* Multimedia fields - Games */}
                {formData.item_type === "game" && (<>
                  <div className="md:col-span-2 pt-4 border-t border-lsc-border dark:border-earth-700"><p className="text-sm font-semibold text-lsc-orange">Game Details</p></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Platform</label><input type="text" name="platform" value={formData.platform} onChange={handleFormChange} placeholder="PS5, Switch, etc." className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Genre</label><input type="text" name="game_genre" value={formData.game_genre} onChange={handleFormChange} placeholder="Action, RPG, etc." className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Players</label><input type="text" name="player_count" value={formData.player_count} onChange={handleFormChange} placeholder="1-4 players" className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">ESRB</label><select name="content_rating" value={formData.content_rating} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange"><option value="">Select...</option><option value="E">E - Everyone</option><option value="E10+">E10+</option><option value="T">T - Teen</option><option value="M">M - Mature</option></select></div>
                </>)}

                {/* Multimedia fields - Equipment/Kits */}
                {(formData.item_type === "equipment" || formData.item_type === "kit") && (<>
                  <div className="md:col-span-2 pt-4 border-t border-lsc-border dark:border-earth-700"><p className="text-sm font-semibold text-lsc-orange">{formData.item_type === "kit" ? "Kit" : "Equipment"} Details</p></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Brand</label><input type="text" name="brand" value={formData.brand} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Model</label><input type="text" name="model_number" value={formData.model_number} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Dimensions</label><input type="text" name="dimensions" value={formData.dimensions} onChange={handleFormChange} placeholder="e.g., 12x9x3 in" className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  <div><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Material</label><input type="text" name="material" value={formData.material} onChange={handleFormChange} className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  {formData.item_type === "kit" && (
                    <div className="md:col-span-2"><label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">Kit Contents</label><textarea name="kit_contents" value={formData.kit_contents} onChange={handleFormChange} rows={3} placeholder="List items in kit..." className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream resize-none focus:outline-none focus:ring-2 focus:ring-lsc-orange" /></div>
                  )}
                </>)}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
                <button type="button" onClick={closeForm}
                  className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={isSaving}
                  className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-xl font-medium flex items-center gap-2 transition-colors">
                  {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Check aria-hidden="true" className="w-4 h-4" />}
                  {editingItem ? "Update" : "Create"}
                  {duplicates.length > 0 && !editingItem && " Anyway"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <AlertTriangle aria-hidden="true" className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Delete Item</h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">Delete "{deleteConfirm.title}"? This cannot be undone.</p>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-xl font-medium transition-colors">
                Cancel
              </button>
              <button onClick={handleDelete} disabled={isDeleting}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl font-medium flex items-center gap-2 transition-colors">
                {isDeleting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Action Modal (replaces window.prompt) */}
      {bulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-6">
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
              {bulkModal.type === 'status' ? 'Change Status' : 'Change Location'}
            </h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              Updating {bulkModal.ids.length} selected item{bulkModal.ids.length !== 1 ? 's' : ''}
            </p>

            {bulkModal.type === 'status' ? (
              <div>
                <label htmlFor="bulk-status" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  New Status
                </label>
                <select
                  id="bulk-status"
                  value={bulkModalValue}
                  onChange={(e) => setBulkModalValue(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  autoFocus
                >
                  <option value="">Select a status...</option>
                  {ITEM_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="bulk-location" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  New Location
                </label>
                <input
                  id="bulk-location"
                  type="text"
                  value={bulkModalValue}
                  onChange={(e) => setBulkModalValue(e.target.value)}
                  placeholder="e.g., Main Library, Children's Section"
                  className="w-full px-4 py-2.5 rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  maxLength={100}
                  autoFocus
                />
              </div>
            )}

            <div className="flex gap-3 justify-end mt-6">
              <button
                onClick={() => { setBulkModal(null); setBulkModalValue("") }}
                className="px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkModalSubmit}
                disabled={!bulkModalValue.trim() || isBulkUpdating}
                className="px-4 py-2 rounded-xl bg-lsc-orange hover:bg-lsc-orange/90 disabled:opacity-50 text-white font-medium flex items-center gap-2 transition-colors"
              >
                {isBulkUpdating ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Check className="w-4 h-4" />}
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </StaffLayout>
  )
}
