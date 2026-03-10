/**
 * Staff Bulk Import Wizard
 *
 * Step-by-step wizard: Upload → Validate → Map Columns → Preview → Import
 * Includes: validation report, progress bar, import history, rollback.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  importApi,
  type DryRunResult,
  type ImportJob,
  type ImportPreview,
  type ImportProgress,
  type TemplateInfo,
} from '../api/import-api'

// ── Types ─────────────────────────────────────────────────────────────────

type WizardStep = 'upload' | 'validate' | 'map' | 'preview' | 'import' | 'done'

const JOB_TYPES = [
  { value: 'patrons', label: 'Patrons' },
  { value: 'catalog_items', label: 'Catalog Items (CSV)' },
  { value: 'marc_records', label: 'Catalog Items (MARC)' },
  { value: 'holdings', label: 'Holdings / Item Copies' },
  { value: 'circulation_history', label: 'Circulation History' },
]

const DUPLICATE_ACTIONS = [
  { value: 'skip', label: 'Skip duplicates' },
  { value: 'merge', label: 'Merge into existing' },
  { value: 'create_new', label: 'Create new anyway' },
]

const STATUS_COLORS: Record<string, string> = {
  valid: '#22c55e',
  warning: '#eab308',
  invalid: '#ef4444',
  created: '#22c55e',
  updated: '#3b82f6',
  skipped: '#9ca3af',
  failed: '#ef4444',
  rolled_back: '#f97316',
}

// ── Main Component ────────────────────────────────────────────────────────

export default function StaffBulkImportPage() {
  const [step, setStep] = useState<WizardStep>('upload')
  const [job, setJob] = useState<ImportJob | null>(null)
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [dryRun, setDryRun] = useState<DryRunResult | null>(null)
  const [progress, setProgress] = useState<ImportProgress | null>(null)
  const [templates, setTemplates] = useState<TemplateInfo[]>([])
  const [history, setHistory] = useState<ImportJob[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showHistory, setShowHistory] = useState(false)

  // Upload form state
  const [jobType, setJobType] = useState('patrons')
  const [dupAction, setDupAction] = useState('skip')
  const [errorThreshold, setErrorThreshold] = useState(10)
  const [file, setFile] = useState<File | null>(null)

  // Column mapping state
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({})

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Load templates on mount
  useEffect(() => {
    importApi.getTemplates().then(setTemplates).catch((err) => console.error('Failed to load import templates:', err))
  }, [])

  const clearError = () => setError(null)

  // ── Upload handler ────────────────────────────────────────────────────

  const handleUpload = useCallback(async () => {
    if (!file) return
    setLoading(true)
    clearError()
    try {
      const result = await importApi.upload(file, jobType, dupAction, errorThreshold)
      setJob(result)
      // Load preview automatically
      const prev = await importApi.getPreview(result.id)
      setPreview(prev)
      // Auto-build identity mapping
      const mapping: Record<string, string> = {}
      for (const col of prev.detected_columns) {
        if (prev.target_fields.includes(col)) {
          mapping[col] = col
        }
      }
      setColumnMapping(mapping)
      setStep('validate')
    } catch (e: any) {
      setError(e.message || 'Upload failed')
    } finally {
      setLoading(false)
    }
  }, [file, jobType, dupAction, errorThreshold])

  // ── Column mapping submit ─────────────────────────────────────────────

  const handleMapColumns = useCallback(async () => {
    if (!job) return
    setLoading(true)
    clearError()
    try {
      const updated = await importApi.setColumnMapping(job.id, columnMapping)
      setJob(updated)
      const prev = await importApi.getPreview(job.id)
      setPreview(prev)
      setStep('preview')
    } catch (e: any) {
      setError(e.message || 'Column mapping failed')
    } finally {
      setLoading(false)
    }
  }, [job, columnMapping])

  // ── Dry run ───────────────────────────────────────────────────────────

  const handleDryRun = useCallback(async () => {
    if (!job) return
    setLoading(true)
    clearError()
    try {
      const result = await importApi.dryRun(job.id)
      setDryRun(result)
    } catch (e: any) {
      setError(e.message || 'Dry run failed')
    } finally {
      setLoading(false)
    }
  }, [job])

  // ── Execute import ────────────────────────────────────────────────────

  const handleExecute = useCallback(async () => {
    if (!job) return
    setLoading(true)
    clearError()
    setStep('import')
    try {
      const result = await importApi.execute(job.id)
      setJob(result)
      // Start polling for progress
      pollRef.current = setInterval(async () => {
        try {
          const p = await importApi.getStatus(job.id)
          setProgress(p)
          if (['completed', 'failed', 'rolled_back', 'cancelled'].includes(p.status)) {
            if (pollRef.current) clearInterval(pollRef.current)
            setStep('done')
          }
        } catch {
          // ignore poll errors
        }
      }, 1000)
    } catch (e: any) {
      setError(e.message || 'Import failed')
      setStep('preview')
    } finally {
      setLoading(false)
    }
  }, [job])

  // ── Rollback ──────────────────────────────────────────────────────────

  const handleRollback = useCallback(async (jobId: number) => {
    if (!confirm('Are you sure you want to rollback this import? All created records will be deleted.')) return
    setLoading(true)
    clearError()
    try {
      await importApi.rollback(jobId)
      alert('Rollback completed successfully.')
      if (showHistory) loadHistory()
    } catch (e: any) {
      setError(e.message || 'Rollback failed')
    } finally {
      setLoading(false)
    }
  }, [showHistory])

  // ── History ───────────────────────────────────────────────────────────

  const loadHistory = useCallback(async () => {
    try {
      const res = await importApi.getHistory(20, 0)
      setHistory(res.items)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    if (showHistory) loadHistory()
  }, [showHistory, loadHistory])

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [])

  // ── Reset wizard ──────────────────────────────────────────────────────

  const resetWizard = () => {
    setStep('upload')
    setJob(null)
    setPreview(null)
    setDryRun(null)
    setProgress(null)
    setFile(null)
    setColumnMapping({})
    clearError()
  }

  // ── Render helpers ────────────────────────────────────────────────────

  const stepIndex = ['upload', 'validate', 'map', 'preview', 'import', 'done'].indexOf(step)
  const stepLabels = ['Upload', 'Validate', 'Map Columns', 'Preview', 'Import', 'Done']

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Bulk Import</h1>
        <button onClick={() => setShowHistory(!showHistory)} style={btnStyle}>
          {showHistory ? 'Back to Wizard' : 'Import History'}
        </button>
      </div>

      {error && (
        <div style={{ background: 'var(--bg-subtle)', border: '1px solid #fca5a5', borderRadius: 8, padding: 12, marginBottom: 16, color: '#991b1b' }}>
          {error}
          <button onClick={clearError} style={{ marginLeft: 12, cursor: 'pointer', background: 'none', border: 'none', color: 'var(--accent-orange)', textDecoration: 'underline' }}>Dismiss</button>
        </div>
      )}

      {showHistory ? (
        <HistoryView history={history} onRollback={handleRollback} />
      ) : (
        <>
          {/* Step indicator */}
          <div style={{ display: 'flex', gap: 4, marginBottom: 24 }}>
            {stepLabels.map((label, i) => (
              <div key={label} style={{
                flex: 1, textAlign: 'center', padding: '8px 4px',
                borderBottom: `3px solid ${i <= stepIndex ? 'var(--accent-orange)' : 'var(--border-light)'}`,
                color: i <= stepIndex ? 'var(--accent-orange)' : 'var(--text-muted)',
                fontWeight: i === stepIndex ? 700 : 400,
                fontSize: 13,
              }}>
                {label}
              </div>
            ))}
          </div>

          {/* Step content */}
          {step === 'upload' && (
            <UploadStep
              jobType={jobType} setJobType={setJobType}
              dupAction={dupAction} setDupAction={setDupAction}
              errorThreshold={errorThreshold} setErrorThreshold={setErrorThreshold}
              file={file} setFile={setFile}
              templates={templates}
              loading={loading} onUpload={handleUpload}
            />
          )}
          {step === 'validate' && job && preview && (
            <ValidateStep job={job} preview={preview} onNext={() => setStep('map')} onReset={resetWizard} />
          )}
          {step === 'map' && preview && (
            <MapColumnsStep
              preview={preview}
              mapping={columnMapping} setMapping={setColumnMapping}
              loading={loading} onSubmit={handleMapColumns} onBack={() => setStep('validate')}
            />
          )}
          {step === 'preview' && job && preview && (
            <PreviewStep
              job={job} preview={preview} dryRun={dryRun}
              loading={loading}
              onDryRun={handleDryRun} onExecute={handleExecute}
              onBack={() => setStep('map')}
            />
          )}
          {step === 'import' && (
            <ImportingStep progress={progress} job={job} />
          )}
          {step === 'done' && (
            <DoneStep progress={progress} job={job} onReset={resetWizard} onRollback={() => job && handleRollback(job.id)} />
          )}
        </>
      )}
    </div>
  )
}

// ── Step Components ───────────────────────────────────────────────────────

function UploadStep({
  jobType, setJobType, dupAction, setDupAction, errorThreshold, setErrorThreshold,
  file, setFile, templates, loading, onUpload,
}: {
  jobType: string; setJobType: (v: string) => void
  dupAction: string; setDupAction: (v: string) => void
  errorThreshold: number; setErrorThreshold: (v: number) => void
  file: File | null; setFile: (f: File | null) => void
  templates: TemplateInfo[]; loading: boolean; onUpload: () => void
}) {
  return (
    <div>
      <h2>Step 1: Upload File</h2>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <label>
          <div style={labelStyle}>Import Type</div>
          <select value={jobType} onChange={e => setJobType(e.target.value)} style={inputStyle}>
            {JOB_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <label>
          <div style={labelStyle}>Duplicate Handling</div>
          <select value={dupAction} onChange={e => setDupAction(e.target.value)} style={inputStyle}>
            {DUPLICATE_ACTIONS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        </label>
      </div>

      <label>
        <div style={labelStyle}>Error Threshold (%)</div>
        <input
          type="number" min={0} max={100} value={errorThreshold}
          onChange={e => setErrorThreshold(Number(e.target.value))}
          style={{ ...inputStyle, width: 120 }}
        />
        <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 8 }}>
          Auto-rollback if errors exceed this percentage
        </span>
      </label>

      <div style={{ margin: '16px 0', padding: 24, border: '2px dashed var(--border-light)', borderRadius: 8, textAlign: 'center' }}>
        <input
          type="file"
          accept=".csv,.mrc,.marc,.xml,.marcxml,.json"
          onChange={e => setFile(e.target.files?.[0] || null)}
          style={{ marginBottom: 8 }}
        />
        <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: 0 }}>
          CSV, MARC21 (.mrc), MARCXML (.xml), or JSON
        </p>
      </div>

      <button onClick={onUpload} disabled={!file || loading} style={{ ...btnPrimaryStyle, opacity: (!file || loading) ? 0.5 : 1 }}>
        {loading ? 'Uploading & Validating...' : 'Upload & Validate'}
      </button>

      {templates.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h3>Download Templates</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {templates.map(t => (
              <a
                key={t.job_type}
                href={importApi.getTemplateUrl(t.job_type)}
                download={t.filename}
                style={{ ...btnStyle, textDecoration: 'none', display: 'inline-block' }}
              >
                {t.filename}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function ValidateStep({ job, preview, onNext, onReset }: {
  job: ImportJob; preview: ImportPreview; onNext: () => void; onReset: () => void
}) {
  const report = (job as any).validation_report as { errors: any[]; warnings: any[] } | null
  const errorCount = job.error_rows
  const totalRows = job.total_rows
  const validRows = totalRows - errorCount

  return (
    <div>
      <h2>Step 2: Validation Results</h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
        <StatCard label="Total Rows" value={totalRows} />
        <StatCard label="Valid" value={validRows} color="#22c55e" />
        <StatCard label="Errors" value={errorCount} color="#ef4444" />
        <StatCard label="Warnings" value={report?.warnings?.length || 0} color="#eab308" />
      </div>

      {report?.errors && report.errors.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <h3 style={{ color: '#dc2626' }}>Errors</h3>
          <div style={{ maxHeight: 200, overflow: 'auto', border: '1px solid #fca5a5', borderRadius: 6 }}>
            <table style={tableStyle}>
              <thead><tr><th>Row</th><th>Field</th><th>Message</th></tr></thead>
              <tbody>
                {report.errors.slice(0, 50).map((e, i) => (
                  <tr key={i}><td>{e.row}</td><td>{e.field}</td><td>{e.message}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          {report.errors.length > 50 && <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Showing first 50 of {report.errors.length} errors</p>}
        </div>
      )}

      {report?.warnings && report.warnings.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <h3 style={{ color: '#ca8a04' }}>Warnings</h3>
          <div style={{ maxHeight: 200, overflow: 'auto', border: '1px solid #fde68a', borderRadius: 6 }}>
            <table style={tableStyle}>
              <thead><tr><th>Row</th><th>Field</th><th>Message</th></tr></thead>
              <tbody>
                {report.warnings.slice(0, 50).map((w, i) => (
                  <tr key={i}><td>{w.row}</td><td>{w.field}</td><td>{w.message}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={onReset} style={btnStyle}>Start Over</button>
        <button onClick={onNext} style={btnPrimaryStyle}>Continue to Column Mapping</button>
      </div>
    </div>
  )
}

function MapColumnsStep({ preview, mapping, setMapping, loading, onSubmit, onBack }: {
  preview: ImportPreview
  mapping: Record<string, string>; setMapping: (m: Record<string, string>) => void
  loading: boolean; onSubmit: () => void; onBack: () => void
}) {
  const updateMapping = (source: string, target: string) => {
    setMapping({ ...mapping, [source]: target })
  }

  return (
    <div>
      <h2>Step 3: Map Columns</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
        Map each column from your file to a target field. Unmapped columns will be ignored.
      </p>

      <table style={tableStyle}>
        <thead>
          <tr><th>Source Column</th><th>Target Field</th></tr>
        </thead>
        <tbody>
          {preview.detected_columns.map(col => (
            <tr key={col}>
              <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{col}</td>
              <td>
                <select
                  value={mapping[col] || ''}
                  onChange={e => updateMapping(col, e.target.value)}
                  style={inputStyle}
                >
                  <option value="">-- Skip --</option>
                  {preview.target_fields.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <button onClick={onBack} style={btnStyle}>Back</button>
        <button onClick={onSubmit} disabled={loading} style={btnPrimaryStyle}>
          {loading ? 'Applying Mapping...' : 'Apply & Preview'}
        </button>
      </div>
    </div>
  )
}

function PreviewStep({ job, preview, dryRun, loading, onDryRun, onExecute, onBack }: {
  job: ImportJob; preview: ImportPreview; dryRun: DryRunResult | null
  loading: boolean; onDryRun: () => void; onExecute: () => void; onBack: () => void
}) {
  return (
    <div>
      <h2>Step 4: Preview & Import</h2>

      <div style={{ marginBottom: 16, maxHeight: 400, overflow: 'auto', border: '1px solid var(--border-light)', borderRadius: 8 }}>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th>Row</th>
              <th>Status</th>
              {preview.target_fields.slice(0, 6).map(f => <th key={f}>{f}</th>)}
              <th>Issues</th>
            </tr>
          </thead>
          <tbody>
            {preview.preview_rows.map(row => (
              <tr key={row.row_number}>
                <td>{row.row_number}</td>
                <td>
                  <span style={{
                    display: 'inline-block', padding: '2px 8px', borderRadius: 12,
                    fontSize: 11, fontWeight: 600,
                    background: (STATUS_COLORS[row.status] || '#9ca3af') + '20',
                    color: STATUS_COLORS[row.status] || '#6b7280',
                  }}>
                    {row.status}
                  </span>
                  {row.is_duplicate && (
                    <span style={{ fontSize: 11, color: '#b45309', marginLeft: 4 }}>
                      DUP ({Math.round((row.duplicate_score || 0) * 100)}%)
                    </span>
                  )}
                </td>
                {preview.target_fields.slice(0, 6).map(f => (
                  <td key={f} style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {row.data[f] || ''}
                  </td>
                ))}
                <td>
                  {(row.errors || []).map((e, i) => (
                    <div key={i} style={{ color: '#dc2626', fontSize: 11 }}>{e.field}: {e.message}</div>
                  ))}
                  {(row.warnings || []).map((w, i) => (
                    <div key={i} style={{ color: '#ca8a04', fontSize: 11 }}>{w.field}: {w.message}</div>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {dryRun && (
        <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-light)', borderRadius: 8, padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 8px' }}>Dry Run Results</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            <StatCard label="Would Create" value={dryRun.would_create} color="#22c55e" />
            <StatCard label="Would Update" value={dryRun.would_update} color="#3b82f6" />
            <StatCard label="Would Skip" value={dryRun.would_skip} color="#9ca3af" />
            <StatCard label="Duplicates" value={dryRun.duplicate_candidates} color="#f59e0b" />
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={onBack} style={btnStyle}>Back</button>
        <button onClick={onDryRun} disabled={loading} style={btnStyle}>
          {loading ? 'Running...' : 'Dry Run'}
        </button>
        <button onClick={onExecute} disabled={loading} style={{ ...btnPrimaryStyle, background: '#16a34a' }}>
          Execute Import
        </button>
      </div>
    </div>
  )
}

function ImportingStep({ progress, job }: { progress: ImportProgress | null; job: ImportJob | null }) {
  const p = progress || job
  const pct = p ? (p as any).progress_percent || 0 : 0

  return (
    <div style={{ textAlign: 'center', padding: 40 }}>
      <h2>Importing...</h2>
      <div style={{ width: '100%', background: 'var(--border-light)', borderRadius: 12, height: 24, margin: '24px 0', overflow: 'hidden' }}>
        <div style={{
          width: `${pct}%`, height: '100%', background: '#3b82f6',
          borderRadius: 12, transition: 'width 0.3s',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'white', fontSize: 12, fontWeight: 700,
        }}>
          {pct}%
        </div>
      </div>
      {progress && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 16 }}>
          <StatCard label="Processed" value={progress.processed_rows} />
          <StatCard label="Created" value={progress.created_rows} color="#22c55e" />
          <StatCard label="Updated" value={progress.updated_rows} color="#3b82f6" />
          <StatCard label="Errors" value={progress.error_rows} color="#ef4444" />
        </div>
      )}
      <p style={{ color: 'var(--text-muted)', marginTop: 16 }}>Please do not close this page while the import is running.</p>
    </div>
  )
}

function DoneStep({ progress, job, onReset, onRollback }: {
  progress: ImportProgress | null; job: ImportJob | null
  onReset: () => void; onRollback: () => void
}) {
  const p = progress || (job as any)
  const status = p?.status || 'unknown'

  return (
    <div style={{ textAlign: 'center', padding: 40 }}>
      <h2>{status === 'completed' ? 'Import Complete' : status === 'rolled_back' ? 'Import Rolled Back' : 'Import Failed'}</h2>
      {p && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 16, marginBottom: 24 }}>
          <StatCard label="Total" value={p.total_rows} />
          <StatCard label="Created" value={p.created_rows} color="#22c55e" />
          <StatCard label="Updated" value={p.updated_rows} color="#3b82f6" />
          <StatCard label="Errors" value={p.error_rows} color="#ef4444" />
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
        <button onClick={onReset} style={btnPrimaryStyle}>Start New Import</button>
        {status === 'completed' && (
          <button onClick={onRollback} style={{ ...btnStyle, color: '#dc2626', borderColor: '#fca5a5' }}>
            Rollback This Import
          </button>
        )}
      </div>
    </div>
  )
}

function HistoryView({ history, onRollback }: { history: ImportJob[]; onRollback: (id: number) => void }) {
  return (
    <div>
      <h2>Import History</h2>
      {history.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No import jobs found.</p>
      ) : (
        <table style={tableStyle}>
          <thead>
            <tr><th>ID</th><th>Type</th><th>File</th><th>Status</th><th>Rows</th><th>Created</th><th>Errors</th><th>Date</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {history.map(j => (
              <tr key={j.id}>
                <td>{j.id}</td>
                <td>{j.job_type}</td>
                <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>{j.source_filename}</td>
                <td>
                  <span style={{
                    padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                    background: (STATUS_COLORS[j.status] || '#9ca3af') + '20',
                    color: STATUS_COLORS[j.status] || '#6b7280',
                  }}>
                    {j.status}
                  </span>
                </td>
                <td>{j.total_rows}</td>
                <td>{j.created_rows}</td>
                <td>{j.error_rows}</td>
                <td>{j.created_at ? new Date(j.created_at).toLocaleDateString() : '-'}</td>
                <td>
                  {['completed', 'failed'].includes(j.status) && (
                    <button onClick={() => onRollback(j.id)} style={{ ...btnStyle, fontSize: 11, padding: '4px 8px', color: '#dc2626' }}>
                      Rollback
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function StatCard({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-light)', borderRadius: 8, padding: 12, textAlign: 'center' }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: color || 'var(--text-heading)' }}>{value.toLocaleString()}</div>
      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</div>
    </div>
  )
}

// ── Styles ────────────────────────────────────────────────────────────────

const btnStyle: React.CSSProperties = {
  padding: '8px 16px', borderRadius: 6, border: '1px solid var(--border-light)',
  background: 'var(--card-white)', cursor: 'pointer', fontSize: 14,
}

const btnPrimaryStyle: React.CSSProperties = {
  padding: '8px 20px', borderRadius: 6, border: 'none',
  background: 'var(--accent-orange)', color: 'white', cursor: 'pointer', fontSize: 14, fontWeight: 600,
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border-light)', fontSize: 14,
}

const labelStyle: React.CSSProperties = {
  fontSize: 13, fontWeight: 600, color: 'var(--text-heading)', marginBottom: 4,
}

const tableStyle: React.CSSProperties = {
  width: '100%', borderCollapse: 'collapse', fontSize: 13,
}
