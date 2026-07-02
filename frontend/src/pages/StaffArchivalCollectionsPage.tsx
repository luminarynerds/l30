/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState, useCallback } from 'react'
import { Archive, Plus, Search, Edit3, Download, Upload } from 'lucide-react'
import * as Sentry from "@/lib/sentry-lazy"
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'
import {
  listArchivalCollections,
  createArchivalCollection,
  updateArchivalCollection,
  exportArchivalCollectionEAD3,
  exportArchivalCollectionMarcXml,
  importArchivalCollectionEAD3,
  type ArchivalCollection,
  type ArchivalCollectionCreate,
  type ArchivalCollectionUpdate,
  type FindingAidStatus,
} from '../api/domains/admin/archival-api'

const STATUS_OPTIONS: FindingAidStatus[] = ['draft', 'in_progress', 'published', 'revised']
const PER_PAGE = 25

export default function StaffArchivalCollectionsPage(): React.ReactElement {
  const [items, setItems] = useState<ArchivalCollection[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<FindingAidStatus | 'all'>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState<ArchivalCollection | null>(null)
  const [creating, setCreating] = useState(false)
  const [importing, setImporting] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    listArchivalCollections({
      page,
      per_page: PER_PAGE,
      ...(search ? { search } : {}),
      ...(statusFilter !== 'all' ? { finding_aid_status: statusFilter } : {}),
    })
      .then((res) => {
        if (cancelled) return
        setItems(res.items)
        setTotal(res.total)
      })
      .catch((e: unknown) => {
        Sentry.captureException(e instanceof Error ? e : new Error(String(e)))
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load collections')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [page, search, statusFilter, refreshKey])

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE))

  const handleDownload = async (
    coll: ArchivalCollection,
    fmt: 'ead3' | 'marcxml',
  ) => {
    try {
      const xml = fmt === 'ead3'
        ? await exportArchivalCollectionEAD3(coll.id)
        : await exportArchivalCollectionMarcXml(coll.id)
      const blob = new Blob([xml], { type: 'application/xml' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${coll.identifier}.${fmt === 'ead3' ? 'ead.xml' : 'marcxml'}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (e: unknown) {
      Sentry.captureException(e instanceof Error ? e : new Error(String(e)))
      toast.error(e instanceof Error ? e.message : 'Export failed')
    }
  }

  return (
    <AdminShell
      title="Archival Collections"
      subtitle={`${total} finding aid${total === 1 ? '' : 's'}`}
      icon={<Archive className="w-7 h-7 text-lsc-rose" />}
      actions={
        <div className="flex gap-2">
          <button
            onClick={() => setImporting(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-600 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors text-sm font-medium"
          >
            <Upload className="w-4 h-4" />
            Import EAD3
          </button>
          <button
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-lsc-rose text-white hover:bg-lsc-rose/90 transition-colors text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            New collection
          </button>
        </div>
      }
      error={error}
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search by identifier, title, or creator"
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as FindingAidStatus | 'all')
            setPage(1)
          }}
          className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>

      <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-lsc-cream/30 dark:bg-earth-700/30">
              <tr className="border-b border-lsc-border dark:border-earth-700">
                <th className="px-4 py-3 text-left font-semibold text-lsc-dark dark:text-lsc-cream">Identifier</th>
                <th className="px-4 py-3 text-left font-semibold text-lsc-dark dark:text-lsc-cream">Title</th>
                <th className="px-4 py-3 text-left font-semibold text-lsc-dark dark:text-lsc-cream">Creator</th>
                <th className="px-4 py-3 text-left font-semibold text-lsc-dark dark:text-lsc-cream">Extent</th>
                <th className="px-4 py-3 text-left font-semibold text-lsc-dark dark:text-lsc-cream">Components</th>
                <th className="px-4 py-3 text-left font-semibold text-lsc-dark dark:text-lsc-cream">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-lsc-dark dark:text-lsc-cream">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
                    Loading...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-lsc-dark/70 dark:text-lsc-cream/70">
                    No archival collections found.
                  </td>
                </tr>
              ) : (
                items.map((coll) => (
                  <tr
                    key={coll.id}
                    className="border-b border-lsc-border/50 dark:border-earth-700/50 hover:bg-lsc-cream/20 dark:hover:bg-earth-700/20"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-lsc-dark dark:text-lsc-cream">
                      {coll.identifier}
                    </td>
                    <td className="px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">{coll.title}</td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                      {coll.creator || '—'}
                    </td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                      {coll.extent || '—'}
                    </td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70 tabular-nums">
                      {coll.component_count ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={coll.finding_aid_status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleDownload(coll, 'ead3')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 text-xs"
                          title="Download EAD3"
                        >
                          <Download className="w-3 h-3" />
                          EAD3
                        </button>
                        <button
                          onClick={() => handleDownload(coll, 'marcxml')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 text-xs"
                          title="Download MARCXML"
                        >
                          <Download className="w-3 h-3" />
                          MARC
                        </button>
                        <button
                          onClick={() => setEditing(coll)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-lsc-rose hover:bg-lsc-rose/10 text-sm"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between text-sm">
            <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 rounded-lg border border-lsc-border dark:border-earth-600 disabled:opacity-50 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 rounded-lg border border-lsc-border dark:border-earth-600 disabled:opacity-50 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {creating && (
        <CollectionFormModal
          mode="create"
          onClose={() => setCreating(false)}
          onSaved={() => {
            setCreating(false)
            refresh()
          }}
        />
      )}
      {editing && (
        <CollectionFormModal
          mode="edit"
          collection={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            refresh()
          }}
        />
      )}
      {importing && (
        <ImportEAD3Modal
          onClose={() => setImporting(false)}
          onImported={() => {
            setImporting(false)
            refresh()
          }}
        />
      )}
    </AdminShell>
  )
}

function StatusBadge({ status }: { status: FindingAidStatus }): React.ReactElement {
  const styles: Record<FindingAidStatus, string> = {
    draft: 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70',
    in_progress: 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-200',
    published: 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-200',
    revised: 'bg-sky-100 dark:bg-sky-900/30 text-sky-800 dark:text-sky-200',
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full ${styles[status]} text-xs font-medium capitalize`}>
      {status.replace('_', ' ')}
    </span>
  )
}

interface ModalProps {
  mode: 'create' | 'edit'
  collection?: ArchivalCollection
  onClose: () => void
  onSaved: () => void
}

function CollectionFormModal({ mode, collection, onClose, onSaved }: ModalProps): React.ReactElement {
  const [form, setForm] = useState({
    identifier: collection?.identifier ?? '',
    title: collection?.title ?? '',
    creator: collection?.creator ?? '',
    repository: collection?.repository ?? '',
    extent: collection?.extent ?? '',
    languages: collection?.languages ?? '',
    date_inclusive_text: collection?.date_inclusive_text ?? '',
    scope_and_content: collection?.scope_and_content ?? '',
    biographical_historical: collection?.biographical_historical ?? '',
    arrangement: collection?.arrangement ?? '',
    access_restrictions: collection?.access_restrictions ?? '',
    use_restrictions: collection?.use_restrictions ?? '',
    preferred_citation: collection?.preferred_citation ?? '',
    finding_aid_url: collection?.finding_aid_url ?? '',
    finding_aid_status: collection?.finding_aid_status ?? ('draft' as FindingAidStatus),
  })
  const [saving, setSaving] = useState(false)

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.identifier.trim() || !form.title.trim()) {
      toast.error('Identifier and title are required')
      return
    }
    setSaving(true)
    try {
      const payload: ArchivalCollectionCreate = {
        identifier: form.identifier.trim(),
        title: form.title.trim(),
        creator: form.creator.trim() || null,
        repository: form.repository.trim() || null,
        extent: form.extent.trim() || null,
        languages: form.languages.trim() || null,
        date_inclusive_text: form.date_inclusive_text.trim() || null,
        scope_and_content: form.scope_and_content.trim() || null,
        biographical_historical: form.biographical_historical.trim() || null,
        arrangement: form.arrangement.trim() || null,
        access_restrictions: form.access_restrictions.trim() || null,
        use_restrictions: form.use_restrictions.trim() || null,
        preferred_citation: form.preferred_citation.trim() || null,
        finding_aid_url: form.finding_aid_url.trim() || null,
        finding_aid_status: form.finding_aid_status,
      }
      if (mode === 'create') {
        await createArchivalCollection(payload)
        toast.success('Collection created')
      } else if (collection) {
        await updateArchivalCollection(collection.id, payload as ArchivalCollectionUpdate)
        toast.success('Collection updated')
      }
      onSaved()
    } catch (e: unknown) {
      Sentry.captureException(e instanceof Error ? e : new Error(String(e)))
      toast.error(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const inputClass = 'w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:border-transparent'
  const labelClass = 'block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1'

  return (
    <ModalBackdrop onClose={onClose} title={mode === 'create' ? 'New archival collection' : 'Edit collection'}>
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
      <div
        className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 max-w-3xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="p-6">
          <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            {mode === 'create' ? 'New archival collection' : 'Edit collection'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className={labelClass} htmlFor="archival-identifier">
                Identifier *
              </label>
              <input
                id="archival-identifier"
                type="text"
                required
                value={form.identifier}
                onChange={(e) => update('identifier', e.target.value)}
                className={inputClass}
                placeholder="e.g. MS-001"
                disabled={mode === 'edit'}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="archival-status">
                Finding aid status
              </label>
              <select
                id="archival-status"
                value={form.finding_aid_status}
                onChange={(e) => update('finding_aid_status', e.target.value as FindingAidStatus)}
                className={inputClass}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={labelClass} htmlFor="archival-title">Title *</label>
              <input
                id="archival-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="archival-creator">Creator</label>
              <input
                id="archival-creator"
                type="text"
                value={form.creator}
                onChange={(e) => update('creator', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="archival-repository">Repository</label>
              <input
                id="archival-repository"
                type="text"
                value={form.repository}
                onChange={(e) => update('repository', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="archival-extent">Extent</label>
              <input
                id="archival-extent"
                type="text"
                value={form.extent}
                onChange={(e) => update('extent', e.target.value)}
                className={inputClass}
                placeholder="3 boxes (1.5 linear feet)"
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="archival-languages">Languages (ISO 639-2)</label>
              <input
                id="archival-languages"
                type="text"
                value={form.languages}
                onChange={(e) => update('languages', e.target.value)}
                className={inputClass}
                placeholder="eng,fre"
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="archival-dates">Inclusive dates (text)</label>
              <input
                id="archival-dates"
                type="text"
                value={form.date_inclusive_text}
                onChange={(e) => update('date_inclusive_text', e.target.value)}
                className={inputClass}
                placeholder="circa 1850-1920"
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="archival-fa-url">Finding aid URL</label>
              <input
                id="archival-fa-url"
                type="url"
                value={form.finding_aid_url}
                onChange={(e) => update('finding_aid_url', e.target.value)}
                className={inputClass}
              />
            </div>
            <TextArea label="Scope and content" id="archival-scope"
              value={form.scope_and_content}
              onChange={(v) => update('scope_and_content', v)}
              labelClass={labelClass} inputClass={inputClass}
            />
            <TextArea label="Biographical / historical" id="archival-bio"
              value={form.biographical_historical}
              onChange={(v) => update('biographical_historical', v)}
              labelClass={labelClass} inputClass={inputClass}
            />
            <TextArea label="Arrangement" id="archival-arr"
              value={form.arrangement}
              onChange={(v) => update('arrangement', v)}
              labelClass={labelClass} inputClass={inputClass}
            />
            <TextArea label="Access restrictions" id="archival-access"
              value={form.access_restrictions}
              onChange={(v) => update('access_restrictions', v)}
              labelClass={labelClass} inputClass={inputClass}
            />
            <TextArea label="Use restrictions" id="archival-use"
              value={form.use_restrictions}
              onChange={(v) => update('use_restrictions', v)}
              labelClass={labelClass} inputClass={inputClass}
            />
            <TextArea label="Preferred citation" id="archival-cite"
              value={form.preferred_citation}
              onChange={(v) => update('preferred_citation', v)}
              labelClass={labelClass} inputClass={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-lsc-border dark:border-earth-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-lsc-rose text-white hover:bg-lsc-rose/90 disabled:opacity-50"
            >
              {saving ? 'Saving...' : mode === 'create' ? 'Create' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  )
}

interface TextAreaProps {
  label: string
  id: string
  value: string
  onChange: (value: string) => void
  labelClass: string
  inputClass: string
}

function TextArea({ label, id, value, onChange, labelClass, inputClass }: TextAreaProps): React.ReactElement {
  return (
    <div className="md:col-span-2">
      <label className={labelClass} htmlFor={id}>{label}</label>
      <textarea
        id={id}
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
    </div>
  )
}

interface ImportProps {
  onClose: () => void
  onImported: () => void
}

function ImportEAD3Modal({ onClose, onImported }: ImportProps): React.ReactElement {
  const [xml, setXml] = useState('')
  const [overwrite, setOverwrite] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!xml.trim()) {
      toast.error('Paste an EAD3 document to import')
      return
    }
    setSaving(true)
    try {
      const coll = await importArchivalCollectionEAD3(xml, overwrite.trim() || undefined)
      toast.success(`Imported ${coll.identifier}`)
      onImported()
    } catch (e: unknown) {
      Sentry.captureException(e instanceof Error ? e : new Error(String(e)))
      toast.error(e instanceof Error ? e.message : 'Import failed')
    } finally {
      setSaving(false)
    }
  }

  const inputClass = 'w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:border-transparent'
  const labelClass = 'block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1'

  return (
    <ModalBackdrop onClose={onClose} title="Import EAD3 finding aid">
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
      <div
        className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 max-w-3xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="p-6">
          <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            Import EAD3 finding aid
          </h2>
          <div className="mb-4">
            <label className={labelClass} htmlFor="ead-overwrite">Override identifier (optional)</label>
            <input
              id="ead-overwrite"
              type="text"
              value={overwrite}
              onChange={(e) => setOverwrite(e.target.value)}
              className={inputClass}
              placeholder="Use to import alongside an existing identifier"
            />
          </div>
          <div className="mb-4">
            <label className={labelClass} htmlFor="ead-xml">EAD3 XML</label>
            <textarea
              id="ead-xml"
              rows={14}
              required
              value={xml}
              onChange={(e) => setXml(e.target.value)}
              className={`${inputClass} font-mono text-xs`}
              placeholder="<?xml version='1.0'?><ead xmlns='http://ead3.archivists.org/schema/'>..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t border-lsc-border dark:border-earth-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-lsc-rose text-white hover:bg-lsc-rose/90 disabled:opacity-50"
            >
              {saving ? 'Importing...' : 'Import'}
            </button>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  )
}
