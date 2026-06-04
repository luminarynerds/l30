/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from "react"
import {
  listComicIssues,
  listIssueCreators,
  addIssueCreator,
  ComicIssue,
  ComicIssueCreator,
} from "../../api/comic-cataloging-api"
import {
  Plus, Loader2, X, Users,
} from "lucide-react"
import toast from "react-hot-toast"
import { CreatorsTabProps } from "./types"
import { t } from '@/i18n'

export function CreatorsTab({ series }: CreatorsTabProps) {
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
      toast.error(t('toast.creatorsTab.failedToLoadCreators'))
    }
    setIsLoadingCreators(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch triggered by selection change; sets loading flag then data on resolve
    if (selectedSeriesId) loadIssues(Number(selectedSeriesId))
    else { setIssues([]); setSelectedIssueId(""); setCreators([]) }
  }, [selectedSeriesId, loadIssues])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch triggered by selection change; sets loading flag then data on resolve
    if (selectedIssueId) loadCreators(Number(selectedIssueId))
    else setCreators([])
  }, [selectedIssueId, loadCreators])

  const handleAddCreator = async () => {
    if (!selectedIssueId || !form.creator_name.trim() || !form.creator_role.trim()) {
      toast.error(t('toast.creatorsTab.issueCreatorNameAndRole'))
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
      toast.success(t('toast.creatorsTab.creatornameAddedAsCreatorrole', { creatorname: form.creator_name, creatorrole: form.creator_role }))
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
        <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">Creator Roles</h2>
        <button onClick={() => setShowForm(!showForm)} disabled={!selectedIssueId}
          className={`px-4 py-2 rounded-lg flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${showForm ? "bg-earth-200 dark:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70" : "bg-lsc-rose text-white hover:bg-lsc-rose/90"}`}>
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "Add Creator"}
        </button>
      </div>

      {/* Series & Issue Filters */}
      <div className="flex gap-4 flex-wrap">
        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Series</label>
          <select value={selectedSeriesId}
            onChange={e => setSelectedSeriesId(e.target.value ? Number(e.target.value) : "")}
            className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose text-sm">
            <option value="">Select series...</option>
            {series.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </div>
        {selectedSeriesId && (
          <div>
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Issue</label>
            {isLoadingIssues ? (
              <div className="px-3 py-2"><Loader2 className="w-4 h-4 motion-safe:animate-spin" /></div>
            ) : (
              <select value={selectedIssueId}
                onChange={e => setSelectedIssueId(e.target.value ? Number(e.target.value) : "")}
                className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose text-sm">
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
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-lsc-rose/30">
          <h3 className="font-serif font-semibold mb-4">Add Creator to Issue</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Creator Name *</label>
              <input type="text" value={form.creator_name}
                onChange={e => setForm(prev => ({ ...prev, creator_name: e.target.value }))}
                placeholder={t('placeholder.creatorsTab.egStanLee')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Role *</label>
              <select value={form.creator_role}
                onChange={e => setForm(prev => ({ ...prev, creator_role: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose">
                {CREATOR_ROLES.map(role => (
                  <option key={role} value={role}>{role.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Display Order</label>
              <input type="number" value={form.display_order}
                onChange={e => setForm(prev => ({ ...prev, display_order: e.target.value }))}
                placeholder={t('placeholder.creatorsTab.123')}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Authority Source</label>
              <select value={form.creator_authority_source}
                onChange={e => setForm(prev => ({ ...prev, creator_authority_source: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose">
                <option value="">None</option>
                <option value="LCNAF">LCNAF</option>
                <option value="VIAF">VIAF</option>
                <option value="ISNI">ISNI</option>
                <option value="GND">GND</option>
              </select>
            </div>
            {form.creator_authority_source && (
              <div>
                <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Authority ID</label>
                <input type="text" value={form.creator_authority_id}
                  onChange={e => setForm(prev => ({ ...prev, creator_authority_id: e.target.value }))}
                  placeholder={t('placeholder.creatorsTab.authorityRecordIdentifier')}
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-lsc-rose" />
              </div>
            )}
          </div>
          <button onClick={handleAddCreator} disabled={isSaving}
            className="mt-4 px-6 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 disabled:opacity-50 flex items-center gap-2">
            {isSaving ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Users className="w-4 h-4" />}
            Add Creator
          </button>
        </div>
      )}

      {/* Creators List */}
      {!selectedIssueId ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
          Select a series and issue above to manage creators.
        </div>
      ) : isLoadingCreators ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /></div>
      ) : creators.length === 0 ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm p-8 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
          No creators added to this issue yet.
        </div>
      ) : (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-earth-50 dark:bg-earth-900 text-left text-xs uppercase text-lsc-dark/70 dark:text-lsc-cream/70">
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
                  <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70">{c.display_order ?? "-"}</td>
                  <td className="px-4 py-3 font-medium">{c.creator_name}</td>
                  <td className="px-4 py-3 capitalize">{c.creator_role.replace(/_/g, " ")}</td>
                  <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70 text-xs">
                    {c.creator_authority_source ? `${c.creator_authority_source}: ${c.creator_authority_id || ""}` : "-"}
                  </td>
                  <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70 text-xs">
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
