import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { AdminShell } from '../components/shells/AdminShell'
import {
  getItemCopyLifecycle,
  getCatalogItemLifecycle,
  searchItemsForLifecycle,
  createLifecycleEvent,
  createBatchLifecycleEvents,
  filterEventsByStage,
  getCurrentStage,
  getLifecycleStats,
  getLifecycleAlerts,
  formatEventType,
  LIFECYCLE_STAGES,
  LIFECYCLE_EVENT_LABELS,
  LifecycleTimeline,
  LifecycleEvent,
  LifecycleEventType,
  LifecycleStage,
  LifecycleEventCreate,
  LifecycleSearchResult,
  LifecycleAlert,
} from "../api/lifecycle-api"
import {
  Loader2,
  Search,
  Clock,
  Package,
  BookOpen,
  ArrowRight,
  ArrowRightLeft,
  Wrench,
  Clipboard,
  Trash2,
  MapPin,
  FileText,
  Plus,
  X,
  Filter,
  History,
  BarChart3,
  PlusCircle,
  ListChecks,
  Barcode,
  AlertTriangle,
  Layers,
  CheckCircle2,
  XCircle,
} from "lucide-react"
import toast from "react-hot-toast"
import { LifecycleTimeline as LifecycleTimelineComponent } from "../components/LifecycleTimeline"
import { useTranslation} from '@/i18n'

// Stage icons mapping
const STAGE_ICONS: Record<LifecycleStage, React.ElementType> = {
  selection: ListChecks,
  acquisition: Package,
  cataloging: BookOpen,
  circulation: ArrowRightLeft,
  condition: Wrench,
  inventory: Clipboard,
  weeding: Trash2,
  location: MapPin,
  other: FileText,
}

// Stage color classes
const STAGE_COLORS: Record<LifecycleStage, { bg: string; text: string; border: string }> = {
  selection: { bg: "bg-teal-100 dark:bg-teal-900/30", text: "text-teal-700 dark:text-teal-400", border: "border-teal-200 dark:border-teal-800" },
  acquisition: { bg: "bg-earth-100 dark:bg-earth-800/30", text: "text-lsc-orange dark:text-lsc-orange-light", border: "border-earth-200 dark:border-earth-700" },
  cataloging: { bg: "bg-purple-100 dark:bg-purple-900/30", text: "text-purple-700 dark:text-purple-400", border: "border-purple-200 dark:border-purple-800" },
  circulation: { bg: "bg-green-100 dark:bg-green-900/30", text: "text-green-700 dark:text-green-400", border: "border-green-200 dark:border-green-800" },
  condition: { bg: "bg-orange-100 dark:bg-orange-900/30", text: "text-orange-700 dark:text-orange-400", border: "border-orange-200 dark:border-orange-800" },
  inventory: { bg: "bg-indigo-100 dark:bg-indigo-900/30", text: "text-indigo-700 dark:text-indigo-400", border: "border-indigo-200 dark:border-indigo-800" },
  weeding: { bg: "bg-red-100 dark:bg-red-900/30", text: "text-red-700 dark:text-red-400", border: "border-red-200 dark:border-red-800" },
  location: { bg: "bg-earth-100 dark:bg-earth-900/30", text: "text-earth-700 dark:text-earth-300", border: "border-earth-200 dark:border-earth-800" },
  other: { bg: "bg-earth-100 dark:bg-earth-900/30", text: "text-earth-700 dark:text-earth-300", border: "border-earth-200 dark:border-earth-800" },
}

type ViewMode = "search" | "timeline" | "stages" | "stats" | "bulk"

// eslint-disable-next-line complexity
export default function StaffLifecycleManagementPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>("search")
  const [isLoading, setIsLoading] = useState(false)

  // Search state
  const [searchType, setSearchType] = useState<"keyword" | "copy" | "item" | "scan">("keyword")
  const [searchId, setSearchId] = useState("")
  const [searchResults, setSearchResults] = useState<LifecycleSearchResult[]>([])
  const scanInputRef = useRef<HTMLInputElement>(null)

  // Data state
  const [timelines, setTimelines] = useState<LifecycleTimeline[]>([])
  const [selectedTimeline, setSelectedTimeline] = useState<LifecycleTimeline | null>(null)

  // Filter state
  const [stageFilter, setStageFilter] = useState<LifecycleStage | "all">("all")
  const [showFilters, setShowFilters] = useState(false)

  // Add event modal state
  const [showAddEventModal, setShowAddEventModal] = useState(false)
  const [newEvent, setNewEvent] = useState<Partial<LifecycleEventCreate>>({})

  // Bulk mode state
  const [bulkEventType, setBulkEventType] = useState<LifecycleEventType | "">("")
  const [bulkDescription, setBulkDescription] = useState("")
  const [bulkQueue, setBulkQueue] = useState<Array<{ copy_id: number; barcode: string | null; title: string; author: string | null; status: "queued" | "success" | "error"; message?: string }>>([])
  const [bulkSubmitting, setBulkSubmitting] = useState(false)
  const bulkScanRef = useRef<HTMLInputElement>(null)

  // Auth check
  useEffect(() => {
    if (!authLoading && (!user || user.role === "patron")) {
      toast.error(t('toast.acquisitionManagement.staffAccessRequired'))
      navigate("/account")
    }
  }, [authLoading, user, navigate, t])

  // Search handler
  const handleSearch = useCallback(async () => {
    if (!token || !searchId.trim()) {
      toast.error(t('toast.staffLifecycleManagement.pleaseEnterASearchTerm'))
      return
    }

    setIsLoading(true)
    setSearchResults([])
    try {
      if (searchType === "keyword") {
        const results = await searchItemsForLifecycle(token, searchId.trim())
        setSearchResults(results)
        if (results.length === 0) {
          toast("No items found")
        }
      } else {
        const id = parseInt(searchId.trim())
        if (isNaN(id)) {
          toast.error(t('toast.staffLifecycleManagement.pleaseEnterAValidNumeric'))
          return
        }
        if (searchType === "copy") {
          const timeline = await getItemCopyLifecycle(token, id)
          setTimelines([timeline])
          setSelectedTimeline(timeline)
        } else {
          const itemTimelines = await getCatalogItemLifecycle(token, id)
          setTimelines(itemTimelines)
          setSelectedTimeline(itemTimelines.length > 0 ? itemTimelines[0]! : null)
        }
        setViewMode("timeline")
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('toast.selectionList.searchFailed'))
      setTimelines([])
      setSelectedTimeline(null)
    } finally {
      setIsLoading(false)
    }
  }, [token, searchId, searchType, t])

  // Load lifecycle for a search result
  const handleSelectResult = useCallback(async (result: LifecycleSearchResult) => {
    if (!token) return
    setIsLoading(true)
    try {
      const timeline = await getItemCopyLifecycle(token, result.copy_id)
      setTimelines([timeline])
      setSelectedTimeline(timeline)
      setSearchResults([])
      setViewMode("timeline")
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('toast.staffInventory.failedToLoadLifecycle'))
    } finally {
      setIsLoading(false)
    }
  }, [token, t])

  // Add event handler
  const handleAddEvent = async () => {
    if (!token || !selectedTimeline || !newEvent.event_type) {
      toast.error(t('staffLifecycleManagement.pleaseFillInTheRequired'))
      return
    }

    try {
      setIsLoading(true)
      await createLifecycleEvent(token, {
        item_copy_id: selectedTimeline.item_copy_id,
        event_type: newEvent.event_type,
        description: newEvent.description || null,
        metadata: newEvent.metadata || {},
      })
      toast.success(t('toast.staffLifecycleManagement.eventAddedSuccessfully'))
      setShowAddEventModal(false)
      setNewEvent({})
      // Refresh the timeline
      const refreshed = await getItemCopyLifecycle(token, selectedTimeline.item_copy_id)
      setSelectedTimeline(refreshed)
      setTimelines(prev => prev.map(t => t.item_copy_id === refreshed.item_copy_id ? refreshed : t))
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('toast.staffLifecycleManagement.failedToAddEvent'))
    } finally {
      setIsLoading(false)
    }
  }

  // Barcode scan handler
  const handleBarcodeScan = useCallback(async (barcode: string) => {
    if (!token || !barcode.trim()) return
    setIsLoading(true)
    try {
      const results = await searchItemsForLifecycle(token, barcode.trim())
      if (results.length === 1) {
        const timeline = await getItemCopyLifecycle(token, results[0]!.copy_id)
        setTimelines([timeline])
        setSelectedTimeline(timeline)
        setSearchResults([])
        setViewMode("timeline")
        toast.success(`Loaded: ${results[0]!.title}`)
      } else if (results.length > 1) {
        setSearchResults(results)
        toast("Multiple items found -- select one from the list")
      } else {
        toast.error("No item found for that barcode")
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Scan lookup failed")
    } finally {
      setIsLoading(false)
      setSearchId("")
      if (scanInputRef.current) scanInputRef.current.focus()
    }
  }, [token])

  // Bulk scan: add item to queue
  const handleBulkScan = useCallback(async (barcode: string) => {
    if (!token || !barcode.trim()) return
    if (bulkQueue.some(q => q.barcode === barcode.trim())) {
      toast.error("Item already in queue")
      return
    }
    try {
      const results = await searchItemsForLifecycle(token, barcode.trim())
      if (results.length === 1) {
        setBulkQueue(prev => [...prev, {
          copy_id: results[0]!.copy_id,
          barcode: results[0]!.barcode,
          title: results[0]!.title,
          author: results[0]!.author,
          status: "queued",
        }])
        toast.success(`Added: ${results[0]!.title}`)
      } else if (results.length > 1) {
        toast.error("Multiple matches -- use keyword search to disambiguate")
      } else {
        toast.error("No item found for that barcode")
      }
    } catch {
      toast.error("Lookup failed")
    }
    if (bulkScanRef.current) {
      bulkScanRef.current.value = ""
      bulkScanRef.current.focus()
    }
  }, [token, bulkQueue])

  // Bulk submit
  const handleBulkSubmit = useCallback(async () => {
    if (!token || !bulkEventType || bulkQueue.length === 0) return
    setBulkSubmitting(true)
    try {
      const resp = await createBatchLifecycleEvents(token, {
        event_type: bulkEventType as LifecycleEventType,
        description: bulkDescription || null,
        items: bulkQueue.map(q => ({ item_copy_id: q.copy_id })),
      })
      setBulkQueue(prev => prev.map((item, i) => {
        const result = resp.results[i]
        return {
          copy_id: item.copy_id,
          barcode: item.barcode,
          title: item.title,
          author: item.author,
          status: result?.status === "success" ? "success" as const : "error" as const,
          ...(result?.message ? { message: result.message } : {}),
        }
      }))
      toast.success(`${resp.total_success} events created, ${resp.total_errors} errors`)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Batch submission failed")
    } finally {
      setBulkSubmitting(false)
    }
  }, [token, bulkEventType, bulkDescription, bulkQueue])

  // Compute alerts for selected timeline
  const alerts = useMemo<LifecycleAlert[]>(() => {
    if (!selectedTimeline) return []
    return getLifecycleAlerts(selectedTimeline)
  }, [selectedTimeline])

  // Get filtered events
  const getFilteredEvents = useCallback((events: LifecycleEvent[]) => {
    if (stageFilter === "all") return events
    return filterEventsByStage(events, stageFilter)
  }, [stageFilter])

  // Format date
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (!user || user.role === "patron") {
    return <></>
  }

  return (
    <AdminShell title="Lifecycle Management" subtitle="Track and manage items through their complete lifecycle">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-end gap-4">
            <div className="flex items-center gap-3">
              {selectedTimeline && (
                <button
                  onClick={() => setShowAddEventModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Event
                </button>
              )}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors ${
                  showFilters
                    ? "bg-lsc-orange text-white"
                    : "text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20"
                }`}
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
            </div>
          </div>

          {/* Search Section */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Search className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              Search Items
            </h2>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex gap-2">
                {(["keyword", "copy", "item", "scan"] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => { setSearchType(type); setSearchResults([]); setSearchId("") }}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                      searchType === type
                        ? "bg-lsc-orange text-white"
                        : "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/50"
                    }`}
                  >
                    {type === "keyword" ? "By Title / Barcode" : type === "copy" ? "By Copy ID" : type === "item" ? "By Catalog Item ID" : "Scan Barcode"}
                  </button>
                ))}
              </div>
              <div className="flex-1 flex gap-2">
                {searchType === "scan" ? (
                  <div className="relative flex-1">
                    <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
                    <input
                      ref={scanInputRef}
                      type="text"
                      autoFocus
                      value={searchId}
                      onChange={(e) => setSearchId(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter" && searchId.trim()) { handleBarcodeScan(searchId); } }}
                      placeholder="Scan or type barcode..."
                      className="w-full pl-10 pr-4 py-2 border-2 border-lsc-orange/50 dark:border-lsc-orange/40 rounded-xl bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent font-mono"
                    />
                    {!isLoading && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-lsc-orange dark:text-lsc-orange-light animate-pulse">Waiting for scan...</span>}
                    {isLoading && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 motion-safe:animate-spin text-lsc-orange" />}
                  </div>
                ) : (
                  <>
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/70" />
                      <input
                        type="text"
                        value={searchId}
                        onChange={(e) => setSearchId(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                        placeholder={searchType === "keyword" ? "Search by title, author, barcode, ISBN, or call number..." : searchType === "copy" ? "Enter item copy ID..." : "Enter catalog item ID..."}
                        className="w-full pl-10 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                      />
                    </div>
                    <button
                      onClick={handleSearch}
                      disabled={isLoading}
                      className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                      ) : (
                        <Search className="w-4 h-4" />
                      )}
                      Search
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Keyword Search Results */}
            {searchResults.length > 0 && (
              <div className="mt-4 border border-lsc-border dark:border-earth-700 rounded-xl divide-y divide-lsc-border dark:divide-earth-700 max-h-80 overflow-y-auto">
                {searchResults.map((result) => (
                  <button
                    key={result.copy_id}
                    onClick={() => handleSelectResult(result)}
                    className="w-full text-left p-3 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 transition-colors flex items-center gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={result.title}>{result.title}</p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={result.author ?? undefined}>{result.author}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                      {result.barcode && <span className="font-mono">{result.barcode}</span>}
                      {result.call_number && <span>{result.call_number}</span>}
                      {result.condition && (
                        <span className="px-2 py-0.5 text-xs rounded bg-lsc-cream dark:bg-lsc-brown/50">{result.condition}</span>
                      )}
                      <span className="text-xs text-lsc-dark/40 dark:text-lsc-cream/60">Copy #{result.copy_id}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-lsc-orange shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Filters Section */}
          {showFilters && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex flex-wrap gap-4 items-center">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Filter by Stage
                  </label>
                  <select
                    value={stageFilter}
                    onChange={(e) => setStageFilter(e.target.value as LifecycleStage | "all")}
                    aria-label={t('staffLifecycleManagement.filterByLifecycleStage')}
                    className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  >
                    <option value="all">All Stages</option>
                    {Object.entries(LIFECYCLE_STAGES).map(([key, stage]) => (
                      <option key={key} value={key}>
                        {stage.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2 ml-auto">
                  <button
                    onClick={() => {
                      setStageFilter("all")
                    }}
                    className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* View Mode Tabs (only shown when data is loaded) */}
          {timelines.length > 0 && (
            <div className="flex gap-2 border-b border-lsc-border dark:border-earth-700 pb-2">
              <button
                onClick={() => setViewMode("timeline")}
                className={`flex items-center gap-2 px-4 py-2 rounded-t-xl font-medium text-sm transition-colors ${
                  viewMode === "timeline"
                    ? "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light border-b-2 border-lsc-orange"
                    : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20"
                }`}
              >
                <History className="w-4 h-4" />
                Timeline
              </button>
              <button
                onClick={() => setViewMode("stages")}
                className={`flex items-center gap-2 px-4 py-2 rounded-t-xl font-medium text-sm transition-colors ${
                  viewMode === "stages"
                    ? "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light border-b-2 border-lsc-orange"
                    : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20"
                }`}
              >
                <Clock className="w-4 h-4" />
                Stages View
              </button>
              <button
                onClick={() => setViewMode("stats")}
                className={`flex items-center gap-2 px-4 py-2 rounded-t-xl font-medium text-sm transition-colors ${
                  viewMode === "stats"
                    ? "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light border-b-2 border-lsc-orange"
                    : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20"
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                Statistics
              </button>
              <button
                onClick={() => setViewMode("bulk")}
                className={`flex items-center gap-2 px-4 py-2 rounded-t-xl font-medium text-sm transition-colors ${
                  viewMode === "bulk"
                    ? "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light border-b-2 border-lsc-orange"
                    : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20"
                }`}
              >
                <Layers className="w-4 h-4" />
                Bulk Events
              </button>
            </div>
          )}

          {/* Multiple Timelines Selector (for catalog item search) */}
          {timelines.length > 1 && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
                {timelines.length} Copies Found
              </h3>
              <div className="flex flex-wrap gap-2">
                {timelines.map((timeline) => (
                  <button
                    key={timeline.item_copy_id}
                    onClick={() => setSelectedTimeline(timeline)}
                    className={`px-3 py-1.5 rounded-xl text-sm transition-colors ${
                      selectedTimeline?.item_copy_id === timeline.item_copy_id
                        ? "bg-lsc-orange text-white"
                        : "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/50"
                    }`}
                  >
                    Copy #{timeline.item_copy_id}
                    {timeline.item_copy_barcode && ` (${timeline.item_copy_barcode})`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Main Content */}
          {isLoading ? (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-12 shadow-sm">
              <div className="flex items-center justify-center">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
              </div>
            </div>
          ) : viewMode === "search" || !selectedTimeline ? (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-12 shadow-sm">
              <div className="text-center">
                <History className="w-16 h-16 mx-auto text-lsc-dark/20 dark:text-lsc-cream/20 mb-4" />
                <h3 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  Search for an Item
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-md mx-auto">
                  Enter an item copy ID or catalog item ID above to view the complete lifecycle history and manage lifecycle events.
                </p>
              </div>
            </div>
          ) : viewMode === "timeline" ? (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              {/* Item Header */}
              <div className="p-6 border-b border-lsc-border dark:border-earth-700">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                      {selectedTimeline.item_title || "Unknown Title"}
                    </h2>
                    {selectedTimeline.item_author && (
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                        by {selectedTimeline.item_author}
                      </p>
                    )}
                    <div className="flex items-center gap-4 mt-2 text-sm">
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                        Copy ID: <span className="font-medium">{selectedTimeline.item_copy_id}</span>
                      </span>
                      {selectedTimeline.item_copy_barcode && (
                        <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                          Barcode: <span className="font-mono">{selectedTimeline.item_copy_barcode}</span>
                        </span>
                      )}
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                        Events: <span className="font-medium">{selectedTimeline.total_events}</span>
                      </span>
                    </div>
                  </div>
                  {/* Current Stage Badge + Alerts */}
                  <div className="flex items-center gap-2">
                    {alerts.length > 0 && (
                      <div className="relative group">
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 cursor-help">
                          <AlertTriangle className="w-4 h-4" />
                          <span className="font-medium text-sm">{alerts.length} alert{alerts.length !== 1 ? "s" : ""}</span>
                        </div>
                        <div className="absolute right-0 top-full mt-1 z-10 hidden group-hover:block w-72 bg-white dark:bg-earth-800 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 p-3 space-y-2">
                          {alerts.map((alert, i) => (
                            <div key={i} className="text-sm">
                              <p className="font-medium text-amber-700 dark:text-amber-400">{alert.type === "stuck_stage" ? "Stuck in Stage" : alert.type === "overdue_check" ? "Overdue Check" : "Long Missing"}</p>
                              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{alert.message}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {selectedTimeline.events.length > 0 && (() => {
                      const currentStage = getCurrentStage(selectedTimeline.events)
                      if (!currentStage) return null
                      const stageInfo = LIFECYCLE_STAGES[currentStage]
                      const colors = STAGE_COLORS[currentStage]
                      const Icon = STAGE_ICONS[currentStage]
                      return (
                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl ${colors.bg} ${colors.text}`}>
                          <Icon className="w-4 h-4" />
                          <span className="font-medium text-sm">Current: {stageInfo.label}</span>
                        </div>
                      )
                    })()}
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div className="p-6">
                <LifecycleTimelineComponent
                  events={getFilteredEvents(selectedTimeline.events)}
                  loading={isLoading}
                />
              </div>
            </div>
          ) : viewMode === "stages" ? (
            <div className="space-y-4">
              {/* Item Header */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                  {selectedTimeline.item_title || "Unknown Title"}
                </h2>
                {selectedTimeline.item_author && (
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                    by {selectedTimeline.item_author}
                  </p>
                )}
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  Copy ID: {selectedTimeline.item_copy_id} | Barcode: {selectedTimeline.item_copy_barcode || "N/A"}
                </p>
              </div>

              {/* Stages Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(Object.entries(LIFECYCLE_STAGES) as [LifecycleStage, typeof LIFECYCLE_STAGES[LifecycleStage]][]).map(([stageKey, stage]) => {
                  const stageEvents = filterEventsByStage(selectedTimeline.events, stageKey)
                  const colors = STAGE_COLORS[stageKey]
                  const Icon = STAGE_ICONS[stageKey]
                  const isCurrentStage = getCurrentStage(selectedTimeline.events) === stageKey

                  return (
                    <div
                      key={stageKey}
                      className={`bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden ${
                        isCurrentStage ? `ring-2 ring-offset-2 dark:ring-offset-earth-900 ring-lsc-orange` : ""
                      }`}
                    >
                      <div className={`p-4 ${colors.bg} border-b ${colors.border}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Icon className={`w-5 h-5 ${colors.text}`} />
                            <h3 className={`font-semibold ${colors.text}`}>{stage.label}</h3>
                            {alerts.some(a => a.stage === stageKey) && (
                              <span className="relative group cursor-help">
                                <AlertTriangle className="w-4 h-4 text-amber-500" />
                                <span className="absolute left-0 top-full mt-1 hidden group-hover:block z-10 w-48 text-xs bg-white dark:bg-earth-800 rounded-lg shadow-lg border border-lsc-border dark:border-earth-700 p-2 text-lsc-dark dark:text-lsc-cream">
                                  {alerts.filter(a => a.stage === stageKey).map(a => a.message).join("; ")}
                                </span>
                              </span>
                            )}
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors.bg} ${colors.text}`}>
                            {stageEvents.length} event{stageEvents.length !== 1 ? "s" : ""}
                          </span>
                        </div>
                        <p className={`text-sm mt-1 ${colors.text} opacity-80`}>{stage.description}</p>
                      </div>
                      <div className="p-4 max-h-64 overflow-y-auto">
                        {stageEvents.length === 0 ? (
                          <p className="text-center text-sm text-lsc-dark/50 dark:text-lsc-cream/70 py-4">
                            No events in this stage
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {stageEvents.slice(0, 5).map((event) => (
                              <div
                                key={event.id}
                                className="p-2 rounded-lg bg-lsc-cream/50 dark:bg-lsc-brown/20"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                                    {formatEventType(event.event_type)}
                                  </span>
                                  <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                                    {formatDate(event.created_at)}
                                  </span>
                                </div>
                                {event.description && (
                                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 truncate" title={event.description}>
                                    {event.description}
                                  </p>
                                )}
                              </div>
                            ))}
                            {stageEvents.length > 5 && (
                              <button
                                onClick={() => {
                                  setStageFilter(stageKey)
                                  setViewMode("timeline")
                                }}
                                className="w-full text-center text-sm text-lsc-orange dark:text-lsc-orange-light hover:underline py-2"
                              >
                                View all {stageEvents.length} events
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : viewMode === "stats" ? (
            <div className="space-y-6">
              {/* Item Header */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                  {selectedTimeline.item_title || "Unknown Title"}
                </h2>
                {selectedTimeline.item_author && (
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                    by {selectedTimeline.item_author}
                  </p>
                )}
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  Copy ID: {selectedTimeline.item_copy_id} | Barcode: {selectedTimeline.item_copy_barcode || "N/A"}
                </p>
              </div>

              {/* Attention Needed */}
              {alerts.length > 0 && (
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-6">
                  <h3 className="font-semibold text-amber-800 dark:text-amber-300 mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    Attention Needed
                  </h3>
                  <div className="space-y-3">
                    {alerts.map((alert, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 bg-white/60 dark:bg-black/20 rounded-xl">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="font-medium text-sm text-amber-800 dark:text-amber-300">
                            {alert.type === "stuck_stage" ? "Stuck in Stage" : alert.type === "overdue_check" ? "Overdue Condition Check" : "Long Missing"}
                          </p>
                          <p className="text-sm text-amber-700/80 dark:text-amber-400/80">{alert.message}</p>
                          <p className="text-xs text-amber-600/60 dark:text-amber-500/60 mt-1">Since {new Date(alert.since).toLocaleDateString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Statistics Overview */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                  Lifecycle Statistics
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                  <div className="p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl text-center">
                    <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                      {selectedTimeline.total_events}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Events</p>
                  </div>
                  <div className="p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl text-center">
                    <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                      {Object.values(getLifecycleStats(selectedTimeline)).filter(v => v > 0).length}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Active Stages</p>
                  </div>
                  <div className="p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl text-center">
                    <p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light">
                      {getLifecycleStats(selectedTimeline).circulation}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Circulation Events</p>
                  </div>
                  <div className="p-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl text-center">
                    <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                      {selectedTimeline.events.length > 0
                        ? Math.ceil(
                            (new Date().getTime() - new Date(selectedTimeline.events[selectedTimeline.events.length - 1]!.created_at).getTime()) /
                              (1000 * 60 * 60 * 24)
                          )
                        : 0}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Days in System</p>
                  </div>
                </div>

                {/* Stage Breakdown */}
                <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Events by Stage</h4>
                <div className="space-y-2">
                  {(Object.entries(LIFECYCLE_STAGES) as [LifecycleStage, typeof LIFECYCLE_STAGES[LifecycleStage]][]).map(([stageKey, stage]) => {
                    const stats = getLifecycleStats(selectedTimeline)
                    const count = stats[stageKey]
                    const percentage = selectedTimeline.total_events > 0 ? (count / selectedTimeline.total_events) * 100 : 0
                    const colors = STAGE_COLORS[stageKey]
                    const Icon = STAGE_ICONS[stageKey]

                    return (
                      <div key={stageKey} className="flex items-center gap-3">
                        <div className={`p-1.5 rounded-lg ${colors.bg}`}>
                          <Icon className={`w-4 h-4 ${colors.text}`} />
                        </div>
                        <span className="w-24 text-sm text-lsc-dark dark:text-lsc-cream">{stage.label}</span>
                        <div className="flex-1 h-4 bg-lsc-cream dark:bg-lsc-brown/30 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${colors.bg.replace("dark:bg-", "dark:bg-").replace("/30", "/60")}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="w-12 text-right text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                          {count}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Recent Events */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                  Recent Events
                </h3>
                <div className="space-y-3">
                  {selectedTimeline.events.slice(0, 5).map((event) => {
                    const stageKey = (() => {
                      for (const [key, stage] of Object.entries(LIFECYCLE_STAGES)) {
                        if (stage.events.includes(event.event_type)) return key as LifecycleStage
                      }
                      return "other" as LifecycleStage
                    })()
                    const colors = STAGE_COLORS[stageKey]

                    return (
                      <div
                        key={event.id}
                        className="flex items-start gap-3 p-3 rounded-xl bg-lsc-cream/50 dark:bg-lsc-brown/20"
                      >
                        <div className={`p-2 rounded-lg ${colors.bg}`}>
                          {(() => {
                            const Icon = STAGE_ICONS[stageKey]
                            return <Icon className={`w-4 h-4 ${colors.text}`} />
                          })()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                              {formatEventType(event.event_type)}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-xs ${colors.bg} ${colors.text}`}>
                              {LIFECYCLE_STAGES[stageKey]!.label}
                            </span>
                          </div>
                          {event.description && (
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                              {event.description}
                            </p>
                          )}
                          <div className="flex items-center gap-4 mt-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                            <span>{formatDate(event.created_at)}</span>
                            {event.performed_by_name && <span>By: {event.performed_by_name}</span>}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                {selectedTimeline.events.length > 5 && (
                  <button
                    onClick={() => setViewMode("timeline")}
                    className="w-full mt-4 py-2 text-center text-sm text-lsc-orange dark:text-lsc-orange-light hover:underline"
                  >
                    View all {selectedTimeline.total_events} events
                  </button>
                )}
              </div>
            </div>
          ) : viewMode === "bulk" ? (
            <div className="space-y-4">
              {/* Bulk Event Configuration */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                  Bulk Lifecycle Events
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Event Type *</label>
                    <select
                      value={bulkEventType}
                      onChange={(e) => setBulkEventType(e.target.value as LifecycleEventType | "")}
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    >
                      <option value="">Select event type...</option>
                      {Object.entries(LIFECYCLE_STAGES).map(([stageKey, stage]) => (
                        <optgroup key={stageKey} label={stage.label}>
                          {stage.events.map((eventType) => (
                            <option key={eventType} value={eventType}>
                              {LIFECYCLE_EVENT_LABELS[eventType]}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Description (optional)</label>
                    <input
                      type="text"
                      value={bulkDescription}
                      onChange={(e) => setBulkDescription(e.target.value)}
                      placeholder="Shared description for all events..."
                      className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Bulk scan input */}
                <div className="relative">
                  <Barcode className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
                  <input
                    ref={bulkScanRef}
                    type="text"
                    autoFocus
                    onKeyDown={(e) => { if (e.key === "Enter" && e.currentTarget.value.trim()) { handleBulkScan(e.currentTarget.value); } }}
                    placeholder={bulkEventType ? "Scan barcode to add to queue..." : "Select an event type first..."}
                    disabled={!bulkEventType}
                    className="w-full pl-10 pr-4 py-2 border-2 border-lsc-orange/50 dark:border-lsc-orange/40 rounded-xl bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent font-mono disabled:opacity-50"
                  />
                </div>
              </div>

              {/* Queue Table */}
              {bulkQueue.length > 0 && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
                    <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                      Queue ({bulkQueue.length} item{bulkQueue.length !== 1 ? "s" : ""})
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => { setBulkQueue([]); if (bulkScanRef.current) bulkScanRef.current.focus() }}
                        className="px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"
                      >
                        Clear
                      </button>
                      <button
                        onClick={handleBulkSubmit}
                        disabled={bulkSubmitting || !bulkEventType || bulkQueue.every(q => q.status !== "queued")}
                        className="flex items-center gap-2 px-4 py-1.5 text-sm bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
                      >
                        {bulkSubmitting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                        Apply to All
                      </button>
                    </div>
                  </div>
                  <div className="divide-y divide-lsc-border dark:divide-earth-700 max-h-96 overflow-y-auto">
                    {bulkQueue.map((item, i) => (
                      <div key={i} className="flex items-center gap-4 p-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-lsc-dark dark:text-lsc-cream truncate">{item.title}</p>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{item.author}{item.barcode ? ` | ${item.barcode}` : ""}</p>
                        </div>
                        <div className="shrink-0">
                          {item.status === "queued" && (
                            <span className="px-2 py-0.5 text-xs rounded-full bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-dark/70 dark:text-lsc-cream/70">Queued</span>
                          )}
                          {item.status === "success" && (
                            <span className="flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
                              <CheckCircle2 className="w-3 h-3" /> Done
                            </span>
                          )}
                          {item.status === "error" && (
                            <span className="flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400" title={item.message}>
                              <XCircle className="w-3 h-3" /> Error
                            </span>
                          )}
                        </div>
                        {item.status === "queued" && (
                          <button
                            onClick={() => setBulkQueue(prev => prev.filter((_, j) => j !== i))}
                            className="p-1 text-lsc-dark/40 dark:text-lsc-cream/40 hover:text-red-500 dark:hover:text-red-400"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty state */}
              {bulkQueue.length === 0 && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-12 shadow-sm">
                  <div className="text-center">
                    <Layers className="w-16 h-16 mx-auto text-lsc-dark/20 dark:text-lsc-cream/20 mb-4" />
                    <h3 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                      Bulk Event Mode
                    </h3>
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-md mx-auto">
                      Select an event type above, then scan items to build a queue. All queued items will receive the same lifecycle event when you click Apply.
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : null}
      {/* Add Event Modal */}
      {showAddEventModal && selectedTimeline && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                Add Lifecycle Event
              </h3>
              <button
                onClick={() => {
                  setShowAddEventModal(false)
                  setNewEvent({})
                }}
                className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                  Adding event for: <span className="font-medium">{selectedTimeline.item_title}</span>
                </p>
                <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                  Copy ID: {selectedTimeline.item_copy_id} | Barcode: {selectedTimeline.item_copy_barcode || "N/A"}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Event Type *
                </label>
                <select
                  value={newEvent.event_type || ""}
                  onChange={(e) => setNewEvent({ ...newEvent, event_type: e.target.value as LifecycleEventType })}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  required
                >
                  <option value="">Select event type...</option>
                  {Object.entries(LIFECYCLE_STAGES).map(([stageKey, stage]) => (
                    <optgroup key={stageKey} label={stage.label}>
                      {stage.events.map((eventType) => (
                        <option key={eventType} value={eventType}>
                          {LIFECYCLE_EVENT_LABELS[eventType]}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Description
                </label>
                <textarea
                  value={newEvent.description || ""}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  placeholder={t('staffLifecycleManagement.optionalDescriptionOrNotes')}
                  rows={3}
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent resize-none"
                />
              </div>
            </div>
            <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowAddEventModal(false)
                  setNewEvent({})
                }}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddEvent}
                disabled={!newEvent.event_type || isLoading}
                className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 transition-colors disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                Add Event
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  )
}
