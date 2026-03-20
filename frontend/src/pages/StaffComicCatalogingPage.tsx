import { useState, useEffect, useCallback } from "react"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import {
  listComicSeries,
  createComicSeries,
  updateComicSeries,
  listComicIssues,
  createComicIssue,
  quickAddComicIssue,
  listStoryArcs,
  createStoryArc,
  listReadingOrderEvents,
  createReadingOrderEvent,
  listIssueCreators,
  addIssueCreator,
  listVariantCovers,
  ComicSeries,
  ComicIssue,
  StoryArc,
  ReadingOrderEvent,
  ComicIssueCreator,
  VariantCover,
  ComicSeriesCreate,
  ComicIssueCreate,
  StoryArcCreate,
  ReadingOrderEventCreate,
} from "../api/comic-cataloging-api"
import {
  BookOpen, Plus, Search, Loader2, X, BarChart3,
  Book, Layers, Users, ArrowRight, ChevronDown, ChevronUp, RefreshCw,
} from "lucide-react"
import toast from "react-hot-toast"
import { formatGenre } from "@/utils/format-utils"

type ActiveTab = "series" | "issues" | "story-arcs" | "reading-order" | "creators"

// ==================== Series Tab ====================

interface SeriesTabProps {
  series: ComicSeries[]
  isLoading: boolean
  onRefresh: () => void
}

function SeriesTab({ series, isLoading, onRefresh }: SeriesTabProps) {
  const [showForm, setShowForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [filterPublisher, setFilterPublisher] = useState("")
  const [editSeries, setEditSeries] = useState<ComicSeries | null>(null)
  const [form, setForm] = useState<ComicSeriesCreate>({
    title: "",
    publisher: "",
    original_language: "English",
    comic_format: "single_issue",
    is_ongoing: true,
    is_crossover_series: false,
  })

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.publisher.trim()) {
      toast.error("Title and publisher are required")
      return
    }
    setIsSaving(true)
    try {
      if (editSeries) {
        await updateComicSeries(editSeries.id, form)
        toast.success("Series updated")
      } else {
        await createComicSeries(form)
        toast.success(`Series "${form.title}" created`)
      }
      setShowForm(false)
      setEditSeries(null)
      setForm({ title: "", publisher: "", original_language: "English", comic_format: "single_issue", is_ongoing: true, is_crossover_series: false })
      onRefresh()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to save series"
      toast.error(msg)
    }
    setIsSaving(false)
  }

  const handleEdit = (s: ComicSeries) => {
    setEditSeries(s)
    setForm({
      title: s.title,
      ...(s.sort_title ? { sort_title: s.sort_title } : {}),
      ...(s.description ? { description: s.description } : {}),
      publisher: s.publisher,
      ...(s.publisher_imprint ? { publisher_imprint: s.publisher_imprint } : {}),
      original_language: s.original_language,
      comic_format: s.comic_format,
      is_ongoing: s.is_ongoing,
      ...(s.first_publication_year ? { first_publication_year: s.first_publication_year } : {}),
      is_crossover_series: s.is_crossover_series,
    })
    setShowForm(true)
  }

  const filtered = series.filter(s =>
    !filterPublisher || s.publisher.toLowerCase().includes(filterPublisher.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-50">Comic Series</h2>
        <div className="flex gap-3">
          <button onClick={onRefresh} className="p-2 text-earth-600 hover:text-earth-700 dark:text-earth-200 dark:hover:text-earth-200 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 rounded-lg" title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => { setShowForm(!showForm); setEditSeries(null) }}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-2"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showForm ? "Cancel" : "New Series"}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-indigo-100">
          <h3 className="font-semibold mb-4">{editSeries ? "Edit Series" : "Create New Series"}</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Title *</label>
              <input type="text" value={form.title}
                onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="e.g., The Amazing Spider-Man"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Sort Title</label>
              <input type="text" value={form.sort_title || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { sort_title: e.target.value } : {}) }))}
                placeholder="e.g., Amazing Spider-Man, The"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Publisher *</label>
              <input type="text" value={form.publisher}
                onChange={e => setForm(prev => ({ ...prev, publisher: e.target.value }))}
                placeholder="e.g., Marvel Comics"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Publisher Imprint</label>
              <input type="text" value={form.publisher_imprint || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { publisher_imprint: e.target.value } : {}) }))}
                placeholder="e.g., MAX, Vertigo"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Format</label>
              <select value={form.comic_format}
                onChange={e => setForm(prev => ({ ...prev, comic_format: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500">
                <option value="single_issue">Single Issue</option>
                <option value="trade_paperback">Trade Paperback</option>
                <option value="hardcover">Hardcover</option>
                <option value="omnibus">Omnibus</option>
                <option value="graphic_novel">Graphic Novel</option>
                <option value="mini_series">Mini-Series</option>
                <option value="limited_series">Limited Series</option>
                <option value="annual">Annual</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Original Language</label>
              <input type="text" value={form.original_language}
                onChange={e => setForm(prev => ({ ...prev, original_language: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">First Publication Year</label>
              <input type="number" value={form.first_publication_year || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { first_publication_year: Number(e.target.value) } : {}) }))}
                placeholder="e.g., 1963"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.is_ongoing}
                  onChange={e => setForm(prev => ({ ...prev, is_ongoing: e.target.checked }))}
                  className="rounded" />
                Ongoing Series
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.is_crossover_series}
                  onChange={e => setForm(prev => ({ ...prev, is_crossover_series: e.target.checked }))}
                  className="rounded" />
                Crossover / Event Series
              </label>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Description</label>
              <textarea value={form.description || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { description: e.target.value } : {}) }))}
                rows={3}
                placeholder="Brief description of the series..."
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={handleSubmit} disabled={isSaving}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2">
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {editSeries ? "Update Series" : "Create Series"}
            </button>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-earth-500 dark:text-earth-300" />
          <input type="text" value={filterPublisher}
            onChange={e => setFilterPublisher(e.target.value)}
            placeholder="Filter by publisher..."
            aria-label="Filter by publisher"
            className="w-full pl-9 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm" />
        </div>
        <span className="text-sm text-earth-600 dark:text-earth-300 self-center">{filtered.length} series</span>
      </div>

      {/* Series List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-earth-500 dark:text-earth-300" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-earth-600 dark:text-earth-300">
          No series found. Create the first one above.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(s => (
            <div key={s.id} className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-4 flex justify-between items-start">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-earth-900 dark:text-earth-50">{s.title}</h3>
                  {s.is_ongoing && (
                    <span className="text-xs px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full">Ongoing</span>
                  )}
                  {s.is_crossover_series && (
                    <span className="text-xs px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full">Crossover</span>
                  )}
                </div>
                <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                  {s.publisher}{s.publisher_imprint ? ` / ${s.publisher_imprint}` : ""} &bull; {s.comic_format.replace(/_/g, " ")}
                  {s.first_publication_year ? ` &bull; Est. ${s.first_publication_year}` : ""}
                </p>
                {s.description && (
                  <p className="text-xs text-earth-500 dark:text-earth-300 mt-1 line-clamp-2">{s.description}</p>
                )}
                <div className="flex gap-3 text-xs text-earth-500 dark:text-earth-300 mt-2">
                  {s.total_issues_published && <span>{s.total_issues_published} issues published</span>}
                  {s.genres && s.genres.length > 0 && <span>Genres: {s.genres.map(formatGenre).join(", ")}</span>}
                </div>
              </div>
              <button onClick={() => handleEdit(s)}
                className="ml-4 px-3 py-1 text-sm text-indigo-600 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-50 dark:bg-indigo-900/20 flex-shrink-0">
                Edit
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ==================== Issues Tab ====================

interface IssuesTabProps {
  series: ComicSeries[]
}

function IssuesTab({ series }: IssuesTabProps) {
  const [selectedSeriesId, setSelectedSeriesId] = useState<number | "">("")
  const [issues, setIssues] = useState<ComicIssue[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [showQuickAdd, setShowQuickAdd] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [expandedIssueId, setExpandedIssueId] = useState<number | null>(null)
  const [variantCovers, setVariantCovers] = useState<Record<number, VariantCover[]>>({})

  const [form, setForm] = useState<Partial<ComicIssueCreate>>({
    issue_number: "",
    catalog_item_id: 0,
    is_annual: false,
    is_special: false,
    has_variant_covers: false,
    is_part_of_crossover: false,
    is_color: true,
  })

  const [quickForm, setQuickForm] = useState({
    series_id: "" as number | "",
    catalog_item_id: "",
    issue_number: "",
    issue_title: "",
    isbn: "",
    page_count: "",
    publication_date: "",
  })

  const loadIssues = useCallback(async (sid: number) => {
    setIsLoading(true)
    try {
      const data = await listComicIssues(sid)
      setIssues(data)
    } catch {
      toast.error("Failed to load issues")
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    if (selectedSeriesId) loadIssues(Number(selectedSeriesId))
    else setIssues([])
  }, [selectedSeriesId, loadIssues])

  const loadVariantCovers = async (issueId: number) => {
    if (variantCovers[issueId]) return
    try {
      const covers = await listVariantCovers(issueId)
      setVariantCovers(prev => ({ ...prev, [issueId]: covers }))
    } catch {
      // silent
    }
  }

  const handleToggleExpand = (issueId: number) => {
    if (expandedIssueId === issueId) {
      setExpandedIssueId(null)
    } else {
      setExpandedIssueId(issueId)
      loadVariantCovers(issueId)
    }
  }

  const handleQuickAdd = async () => {
    if (!quickForm.series_id || !quickForm.issue_number.trim() || !quickForm.catalog_item_id.trim()) {
      toast.error("Series, issue number, and catalog item ID are required")
      return
    }
    setIsSaving(true)
    try {
      await quickAddComicIssue({
        series_id: Number(quickForm.series_id),
        issue_number: quickForm.issue_number,
        catalog_item_id: Number(quickForm.catalog_item_id),
        ...(quickForm.issue_title ? { issue_title: quickForm.issue_title } : {}),
        ...(quickForm.isbn ? { isbn: quickForm.isbn } : {}),
        ...(quickForm.page_count ? { page_count: Number(quickForm.page_count) } : {}),
        ...(quickForm.publication_date ? { publication_date: quickForm.publication_date } : {}),
      })
      toast.success(`Issue #${quickForm.issue_number} added`)
      setQuickForm({ series_id: "", catalog_item_id: "", issue_number: "", issue_title: "", isbn: "", page_count: "", publication_date: "" })
      if (selectedSeriesId === Number(quickForm.series_id)) {
        loadIssues(Number(quickForm.series_id))
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to add issue"
      toast.error(msg)
    }
    setIsSaving(false)
  }

  const handleCreateIssue = async () => {
    if (!form.series_id || !form.issue_number?.trim() || !form.catalog_item_id) {
      toast.error("Series, issue number, and catalog item ID are required")
      return
    }
    setIsSaving(true)
    try {
      await createComicIssue(form as ComicIssueCreate)
      toast.success(`Issue #${form.issue_number} created`)
      setShowForm(false)
      setForm({ issue_number: "", catalog_item_id: 0, is_annual: false, is_special: false, has_variant_covers: false, is_part_of_crossover: false, is_color: true })
      if (selectedSeriesId === form.series_id) loadIssues(form.series_id)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to create issue"
      toast.error(msg)
    }
    setIsSaving(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-50">Issues</h2>
        <div className="flex gap-2">
          <button onClick={() => { setShowQuickAdd(!showQuickAdd); setShowForm(false) }}
            className={`px-4 py-2 rounded-lg flex items-center gap-2 text-sm ${showQuickAdd ? "bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200" : "bg-green-600 text-white hover:bg-green-700"}`}>
            <ArrowRight className="w-4 h-4" /> Quick Add
          </button>
          <button onClick={() => { setShowForm(!showForm); setShowQuickAdd(false) }}
            className={`px-4 py-2 rounded-lg flex items-center gap-2 text-sm ${showForm ? "bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200" : "bg-indigo-600 text-white hover:bg-indigo-700"}`}>
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showForm ? "Cancel" : "Full Entry"}
          </button>
        </div>
      </div>

      {/* Quick Add Form */}
      {showQuickAdd && (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-green-100">
          <h3 className="font-semibold mb-4 text-green-700 dark:text-green-300">Quick Add Issue</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Series *</label>
              <select value={quickForm.series_id}
                onChange={e => setQuickForm(prev => ({ ...prev, series_id: e.target.value ? Number(e.target.value) : "" }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500">
                <option value="">Select a series...</option>
                {series.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Issue Number *</label>
              <input type="text" value={quickForm.issue_number}
                onChange={e => setQuickForm(prev => ({ ...prev, issue_number: e.target.value }))}
                placeholder="e.g., 1, 1A, Annual 2024"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Catalog Item ID *</label>
              <input type="number" value={quickForm.catalog_item_id}
                onChange={e => setQuickForm(prev => ({ ...prev, catalog_item_id: e.target.value }))}
                placeholder="Catalog item ID"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Issue Title</label>
              <input type="text" value={quickForm.issue_title}
                onChange={e => setQuickForm(prev => ({ ...prev, issue_title: e.target.value }))}
                placeholder="Optional story title"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">ISBN</label>
              <input type="text" value={quickForm.isbn}
                onChange={e => setQuickForm(prev => ({ ...prev, isbn: e.target.value }))}
                placeholder="978-..."
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Page Count</label>
              <input type="number" value={quickForm.page_count}
                onChange={e => setQuickForm(prev => ({ ...prev, page_count: e.target.value }))}
                placeholder="e.g., 32"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
            </div>
          </div>
          <button onClick={handleQuickAdd} disabled={isSaving}
            className="mt-4 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Quick Add Issue
          </button>
        </div>
      )}

      {/* Full Issue Form */}
      {showForm && (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-indigo-100">
          <h3 className="font-semibold mb-4">Create Issue (Full Entry)</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Series *</label>
              <select value={form.series_id || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { series_id: Number(e.target.value) } : {}) }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500">
                <option value="">Select a series...</option>
                {series.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Issue Number *</label>
              <input type="text" value={form.issue_number || ""}
                onChange={e => setForm(prev => ({ ...prev, issue_number: e.target.value }))}
                placeholder="e.g., 1, 1A, Annual 2024"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Catalog Item ID *</label>
              <input type="number" value={form.catalog_item_id || ""}
                onChange={e => setForm(prev => ({ ...prev, catalog_item_id: Number(e.target.value) }))}
                placeholder="Catalog item ID"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Issue Title</label>
              <input type="text" value={form.issue_title || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { issue_title: e.target.value } : {}) }))}
                placeholder="Story arc title"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Variant Designation</label>
              <input type="text" value={form.variant_designation || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { variant_designation: e.target.value } : {}) }))}
                placeholder="e.g., A, B, Director's Cut"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Cover Date</label>
              <input type="text" value={form.cover_date || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { cover_date: e.target.value } : {}) }))}
                placeholder="e.g., January 2024"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">ISBN</label>
              <input type="text" value={form.isbn || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { isbn: e.target.value } : {}) }))}
                placeholder="978-..."
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">UPC Code</label>
              <input type="text" value={form.upc_code || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { upc_code: e.target.value } : {}) }))}
                placeholder="UPC barcode"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Page Count</label>
              <input type="number" value={form.page_count || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { page_count: Number(e.target.value) } : {}) }))}
                placeholder="e.g., 32"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Rating</label>
              <select value={form.rating || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { rating: e.target.value } : {}) }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500">
                <option value="">Not Rated</option>
                <option value="All Ages">All Ages</option>
                <option value="T">T - Teen</option>
                <option value="T+">T+ - Teen Plus</option>
                <option value="Parental Advisory">Parental Advisory</option>
                <option value="MAX">MAX - Explicit Content</option>
                <option value="MA">MA - Mature Audiences</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Crossover Event</label>
              <input type="text" value={form.crossover_event || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { crossover_event: e.target.value } : {}) }))}
                placeholder="e.g., Secret Wars, Civil War"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.is_annual}
                  onChange={e => setForm(prev => ({ ...prev, is_annual: e.target.checked }))} className="rounded" />
                Annual Issue
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.is_special}
                  onChange={e => setForm(prev => ({ ...prev, is_special: e.target.checked }))} className="rounded" />
                Special Issue
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.has_variant_covers}
                  onChange={e => setForm(prev => ({ ...prev, has_variant_covers: e.target.checked }))} className="rounded" />
                Has Variant Covers
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.is_part_of_crossover}
                  onChange={e => setForm(prev => ({ ...prev, is_part_of_crossover: e.target.checked }))} className="rounded" />
                Part of Crossover Event
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.is_color ?? true}
                  onChange={e => setForm(prev => ({ ...prev, is_color: e.target.checked }))} className="rounded" />
                Color Issue
              </label>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Story Synopsis</label>
              <textarea value={form.story_synopsis || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { story_synopsis: e.target.value } : {}) }))}
                rows={3}
                placeholder="Summary of the story in this issue..."
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
          <button onClick={handleCreateIssue} disabled={isSaving}
            className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Create Issue
          </button>
        </div>
      )}

      {/* Series Filter */}
      <div className="flex gap-3 items-center">
        <label className="text-sm font-medium text-earth-700 dark:text-earth-200">Filter by Series:</label>
        <select value={selectedSeriesId}
          onChange={e => setSelectedSeriesId(e.target.value ? Number(e.target.value) : "")}
          className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm">
          <option value="">All series</option>
          {series.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        {selectedSeriesId && (
          <span className="text-sm text-earth-600 dark:text-earth-300">{issues.length} issues</span>
        )}
      </div>

      {/* Issues List */}
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-earth-500 dark:text-earth-300" /></div>
      ) : !selectedSeriesId ? (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-earth-600 dark:text-earth-300">
          Select a series above to view its issues.
        </div>
      ) : issues.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-earth-600 dark:text-earth-300">
          No issues for this series yet.
        </div>
      ) : (
        <div className="space-y-2">
          {issues.map(issue => (
            <div key={issue.id} className="bg-white dark:bg-earth-800 rounded-lg shadow-sm overflow-hidden">
              <div className="p-4 flex justify-between items-start">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm bg-earth-100 dark:bg-earth-700 px-2 py-0.5 rounded">#{issue.issue_number}</span>
                    {issue.issue_title && <span className="font-semibold text-earth-900 dark:text-earth-50">{issue.issue_title}</span>}
                    {issue.is_annual && <span className="text-xs px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 rounded-full">Annual</span>}
                    {issue.is_special && <span className="text-xs px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded-full">Special</span>}
                    {issue.is_part_of_crossover && <span className="text-xs px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full">Crossover</span>}
                    {issue.has_variant_covers && <span className="text-xs px-2 py-0.5 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded-full">Variants</span>}
                  </div>
                  <div className="flex gap-3 text-xs text-earth-500 dark:text-earth-300 mt-1">
                    {issue.cover_date && <span>{issue.cover_date}</span>}
                    {issue.page_count && <span>{issue.page_count} pages</span>}
                    {issue.rating && <span>Rating: {issue.rating}</span>}
                    {issue.isbn && <span>ISBN: {issue.isbn}</span>}
                  </div>
                </div>
                <button onClick={() => handleToggleExpand(issue.id)}
                  className="ml-3 p-1 text-earth-500 hover:text-earth-600 dark:text-earth-300 dark:hover:text-earth-300">
                  {expandedIssueId === issue.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

              {expandedIssueId === issue.id && (
                <div className="border-t px-4 py-3 bg-earth-50 dark:bg-earth-900 space-y-3 text-sm">
                  {issue.story_synopsis && (
                    <p className="text-earth-600 dark:text-earth-300"><strong>Synopsis:</strong> {issue.story_synopsis}</p>
                  )}
                  {issue.crossover_event && (
                    <p className="text-earth-600 dark:text-earth-300"><strong>Crossover Event:</strong> {issue.crossover_event}</p>
                  )}
                  {issue.writers && issue.writers.length > 0 && (
                    <p className="text-earth-600 dark:text-earth-300"><strong>Writers:</strong> {issue.writers.join(", ")}</p>
                  )}
                  {issue.artists && issue.artists.length > 0 && (
                    <p className="text-earth-600 dark:text-earth-300"><strong>Artists:</strong> {issue.artists.join(", ")}</p>
                  )}
                  {issue.content_warnings && issue.content_warnings.length > 0 && (
                    <p className="text-earth-600 dark:text-earth-300">
                      <strong>Content Warnings:</strong> {issue.content_warnings.join(", ")}
                    </p>
                  )}
                  {variantCovers[issue.id] && variantCovers[issue.id]!.length > 0 && (
                    <div>
                      <strong>Variant Covers ({variantCovers[issue.id]!.length}):</strong>
                      <ul className="mt-1 space-y-1">
                        {variantCovers[issue.id]!.map(vc => (
                          <li key={vc.id} className="text-earth-600 dark:text-earth-300">
                            {vc.variant_type}{vc.variant_name ? ` - ${vc.variant_name}` : ""}
                            {vc.cover_artist ? ` by ${vc.cover_artist}` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ==================== Story Arcs Tab ====================

interface StoryArcsTabProps {
  series: ComicSeries[]
}

function StoryArcsTab({ series }: StoryArcsTabProps) {
  const [selectedSeriesId, setSelectedSeriesId] = useState<number | "">("")
  const [arcs, setArcs] = useState<StoryArc[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [form, setForm] = useState<StoryArcCreate>({
    series_id: 0,
    arc_title: "",
    is_crossover: false,
    is_prequel: false,
    is_sequel: false,
    recommended_reading_order: false,
  })

  const loadArcs = useCallback(async (sid: number) => {
    setIsLoading(true)
    try {
      const data = await listStoryArcs(sid)
      setArcs(data)
    } catch {
      toast.error("Failed to load story arcs")
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    if (selectedSeriesId) loadArcs(Number(selectedSeriesId))
    else setArcs([])
  }, [selectedSeriesId, loadArcs])

  const handleCreate = async () => {
    if (!form.series_id || !form.arc_title.trim()) {
      toast.error("Series and arc title are required")
      return
    }
    setIsSaving(true)
    try {
      await createStoryArc(form)
      toast.success(`Story arc "${form.arc_title}" created`)
      setShowForm(false)
      setForm({ series_id: 0, arc_title: "", is_crossover: false, is_prequel: false, is_sequel: false, recommended_reading_order: false })
      if (selectedSeriesId === form.series_id) loadArcs(form.series_id)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to create story arc"
      toast.error(msg)
    }
    setIsSaving(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-50">Story Arcs</h2>
        <button onClick={() => setShowForm(!showForm)}
          className={`px-4 py-2 rounded-lg flex items-center gap-2 ${showForm ? "bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200" : "bg-indigo-600 text-white hover:bg-indigo-700"}`}>
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "New Story Arc"}
        </button>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-indigo-100">
          <h3 className="font-semibold mb-4">Create Story Arc</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Series *</label>
              <select value={form.series_id || ""}
                onChange={e => setForm(prev => ({ ...prev, series_id: Number(e.target.value) }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500">
                <option value="">Select a series...</option>
                {series.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Arc Title *</label>
              <input type="text" value={form.arc_title}
                onChange={e => setForm(prev => ({ ...prev, arc_title: e.target.value }))}
                placeholder="e.g., The Dark Phoenix Saga"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Start Issue</label>
              <input type="text" value={form.start_issue_number || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { start_issue_number: e.target.value } : {}) }))}
                placeholder="e.g., 129"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">End Issue</label>
              <input type="text" value={form.end_issue_number || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { end_issue_number: e.target.value } : {}) }))}
                placeholder="e.g., 137"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Crossover Event Name</label>
              <input type="text" value={form.crossover_event_name || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { crossover_event_name: e.target.value } : {}) }))}
                placeholder="e.g., Secret Wars"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Sequence Number</label>
              <input type="number" value={form.sequence_number || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { sequence_number: Number(e.target.value) } : {}) }))}
                placeholder="Order in series"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.is_crossover}
                  onChange={e => setForm(prev => ({ ...prev, is_crossover: e.target.checked }))} className="rounded" />
                Crossover Arc
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.is_prequel}
                  onChange={e => setForm(prev => ({ ...prev, is_prequel: e.target.checked }))} className="rounded" />
                Is Prequel
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.is_sequel}
                  onChange={e => setForm(prev => ({ ...prev, is_sequel: e.target.checked }))} className="rounded" />
                Is Sequel
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input type="checkbox" checked={form.recommended_reading_order}
                  onChange={e => setForm(prev => ({ ...prev, recommended_reading_order: e.target.checked }))} className="rounded" />
                Recommended Reading Order
              </label>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Description</label>
              <textarea value={form.description || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { description: e.target.value } : {}) }))}
                rows={3}
                placeholder="Overview of this story arc..."
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Skip Notes</label>
              <input type="text" value={form.skip_notes || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { skip_notes: e.target.value } : {}) }))}
                placeholder="Notes for readers who want to skip this arc"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
          <button onClick={handleCreate} disabled={isSaving}
            className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Create Story Arc
          </button>
        </div>
      )}

      {/* Series Filter */}
      <div className="flex gap-3 items-center">
        <label className="text-sm font-medium text-earth-700 dark:text-earth-200">Filter by Series:</label>
        <select value={selectedSeriesId}
          onChange={e => setSelectedSeriesId(e.target.value ? Number(e.target.value) : "")}
          className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm">
          <option value="">All series</option>
          {series.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
      </div>

      {/* Arc List */}
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-earth-500 dark:text-earth-300" /></div>
      ) : !selectedSeriesId ? (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-earth-600 dark:text-earth-300">
          Select a series to view its story arcs.
        </div>
      ) : arcs.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-earth-600 dark:text-earth-300">
          No story arcs for this series yet.
        </div>
      ) : (
        <div className="space-y-3">
          {arcs.map(arc => (
            <div key={arc.id} className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {arc.sequence_number && (
                      <span className="text-xs bg-earth-100 dark:bg-earth-700 px-2 py-0.5 rounded font-mono">#{arc.sequence_number}</span>
                    )}
                    <h3 className="font-semibold text-earth-900 dark:text-earth-50">{arc.arc_title}</h3>
                    {arc.is_crossover && <span className="text-xs px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full">Crossover</span>}
                    {arc.recommended_reading_order && <span className="text-xs px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full">Recommended</span>}
                    {arc.is_prequel && <span className="text-xs px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded-full">Prequel</span>}
                    {arc.is_sequel && <span className="text-xs px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded-full">Sequel</span>}
                  </div>
                  <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                    {arc.start_issue_number && arc.end_issue_number
                      ? `Issues #${arc.start_issue_number} - #${arc.end_issue_number}`
                      : arc.start_issue_number
                        ? `Starting #${arc.start_issue_number}`
                        : ""}
                    {arc.crossover_event_name && ` | Event: ${arc.crossover_event_name}`}
                  </p>
                  {arc.description && (
                    <p className="text-xs text-earth-500 dark:text-earth-300 mt-1 line-clamp-2">{arc.description}</p>
                  )}
                  {arc.skip_notes && (
                    <p className="text-xs text-amber-600 mt-1 italic">Skip note: {arc.skip_notes}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ==================== Reading Order Tab ====================

function ReadingOrderTab() {
  const [events, setEvents] = useState<ReadingOrderEvent[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [form, setForm] = useState<ReadingOrderEventCreate>({
    event_name: "",
    event_type: "",
  })

  const loadEvents = useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await listReadingOrderEvents()
      setEvents(data)
    } catch {
      toast.error("Failed to load reading order events")
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  const handleCreate = async () => {
    if (!form.event_name.trim()) {
      toast.error("Event name is required")
      return
    }
    setIsSaving(true)
    try {
      await createReadingOrderEvent(form)
      toast.success(`Event "${form.event_name}" created`)
      setShowForm(false)
      setForm({ event_name: "", event_type: "" })
      loadEvents()
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to create event"
      toast.error(msg)
    }
    setIsSaving(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-50">Reading Order Events</h2>
        <button onClick={() => setShowForm(!showForm)}
          className={`px-4 py-2 rounded-lg flex items-center gap-2 ${showForm ? "bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200" : "bg-indigo-600 text-white hover:bg-indigo-700"}`}>
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "New Event"}
        </button>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-indigo-100">
          <h3 className="font-semibold mb-4">Create Reading Order Event</h3>
          <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
            Reading order events group crossover storylines that span multiple series,
            providing patrons with a recommended reading sequence.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Event Name *</label>
              <input type="text" value={form.event_name}
                onChange={e => setForm(prev => ({ ...prev, event_name: e.target.value }))}
                placeholder="e.g., Secret Wars, Civil War, Infinity Gauntlet"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Event Type</label>
              <select value={form.event_type || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { event_type: e.target.value } : {}) }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500">
                <option value="">Select type...</option>
                <option value="crossover">Crossover Event</option>
                <option value="mega_event">Mega Event</option>
                <option value="mini_event">Mini Event</option>
                <option value="annual_crossover">Annual Crossover</option>
                <option value="universe_wide">Universe-Wide</option>
                <option value="line_wide">Line-Wide</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Total Issues</label>
              <input type="number" value={form.total_issues || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { total_issues: Number(e.target.value) } : {}) }))}
                placeholder="Total issue count across all series"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Start Date</label>
              <input type="text" value={form.start_date || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { start_date: e.target.value } : {}) }))}
                placeholder="YYYY-MM-DD"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">End Date</label>
              <input type="text" value={form.end_date || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { end_date: e.target.value } : {}) }))}
                placeholder="YYYY-MM-DD"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Description</label>
              <textarea value={form.description || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { description: e.target.value } : {}) }))}
                rows={3}
                placeholder="Overview of this crossover event..."
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
          <button onClick={handleCreate} disabled={isSaving}
            className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Create Event
          </button>
        </div>
      )}

      {/* Events List */}
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-earth-500 dark:text-earth-300" /></div>
      ) : events.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-earth-600 dark:text-earth-300">
          No reading order events yet. Create one to track crossover storylines.
        </div>
      ) : (
        <div className="space-y-3">
          {events.map(event => (
            <div key={event.id} className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-earth-900 dark:text-earth-50">{event.event_name}</h3>
                    {event.event_type && (
                      <span className="text-xs px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full capitalize">
                        {event.event_type.replace(/_/g, " ")}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-3 text-xs text-earth-500 dark:text-earth-300 mt-1">
                    {event.total_issues && <span>{event.total_issues} issues</span>}
                    {event.start_date && <span>Start: {new Date(event.start_date).toLocaleDateString()}</span>}
                    {event.end_date && <span>End: {new Date(event.end_date).toLocaleDateString()}</span>}
                  </div>
                  {event.description && (
                    <p className="text-sm text-earth-600 dark:text-earth-300 mt-2 line-clamp-2">{event.description}</p>
                  )}
                  {event.primary_series && event.primary_series.length > 0 && (
                    <p className="text-xs text-earth-500 dark:text-earth-300 mt-1">
                      Primary series: {event.primary_series.join(", ")}
                    </p>
                  )}
                  {event.crossover_series && event.crossover_series.length > 0 && (
                    <p className="text-xs text-earth-500 dark:text-earth-300 mt-1">
                      Also includes: {event.crossover_series.join(", ")}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ==================== Creators Tab ====================

interface CreatorsTabProps {
  series: ComicSeries[]
}

function CreatorsTab({ series }: CreatorsTabProps) {
  const [selectedSeriesId, setSelectedSeriesId] = useState<number | "">("")
  const [issues, setIssues] = useState<ComicIssue[]>([])
  const [selectedIssueId, setSelectedIssueId] = useState<number | "">("")
  const [creators, setCreators] = useState<ComicIssueCreator[]>([])
  const [isLoadingIssues, setIsLoadingIssues] = useState(false)
  const [isLoadingCreators, setIsLoadingCreators] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [form, setForm] = useState({
    creator_name: "",
    creator_role: "writer",
    display_order: "",
    creator_authority_id: "",
    creator_authority_source: "",
  })

  const loadIssues = useCallback(async (sid: number) => {
    setIsLoadingIssues(true)
    try {
      const data = await listComicIssues(sid)
      setIssues(data)
    } catch {
      // silent
    }
    setIsLoadingIssues(false)
  }, [])

  const loadCreators = useCallback(async (issueId: number) => {
    setIsLoadingCreators(true)
    try {
      const data = await listIssueCreators(issueId)
      setCreators(data)
    } catch {
      toast.error("Failed to load creators")
    }
    setIsLoadingCreators(false)
  }, [])

  useEffect(() => {
    if (selectedSeriesId) loadIssues(Number(selectedSeriesId))
    else { setIssues([]); setSelectedIssueId(""); setCreators([]) }
  }, [selectedSeriesId, loadIssues])

  useEffect(() => {
    if (selectedIssueId) loadCreators(Number(selectedIssueId))
    else setCreators([])
  }, [selectedIssueId, loadCreators])

  const handleAddCreator = async () => {
    if (!selectedIssueId || !form.creator_name.trim() || !form.creator_role.trim()) {
      toast.error("Issue, creator name, and role are required")
      return
    }
    setIsSaving(true)
    try {
      await addIssueCreator(Number(selectedIssueId), {
        creator_name: form.creator_name,
        creator_role: form.creator_role,
        ...(form.display_order ? { display_order: Number(form.display_order) } : {}),
        ...(form.creator_authority_id ? { creator_authority_id: form.creator_authority_id } : {}),
        ...(form.creator_authority_source ? { creator_authority_source: form.creator_authority_source } : {}),
      })
      toast.success(`${form.creator_name} added as ${form.creator_role}`)
      setForm({ creator_name: "", creator_role: "writer", display_order: "", creator_authority_id: "", creator_authority_source: "" })
      setShowForm(false)
      loadCreators(Number(selectedIssueId))
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to add creator"
      toast.error(msg)
    }
    setIsSaving(false)
  }

  const CREATOR_ROLES = [
    "writer", "penciler", "inker", "colorist", "letterer",
    "cover_artist", "editor", "assistant_editor", "creative_director",
    "story", "art", "pencils_inks", "translator",
  ]

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-50">Creator Roles</h2>
        <button onClick={() => setShowForm(!showForm)} disabled={!selectedIssueId}
          className={`px-4 py-2 rounded-lg flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${showForm ? "bg-earth-200 dark:bg-earth-600 text-earth-700 dark:text-earth-200" : "bg-indigo-600 text-white hover:bg-indigo-700"}`}>
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "Add Creator"}
        </button>
      </div>

      {/* Series & Issue Filters */}
      <div className="flex gap-4 flex-wrap">
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Series</label>
          <select value={selectedSeriesId}
            onChange={e => setSelectedSeriesId(e.target.value ? Number(e.target.value) : "")}
            className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm">
            <option value="">Select series...</option>
            {series.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </div>
        {selectedSeriesId && (
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Issue</label>
            {isLoadingIssues ? (
              <div className="px-3 py-2"><Loader2 className="w-4 h-4 animate-spin" /></div>
            ) : (
              <select value={selectedIssueId}
                onChange={e => setSelectedIssueId(e.target.value ? Number(e.target.value) : "")}
                className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm">
                <option value="">Select issue...</option>
                {issues.map(i => (
                  <option key={i.id} value={i.id}>
                    #{i.issue_number}{i.issue_title ? ` - ${i.issue_title}` : ""}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {showForm && selectedIssueId && (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-indigo-100">
          <h3 className="font-semibold mb-4">Add Creator to Issue</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Creator Name *</label>
              <input type="text" value={form.creator_name}
                onChange={e => setForm(prev => ({ ...prev, creator_name: e.target.value }))}
                placeholder="e.g., Stan Lee"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Role *</label>
              <select value={form.creator_role}
                onChange={e => setForm(prev => ({ ...prev, creator_role: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500">
                {CREATOR_ROLES.map(role => (
                  <option key={role} value={role}>{role.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Display Order</label>
              <input type="number" value={form.display_order}
                onChange={e => setForm(prev => ({ ...prev, display_order: e.target.value }))}
                placeholder="1, 2, 3..."
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Authority Source</label>
              <select value={form.creator_authority_source}
                onChange={e => setForm(prev => ({ ...prev, creator_authority_source: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500">
                <option value="">None</option>
                <option value="LCNAF">LCNAF</option>
                <option value="VIAF">VIAF</option>
                <option value="ISNI">ISNI</option>
                <option value="GND">GND</option>
              </select>
            </div>
            {form.creator_authority_source && (
              <div>
                <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">Authority ID</label>
                <input type="text" value={form.creator_authority_id}
                  onChange={e => setForm(prev => ({ ...prev, creator_authority_id: e.target.value }))}
                  placeholder="Authority record identifier"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
              </div>
            )}
          </div>
          <button onClick={handleAddCreator} disabled={isSaving}
            className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2">
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4" />}
            Add Creator
          </button>
        </div>
      )}

      {/* Creators List */}
      {!selectedIssueId ? (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-earth-600 dark:text-earth-300">
          Select a series and issue above to manage creators.
        </div>
      ) : isLoadingCreators ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-earth-500 dark:text-earth-300" /></div>
      ) : creators.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-earth-600 dark:text-earth-300">
          No creators added to this issue yet.
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-earth-50 dark:bg-earth-900 text-left text-xs uppercase text-earth-600 dark:text-earth-300">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Creator</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Authority</th>
                <th className="px-4 py-3">Added</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {creators.map(c => (
                <tr key={c.id} className="hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800">
                  <td className="px-4 py-3 text-earth-600 dark:text-earth-300">{c.display_order ?? "-"}</td>
                  <td className="px-4 py-3 font-medium">{c.creator_name}</td>
                  <td className="px-4 py-3 capitalize">{c.creator_role.replace(/_/g, " ")}</td>
                  <td className="px-4 py-3 text-earth-600 dark:text-earth-300 text-xs">
                    {c.creator_authority_source ? `${c.creator_authority_source}: ${c.creator_authority_id || ""}` : "-"}
                  </td>
                  <td className="px-4 py-3 text-earth-600 dark:text-earth-300 text-xs">
                    {new Date(c.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ==================== Main Page ====================

export default function StaffComicCatalogingPage(): React.ReactElement {
  const { user, isLoading: authLoading } = useAuth()
  const [activeTab, setActiveTab] = useState<ActiveTab>("series")
  const [series, setSeries] = useState<ComicSeries[]>([])
  const [isLoadingSeries, setIsLoadingSeries] = useState(false)

  const loadSeries = useCallback(async () => {
    setIsLoadingSeries(true)
    try {
      const data = await listComicSeries(undefined, 0, 100)
      setSeries(data)
    } catch {
      // silent fallback
    }
    setIsLoadingSeries(false)
  }, [])

  useEffect(() => {
    if (!authLoading && user) {
      loadSeries()
    }
  }, [authLoading, user, loadSeries])

  if (authLoading) {
    return (
      <StaffLayout title="Comic &amp; Graphic Novel Cataloging">
        <Loader2 className="w-6 h-6 animate-spin" />
      </StaffLayout>
    )
  }

  const tabs: { key: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { key: "series", label: "Series", icon: <Book className="w-4 h-4" /> },
    { key: "issues", label: "Issues", icon: <BookOpen className="w-4 h-4" /> },
    { key: "story-arcs", label: "Story Arcs", icon: <Layers className="w-4 h-4" /> },
    { key: "reading-order", label: "Reading Order", icon: <ArrowRight className="w-4 h-4" /> },
    { key: "creators", label: "Creators", icon: <Users className="w-4 h-4" /> },
  ]

  return (
    <StaffLayout title="Comic & Graphic Novel Cataloging">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-1">
              <BarChart3 className="w-6 h-6 text-indigo-600" />
              <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-50">Comic &amp; Graphic Novel Cataloging</h1>
            </div>
            <p className="text-earth-600 dark:text-earth-300 mt-1">
              Manage comic series, issue tracking with variant covers, creator roles, story arc grouping,
              and reading order for crossover events.
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="flex space-x-1 bg-white dark:bg-earth-800 rounded-lg shadow-sm p-1 mb-6 overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.key
                    ? "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300"
                    : "text-earth-600 dark:text-earth-300 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === "series" && (
            <SeriesTab series={series} isLoading={isLoadingSeries} onRefresh={loadSeries} />
          )}
          {activeTab === "issues" && (
            <IssuesTab series={series} />
          )}
          {activeTab === "story-arcs" && (
            <StoryArcsTab series={series} />
          )}
          {activeTab === "reading-order" && (
            <ReadingOrderTab />
          )}
          {activeTab === "creators" && (
            <CreatorsTab series={series} />
          )}
        </div>
    </StaffLayout>
  )
}
