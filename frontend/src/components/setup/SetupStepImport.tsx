/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import type { PlanIls } from '@/lib/setup-plan'

// fetchApi (api-client.ts) always sets Content-Type: application/json and
// JSON.stringifies any non-string body, which turns a FormData into "{}".
// The multipart upload therefore bypasses fetchApi and calls the browser fetch
// directly, reusing the same API base the client derives. This endpoint is
// unauthenticated/ephemeral, so no auth header or credentials are needed.
const API_BASE = import.meta.env.VITE_API_BASE || '/api/v1'

interface AnalyzeReport {
  detected_columns: string[]; total_rows: number; sample_rows: Array<Record<string, string>>
  suggested_mapping: Record<string, string>; source_system_detected: string; warnings: string[]
  coverage: Record<'patrons' | 'catalog', { mapped: string[]; unmapped: string[]; missing_required: string[] }>
}

interface Props { value: PlanIls; onChange: (v: PlanIls) => void }

export default function SetupStepImport({ value, onChange }: Props): React.ReactElement {
  const [report, setReport] = useState<AnalyzeReport | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setBusy(true); setError(null)
    try {
      const form = new FormData()
      form.append('source_system', value.source_system)
      form.append('file', file)
      // eslint-disable-next-line no-restricted-syntax -- multipart FormData upload; fetchApi forces application/json
      const res = await fetch(`${API_BASE}/setup/plan/analyze`, { method: 'POST', body: form })
      if (!res.ok) throw new Error(`analyze failed: ${res.status}`)
      const rep: AnalyzeReport = await res.json()
      setReport(rep)
      onChange({ ...value, field_mapping: { ...rep.suggested_mapping } })
    } catch {
      setError('We could not read that file. Make sure it is a CSV export with a header row.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium mb-1" htmlFor="ils-source">Current system</label>
        <select id="ils-source" value={value.source_system}
          onChange={(e) => onChange({ ...value, source_system: e.target.value as PlanIls['source_system'] })}
          className="border px-3 py-2 rounded-lg">
          <option value="koha">Koha</option>
          <option value="sirsi">SirsiDynix</option>
          <option value="csv">Other / generic CSV</option>
        </select>
      </div>

      <input data-testid="ils-file-input" type="file" accept=".csv,.tsv"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
      {busy && <p className="text-sm">Analyzing your export...</p>}
      {error && <p className="text-sm text-status-error-600">{error}</p>}

      {report && (
        <>
          <p className="text-sm">Found <strong>{report.detected_columns.length}</strong> columns across <strong>{report.total_rows}</strong> rows.</p>
          <div className="space-y-2">
            {report.detected_columns.map((col) => (
              <div key={col} className="flex gap-3 items-center">
                <span className="flex-1 text-sm">{col}</span>
                <input className="flex-1 border px-2 py-1 rounded" value={value.field_mapping[col] || ''}
                  placeholder="(not mapped)"
                  onChange={(e) => onChange({ ...value, field_mapping: { ...value.field_mapping, [col]: e.target.value } })} />
              </div>
            ))}
          </div>
          <CoveragePanel coverage={report.coverage} />
        </>
      )}
    </div>
  )
}

function CoveragePanel({ coverage }: { coverage: AnalyzeReport['coverage'] }) {
  // Only show entities this file actually maps to. A patron export shouldn't
  // surface a scary "catalog: missing title" when it has no catalog columns.
  const shown = (['patrons', 'catalog'] as const).filter((e) => coverage[e].mapped.length > 0)
  if (shown.length === 0) {
    return (
      <p className="text-sm text-earth-600 dark:text-earth-400">
        No fields matched automatically. Map the columns above to L30 fields.
      </p>
    )
  }
  return (
    <div className="space-y-2 text-sm">
      {shown.map((entity) => (
        <div key={entity}>
          <strong className="capitalize">{entity}:</strong>{' '}
          {coverage[entity].mapped.length} mapped
          {coverage[entity].missing_required.length > 0 && (
            <span className="text-status-error-600"> (missing required: {coverage[entity].missing_required.join(', ')})</span>
          )}
        </div>
      ))}
    </div>
  )
}
