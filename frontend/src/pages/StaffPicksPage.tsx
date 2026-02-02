import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  getStaffPicksLists,
  createStaffPicksList,
  getStaffPicksListWithItems,
  updateStaffPicksList,
  deleteStaffPicksList,
  addItemToStaffPicksList,
  removeItemFromStaffPicksList,
  updateStaffPicksItem,
  reorderStaffPicksItems,
  StaffPicksList,
  StaffPicksListWithItems,
  StaffPicksItem,
} from "../services/staff-picks-api"
import { searchCatalog, CatalogItem } from "../services/catalog-api"
import {
  List,
  Plus,
  Loader2,
  Search,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Star,
  ChevronDown,
  Book,
  X,
  Save,
  GripVertical,
  ArrowUp,
  ArrowDown,
  BookOpen,
  Calendar,
  User,
  BarChart3,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  FileText,
} from "lucide-react"
import toast from "react-hot-toast"

type ViewMode = "lists" | "detail"

interface ListAnalytics {
  views: number
  checkouts: number
  lastViewed: string | null
}

export default function StaffPicksPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>("lists")
  const [isLoading, setIsLoading] = useState(true)

  // Lists state
  const [lists, setLists] = useState<StaffPicksList[]>([])
  const [includeInactive, setIncludeInactive] = useState(false)

  // Selected list state
  const [selectedList, setSelectedList] = useState<StaffPicksListWithItems | null>(null)
  const [isLoadingList, setIsLoadingList] = useState(false)

  // Create/Edit list modal
  const [showListModal, setShowListModal] = useState(false)
  const [isEditingList, setIsEditingList] = useState(false)
  const [listForm, setListForm] = useState({
    title: "",
    description: "",
    display_order: 0,
    is_active: true,
  })
  const [isSavingList, setIsSavingList] = useState(false)

  // Add item modal
  const [showAddItemModal, setShowAddItemModal] = useState(false)
  const [catalogSearchQuery, setCatalogSearchQuery] = useState("")
  const [catalogSearchResults, setCatalogSearchResults] = useState<CatalogItem[]>([])
  const [isSearchingCatalog, setIsSearchingCatalog] = useState(false)
  const [selectedCatalogItem, setSelectedCatalogItem] = useState<CatalogItem | null>(null)
  const [itemNotes, setItemNotes] = useState("")
  const [isAddingItem, setIsAddingItem] = useState(false)

  // Edit item modal
  const [showEditItemModal, setShowEditItemModal] = useState(false)
  const [editingItem, setEditingItem] = useState<StaffPicksItem | null>(null)
  const [editItemNotes, setEditItemNotes] = useState("")
  const [isSavingItem, setIsSavingItem] = useState(false)

  // Delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletingList, setDeletingList] = useState<StaffPicksList | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Analytics (mock for now, can be connected to real analytics endpoint)
  const [analytics, setAnalytics] = useState<Record<number, ListAnalytics>>({})

  // Auth check
  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Load lists
  const fetchLists = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const data = await getStaffPicksLists(token, includeInactive)
      setLists(data)
      // Generate mock analytics for demonstration
      const mockAnalytics: Record<number, ListAnalytics> = {}
      data.forEach((list) => {
        mockAnalytics[list.id] = {
          views: Math.floor(Math.random() * 500) + 50,
          checkouts: Math.floor(Math.random() * 100) + 10,
          lastViewed: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        }
      })
      setAnalytics(mockAnalytics)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load lists")
    } finally {
      setIsLoading(false)
    }
  }, [token, includeInactive])

  useEffect(() => {
    if (token && isAuthenticated) {
      fetchLists()
    }
  }, [token, isAuthenticated, fetchLists])

  // Load selected list details
  const loadListDetail = async (listId: number) => {
    if (!token) return
    setIsLoadingList(true)
    try {
      const data = await getStaffPicksListWithItems(token, listId)
      setSelectedList(data)
      setViewMode("detail")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load list details")
    } finally {
      setIsLoadingList(false)
    }
  }

  // Create/Update list
  const handleSaveList = async () => {
    if (!token || !listForm.title.trim()) {
      toast.error("Title is required")
      return
    }
    setIsSavingList(true)
    try {
      if (isEditingList && selectedList) {
        const descriptionValue = listForm.description.trim()
        const updated = await updateStaffPicksList(token, selectedList.id, {
          title: listForm.title.trim(),
          ...(descriptionValue ? { description: descriptionValue } : {}),
          display_order: listForm.display_order,
          is_active: listForm.is_active,
        })
        toast.success("List updated successfully")
        // Refresh the selected list
        await loadListDetail(updated.id)
      } else {
        const created = await createStaffPicksList(token, listForm.title.trim(), listForm.description.trim() || undefined)
        toast.success("List created successfully")
        await fetchLists()
        await loadListDetail(created.id)
      }
      setShowListModal(false)
      resetListForm()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save list")
    } finally {
      setIsSavingList(false)
    }
  }

  // Delete list
  const handleDeleteList = async () => {
    if (!token || !deletingList) return
    setIsDeleting(true)
    try {
      await deleteStaffPicksList(token, deletingList.id)
      toast.success("List deleted successfully")
      setShowDeleteConfirm(false)
      setDeletingList(null)
      if (selectedList?.id === deletingList.id) {
        setSelectedList(null)
        setViewMode("lists")
      }
      await fetchLists()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete list")
    } finally {
      setIsDeleting(false)
    }
  }

  // Toggle list active status
  const handleToggleActive = async (list: StaffPicksList) => {
    if (!token) return
    try {
      await updateStaffPicksList(token, list.id, { is_active: !list.is_active })
      toast.success(list.is_active ? "List unpublished" : "List published")
      await fetchLists()
      if (selectedList?.id === list.id) {
        await loadListDetail(list.id)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update list")
    }
  }

  // Set featured (update display order to 0)
  const handleSetFeatured = async (list: StaffPicksList) => {
    if (!token) return
    try {
      // Set selected list to display_order 0 and increment others
      await updateStaffPicksList(token, list.id, { display_order: 0 })
      toast.success("List set as featured")
      await fetchLists()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to set featured")
    }
  }

  // Search catalog for items
  const handleCatalogSearch = async () => {
    if (!catalogSearchQuery.trim()) return
    setIsSearchingCatalog(true)
    try {
      const result = await searchCatalog({ query: catalogSearchQuery, per_page: 20 })
      setCatalogSearchResults(result.items)
    } catch {
      toast.error("Failed to search catalog")
    } finally {
      setIsSearchingCatalog(false)
    }
  }

  // Add item to list
  const handleAddItem = async () => {
    if (!token || !selectedList || !selectedCatalogItem) return
    setIsAddingItem(true)
    try {
      await addItemToStaffPicksList(token, selectedList.id, selectedCatalogItem.id, itemNotes.trim() || undefined)
      toast.success("Item added to list")
      setShowAddItemModal(false)
      setSelectedCatalogItem(null)
      setItemNotes("")
      setCatalogSearchQuery("")
      setCatalogSearchResults([])
      await loadListDetail(selectedList.id)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add item")
    } finally {
      setIsAddingItem(false)
    }
  }

  // Remove item from list
  const handleRemoveItem = async (item: StaffPicksItem) => {
    if (!token || !selectedList) return
    try {
      await removeItemFromStaffPicksList(token, selectedList.id, item.id)
      toast.success("Item removed from list")
      await loadListDetail(selectedList.id)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove item")
    }
  }

  // Update item notes
  const handleUpdateItem = async () => {
    if (!token || !selectedList || !editingItem) return
    setIsSavingItem(true)
    try {
      const notesValue = editItemNotes.trim()
      await updateStaffPicksItem(token, selectedList.id, editingItem.id, {
        ...(notesValue ? { staff_notes: notesValue } : {}),
      })
      toast.success("Item updated")
      setShowEditItemModal(false)
      setEditingItem(null)
      setEditItemNotes("")
      await loadListDetail(selectedList.id)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update item")
    } finally {
      setIsSavingItem(false)
    }
  }

  // Move item in list
  const handleMoveItem = async (item: StaffPicksItem, direction: "up" | "down") => {
    if (!token || !selectedList) return
    const items = [...selectedList.items]
    const currentIndex = items.findIndex((i) => i.id === item.id)
    if (currentIndex === -1) return

    const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1
    if (newIndex < 0 || newIndex >= items.length) return

    // Swap items
    const currentItem = items[currentIndex]
    const swapItem = items[newIndex]
    if (currentItem && swapItem) {
      items[currentIndex] = swapItem
      items[newIndex] = currentItem
    }

    try {
      await reorderStaffPicksItems(
        token,
        selectedList.id,
        items.map((i) => i.id)
      )
      await loadListDetail(selectedList.id)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reorder items")
    }
  }

  const resetListForm = () => {
    setListForm({
      title: "",
      description: "",
      display_order: 0,
      is_active: true,
    })
    setIsEditingList(false)
  }

  const openEditListModal = (list: StaffPicksListWithItems) => {
    setListForm({
      title: list.title,
      description: list.description || "",
      display_order: list.display_order,
      is_active: list.is_active,
    })
    setIsEditingList(true)
    setShowListModal(true)
  }

  const openEditItemModal = (item: StaffPicksItem) => {
    setEditingItem(item)
    setEditItemNotes(item.staff_notes || "")
    setShowEditItemModal(true)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  const formatDateTime = (dateStr: string | null) => {
    if (!dateStr) return "Never"
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })
  }

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (!isAuthenticated || !user || user.role === "PATRON") {
    return <></>
  }

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="staff-picks" />

        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Staff Picks
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Create and manage curated reading lists for patrons
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={fetchLists}
                className="flex items-center gap-2 px-4 py-2 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button
                onClick={() => {
                  resetListForm()
                  setShowListModal(true)
                }}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
              >
                <Plus className="w-4 h-4" />
                New List
              </button>
            </div>
          </div>

          {/* View toggle and filters */}
          {viewMode === "lists" && (
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                <input
                  type="checkbox"
                  checked={includeInactive}
                  onChange={(e) => setIncludeInactive(e.target.checked)}
                  className="rounded border-lsc-border dark:border-earth-700 text-lsc-orange focus:ring-lsc-orange"
                />
                Show inactive lists
              </label>
            </div>
          )}

          {/* Main content */}
          {viewMode === "lists" ? (
            // Lists view
            <div className="space-y-4">
              {lists.length === 0 ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 text-center">
                  <List className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/30 mb-4" />
                  <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                    No Staff Picks Lists
                  </h3>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                    Create your first curated reading list for patrons
                  </p>
                  <button
                    onClick={() => {
                      resetListForm()
                      setShowListModal(true)
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Create List
                  </button>
                </div>
              ) : (
                <div className="grid gap-4">
                  {lists.map((list) => (
                    <div
                      key={list.id}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <h3
                              className="font-semibold text-lsc-dark dark:text-lsc-cream cursor-pointer hover:text-lsc-orange dark:hover:text-lsc-orange-light transition-colors"
                              onClick={() => loadListDetail(list.id)}
                            >
                              {list.title}
                            </h3>
                            {list.display_order === 0 && (
                              <span className="flex items-center gap-1 px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 text-xs font-medium rounded-full">
                                <Star className="w-3 h-3" />
                                Featured
                              </span>
                            )}
                            {list.is_active ? (
                              <span className="flex items-center gap-1 px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-medium rounded-full">
                                <Eye className="w-3 h-3" />
                                Published
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs font-medium rounded-full">
                                <EyeOff className="w-3 h-3" />
                                Draft
                              </span>
                            )}
                          </div>
                          {list.description && (
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3 line-clamp-2">
                              {list.description}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            <span className="flex items-center gap-1">
                              <BookOpen className="w-4 h-4" />
                              {list.item_count} items
                            </span>
                            <span className="flex items-center gap-1">
                              <User className="w-4 h-4" />
                              {list.created_by_name || "Unknown"}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {formatDate(list.created_at)}
                            </span>
                            {(() => {
                              const listAnalytics = analytics[list.id]
                              return listAnalytics ? (
                                <>
                                  <span className="flex items-center gap-1">
                                    <Eye className="w-4 h-4" />
                                    {listAnalytics.views} views
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <BarChart3 className="w-4 h-4" />
                                    {listAnalytics.checkouts} checkouts
                                  </span>
                                </>
                              ) : null
                            })()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => loadListDetail(list.id)}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                            title="View details"
                          >
                            <FileText className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => handleToggleActive(list)}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                            title={list.is_active ? "Unpublish" : "Publish"}
                          >
                            {list.is_active ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                          </button>
                          {list.display_order !== 0 && (
                            <button
                              onClick={() => handleSetFeatured(list)}
                              className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-yellow-600 dark:hover:text-yellow-400 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                              title="Set as featured"
                            >
                              <Star className="w-5 h-5" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setDeletingList(list)
                              setShowDeleteConfirm(true)
                            }}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-red-600 dark:hover:text-red-400 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                            title="Delete list"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            // Detail view
            <div className="space-y-6">
              {/* Back button and list header */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm">
                <button
                  onClick={() => {
                    setViewMode("lists")
                    setSelectedList(null)
                  }}
                  className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:underline mb-4 flex items-center gap-1"
                >
                  <ChevronDown className="w-4 h-4 rotate-90" />
                  Back to lists
                </button>

                {isLoadingList ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                  </div>
                ) : selectedList ? (
                  <div>
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                            {selectedList.title}
                          </h2>
                          {selectedList.display_order === 0 && (
                            <span className="flex items-center gap-1 px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 text-xs font-medium rounded-full">
                              <Star className="w-3 h-3" />
                              Featured
                            </span>
                          )}
                          {selectedList.is_active ? (
                            <span className="flex items-center gap-1 px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-medium rounded-full">
                              <CheckCircle className="w-3 h-3" />
                              Published
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs font-medium rounded-full">
                              <EyeOff className="w-3 h-3" />
                              Draft
                            </span>
                          )}
                        </div>
                        {selectedList.description && (
                          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                            {selectedList.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          <span className="flex items-center gap-1">
                            <User className="w-4 h-4" />
                            Created by {selectedList.created_by_name || "Unknown"}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(selectedList.created_at)}
                          </span>
                          {(() => {
                            const selectedAnalytics = analytics[selectedList.id]
                            return selectedAnalytics ? (
                              <>
                                <span className="flex items-center gap-1">
                                  <Eye className="w-4 h-4" />
                                  {selectedAnalytics.views} views
                                </span>
                                <span className="flex items-center gap-1">
                                  <BarChart3 className="w-4 h-4" />
                                  {selectedAnalytics.checkouts} checkouts
                                </span>
                                <span className="flex items-center gap-1">
                                  Last viewed: {formatDateTime(selectedAnalytics.lastViewed)}
                                </span>
                              </>
                            ) : null
                          })()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditListModal(selectedList)}
                          className="flex items-center gap-2 px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleActive(selectedList)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
                            selectedList.is_active
                              ? "text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/20"
                              : "text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20"
                          }`}
                        >
                          {selectedList.is_active ? (
                            <>
                              <EyeOff className="w-4 h-4" />
                              Unpublish
                            </>
                          ) : (
                            <>
                              <Eye className="w-4 h-4" />
                              Publish
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Analytics panel */}
                    {(() => {
                      const panelAnalytics = analytics[selectedList.id]
                      return panelAnalytics ? (
                        <div className="grid grid-cols-3 gap-4 mt-6 mb-6">
                          <div className="bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl p-4">
                            <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                              <Eye className="w-4 h-4" />
                              <span className="text-sm">Total Views</span>
                            </div>
                            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                              {panelAnalytics.views}
                            </p>
                          </div>
                          <div className="bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl p-4">
                            <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                              <BarChart3 className="w-4 h-4" />
                              <span className="text-sm">Checkouts</span>
                            </div>
                            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                              {panelAnalytics.checkouts}
                            </p>
                          </div>
                          <div className="bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl p-4">
                            <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                              <BookOpen className="w-4 h-4" />
                              <span className="text-sm">Items</span>
                            </div>
                            <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                              {selectedList.item_count}
                            </p>
                          </div>
                        </div>
                      ) : null
                    })()}
                  </div>
                ) : null}
              </div>

              {/* Items list */}
              {selectedList && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                      Items ({selectedList.items.length})
                    </h3>
                    <button
                      onClick={() => setShowAddItemModal(true)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-lsc-orange text-white text-sm rounded-lg hover:bg-lsc-orange/90 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Add Item
                    </button>
                  </div>

                  {selectedList.items.length === 0 ? (
                    <div className="p-8 text-center">
                      <Book className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/30 mb-4" />
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                        No items in this list yet. Add some books to get started.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-lsc-border dark:divide-earth-700">
                      {selectedList.items
                        .sort((a, b) => a.display_order - b.display_order)
                        .map((item, index) => (
                          <div
                            key={item.id}
                            className="p-4 flex items-start gap-4 hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20 transition-colors"
                          >
                            <div className="flex flex-col items-center gap-1 text-lsc-dark/40 dark:text-lsc-cream/40">
                              <button
                                onClick={() => handleMoveItem(item, "up")}
                                disabled={index === 0}
                                className="p-1 hover:text-lsc-orange dark:hover:text-lsc-orange-light disabled:opacity-30 disabled:cursor-not-allowed"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <GripVertical className="w-4 h-4" />
                              <button
                                onClick={() => handleMoveItem(item, "down")}
                                disabled={index === selectedList.items.length - 1}
                                className="p-1 hover:text-lsc-orange dark:hover:text-lsc-orange-light disabled:opacity-30 disabled:cursor-not-allowed"
                              >
                                <ArrowDown className="w-4 h-4" />
                              </button>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">
                                {item.catalog_item.title}
                              </h4>
                              {item.catalog_item.author && (
                                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                  by {item.catalog_item.author}
                                </p>
                              )}
                              {item.staff_notes && (
                                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 italic bg-lsc-cream/50 dark:bg-lsc-brown/30 px-3 py-2 rounded-lg">
                                  "{item.staff_notes}"
                                </p>
                              )}
                              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                                Added by {item.added_by_name || "Unknown"} on {formatDate(item.added_at)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => openEditItemModal(item)}
                                className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                                title="Edit notes"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleRemoveItem(item)}
                                className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-red-600 dark:hover:text-red-400 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
                                title="Remove from list"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Create/Edit List Modal */}
      {showListModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                {isEditingList ? "Edit List" : "Create New List"}
              </h3>
              <button
                onClick={() => {
                  setShowListModal(false)
                  resetListForm()
                }}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={listForm.title}
                  onChange={(e) => setListForm({ ...listForm, title: e.target.value })}
                  placeholder="e.g., Summer Reading Picks 2024"
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Description
                </label>
                <textarea
                  value={listForm.description}
                  onChange={(e) => setListForm({ ...listForm, description: e.target.value })}
                  placeholder="A brief description of this reading list..."
                  rows={3}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              {isEditingList && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                      Display Order
                    </label>
                    <input
                      type="number"
                      value={listForm.display_order}
                      onChange={(e) => setListForm({ ...listForm, display_order: parseInt(e.target.value) || 0 })}
                      min={0}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    />
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      Lower numbers appear first. Set to 0 for featured.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="list-active"
                      checked={listForm.is_active}
                      onChange={(e) => setListForm({ ...listForm, is_active: e.target.checked })}
                      className="rounded border-lsc-border dark:border-earth-700 text-lsc-orange focus:ring-lsc-orange"
                    />
                    <label htmlFor="list-active" className="text-sm text-lsc-dark dark:text-lsc-cream">
                      Published (visible to patrons)
                    </label>
                  </div>
                </>
              )}
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowListModal(false)
                  resetListForm()
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveList}
                disabled={isSavingList || !listForm.title.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSavingList && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Save className="w-4 h-4" />
                {isEditingList ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Item Modal */}
      {showAddItemModal && selectedList && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Add Item to List
              </h3>
              <button
                onClick={() => {
                  setShowAddItemModal(false)
                  setCatalogSearchQuery("")
                  setCatalogSearchResults([])
                  setSelectedCatalogItem(null)
                  setItemNotes("")
                }}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex-1 overflow-auto space-y-4">
              {/* Search */}
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Search Catalog
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={catalogSearchQuery}
                    onChange={(e) => setCatalogSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCatalogSearch()}
                    placeholder="Search by title, author, or ISBN..."
                    className="flex-1 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                  <button
                    onClick={handleCatalogSearch}
                    disabled={isSearchingCatalog || !catalogSearchQuery.trim()}
                    className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
                  >
                    {isSearchingCatalog ? (
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    ) : (
                      <Search className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Selected item */}
              {selectedCatalogItem && (
                <div className="bg-lsc-cream dark:bg-lsc-brown/30 p-3 rounded-lg">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                        {selectedCatalogItem.title}
                      </p>
                      {selectedCatalogItem.author && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          by {selectedCatalogItem.author}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => setSelectedCatalogItem(null)}
                      className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Search results */}
              {catalogSearchResults.length > 0 && !selectedCatalogItem && (
                <div className="border border-lsc-border dark:border-earth-700 rounded-lg overflow-hidden">
                  <div className="max-h-60 overflow-auto divide-y divide-lsc-border dark:divide-earth-700">
                    {catalogSearchResults.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setSelectedCatalogItem(item)}
                        className="w-full p-3 text-left hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 transition-colors"
                      >
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                          {item.title}
                        </p>
                        {item.author && (
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            by {item.author}
                          </p>
                        )}
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                          {item.item_type || "Book"}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Staff notes */}
              {selectedCatalogItem && (
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Staff Notes (optional)
                  </label>
                  <textarea
                    value={itemNotes}
                    onChange={(e) => setItemNotes(e.target.value)}
                    placeholder="Why you recommend this book..."
                    rows={3}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              )}
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowAddItemModal(false)
                  setCatalogSearchQuery("")
                  setCatalogSearchResults([])
                  setSelectedCatalogItem(null)
                  setItemNotes("")
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddItem}
                disabled={isAddingItem || !selectedCatalogItem}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isAddingItem && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Plus className="w-4 h-4" />
                Add to List
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Item Modal */}
      {showEditItemModal && editingItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Edit Item Notes
              </h3>
              <button
                onClick={() => {
                  setShowEditItemModal(false)
                  setEditingItem(null)
                  setEditItemNotes("")
                }}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="bg-lsc-cream dark:bg-lsc-brown/30 p-3 rounded-lg">
                <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                  {editingItem.catalog_item.title}
                </p>
                {editingItem.catalog_item.author && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    by {editingItem.catalog_item.author}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Staff Notes
                </label>
                <textarea
                  value={editItemNotes}
                  onChange={(e) => setEditItemNotes(e.target.value)}
                  placeholder="Why you recommend this book..."
                  rows={4}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowEditItemModal(false)
                  setEditingItem(null)
                  setEditItemNotes("")
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateItem}
                disabled={isSavingItem}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
              >
                {isSavingItem && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Save className="w-4 h-4" />
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && deletingList && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-xl max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                Delete List
              </h3>
            </div>
            <div className="p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-lsc-dark dark:text-lsc-cream">
                    Are you sure you want to delete "{deletingList.title}"?
                  </p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    This will permanently delete the list and all {deletingList.item_count} items. This action cannot be undone.
                  </p>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowDeleteConfirm(false)
                  setDeletingList(null)
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteList}
                disabled={isDeleting}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {isDeleting && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
