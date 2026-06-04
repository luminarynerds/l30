/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from "react"
import {
  listReadingOrderEvents,
  createReadingOrderEvent,
  ReadingOrderEvent,
  ReadingOrderEventCreate,
} from "../../api/comic-cataloging-api"
import {
  Plus, Loader2, X,
} from "lucide-react"
import toast from "react-hot-toast"
import { t } from '@/i18n'

export function ReadingOrderTab() {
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
      toast.error(t('toast.readingOrderTab.failedToLoadReadingOrder'))
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loadEvents is an async data fetch; setState runs as the fetch continuation, not synchronous derived state
    loadEvents()
  }, [loadEvents])

  const handleCreate = async () => {
    if (!form.event_name.trim()) {
      toast.error(t('toast.readingOrderTab.eventNameIsRequired'))
      return
    }
    setIsSaving(true)
    try {
      await createReadingOrderEvent(form)
      toast.success(t('toast.readingOrderTab.eventEventnameCreated', { eventname: form.event_name }))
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
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Reading Order Events</h2>
        <button onClick={() => setShowForm(!showForm)}
          className={`px-4 py-2 rounded-lg flex items-center gap-2 ${showForm ? "bg-earth-200 dark:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70" : "bg-lsc-rose text-white hover:bg-lsc-rose/90"}`}>
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "New Event"}
        </button>
      </div>

      {showForm && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-lsc-rose/30">
          <h3 className="font-serif font-semibold mb-4">Create Reading Order Event</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
            Reading order events group crossover storylines that span multiple series,
            providing patrons with a recommended reading sequence.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Event Name *</label>
              <input type="text" value={form.event_name}
                onChange={e => setForm(prev => ({ ...prev, event_name: e.target.value }))}
                placeholder={t('placeholder.readingOrderTab.egSecretWarsCivil')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Event Type</label>
              <select value={form.event_type || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { event_type: e.target.value } : {}) }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose">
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
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Total Issues</label>
              <input type="number" value={form.total_issues || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { total_issues: Number(e.target.value) } : {}) }))}
                placeholder={t('placeholder.readingOrderTab.totalIssueCountAcross')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Start Date</label>
              <input type="text" value={form.start_date || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { start_date: e.target.value } : {}) }))}
                placeholder={t('placeholder.readingOrderTab.yyyymmdd')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">End Date</label>
              <input type="text" value={form.end_date || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { end_date: e.target.value } : {}) }))}
                placeholder={t('placeholder.readingOrderTab.yyyymmdd')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Description</label>
              <textarea value={form.description || ""}
                onChange={e => setForm(prev => ({ ...prev, ...(e.target.value ? { description: e.target.value } : {}) }))}
                rows={3}
                placeholder={t('placeholder.readingOrderTab.overviewOfThisCrossover')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
          </div>
          <button onClick={handleCreate} disabled={isSaving}
            className="mt-4 px-6 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 disabled:opacity-50 flex items-center gap-2">
            {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Plus className="w-4 h-4" />}
            Create Event
          </button>
        </div>
      )}

      {/* Events List */}
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /></div>
      ) : events.length === 0 ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
          No reading order events yet. Create one to track crossover storylines.
        </div>
      ) : (
        <div className="space-y-3">
          {events.map(event => (
            <div key={event.id} className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{event.event_name}</h3>
                    {event.event_type && (
                      <span className="text-xs px-2 py-0.5 bg-lsc-rose/10 dark:bg-lsc-rose/20 text-lsc-rose dark:text-lsc-rose-light rounded-full capitalize">
                        {event.event_type.replace(/_/g, " ")}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                    {event.total_issues && <span>{event.total_issues} issues</span>}
                    {event.start_date && <span>Start: {new Date(event.start_date).toLocaleDateString()}</span>}
                    {event.end_date && <span>End: {new Date(event.end_date).toLocaleDateString()}</span>}
                  </div>
                  {event.description && (
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 line-clamp-2" title={event.description}>{event.description}</p>
                  )}
                  {event.primary_series && event.primary_series.length > 0 && (
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      Primary series: {event.primary_series.join(", ")}
                    </p>
                  )}
                  {event.crossover_series && event.crossover_series.length > 0 && (
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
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
