/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from '@sentry/browser'
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Download, Database, Loader2, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell'
import {
  getDataExportManifest,
  exportLibrarySystem,
  type ExportManifest,
} from '../api/domains/admin/admin-data-export-api'
import { useBranding } from '@/contexts/BrandingContext'

export default function AdminDataExportPage(): React.ReactElement {
  const branding = useBranding()
  const [manifest, setManifest] = useState<ExportManifest | null>(null)
  const [loadingManifest, setLoadingManifest] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [ackWipe, setAckWipe] = useState(false)

  const fetchManifest = useCallback(async () => {
    setLoadingManifest(true)
    try {
      const data = await getDataExportManifest()
      setManifest(data)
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

  const handleExport = useCallback(async () => {
    setExporting(true)
    try {
      const bundle = await exportLibrarySystem()
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const code = bundle.library_system.code || 'library-system'
      const stamp = new Date().toISOString().replace(/[:.]/g, '-')
      link.download = `l30-export-${code}-${stamp}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      toast.success('Export downloaded')
    } catch (error: unknown) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
      toast.error('Export failed')
    } finally {
      setExporting(false)
    }
  }, [])

  return (
    <AdminShell
      title="Data Export"
      subtitle="Download a portable copy of your library system's data"
      icon={<Download className="w-7 h-7 text-lsc-orange" />}
    >
      {/* Wipe-after-export notice — required for sysadmin awareness */}
      <div
        role="alert"
        className="mb-6 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-4"
      >
        <div className="flex items-start gap-3">
          <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-red-900 dark:text-red-200">
            <p className="font-semibold mb-1">
              Leaving {branding.library_short_name}? You can request a full data wipe after export.
            </p>
            <p>
              Download and verify the archive below, then email{' '}
              <a
                href={`mailto:${branding.contact_email}`}
                className="underline font-medium"
              >
                {branding.contact_email}
              </a>{' '}
              from an admin account to request permanent deletion of this
              library system. Deletion is irreversible and runs after a 7-day
              cooling-off period.
            </p>
          </div>
        </div>
      </div>

      {/* Manifest */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden mb-6">
        <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center gap-2">
          <Database className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            Export manifest
          </h2>
        </div>
        {loadingManifest ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
          </div>
        ) : manifest ? (
          <div className="p-4 space-y-4">
            <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                {manifest.library_system_name}
              </span>{' '}
              <span className="font-mono text-xs">({manifest.library_system_code})</span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-lsc-dark/70 dark:text-lsc-cream/60">
                  <th className="py-2">Table</th>
                  <th className="py-2 text-right">Rows</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                {manifest.counts.map((c) => (
                  <tr key={c.table}>
                    <td className="py-2 font-mono text-lsc-dark dark:text-lsc-cream">
                      {c.table}
                    </td>
                    <td className="py-2 text-right text-lsc-dark dark:text-lsc-cream">
                      {c.rows < 0 ? '—' : c.rows.toLocaleString()}
                    </td>
                  </tr>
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

      {/* Acknowledge + Export */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-4">
        <label className="flex items-start gap-3 cursor-pointer mb-4">
          <input
            type="checkbox"
            checked={ackWipe}
            onChange={(e) => setAckWipe(e.target.checked)}
            className="mt-1"
          />
          <span className="text-sm text-lsc-dark dark:text-lsc-cream">
            I understand this export is for offboarding, and that after
            verifying the archive I can request a permanent data wipe from
            support. The wipe is irreversible.
          </span>
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            disabled={!ackWipe || exporting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-lsc-orange text-white font-medium hover:bg-lsc-orange-light disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {exporting ? (
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {exporting ? 'Exporting…' : 'Download export'}
          </button>
          {!ackWipe && (
            <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5" />
              Acknowledge to continue
            </span>
          )}
        </div>
      </section>
    </AdminShell>
  )
}
