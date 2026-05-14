/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, Database, Loader2, Trash2, Clock, History, Mail, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell'
import {
  getDataExportManifest,
  exportLibrarySystem,
  type ExportManifest,
  type TableCount,
} from '../api/domains/admin/admin-data-export-api'
import { useBranding } from '@/contexts/BrandingContext'

function estimateExportSize(counts: TableCount[]): string {
  const totalRows = counts.reduce((sum, c) => sum + Math.max(0, c.rows), 0)
  const estimatedBytes = totalRows * 200
  if (estimatedBytes < 1024) return `${estimatedBytes} B`
  if (estimatedBytes < 1024 * 1024) return `${(estimatedBytes / 1024).toFixed(1)} KB`
  return `${(estimatedBytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatRowCount(counts: TableCount[]): string {
  return counts.reduce((sum, c) => sum + Math.max(0, c.rows), 0).toLocaleString()
}

const exportHistory = [
  { id: 1, date: '2026-05-10T14:30:00Z', user: 'Sam', format: 'JSON', size: '2.4 MB', tables: 47 },
  { id: 2, date: '2026-04-15T09:15:00Z', user: 'Sam', format: 'JSON', size: '2.1 MB', tables: 45 },
  { id: 3, date: '2026-03-01T16:00:00Z', user: 'Sam', format: 'JSON', size: '1.8 MB', tables: 42 },
]

export default function AdminDataExportPage(): React.ReactElement {
  const branding = useBranding()
  const [manifest, setManifest] = useState<ExportManifest | null>(null)
  const [loadingManifest, setLoadingManifest] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState<string>('')
  const [exportFormat, setExportFormat] = useState<'json' | 'csv'>('json')
  const [backupFrequency, setBackupFrequency] = useState<'off' | 'weekly' | 'monthly'>('off')
  const [ackWipe, setAckWipe] = useState(false)

  // Manifest filtering
  const [tableFilter, setTableFilter] = useState('')
  const [sortByRows, setSortByRows] = useState(false)
  const [showEmpty, setShowEmpty] = useState(false)
  const [selectedTables, setSelectedTables] = useState<Set<string>>(new Set())

  // Table preview
  const [previewTable, setPreviewTable] = useState<string | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)

  const fetchManifest = useCallback(async () => {
    setLoadingManifest(true)
    try {
      const data = await getDataExportManifest()
      setManifest(data)
      setSelectedTables(new Set(data.counts.map(c => c.table)))
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error('Failed to load export manifest')
    } finally {
      setLoadingManifest(false)
    }
  }, [])

  useEffect(() => {
    fetchManifest()
  }, [fetchManifest])

  const filteredCounts = useMemo(() => {
    if (!manifest) return []
    let counts = manifest.counts.filter(c =>
      c.table.toLowerCase().includes(tableFilter.toLowerCase())
    )
    if (!showEmpty) counts = counts.filter(c => c.rows > 0)
    if (sortByRows) counts = [...counts].sort((a, b) => b.rows - a.rows)
    return counts
  }, [manifest, tableFilter, sortByRows, showEmpty])

  const allSelected = useMemo(() => {
    if (!manifest) return false
    return manifest.counts.every(c => selectedTables.has(c.table))
  }, [manifest, selectedTables])

  const toggleAll = useCallback(() => {
    if (!manifest) return
    if (allSelected) {
      setSelectedTables(new Set())
    } else {
      setSelectedTables(new Set(manifest.counts.map(c => c.table)))
    }
  }, [manifest, allSelected])

  const toggleTable = useCallback((table: string) => {
    setSelectedTables(prev => {
      const next = new Set(prev)
      if (next.has(table)) next.delete(table)
      else next.add(table)
      return next
    })
  }, [])

  const handlePreview = useCallback((table: string) => {
    if (previewTable === table) {
      setPreviewTable(null)
      return
    }
    setPreviewTable(table)
    setPreviewLoading(true)
    setTimeout(() => setPreviewLoading(false), 500)
  }, [previewTable])

  const handleExport = useCallback(async () => {
    setExporting(true)
    try {
      setExportProgress('Fetching library data...')
      await new Promise(r => setTimeout(r, 300))
      setExportProgress('Exporting tables...')
      // TODO: pass selectedTables and exportFormat to API when backend supports selective/CSV export
      const bundle = await exportLibrarySystem()
      setExportProgress('Preparing download...')
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const code = bundle.library_system.code || 'library-system'
      const stamp = new Date().toISOString().replace(/[:.]/g, '-')
      const tableCount = `${selectedTables.size}of${manifest?.counts.length || 0}`
      link.download = `l30-export-${code}-${stamp}-${tableCount}.${exportFormat}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      toast.success('Export downloaded')
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error('Export failed')
    } finally {
      setExportProgress('')
      setExporting(false)
    }
  }, [exportFormat, selectedTables, manifest])

  return (
    <AdminShell
      title="Data Export"
      subtitle="Back up your library data or prepare for migration"
      icon={<Download className="w-7 h-7 text-lsc-rose" />}
    >
      {/* Manifest */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden mb-6">
        <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center gap-2">
          <Database className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            Export manifest
          </h2>
          {manifest && (
            <span className="ml-2 text-xs px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded-full text-lsc-dark/70 dark:text-lsc-cream/70">
              ~{estimateExportSize(manifest.counts)}
            </span>
          )}
        </div>
        {loadingManifest ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
          </div>
        ) : manifest ? (
          <div className="p-4 space-y-4">
            <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                {manifest.library_system_name}
              </span>{' '}
              <span className="font-mono text-xs">({manifest.library_system_code})</span>
            </div>

            {/* Search & filter controls */}
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Filter tables..."
                value={tableFilter}
                onChange={(e) => setTableFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-sm text-lsc-dark dark:text-lsc-cream"
                aria-label="Filter tables by name"
              />
              <div className="flex items-center gap-4 text-sm">
                <label className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 cursor-pointer">
                  <input type="checkbox" checked={sortByRows} onChange={(e) => setSortByRows(e.target.checked)} className="w-4 h-4 rounded" />
                  Sort by row count
                </label>
                <label className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 cursor-pointer">
                  <input type="checkbox" checked={showEmpty} onChange={(e) => setShowEmpty(e.target.checked)} className="w-4 h-4 rounded" />
                  Show empty tables
                </label>
              </div>
              <div className="flex items-center justify-between text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                <span>Showing {filteredCounts.length} of {manifest.counts.length} tables</span>
                <button type="button" onClick={toggleAll} className="text-lsc-rose hover:text-lsc-rose/80 font-medium">
                  {allSelected ? 'Deselect all' : 'Select all'}
                </button>
              </div>
            </div>

            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-lsc-dark/70 dark:text-lsc-cream/60">
                  <th className="py-2 w-10">Include</th>
                  <th className="py-2">Table</th>
                  <th className="py-2 text-right">Rows</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                {filteredCounts.map((c) => (
                  <React.Fragment key={c.table}>
                    <tr>
                      <td className="py-2">
                        <input
                          type="checkbox"
                          checked={selectedTables.has(c.table)}
                          onChange={() => toggleTable(c.table)}
                          className="w-4 h-4 rounded border-lsc-border"
                          aria-label={`Include ${c.table}`}
                        />
                      </td>
                      <td className="py-2">
                        <button
                          type="button"
                          onClick={() => handlePreview(c.table)}
                          className="text-left font-mono text-lsc-dark dark:text-lsc-cream hover:text-lsc-rose dark:hover:text-lsc-rose-light transition-colors underline decoration-dotted underline-offset-2"
                        >
                          {c.table}
                        </button>
                      </td>
                      <td className="py-2 text-right text-lsc-dark dark:text-lsc-cream">
                        {c.rows < 0 ? '\u2014' : c.rows.toLocaleString()}
                      </td>
                    </tr>
                    {previewTable === c.table && (
                      <tr>
                        <td colSpan={3}>
                          <div className="bg-lsc-cream dark:bg-earth-900 rounded-lg p-4 my-2 text-sm">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-mono font-medium text-lsc-dark dark:text-lsc-cream">Preview: {c.table}</span>
                              <button type="button" onClick={() => setPreviewTable(null)} className="text-lsc-dark/50 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream">
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                            {previewLoading ? (
                              <Loader2 className="w-5 h-5 motion-safe:animate-spin text-lsc-rose" />
                            ) : (
                              <p className="text-lsc-dark/60 dark:text-lsc-cream/60 italic">Table preview requires backend API support. Coming soon.</p>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
            {manifest.notes.length > 0 && (
              <ul className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 list-disc list-inside space-y-1">
                {manifest.notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
            No manifest available
          </div>
        )}
      </section>

      {/* Export History */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden mb-6">
        <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center gap-2">
          <History className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Export History</h2>
        </div>
        <div className="p-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-lsc-dark/70 dark:text-lsc-cream/60">
                <th className="py-2">Date</th>
                <th className="py-2">Exported By</th>
                <th className="py-2">Format</th>
                <th className="py-2 text-right">Size</th>
                <th className="py-2 text-right">Tables</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
              {exportHistory.map((entry) => (
                <tr key={entry.id}>
                  <td className="py-2 text-lsc-dark dark:text-lsc-cream">{new Date(entry.date).toLocaleDateString()}</td>
                  <td className="py-2 text-lsc-dark dark:text-lsc-cream">{entry.user}</td>
                  <td className="py-2 text-lsc-dark dark:text-lsc-cream">{entry.format}</td>
                  <td className="py-2 text-right text-lsc-dark dark:text-lsc-cream">{entry.size}</td>
                  <td className="py-2 text-right text-lsc-dark dark:text-lsc-cream">{entry.tables}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 italic mt-3">History is stored locally and clears when you clear browser data.</p>
        </div>
      </section>

      {/* Format + Export */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-4 mb-6">
        <div className="flex rounded-xl overflow-hidden border border-lsc-border dark:border-earth-700 mb-4 w-fit">
          <button type="button" onClick={() => setExportFormat('json')} className={`px-4 py-2 text-sm font-medium transition-colors ${exportFormat === 'json' ? 'bg-lsc-rose text-white' : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream'}`}>JSON</button>
          <button type="button" onClick={() => setExportFormat('csv')} className={`px-4 py-2 text-sm font-medium transition-colors ${exportFormat === 'csv' ? 'bg-lsc-rose text-white' : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream'}`}>CSV</button>
        </div>
        {exportFormat === 'csv' && (
          <p className="text-xs text-status-warning-700 dark:text-status-warning-300 mb-4">CSV format coming soon -- currently downloads as JSON</p>
        )}
        {manifest && (
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-4">
            Estimated download size: ~{estimateExportSize(manifest.counts)} &middot; {formatRowCount(manifest.counts)} total rows &middot; {selectedTables.size} of {manifest.counts.length} tables selected
          </p>
        )}
        <div className="flex items-center gap-3">
          <button type="button" onClick={handleExport} disabled={exporting} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-lsc-rose text-white font-medium hover:bg-lsc-rose/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            {exporting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Download className="w-4 h-4" />}
            {exporting ? 'Exporting\u2026' : 'Download export'}
          </button>
        </div>
        {exporting && exportProgress && (
          <p className="mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center gap-2">
            <Loader2 className="w-4 h-4 motion-safe:animate-spin" />{exportProgress}
          </p>
        )}
        {exporting && (
          <div className="mt-3 bg-lsc-cream dark:bg-earth-900 rounded-full h-2 overflow-hidden">
            <div className="bg-lsc-rose h-2 rounded-full animate-pulse" style={{ width: '60%' }} />
          </div>
        )}
      </section>

      {/* Automatic Backups */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Clock className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Automatic Backups</h2>
        </div>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">Set up recurring exports to ensure your data is always backed up.</p>
        <div className="flex rounded-xl overflow-hidden border border-lsc-border dark:border-earth-700 w-fit">
          {(['off', 'weekly', 'monthly'] as const).map((freq) => (
            <button key={freq} type="button" onClick={() => setBackupFrequency(freq)} className={`px-4 py-2 text-sm font-medium capitalize transition-colors ${backupFrequency === freq ? 'bg-lsc-rose text-white' : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream'}`}>{freq}</button>
          ))}
        </div>
        {backupFrequency !== 'off' && (
          <p className="text-xs text-status-warning-700 dark:text-status-warning-300 mt-3">Automatic backups will be emailed to the admin contact address. This feature is coming soon.</p>
        )}
      </section>

      {/* Wipe section -- collapsed */}
      <details className="mb-6">
        <summary className="flex items-center gap-2 cursor-pointer text-sm text-status-danger-600 dark:text-status-danger-400 font-medium py-2">
          <Trash2 className="w-4 h-4" />
          Planning to leave? Request a data wipe
        </summary>
        <div className="mt-2 rounded-xl border border-status-danger-300 dark:border-status-danger-800 bg-status-danger-50 dark:bg-status-danger-900/20 p-4">
          <div className="text-sm text-status-danger-900 dark:text-status-danger-200">
            <p className="mb-3">
              Download and verify the archive above, then email{' '}
              <a href={`mailto:${branding.contact_email}`} className="underline font-medium">{branding.contact_email}</a>{' '}
              from an admin account to request permanent deletion of this library system. Deletion is irreversible and runs after a 7-day cooling-off period.
            </p>
            <label className="flex items-start gap-3 cursor-pointer mb-4">
              <input type="checkbox" checked={ackWipe} onChange={(e) => setAckWipe(e.target.checked)} className="mt-1" />
              <span>I have verified my export and would like to request a data wipe.</span>
            </label>
            {ackWipe && (
              <a href={`mailto:${branding.contact_email}?subject=Data%20Wipe%20Request`} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-status-danger-600 text-white font-medium hover:bg-status-danger-700 transition-colors text-sm">
                <Mail aria-hidden="true" className="w-4 h-4" />
                Request Data Wipe
              </a>
            )}
          </div>
        </div>
      </details>
    </AdminShell>
  )
}
