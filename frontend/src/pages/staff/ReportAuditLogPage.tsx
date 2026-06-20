/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ClipboardList, ChevronLeft, ChevronRight, ArrowUpDown, Zap, Clock } from 'lucide-react'
import { AdminShell } from '@/components/shells/AdminShell'
import { fetchApi } from '@/lib/api-client'
import { getAccessToken } from '@/utils/tokenStore'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AuditLogEntry {
  id: number
  report_type: string
  format: string
  date_range_start: string | null
  date_range_end: string | null
  generated_by_id: number | null
  generated_by_email: string | null
  generated_at: string
  duration_ms: number | null
  record_count: number | null
  cache_hit: boolean
}

interface AuditLogResponse {
  items: AuditLogEntry[]
  total: number
  limit: number
  offset: number
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const REPORT_TYPE_LABELS: Record<string, string> = {
  circulation: 'Circulation',
  financial: 'Financial',
  patron_activity: 'Patron Activity',
  collection: 'Collection',
  compliance: 'Compliance',
  community_outcomes: 'Community Activity',
}

const ALL_REPORT_TYPES = Object.keys(REPORT_TYPE_LABELS)
const PAGE_SIZE = 25

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

async function fetchAuditLog(params: {
  report_type?: string
  start_date?: string
  end_date?: string
  limit: number
  offset: number
}): Promise<AuditLogResponse> {
  const token = getAccessToken()
  const sp = new URLSearchParams()
  sp.set('limit', String(params.limit))
  sp.set('offset', String(params.offset))
  if (params.report_type) sp.set('report_type', params.report_type)
  if (params.start_date) sp.set('start_date', params.start_date)
  if (params.end_date) sp.set('end_date', params.end_date)
  return fetchApi<AuditLogResponse>(`/unified-reports/audit-log?${sp}`, {
    ...(token ? { token } : {}),
  })
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatDateRange(start: string | null, end: string | null): string {
  if (!start && !end) return '--'
  const fmt = (s: string) =>
    new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  if (start && end) return `${fmt(start)} - ${fmt(end)}`
  if (start) return `${fmt(start)} - now`
  return `up to ${fmt(end!)}`
}

function formatDuration(ms: number | null): string {
  if (ms === null) return '--'
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ReportAuditLogPage() {
  const [typeFilter, setTypeFilter] = useState<string>('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [offset, setOffset] = useState(0)

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['report-audit-log', typeFilter, startDate, endDate, offset],
    queryFn: () =>
      fetchAuditLog({
        report_type: typeFilter || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        limit: PAGE_SIZE,
        offset,
      }),
    placeholderData: keepPreviousData,
  })

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 0
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1

  const clearFilters = () => {
    setTypeFilter('')
    setStartDate('')
    setEndDate('')
    setOffset(0)
  }

  return (
    <AdminShell
      title="Report Audit Log"
      subtitle="Track who generated which reports and when"
      icon={<ClipboardList className="h-6 w-6" />}
      loading={isLoading}
      error={isError ? (error instanceof Error ? error.message : 'Failed to load audit log') : null}
      actions={
        <Link
          to="/staff/reports/unified"
          className="text-sm text-lsc-rose hover:text-lsc-rose/80 underline"
        >
          Back to Reports
        </Link>
      }
    >
      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">
            Report Type
          </label>
          <select
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value); setOffset(0) }}
            className="rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream min-h-[44px]"
          >
            <option value="">All types</option>
            {ALL_REPORT_TYPES.map((t) => (
              <option key={t} value={t}>{REPORT_TYPE_LABELS[t]}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">
            From
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => { setStartDate(e.target.value); setOffset(0) }}
            className="rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream min-h-[44px]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earth-600 dark:text-earth-400 mb-1">
            To
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => { setEndDate(e.target.value); setOffset(0) }}
            className="rounded-lg border border-lsc-border dark:border-earth-700 bg-white dark:bg-earth-900 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream min-h-[44px]"
          />
        </div>

        {(typeFilter || startDate || endDate) && (
          <button
            onClick={clearFilters}
            className="text-sm text-earth-600 dark:text-earth-400 hover:text-lsc-rose underline min-h-[44px]"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-lsc-border dark:border-earth-700">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-earth-50 dark:bg-earth-800/50 text-left">
              <th scope="col" className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">Report Type</th>
              <th scope="col" className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">Format</th>
              <th scope="col" className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">Date Range</th>
              <th scope="col" className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">Generated By</th>
              <th scope="col" className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300">
                <span className="inline-flex items-center gap-1">
                  Generated At
                  <ArrowUpDown className="h-3 w-3" />
                </span>
              </th>
              <th scope="col" className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300 text-right">Duration</th>
              <th scope="col" className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300 text-right">Records</th>
              <th scope="col" className="px-4 py-3 font-medium text-earth-600 dark:text-earth-300 text-center">Cache</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
            {data?.items.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-earth-600 dark:text-earth-500">
                  No report generation logs found.
                </td>
              </tr>
            )}
            {data?.items.map((entry) => (
              <tr
                key={entry.id}
                className="hover:bg-earth-50 dark:hover:bg-earth-800/30 transition-colors"
              >
                <td className="px-4 py-3 text-lsc-dark dark:text-lsc-cream font-medium">
                  {REPORT_TYPE_LABELS[entry.report_type] || entry.report_type}
                </td>
                <td className="px-4 py-3">
                  <span className="uppercase text-xs font-mono bg-earth-100 dark:bg-earth-800 text-earth-600 dark:text-earth-300 px-1.5 py-0.5 rounded">
                    {entry.format}
                  </span>
                </td>
                <td className="px-4 py-3 text-earth-600 dark:text-earth-400">
                  {formatDateRange(entry.date_range_start, entry.date_range_end)}
                </td>
                <td className="px-4 py-3 text-earth-600 dark:text-earth-400">
                  {entry.generated_by_email || '--'}
                </td>
                <td className="px-4 py-3 text-earth-600 dark:text-earth-400">
                  {formatDate(entry.generated_at)}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="inline-flex items-center gap-1 text-earth-600 dark:text-earth-400">
                    <Clock className="h-3 w-3" />
                    {formatDuration(entry.duration_ms)}
                  </span>
                </td>
                <td className="px-4 py-3 text-right text-earth-600 dark:text-earth-400">
                  {entry.record_count !== null ? entry.record_count.toLocaleString() : '--'}
                </td>
                <td className="px-4 py-3 text-center">
                  {entry.cache_hit ? (
                    <span className="inline-flex items-center gap-1 text-status-success-600 dark:text-status-success-400 text-xs">
                      <Zap className="h-3 w-3" /> Hit
                    </span>
                  ) : (
                    <span className="text-earth-600 dark:text-earth-500 text-xs">Fresh</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-earth-600 dark:text-earth-400">
            Showing {offset + 1}--{Math.min(offset + PAGE_SIZE, data?.total || 0)} of {data?.total || 0}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              disabled={offset === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-lsc-border dark:border-earth-700 px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-earth-50 dark:hover:bg-earth-800 min-h-[44px]"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <span className="text-sm text-earth-600 dark:text-earth-400">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setOffset(offset + PAGE_SIZE)}
              disabled={currentPage >= totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-lsc-border dark:border-earth-700 px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-earth-50 dark:hover:bg-earth-800 min-h-[44px]"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </AdminShell>
  )
}
