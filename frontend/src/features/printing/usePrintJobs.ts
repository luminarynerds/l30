import { useState, useCallback } from 'react'
import api from '../../api/client'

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
        `/api/v1/print/jobs?page=${page}&per_page=${perPage}`
      )
      setJobs(data.items)
      setTotalJobs(data.total)
    } catch (err: any) {
      setError(err.message || 'Failed to load print jobs')
    } finally {
      setLoading(false)
    }
  }, [])

  const submitJob = useCallback(async (jobData: {
    job_name: string
    pages: number
    copies?: number
    color_mode?: string
    double_sided?: boolean
  }) => {
    const result = await api.post('/api/v1/print/jobs', jobData)
    await fetchJobs()
    return result
  }, [fetchJobs])

  const cancelJob = useCallback(async (jobId: number) => {
    await api.delete(`/api/v1/print/jobs/${jobId}`)
    await fetchJobs()
  }, [fetchJobs])

  const releaseJob = useCallback(async (jobId: number, paymentMethod = 'account_balance') => {
    const result = await api.post(`/api/v1/print/release/${jobId}`, { payment_method: paymentMethod })
    await fetchJobs()
    return result
  }, [fetchJobs])

  const getCostEstimate = useCallback(async (params: {
    pages: number
    copies: number
    color_mode: string
    double_sided: boolean
  }): Promise<CostEstimate> => {
    return api.post('/api/v1/print/cost-estimate', params)
  }, [])

  return { jobs, totalJobs, loading, error, fetchJobs, submitJob, cancelJob, releaseJob, getCostEstimate }
}
