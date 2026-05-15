/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useCallback } from 'react'
import api from '@/lib/api-client'
import { getAccessToken } from '../../utils/tokenStore'
import { API_BASE } from '@/api/types'

interface PrintJob {
  id: number
  job_name: string
  job_uid: string
  status: string
  pages: number
  copies: number
  color_mode: string
  paper_size: string
  double_sided: boolean
  cost: number
  cost_breakdown: Record<string, number> | null
  printer_name: string | null
  release_code: string | null
  submitted_at: string
  completed_at: string | null
  file_size_bytes: number | null
  file_mime_type: string | null
}

interface PrintJobListResponse {
  items: PrintJob[]
  total: number
  page: number
  per_page: number
}

interface CostEstimate {
  pages: number
  copies: number
  color_mode: string
  double_sided: boolean
  cost_per_page: number
  subtotal: number
  discount: number
  total: number
}

export type { PrintJob, CostEstimate }

export function usePrintJobs() {
  const [jobs, setJobs] = useState<PrintJob[]>([])
  const [totalJobs, setTotalJobs] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchJobs = useCallback(async (page = 1, perPage = 20) => {
    setLoading(true)
    setError(null)
    try {
      const data: PrintJobListResponse = await api.get(
        `${API_BASE}/print/jobs?page=${page}&per_page=${perPage}`
      )
      setJobs(data.items)
      setTotalJobs(data.total)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load print jobs')
    } finally {
      setLoading(false)
    }
  }, [])

  const submitJob = useCallback(async (jobData: {
    file?: File
    job_name: string
    pages?: number
    copies?: number
    color_mode?: string
    double_sided?: boolean
    paper_size?: string
  }) => {
    if (jobData.file) {
      // File upload via FormData
      const formData = new FormData()
      formData.append('file', jobData.file)
      formData.append('job_name', jobData.job_name)
      if (jobData.copies !== undefined) formData.append('copies', String(jobData.copies))
      if (jobData.color_mode) formData.append('color_mode', jobData.color_mode)
      if (jobData.paper_size) formData.append('paper_size', jobData.paper_size)
      if (jobData.double_sided !== undefined) formData.append('double_sided', String(jobData.double_sided))

      const token = getAccessToken()
      // eslint-disable-next-line no-restricted-syntax -- multipart/form-data upload; fetchApi forces JSON content-type
      const res = await fetch(`${API_BASE}/print/jobs`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Upload failed' }))
        throw { status: res.status, message: err.detail || 'Upload failed' }
      }

      const result = await res.json()
      await fetchJobs()
      return result
    } else {
      // Legacy metadata-only path via /print/submit
      const result = await api.post(`${API_BASE}/print/submit`, {
        job_name: jobData.job_name,
        pages: jobData.pages || 1,
        copies: jobData.copies,
        color_mode: jobData.color_mode,
        double_sided: jobData.double_sided,
      })
      await fetchJobs()
      return result
    }
  }, [fetchJobs])

  const cancelJob = useCallback(async (jobId: number) => {
    await api.delete(`${API_BASE}/print/jobs/${jobId}`)
    await fetchJobs()
  }, [fetchJobs])

  const releaseJob = useCallback(async (jobId: number, paymentMethod = 'account_balance') => {
    const result = await api.post(`${API_BASE}/print/release/${jobId}`, { payment_method: paymentMethod })
    await fetchJobs()
    return result
  }, [fetchJobs])

  const getCostEstimate = useCallback(async (params: {
    pages: number
    copies: number
    color_mode: string
    double_sided: boolean
  }): Promise<CostEstimate> => {
    return api.post(`${API_BASE}/print/cost-estimate`, params)
  }, [])

  return { jobs, totalJobs, loading, error, fetchJobs, submitJob, cancelJob, releaseJob, getCostEstimate }
}