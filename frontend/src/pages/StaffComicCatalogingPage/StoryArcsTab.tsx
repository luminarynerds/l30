/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from "react"
import {
  listStoryArcs,
  createStoryArc,
  StoryArc,
  StoryArcCreate,
} from "../../api/comic-cataloging-api"
import {
  Plus, Loader2, X,
} from "lucide-react"
import toast from "react-hot-toast"
import { StoryArcsTabProps } from "./types"
import { t } from '@/i18n'

export function StoryArcsTab({ series }: StoryArcsTabProps) {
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
      toast.error(t('toast.storyArcsTab.failedToLoadStoryArcs'))
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch of arcs on series-filter change (loading + result state set in callback)
    if (selectedSeriesId) loadArcs(Number(selectedSeriesId))
    else setArcs([])
  }, [selectedSeriesId, loadArcs])

  const handleCreate = async () => {
    if (!form.series_id || !form.arc_title.trim()) {
      toast.error(t('toast.storyArcsTab.seriesAndArcTitleAre'))
      return
    }
    setIsSaving(true)
    try {
      await createStoryArc(form)
      toast.success(t('toast.storyArcsTab.storyArcArctitleCreated', { arctitle: form.arc_title }))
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
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Story Arcs</h2>
        <button onClick={() => setShowForm(!showForm)}
          className={`px-4 py-2 rounded-lg flex items-center gap-2 ${showForm ? "bg-earth-200 dark:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70" : "bg-lsc-rose text-white hover:bg-lsc-rose/90"}`}>
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "New Story Arc"}
        </button>
      </div>

      {showForm && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-lsc-rose/30">
          <h3 className="font-serif font-semibold mb-4">Create Story Arc</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Series *</label>
              <select value={form.series_id || ""}
                onChange={e => setForm(prev => ({ ...prev, series_id: Number(e.target.value) }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose">
                <option value="">Select a series...</option>
                {series.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Arc Title *</label>
              <input type="text" value={form.arc_title}
                onChange={e => setForm(prev => ({ ...prev, arc_title: e.target.value }))}
                placeholder={t('placeholder.storyArcsTab.egTheDarkPhoenix')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Start Issue</label>
              <input type="text" value={form.start_issue_number || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { start_issue_number: e.target.value } : {}) }))}
                placeholder={t('placeholder.storyArcsTab.eg129')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">End Issue</label>
              <input type="text" value={form.end_issue_number || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { end_issue_number: e.target.value } : {}) }))}
                placeholder={t('placeholder.storyArcsTab.eg137')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Crossover Event Name</label>
              <input type="text" value={form.crossover_event_name || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { crossover_event_name: e.target.value } : {}) }))}
                placeholder={t('placeholder.storyArcsTab.egSecretWars')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Sequence Number</label>
              <input type="number" value={form.sequence_number || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { sequence_number: Number(e.target.value) } : {}) }))}
                placeholder={t('placeholder.storyArcsTab.orderInSeries')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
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
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Description</label>
              <textarea value={form.description || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { description: e.target.value } : {}) }))}
                rows={3}
                placeholder={t('placeholder.storyArcsTab.overviewOfThisStory')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Skip Notes</label>
              <input type="text" value={form.skip_notes || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { skip_notes: e.target.value } : {}) }))}
                placeholder={t('placeholder.storyArcsTab.notesForReadersWho')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
          </div>
          <button onClick={handleCreate} disabled={isSaving}
            className="mt-4 px-6 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 disabled:opacity-50 flex items-center gap-2">
            {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Plus className="w-4 h-4" />}
            Create Story Arc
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
      </div>

      {/* Arc List */}
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /></div>
      ) : !selectedSeriesId ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
          Select a series to view its story arcs.
        </div>
      ) : arcs.length === 0 ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
          No story arcs for this series yet.
        </div>
      ) : (
        <div className="space-y-3">
          {arcs.map(arc => (
            <div key={arc.id} className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {arc.sequence_number && (
                      <span className="text-xs bg-earth-100 dark:bg-earth-700 px-2 py-0.5 rounded font-mono">#{arc.sequence_number}</span>
                    )}
                    <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{arc.arc_title}</h3>
                    {arc.is_crossover && <span className="text-xs px-2 py-0.5 bg-category-100 dark:bg-category-900/30 text-category-700 dark:text-category-300 rounded-full">Crossover</span>}
                    {arc.recommended_reading_order && <span className="text-xs px-2 py-0.5 bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-300 rounded-full">Recommended</span>}
                    {arc.is_prequel && <span className="text-xs px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-rose dark:text-lsc-rose-light rounded-full">Prequel</span>}
                    {arc.is_sequel && <span className="text-xs px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-rose dark:text-lsc-rose-light rounded-full">Sequel</span>}
                  </div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    {arc.start_issue_number && arc.end_issue_number
                      ? `Issues #${arc.start_issue_number} - #${arc.end_issue_number}`
                      : arc.start_issue_number
                        ? `Starting #${arc.start_issue_number}`
                        : ""}
                    {arc.crossover_event_name && ` | Event: ${arc.crossover_event_name}`}
                  </p>
                  {arc.description && (
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 line-clamp-2" title={arc.description}>{arc.description}</p>
                  )}
                  {arc.skip_notes && (
                    <p className="text-xs text-status-warning-600 mt-1 italic">Skip note: {arc.skip_notes}</p>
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
