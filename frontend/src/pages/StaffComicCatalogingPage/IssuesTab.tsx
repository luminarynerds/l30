/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from "react"
import {
  listComicIssues,
  createComicIssue,
  quickAddComicIssue,
  listVariantCovers,
  ComicIssue,
  VariantCover,
  ComicIssueCreate,
} from "../../api/comic-cataloging-api"
import {
  Plus, Loader2, X, ArrowRight, ChevronDown, ChevronUp,
} from "lucide-react"
import toast from "react-hot-toast"
import { IssuesTabProps } from "./types"
import { t } from '@/i18n'

export function IssuesTab({ series }: IssuesTabProps) {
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
      toast.error(t('toast.issuesTab.failedToLoadIssues'))
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    if (selectedSeriesId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- loadIssues is an async fetch (sets loading state then awaits the API); fetching on selection change is a legitimate effect
      loadIssues(Number(selectedSeriesId))
    } else {
      setIssues([])
    }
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
      toast.error(t('toast.issuesTab.seriesIssueNumberAndCatalog'))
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
      toast.success(t('toast.issuesTab.issueIssuenumberAdded', { issuenumber: quickForm.issue_number }))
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
      toast.error(t('toast.issuesTab.seriesIssueNumberAndCatalog'))
      return
    }
    setIsSaving(true)
    try {
      await createComicIssue(form as ComicIssueCreate)
      toast.success(t('toast.issuesTab.issueIssuenumberCreated', { issuenumber: form.issue_number }))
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
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Issues</h2>
        <div className="flex gap-2">
          <button onClick={() => { setShowQuickAdd(!showQuickAdd); setShowForm(false) }}
            className={`px-4 py-2 rounded-lg flex items-center gap-2 text-sm ${showQuickAdd ? "bg-earth-200 dark:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70" : "bg-status-success-600 text-white hover:bg-status-success-700"}`}>
            <ArrowRight className="w-4 h-4" /> Quick Add
          </button>
          <button onClick={() => { setShowForm(!showForm); setShowQuickAdd(false) }}
            className={`px-4 py-2 rounded-lg flex items-center gap-2 text-sm ${showForm ? "bg-earth-200 dark:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70" : "bg-lsc-rose text-white hover:bg-lsc-rose/90"}`}>
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showForm ? "Cancel" : "Full Entry"}
          </button>
        </div>
      </div>

      {/* Quick Add Form */}
      {showQuickAdd && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-status-success-100">
          <h3 className="font-serif font-semibold mb-4 text-status-success-700 dark:text-status-success-300">Quick Add Issue</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Series *</label>
              <select value={quickForm.series_id}
                onChange={e => setQuickForm(prev => ({ ...prev, series_id: e.target.value ? Number(e.target.value) : "" }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-status-success-500">
                <option value="">Select a series...</option>
                {series.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Issue Number *</label>
              <input type="text" value={quickForm.issue_number}
                onChange={e => setQuickForm(prev => ({ ...prev, issue_number: e.target.value }))}
                placeholder={t('placeholder.issuesTab.eg11aAnnual')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-status-success-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Catalog Item ID *</label>
              <input type="number" value={quickForm.catalog_item_id}
                onChange={e => setQuickForm(prev => ({ ...prev, catalog_item_id: e.target.value }))}
                placeholder={t('placeholder.issuesTab.catalogItemId')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-status-success-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Issue Title</label>
              <input type="text" value={quickForm.issue_title}
                onChange={e => setQuickForm(prev => ({ ...prev, issue_title: e.target.value }))}
                placeholder={t('placeholder.issuesTab.optionalStoryTitle')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-status-success-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">ISBN</label>
              <input type="text" value={quickForm.isbn}
                onChange={e => setQuickForm(prev => ({ ...prev, isbn: e.target.value }))}
                placeholder={t('placeholder.issuesTab.978')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-status-success-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Page Count</label>
              <input type="number" value={quickForm.page_count}
                onChange={e => setQuickForm(prev => ({ ...prev, page_count: e.target.value }))}
                placeholder={t('placeholder.issuesTab.eg32')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-status-success-500" />
            </div>
          </div>
          <button onClick={handleQuickAdd} disabled={isSaving}
            className="mt-4 px-6 py-2 bg-status-success-600 text-white rounded-lg hover:bg-status-success-700 disabled:opacity-50 flex items-center gap-2">
            {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Plus className="w-4 h-4" />}
            Quick Add Issue
          </button>
        </div>
      )}

      {/* Full Issue Form */}
      {showForm && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-lsc-rose/30">
          <h3 className="font-serif font-semibold mb-4">Create Issue (Full Entry)</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Series *</label>
              <select value={form.series_id || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { series_id: Number(e.target.value) } : {}) }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose">
                <option value="">Select a series...</option>
                {series.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Issue Number *</label>
              <input type="text" value={form.issue_number || ""}
                onChange={e => setForm(prev => ({ ...prev, issue_number: e.target.value }))}
                placeholder={t('placeholder.issuesTab.eg11aAnnual')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Catalog Item ID *</label>
              <input type="number" value={form.catalog_item_id || ""}
                onChange={e => setForm(prev => ({ ...prev, catalog_item_id: Number(e.target.value) }))}
                placeholder={t('placeholder.issuesTab.catalogItemId')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Issue Title</label>
              <input type="text" value={form.issue_title || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { issue_title: e.target.value } : {}) }))}
                placeholder={t('placeholder.issuesTab.storyArcTitle')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Variant Designation</label>
              <input type="text" value={form.variant_designation || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { variant_designation: e.target.value } : {}) }))}
                placeholder={t('placeholder.issuesTab.egABDirectors')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Cover Date</label>
              <input type="text" value={form.cover_date || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { cover_date: e.target.value } : {}) }))}
                placeholder={t('placeholder.issuesTab.egJanuary2024')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">ISBN</label>
              <input type="text" value={form.isbn || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { isbn: e.target.value } : {}) }))}
                placeholder={t('placeholder.issuesTab.978')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">UPC Code</label>
              <input type="text" value={form.upc_code || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { upc_code: e.target.value } : {}) }))}
                placeholder={t('placeholder.issuesTab.upcBarcode')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Page Count</label>
              <input type="number" value={form.page_count || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { page_count: Number(e.target.value) } : {}) }))}
                placeholder={t('placeholder.issuesTab.eg32')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Rating</label>
              <select value={form.rating || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { rating: e.target.value } : {}) }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose">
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
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Crossover Event</label>
              <input type="text" value={form.crossover_event || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { crossover_event: e.target.value } : {}) }))}
                placeholder={t('placeholder.issuesTab.egSecretWarsCivil')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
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
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Story Synopsis</label>
              <textarea value={form.story_synopsis || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { story_synopsis: e.target.value } : {}) }))}
                rows={3}
                placeholder={t('placeholder.issuesTab.summaryOfTheStory')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
          </div>
          <button onClick={handleCreateIssue} disabled={isSaving}
            className="mt-4 px-6 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 disabled:opacity-50 flex items-center gap-2">
            {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Plus className="w-4 h-4" />}
            Create Issue
          </button>
        </div>
      )}

      {/* Series Filter */}
      <div className="flex gap-3 items-center">
        <label className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Filter by Series:</label>
        <select value={selectedSeriesId}
          onChange={e => setSelectedSeriesId(e.target.value ? Number(e.target.value) : "")}
          className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose text-sm">
          <option value="">All series</option>
          {series.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        {selectedSeriesId && (
          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{issues.length} issues</span>
        )}
      </div>

      {/* Issues List */}
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /></div>
      ) : !selectedSeriesId ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
          Select a series above to view its issues.
        </div>
      ) : issues.length === 0 ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
          No issues for this series yet.
        </div>
      ) : (
        <div className="space-y-2">
          {issues.map(issue => (
            <div key={issue.id} className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm overflow-hidden">
              <div className="p-4 flex justify-between items-start">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm bg-earth-100 dark:bg-earth-700 px-2 py-0.5 rounded">#{issue.issue_number}</span>
                    {issue.issue_title && <span className="font-semibold text-lsc-dark dark:text-lsc-cream">{issue.issue_title}</span>}
                    {issue.is_annual && <span className="text-xs px-2 py-0.5 bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-300 rounded-full">Annual</span>}
                    {issue.is_special && <span className="text-xs px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-rose dark:text-lsc-rose-light rounded-full">Special</span>}
                    {issue.is_part_of_crossover && <span className="text-xs px-2 py-0.5 bg-category-100 dark:bg-category-900/30 text-category-700 dark:text-category-300 rounded-full">Crossover</span>}
                    {issue.has_variant_covers && <span className="text-xs px-2 py-0.5 bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-300 rounded-full">Variants</span>}
                  </div>
                  <div className="flex gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    {issue.cover_date && <span>{issue.cover_date}</span>}
                    {issue.page_count && <span>{issue.page_count} pages</span>}
                    {issue.rating && <span>Rating: {issue.rating}</span>}
                    {issue.isbn && <span>ISBN: {issue.isbn}</span>}
                  </div>
                </div>
                <button onClick={() => handleToggleExpand(issue.id)}
                  className="ml-3 p-1 text-earth-600 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-300">
                  {expandedIssueId === issue.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

              {expandedIssueId === issue.id && (
                <div className="border-t px-4 py-3 bg-earth-50 dark:bg-earth-900 space-y-3 text-sm">
                  {issue.story_synopsis && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70"><strong>Synopsis:</strong> {issue.story_synopsis}</p>
                  )}
                  {issue.crossover_event && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70"><strong>Crossover Event:</strong> {issue.crossover_event}</p>
                  )}
                  {issue.writers && issue.writers.length > 0 && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70"><strong>Writers:</strong> {issue.writers.join(", ")}</p>
                  )}
                  {issue.artists && issue.artists.length > 0 && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70"><strong>Artists:</strong> {issue.artists.join(", ")}</p>
                  )}
                  {issue.content_warnings && issue.content_warnings.length > 0 && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                      <strong>Content Warnings:</strong> {issue.content_warnings.join(", ")}
                    </p>
                  )}
                  {variantCovers[issue.id] && variantCovers[issue.id]!.length > 0 && (
                    <div>
                      <strong>Variant Covers ({variantCovers[issue.id]!.length}):</strong>
                      <ul className="mt-1 space-y-1">
                        {variantCovers[issue.id]!.map(vc => (
                          <li key={vc.id} className="text-lsc-dark/70 dark:text-lsc-cream/70">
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
