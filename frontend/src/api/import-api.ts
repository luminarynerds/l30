/**
 * Bulk Import API client.
 */
import { getAccessToken } from '../utils/tokenStore'
import { API_BASE } from '@/api/types'

const BASE = `${API_BASE}/import`

export interface ImportJob {
  id: number
  job_type: string
  file_format: string
  status: string
  source_filename: string
  file_size_bytes: number | null
  total_rows: number
  processed_rows: number
  created_rows: number
  updated_rows: number
  skipped_rows: number
  error_rows: number
  progress_percent: number
  error_threshold: number
  duplicate_action: string
  column_mapping: Record<string, string> | null
  created_by_id: number | null
  started_at: string | null
  completed_at: string | null
  created_at: string | null
}

export interface ImportProgress {
  job_id: number
  status: string
  total_rows: number
  processed_rows: number
  created_rows: number
  updated_rows: number
  skipped_rows: number
  error_rows: number
  progress_percent: number
  started_at: string | null
  completed_at: string | null
}

export interface PreviewRow {
  row_number: number
  status: string
  data: Record<string, string>
  errors: Array<{ field: string; message: string }> | null
  warnings: Array<{ field: string; message: string }> | null
  is_duplicate: boolean
  duplicate_of_id: number | null
  duplicate_score: number | null
}

export interface ImportPreview {
  job_id: number
  total_rows: number
  preview_rows: PreviewRow[]
  detected_columns: string[]
  target_fields: string[]
  column_mapping: Record<string, string> | null
}

export interface DryRunResult {
  job_id: number
  would_create: number
  would_update: number
  would_skip: number
  duplicate_candidates: number
  sample_records: Array<Record<string, unknown>>
}

export interface RollbackResult {
  job_id: number
  status: string
  records_rolled_back: number
  rolled_back_at: string | null
}

export interface ImportHistoryResponse {
  items: ImportJob[]
  total: number
  limit: number
  offset: number
}

export interface TemplateInfo {
  job_type: string
  filename: string
  description: string
  columns: string[]
  sample_row: Record<string, string>
}

function authHeaders(): Record<string, string> {
  const token = getAccessToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw { status: res.status, message: err.detail || err.error?.message || 'Request failed' }
  }
  return res.json()
}

export const importApi = {
  /** Upload a file and start validation */
  async upload(
    file: File,
    jobType: string,
    duplicateAction: string = 'skip',
    errorThreshold: number = 10,
  ): Promise<ImportJob> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('job_type', jobType)
    formData.append('duplicate_action', duplicateAction)
    formData.append('error_threshold', String(errorThreshold))

    const res = await fetch(`${BASE}/upload`, {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
    })
    return handleResponse<ImportJob>(res)
  },

  /** Check import job progress */
  async getStatus(jobId: number): Promise<ImportProgress> {
    const res = await fetch(`${BASE}/${jobId}/status`, { headers: authHeaders() })
    return handleResponse<ImportProgress>(res)
  },

  /** Get validated rows preview */
  async getPreview(jobId: number, limit = 20): Promise<ImportPreview> {
    const res = await fetch(`${BASE}/${jobId}/preview?limit=${limit}`, { headers: authHeaders() })
    return handleResponse<ImportPreview>(res)
  },

  /** Set column mapping and re-validate */
  async setColumnMapping(jobId: number, mapping: Record<string, string>): Promise<ImportJob> {
    const res = await fetch(`${BASE}/${jobId}/column-mapping`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ mapping }),
    })
    return handleResponse<ImportJob>(res)
  },

  /** Run dry-run simulation */
  async dryRun(jobId: number): Promise<DryRunResult> {
    const res = await fetch(`${BASE}/${jobId}/dry-run`, {
      method: 'POST',
      headers: authHeaders(),
    })
    return handleResponse<DryRunResult>(res)
  },

  /** Execute the import */
  async execute(jobId: number, batchSize = 100, duplicateAction?: string): Promise<ImportJob> {
    const body: Record<string, unknown> = { batch_size: batchSize }
    if (duplicateAction) body.duplicate_action = duplicateAction

    const res = await fetch(`${BASE}/${jobId}/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(body),
    })
    return handleResponse<ImportJob>(res)
  },

  /** Rollback an import */
  async rollback(jobId: number): Promise<RollbackResult> {
    const res = await fetch(`${BASE}/${jobId}/rollback`, {
      method: 'POST',
      headers: authHeaders(),
    })
    return handleResponse<RollbackResult>(res)
  },

  /** List past imports */
  async getHistory(limit = 20, offset = 0, jobType?: string): Promise<ImportHistoryResponse> {
    let url = `${BASE}/history?limit=${limit}&offset=${offset}`
    if (jobType) url += `&job_type=${jobType}`
    const res = await fetch(url, { headers: authHeaders() })
    return handleResponse<ImportHistoryResponse>(res)
  },

  /** List available templates */
  async getTemplates(): Promise<TemplateInfo[]> {
    const res = await fetch(`${BASE}/templates`, { headers: authHeaders() })
    return handleResponse<TemplateInfo[]>(res)
  },

  /** Download a CSV template */
  getTemplateUrl(jobType: string): string {
    return `${BASE}/templates/${jobType}`
  },
}