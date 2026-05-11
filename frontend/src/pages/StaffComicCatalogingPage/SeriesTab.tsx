/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from "react"
import {
  createComicSeries,
  updateComicSeries,
  ComicSeries,
  ComicSeriesCreate,
} from "../../api/comic-cataloging-api"
import {
  Plus, Search, Loader2, X, RefreshCw,
} from "lucide-react"
import toast from "react-hot-toast"
import { formatGenre } from "@/utils/format-utils"
import { SeriesTabProps } from "./types"
import { t } from '@/i18n'

export function SeriesTab({ series, isLoading, onRefresh }: SeriesTabProps) {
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
      toast.error(t('toast.seriesTab.titleAndPublisherAreRequired'))
      return
    }
    setIsSaving(true)
    try {
      if (editSeries) {
        await updateComicSeries(editSeries.id, form)
        toast.success(t('toast.seriesTab.seriesUpdated'))
      } else {
        await createComicSeries(form)
        toast.success(t('toast.seriesTab.seriesTitleCreated', { title: form.title }))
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
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Comic Series</h2>
        <div className="flex gap-3">
          <button onClick={onRefresh} className="p-2 text-earth-600 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-200 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 rounded-lg" title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => { setShowForm(!showForm); setEditSeries(null) }}
            className="px-4 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 flex items-center gap-2"
          >
            {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showForm ? "Cancel" : "New Series"}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-lsc-rose/30">
          <h3 className="font-serif font-semibold mb-4">{editSeries ? "Edit Series" : "Create New Series"}</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Title *</label>
              <input type="text" value={form.title}
                onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder={t('placeholder.seriesTab.egTheAmazingSpiderman')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Sort Title</label>
              <input type="text" value={form.sort_title || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { sort_title: e.target.value } : {}) }))}
                placeholder={t('placeholder.seriesTab.egAmazingSpidermanThe')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Publisher *</label>
              <input type="text" value={form.publisher}
                onChange={e => setForm(prev => ({ ...prev, publisher: e.target.value }))}
                placeholder={t('placeholder.seriesTab.egMarvelComics')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Publisher Imprint</label>
              <input type="text" value={form.publisher_imprint || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { publisher_imprint: e.target.value } : {}) }))}
                placeholder={t('placeholder.seriesTab.egMaxVertigo')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Format</label>
              <select value={form.comic_format}
                onChange={e => setForm(prev => ({ ...prev, comic_format: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose">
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
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Original Language</label>
              <input type="text" value={form.original_language}
                onChange={e => setForm(prev => ({ ...prev, original_language: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">First Publication Year</label>
              <input type="number" value={form.first_publication_year || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { first_publication_year: Number(e.target.value) } : {}) }))}
                placeholder={t('placeholder.seriesTab.eg1963')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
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
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Description</label>
              <textarea value={form.description || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { description: e.target.value } : {}) }))}
                rows={3}
                placeholder={t('placeholder.seriesTab.briefDescriptionOfThe')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={handleSubmit} disabled={isSaving}
              className="px-6 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 disabled:opacity-50 flex items-center gap-2">
              {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Plus className="w-4 h-4" />}
              {editSeries ? "Update Series" : "Create Series"}
            </button>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
          <input type="text" value={filterPublisher}
            onChange={e => setFilterPublisher(e.target.value)}
            placeholder={t('placeholder.seriesTab.filterByPublisher')}
            aria-label={t('aria.seriesTab.filterByPublisher')}
            className="w-full pl-9 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose text-sm" />
        </div>
        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 self-center">{filtered.length} series</span>
      </div>

      {/* Series List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
          No series found. Create the first one above.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(s => (
            <div key={s.id} className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-4 flex justify-between items-start">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{s.title}</h3>
                  {s.is_ongoing && (
                    <span className="text-xs px-2 py-0.5 bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-300 rounded-full">Ongoing</span>
                  )}
                  {s.is_crossover_series && (
                    <span className="text-xs px-2 py-0.5 bg-category-100 dark:bg-category-900/30 text-category-700 dark:text-category-300 rounded-full">Crossover</span>
                  )}
                </div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                  {s.publisher}{s.publisher_imprint ? ` / ${s.publisher_imprint}` : ""} &bull; {s.comic_format.replace(/_/g, " ")}
                  {s.first_publication_year ? ` &bull; Est. ${s.first_publication_year}` : ""}
                </p>
                {s.description && (
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 line-clamp-2" title={s.description}>{s.description}</p>
                )}
                <div className="flex gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                  {s.total_issues_published && <span>{s.total_issues_published} issues published</span>}
                  {s.genres && s.genres.length > 0 && <span>Genres: {s.genres.map(formatGenre).join(", ")}</span>}
                </div>
              </div>
              <button onClick={() => handleEdit(s)}
                className="ml-4 px-3 py-1 text-sm text-lsc-rose border border-lsc-rose/30 dark:border-lsc-rose/30 rounded-lg hover:bg-lsc-rose/10 dark:bg-lsc-rose/20 flex-shrink-0">
                Edit
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
