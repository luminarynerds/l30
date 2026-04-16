import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Shield, Loader2, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react'
import { AdminShell } from '../components/shells/AdminShell';
import api, { getErrorMessage } from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'

interface AuditEntry {
  id: number
  admin_username: string
  action: string
  entity_type: string
  entity_id: number | null
  details: Record<string, unknown> | null
  created_at: string
}

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  INDIE_AUTHOR_VERIFIED: { label: 'Author Verified', color: 'bg-sage-100 text-sage-700 dark:bg-sage-900/30 dark:text-sage-300' },
  INDIE_AUTHOR_SUSPENDED: { label: 'Author Suspended', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  INDIE_AUTHOR_REINSTATED: { label: 'Author Reinstated', color: 'bg-earth-100 text-lsc-orange dark:bg-earth-800/30 dark:text-lsc-orange-light' },
  INDIE_CONTENT_APPROVED: { label: 'Content Approved', color: 'bg-sage-100 text-sage-700 dark:bg-sage-900/30 dark:text-sage-300' },
  INDIE_CONTENT_REJECTED: { label: 'Content Returned', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  INDIE_CONTENT_REVISION_REQUESTED: { label: 'Revision Requested', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  INDIE_SETTINGS_UPDATED: { label: 'Settings Updated', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
  INDIE_PAYOUT_INITIATED: { label: 'Payout Initiated', color: 'bg-earth-100 text-lsc-orange dark:bg-earth-800/30 dark:text-lsc-orange-light' },
}

const ACTION_OPTIONS = Object.keys(ACTION_LABELS)

export default function AdminIndieAuditPage() {
  const { t } = useTranslation()
  const [page, setPage] = useState(1)
  const [actionFilter, setActionFilter] = useState('')

  const { data, isLoading, isError, error } = useQuery<{ logs: AuditEntry[]; total: number }>({
    queryKey: ['indie-audit', page, actionFilter],
    queryFn: () => {
      const params: Record<string, string> = { page: String(page), page_size: '25' }
      if (actionFilter) params.action = actionFilter
      return api.get(`${API_BASE}/indie/admin/audit`, { params })
    },
    staleTime: 15_000,
  })

  const totalPages = data ? Math.ceil(data.total / 25) : 0

  return (
    <AdminShell title="Indie Audit Log">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-lsc-header dark:text-earth-50 flex items-center gap-2">
            <Shield className="h-6 w-6" /> Indie Audit Log
          </h1>
          <select
            value={actionFilter}
            onChange={(e) => { setActionFilter(e.target.value); setPage(1) }}
            className="px-3 py-2 text-sm border border-earth-300 dark:border-earth-600 rounded-lg bg-white dark:bg-earth-800 text-lsc-header dark:text-earth-100"
          >
            <option value="">All Actions</option>
            {ACTION_OPTIONS.map((a) => (
              <option key={a} value={a}>{ACTION_LABELS[a]?.label || a}</option>
            ))}
          </select>
        </div>

        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
          {isLoading ? (
            <div className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto text-earth-600" /></div>
          ) : isError ? (
            <div className="text-center py-12 text-red-600 dark:text-red-400 text-sm flex flex-col items-center gap-2">
              <AlertTriangle className="h-6 w-6" />
              <p>Failed to load audit logs: {getErrorMessage(error, 'Unknown error')}</p>
            </div>
          ) : !data?.logs.length ? (
            <div className="text-center py-12 text-earth-600 text-sm">{t('admin.adminIndieAudit.noAuditEntriesFound')}</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-earth-50 dark:bg-earth-750 text-earth-600 dark:text-earth-400">
                    <tr>
                      <th className="text-left px-4 py-2 font-medium">Time</th>
                      <th className="text-left px-4 py-2 font-medium">Admin</th>
                      <th className="text-left px-4 py-2 font-medium">Action</th>
                      <th className="text-left px-4 py-2 font-medium">Entity</th>
                      <th className="text-left px-4 py-2 font-medium">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                    {data.logs.map((log) => {
                      const actionInfo = ACTION_LABELS[log.action] || { label: log.action, color: 'bg-earth-100 text-earth-600 dark:text-earth-200' }
                      const detailStr = log.details
                        ? Object.entries(log.details).map(([k, v]) => `${k}: ${v}`).join(', ')
                        : ''
                      return (
                        <tr key={log.id} className="hover:bg-earth-50 dark:hover:bg-earth-750">
                          <td className="px-4 py-2 text-earth-600 whitespace-nowrap">
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                          <td className="px-4 py-2 text-lsc-header dark:text-earth-100">{log.admin_username}</td>
                          <td className="px-4 py-2">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${actionInfo.color}`}>
                              {actionInfo.label}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-earth-600">
                            {log.entity_type} #{log.entity_id}
                          </td>
                          <td className="px-4 py-2 text-earth-600 text-xs max-w-xs truncate" title={detailStr}>
                            {detailStr || '-'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {totalPages > 1 && (
                <div className="flex justify-between items-center px-4 py-3 border-t border-earth-200 dark:border-earth-700">
                  <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                    className="flex items-center gap-1 px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50">
                    <ChevronLeft className="h-4 w-4" /> Previous
                  </button>
                  <span className="text-sm text-earth-600">Page {page} of {totalPages} ({data.total} entries)</span>
                  <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                    className="flex items-center gap-1 px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50">
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
      </div>
      </div>
    </AdminShell>
  )
}
