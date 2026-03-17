import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import {
  getItemCopyLifecycle,
  getCatalogItemLifecycle,
  searchItemsForLifecycle,
  createLifecycleEvent,
  filterEventsByStage,
  getCurrentStage,
  getLifecycleStats,
  formatEventType,
  LIFECYCLE_STAGES,
  LIFECYCLE_EVENT_LABELS,
  LifecycleTimeline,
  LifecycleEvent,
  LifecycleEventType,
  LifecycleStage,
  LifecycleEventCreate,
  LifecycleSearchResult,
} from "../api/lifecycle-api"
import {
  Loader2,
  Search,
  RefreshCw,
  Clock,
  Package,
  BookOpen,
  ArrowRight,
  ArrowRightLeft,
  AlertTriangle,
  Wrench,
  Clipboard,
  Trash2,
  MapPin,
  FileText,
  Plus,
  X,
  ChevronDown,
  ChevronRight,
  Filter,
  History,
  BarChart3,
  Eye,
  PlusCircle,
  ListChecks,
} from "lucide-react"
import toast from "react-hot-toast"
import { LifecycleTimeline as LifecycleTimelineComponent } from "../components/LifecycleTimeline"
import { useTranslation } from '@/i18n'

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
  acquisition: { bg: "bg-earth-100 dark:bg-earth-800/30", text: "text-brand-accent dark:text-brand-accent-light", border: "border-earth-200 dark:border-earth-700" },
  cataloging: { bg: "bg-purple-100 dark:bg-purple-900/30", text: "text-purple-700 dark:text-purple-400", border: "border-purple-200 dark:border-purple-800" },
  circulation: { bg: "bg-green-100 dark:bg-green-900/30", text: "text-green-700 dark:text-green-400", border: "border-green-200 dark:border-green-800" },
  condition: { bg: "bg-orange-100 dark:bg-orange-900/30", text: "text-orange-700 dark:text-orange-400", border: "border-orange-200 dark:border-orange-800" },
  inventory: { bg: "bg-indigo-100 dark:bg-indigo-900/30", text: "text-indigo-700 dark:text-indigo-400", border: "border-indigo-200 dark:border-indigo-800" },
  weeding: { bg: "bg-red-100 dark:bg-red-900/30", text: "text-red-700 dark:text-red-400", border: "border-red-200 dark:border-red-800" },
  location: { bg: "bg-earth-100 dark:bg-earth-900/30", text: "text-earth-700 dark:text-earth-300", border: "border-earth-200 dark:border-earth-800" },
  other: { bg: "bg-earth-100 dark:bg-earth-900/30", text: "text-earth-700 dark:text-earth-300", border: "border-earth-200 dark:border-earth-800" },
}

type ViewMode = "search" | "timeline" | "stages" | "stats"

export default function StaffLifecycleManagementPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>("search")
  const [isLoading, setIsLoading] = useState(false)

  // Search state
  const [searchType, setSearchType] = useState<"keyword" | "copy" | "item">("keyword")
  const [searchId, setSearchId] = useState("")
  const [searchResults, setSearchResults] = useState<LifecycleSearchResult[]>([])

  // Data state
  const [timelines, setTimelines] = useState<LifecycleTimeline[]>([])
  const [selectedTimeline, setSelectedTimeline] = useState<LifecycleTimeline | null>(null)

  // Filter state
  const [stageFilter, setStageFilter] = useState<LifecycleStage | "all">("all")
  const [showFilters, setShowFilters] = useState(false)

  // Add event modal state
  const [showAddEventModal, setShowAddEventModal] = useState(false)
  const [newEvent, setNewEvent] = useState<Partial<LifecycleEventCreate>>({})

  // Auth check
  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, user, navigate])

  // Search handler
  const handleSearch = useCallback(async () => {
    if (!token || !searchId.trim()) {
      toast.error("Please enter a search term")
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
          toast.error("Please enter a valid numeric ID")
          return
        }
        if (searchType === "copy") {
          const timeline = await getItemCopyLifecycle(token, id)
          setTimelines([timeline])
          setSelectedTimeline(timeline)
        } else {
          const itemTimelines = await getCatalogItemLifecycle(token, id)
          setTimelines(itemTimelines)
          setSelectedTimeline(itemTimelines.length > 0 ? itemTimelines[0] : null)
        }
        setViewMode("timeline")
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Search failed")
      setTimelines([])
      setSelectedTimeline(null)
    } finally {
      setIsLoading(false)
    }
  }, [token, searchId, searchType])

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
      toast.error(error instanceof Error ? error.message : "Failed to load lifecycle")
    } finally {
      setIsLoading(false)
    }
  }, [token])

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
      toast.success("Event added successfully")
      setShowAddEventModal(false)
      setNewEvent({})
      // Refresh the timeline
      const refreshed = await getItemCopyLifecycle(token, selectedTimeline.item_copy_id)
      setSelectedTimeline(refreshed)
      setTimelines(prev => prev.map(t => t.item_copy_id === refreshed.item_copy_id ? refreshed : t))
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to add event")
    } finally {
      setIsLoading(false)
    }
  }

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
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
      </div>
    )
  }

  if (!user || user.role === "PATRON") {
    return <></>
  }

  return (
    <StaffLayout title="Lifecycle Management" subtitle="Track and manage items through their complete lifecycle">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-end gap-4">
            <div className="flex items-center gap-3">
              {selectedTimeline && (
                <button
                  onClick={() => setShowAddEventModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Event
                </button>
              )}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors ${
                  showFilters
                    ? "bg-brand-accent text-white"
                    : "text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20"
                }`}
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
            </div>
          </div>

          {/* Search Section */}
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <h2 className="font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
              <Search className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              Search Items
            </h2>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex gap-2">
                {(["keyword", "copy", "item"] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => { setSearchType(type); setSearchResults([]); setSearchId("") }}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                      searchType === type
                        ? "bg-brand-accent text-white"
                        : "bg-brand-cream dark:bg-brand-surface/30 text-brand-dark dark:text-brand-cream hover:bg-brand-cream/80 dark:hover:bg-brand-surface/50"
                    }`}
                  >
                    {type === "keyword" ? "By Title / Barcode" : type === "copy" ? "By Copy ID" : "By Catalog Item ID"}
                  </button>
                ))}
              </div>
              <div className="flex-1 flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/40 dark:text-brand-cream/70" />
                  <input
                    type="text"
                    value={searchId}
                    onChange={(e) => setSearchId(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                    placeholder={searchType === "keyword" ? "Search by title, author, barcode, ISBN, or call number..." : searchType === "copy" ? "Enter item copy ID..." : "Enter catalog item ID..."}
                    className="w-full pl-10 pr-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  />
                </div>
                <button
                  onClick={handleSearch}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  Search
                </button>
              </div>
            </div>

            {/* Keyword Search Results */}
            {searchResults.length > 0 && (
              <div className="mt-4 border border-brand-border dark:border-earth-700 rounded-xl divide-y divide-brand-border dark:divide-earth-700 max-h-80 overflow-y-auto">
                {searchResults.map((result) => (
                  <button
                    key={result.copy_id}
                    onClick={() => handleSelectResult(result)}
                    className="w-full text-left p-3 hover:bg-brand-cream dark:hover:bg-brand-surface/30 transition-colors flex items-center gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-brand-dark dark:text-brand-cream truncate">{result.title}</p>
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 truncate">{result.author}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-sm text-brand-dark/60 dark:text-brand-cream/60">
                      {result.barcode && <span className="font-mono">{result.barcode}</span>}
                      {result.call_number && <span>{result.call_number}</span>}
                      {result.condition && (
                        <span className="px-2 py-0.5 text-xs rounded bg-brand-cream dark:bg-brand-surface/50">{result.condition}</span>
                      )}
                      <span className="text-xs text-brand-dark/40 dark:text-brand-cream/40">Copy #{result.copy_id}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-brand-accent shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Filters Section */}
          {showFilters && (
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex flex-wrap gap-4 items-center">
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                    Filter by Stage
                  </label>
                  <select
                    value={stageFilter}
                    onChange={(e) => setStageFilter(e.target.value as LifecycleStage | "all")}
                    aria-label={t('staffLifecycleManagement.filterByLifecycleStage')}
                    className="px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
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
                    className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-xl transition-colors"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* View Mode Tabs (only shown when data is loaded) */}
          {timelines.length > 0 && (
            <div className="flex gap-2 border-b border-brand-border dark:border-earth-700 pb-2">
              <button
                onClick={() => setViewMode("timeline")}
                className={`flex items-center gap-2 px-4 py-2 rounded-t-xl font-medium text-sm transition-colors ${
                  viewMode === "timeline"
                    ? "bg-brand-cream dark:bg-brand-surface/30 text-brand-accent dark:text-brand-accent-light border-b-2 border-brand-accent"
                    : "text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream/50 dark:hover:bg-brand-surface/20"
                }`}
              >
                <History className="w-4 h-4" />
                Timeline
              </button>
              <button
                onClick={() => setViewMode("stages")}
                className={`flex items-center gap-2 px-4 py-2 rounded-t-xl font-medium text-sm transition-colors ${
                  viewMode === "stages"
                    ? "bg-brand-cream dark:bg-brand-surface/30 text-brand-accent dark:text-brand-accent-light border-b-2 border-brand-accent"
                    : "text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream/50 dark:hover:bg-brand-surface/20"
                }`}
              >
                <Clock className="w-4 h-4" />
                Stages View
              </button>
              <button
                onClick={() => setViewMode("stats")}
                className={`flex items-center gap-2 px-4 py-2 rounded-t-xl font-medium text-sm transition-colors ${
                  viewMode === "stats"
                    ? "bg-brand-cream dark:bg-brand-surface/30 text-brand-accent dark:text-brand-accent-light border-b-2 border-brand-accent"
                    : "text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream/50 dark:hover:bg-brand-surface/20"
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                Statistics
              </button>
            </div>
          )}

          {/* Multiple Timelines Selector (for catalog item search) */}
          {timelines.length > 1 && (
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-3">
                {timelines.length} Copies Found
              </h3>
              <div className="flex flex-wrap gap-2">
                {timelines.map((timeline) => (
                  <button
                    key={timeline.item_copy_id}
                    onClick={() => setSelectedTimeline(timeline)}
                    className={`px-3 py-1.5 rounded-xl text-sm transition-colors ${
                      selectedTimeline?.item_copy_id === timeline.item_copy_id
                        ? "bg-brand-accent text-white"
                        : "bg-brand-cream dark:bg-brand-surface/30 text-brand-dark dark:text-brand-cream hover:bg-brand-cream/80 dark:hover:bg-brand-surface/50"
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
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-12 shadow-sm">
              <div className="flex items-center justify-center">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
              </div>
            </div>
          ) : viewMode === "search" || !selectedTimeline ? (
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-12 shadow-sm">
              <div className="text-center">
                <History className="w-16 h-16 mx-auto text-brand-dark/20 dark:text-brand-cream/20 mb-4" />
                <h3 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-2">
                  Search for an Item
                </h3>
                <p className="text-brand-dark/70 dark:text-brand-cream/80 max-w-md mx-auto">
                  Enter an item copy ID or catalog item ID above to view the complete lifecycle history and manage lifecycle events.
                </p>
              </div>
            </div>
          ) : viewMode === "timeline" ? (
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              {/* Item Header */}
              <div className="p-6 border-b border-brand-border dark:border-earth-700">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">
                      {selectedTimeline.item_title || "Unknown Title"}
                    </h2>
                    {selectedTimeline.item_author && (
                      <p className="text-brand-dark/70 dark:text-brand-cream/80">
                        by {selectedTimeline.item_author}
                      </p>
                    )}
                    <div className="flex items-center gap-4 mt-2 text-sm">
                      <span className="text-brand-dark/70 dark:text-brand-cream/70">
                        Copy ID: <span className="font-medium">{selectedTimeline.item_copy_id}</span>
                      </span>
                      {selectedTimeline.item_copy_barcode && (
                        <span className="text-brand-dark/70 dark:text-brand-cream/70">
                          Barcode: <span className="font-mono">{selectedTimeline.item_copy_barcode}</span>
                        </span>
                      )}
                      <span className="text-brand-dark/70 dark:text-brand-cream/70">
                        Events: <span className="font-medium">{selectedTimeline.total_events}</span>
                      </span>
                    </div>
                  </div>
                  {/* Current Stage Badge */}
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
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">
                  {selectedTimeline.item_title || "Unknown Title"}
                </h2>
                {selectedTimeline.item_author && (
                  <p className="text-brand-dark/70 dark:text-brand-cream/80">
                    by {selectedTimeline.item_author}
                  </p>
                )}
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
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
                      className={`bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden ${
                        isCurrentStage ? `ring-2 ring-offset-2 dark:ring-offset-earth-900 ring-brand-accent` : ""
                      }`}
                    >
                      <div className={`p-4 ${colors.bg} border-b ${colors.border}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Icon className={`w-5 h-5 ${colors.text}`} />
                            <h3 className={`font-semibold ${colors.text}`}>{stage.label}</h3>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors.bg} ${colors.text}`}>
                            {stageEvents.length} event{stageEvents.length !== 1 ? "s" : ""}
                          </span>
                        </div>
                        <p className={`text-sm mt-1 ${colors.text} opacity-80`}>{stage.description}</p>
                      </div>
                      <div className="p-4 max-h-64 overflow-y-auto">
                        {stageEvents.length === 0 ? (
                          <p className="text-center text-sm text-brand-dark/50 dark:text-brand-cream/70 py-4">
                            No events in this stage
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {stageEvents.slice(0, 5).map((event) => (
                              <div
                                key={event.id}
                                className="p-2 rounded-lg bg-brand-cream/50 dark:bg-brand-surface/20"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                                    {formatEventType(event.event_type)}
                                  </span>
                                  <span className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                                    {formatDate(event.created_at)}
                                  </span>
                                </div>
                                {event.description && (
                                  <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1 truncate">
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
                                className="w-full text-center text-sm text-brand-accent dark:text-brand-accent-light hover:underline py-2"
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
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">
                  {selectedTimeline.item_title || "Unknown Title"}
                </h2>
                {selectedTimeline.item_author && (
                  <p className="text-brand-dark/70 dark:text-brand-cream/80">
                    by {selectedTimeline.item_author}
                  </p>
                )}
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                  Copy ID: {selectedTimeline.item_copy_id} | Barcode: {selectedTimeline.item_copy_barcode || "N/A"}
                </p>
              </div>

              {/* Statistics Overview */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
                  Lifecycle Statistics
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                  <div className="p-4 bg-brand-cream dark:bg-brand-surface/30 rounded-xl text-center">
                    <p className="text-3xl font-bold text-brand-dark dark:text-brand-cream">
                      {selectedTimeline.total_events}
                    </p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Total Events</p>
                  </div>
                  <div className="p-4 bg-brand-cream dark:bg-brand-surface/30 rounded-xl text-center">
                    <p className="text-3xl font-bold text-brand-dark dark:text-brand-cream">
                      {Object.values(getLifecycleStats(selectedTimeline)).filter(v => v > 0).length}
                    </p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Active Stages</p>
                  </div>
                  <div className="p-4 bg-brand-cream dark:bg-brand-surface/30 rounded-xl text-center">
                    <p className="text-3xl font-bold text-brand-accent dark:text-brand-accent-light">
                      {getLifecycleStats(selectedTimeline).circulation}
                    </p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Circulation Events</p>
                  </div>
                  <div className="p-4 bg-brand-cream dark:bg-brand-surface/30 rounded-xl text-center">
                    <p className="text-3xl font-bold text-brand-dark dark:text-brand-cream">
                      {selectedTimeline.events.length > 0
                        ? Math.ceil(
                            (new Date().getTime() - new Date(selectedTimeline.events[selectedTimeline.events.length - 1]!.created_at).getTime()) /
                              (1000 * 60 * 60 * 24)
                          )
                        : 0}
                    </p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Days in System</p>
                  </div>
                </div>

                {/* Stage Breakdown */}
                <h4 className="font-medium text-brand-dark dark:text-brand-cream mb-3">Events by Stage</h4>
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
                        <span className="w-24 text-sm text-brand-dark dark:text-brand-cream">{stage.label}</span>
                        <div className="flex-1 h-4 bg-brand-cream dark:bg-brand-surface/30 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${colors.bg.replace("dark:bg-", "dark:bg-").replace("/30", "/60")}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="w-12 text-right text-sm font-medium text-brand-dark dark:text-brand-cream">
                          {count}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Recent Events */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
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
                        className="flex items-start gap-3 p-3 rounded-xl bg-brand-cream/50 dark:bg-brand-surface/20"
                      >
                        <div className={`p-2 rounded-lg ${colors.bg}`}>
                          {(() => {
                            const Icon = STAGE_ICONS[stageKey]
                            return <Icon className={`w-4 h-4 ${colors.text}`} />
                          })()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-brand-dark dark:text-brand-cream">
                              {formatEventType(event.event_type)}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-xs ${colors.bg} ${colors.text}`}>
                              {LIFECYCLE_STAGES[stageKey]!.label}
                            </span>
                          </div>
                          {event.description && (
                            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                              {event.description}
                            </p>
                          )}
                          <div className="flex items-center gap-4 mt-1 text-xs text-brand-dark/60 dark:text-brand-cream/70">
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
                    className="w-full mt-4 py-2 text-center text-sm text-brand-accent dark:text-brand-accent-light hover:underline"
                  >
                    View all {selectedTimeline.total_events} events
                  </button>
                )}
              </div>
            </div>
          ) : null}
      {/* Add Event Modal */}
      {showAddEventModal && selectedTimeline && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full">
            <div className="p-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
                Add Lifecycle Event
              </h3>
              <button
                onClick={() => {
                  setShowAddEventModal(false)
                  setNewEvent({})
                }}
                className="p-1 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-2">
                  Adding event for: <span className="font-medium">{selectedTimeline.item_title}</span>
                </p>
                <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                  Copy ID: {selectedTimeline.item_copy_id} | Barcode: {selectedTimeline.item_copy_barcode || "N/A"}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Event Type *
                </label>
                <select
                  value={newEvent.event_type || ""}
                  onChange={(e) => setNewEvent({ ...newEvent, event_type: e.target.value as LifecycleEventType })}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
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
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Description
                </label>
                <textarea
                  value={newEvent.description || ""}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  placeholder={t('staffLifecycleManagement.optionalDescriptionOrNotes')}
                  rows={3}
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent resize-none"
                />
              </div>
            </div>
            <div className="p-4 border-t border-brand-border dark:border-earth-700 flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowAddEventModal(false)
                  setNewEvent({})
                }}
                className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAddEvent}
                disabled={!newEvent.event_type || isLoading}
                className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors disabled:opacity-50"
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
    </StaffLayout>
  )
}
