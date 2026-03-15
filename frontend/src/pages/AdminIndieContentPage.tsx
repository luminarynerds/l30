import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Search, CheckCircle, XCircle, AlertTriangle, Loader2, Eye } from 'lucide-react'
import toast from 'react-hot-toast'
import { StaffLayout } from '../components/staff/StaffLayout';
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'

interface ContentItem {
  id: number
  title: string
  author_pen_name: string
  author_id: number
  status: string
  content_rating: string | null
  submitted_at: string | null
  created_at: string
}

interface ContentStats {
  total_submissions: number
  pending_review: number
  approved: number
  rejected: number
  flagged: number
}

export default function AdminIndieContentPage() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [reviewingId, setReviewingId] = useState<number | null>(null)
  const [reviewNotes, setReviewNotes] = useState('')
  const [ratingOverride, setRatingOverride] = useState('')

  const { data: stats } = useQuery<ContentStats>({
    queryKey: ['indie-content-stats'],
    queryFn: () => api.get(`${API_BASE}/indie/admin/content/stats`),
    staleTime: 60_000,
  })

  const { data, isLoading } = useQuery<{ items: ContentItem[]; total: number }>({
    queryKey: ['indie-admin-content', page, search, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), page_size: '20' })
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      return api.get(`${API_BASE}/indie/admin/content?${params}`)
    },
    staleTime: 30_000,
  })

  const reviewMutation = useMutation({
    mutationFn: ({ id, decision, notes, content_rating_override }: { id: number; decision: string; notes?: string; content_rating_override?: string }) =>
      api.post(`${API_BASE}/indie/admin/content/${id}/review`, { decision, notes, ...(content_rating_override ? { content_rating_override } : {}) }),
    onSuccess: (_, { decision }) => {
      toast.success(`Content ${decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'flagged for revision'}`)
      setReviewingId(null)
      setReviewNotes('')
      setRatingOverride('')
      queryClient.invalidateQueries({ queryKey: ['indie-admin-content'] })
      queryClient.invalidateQueries({ queryKey: ['indie-content-stats'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Review failed')
    },
  })

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      approved: 'bg-sage-100 text-sage-800 dark:bg-sage-900/30 dark:text-sage-300',
      submitted: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light',
      staff_review: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
      ai_review: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
      rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
      revision_requested: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
      draft: 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-400',
    }
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[status] || colors.draft}`}>
        {status.replace(/_/g, ' ')}
      </span>
    )
  }

  const statCards = [
    { label: 'Total', value: stats?.total_submissions ?? 0, color: 'text-earth-600 dark:text-earth-200' },
    { label: 'Pending', value: stats?.pending_review ?? 0, color: 'text-amber-600' },
    { label: 'Approved', value: stats?.approved ?? 0, color: 'text-sage-600' },
    { label: 'Rejected', value: stats?.rejected ?? 0, color: 'text-red-600' },
    { label: 'Flagged', value: stats?.flagged ?? 0, color: 'text-orange-600' },
  ]

  const totalPages = data ? Math.ceil(data.total / 20) : 0

  return (
    <StaffLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-lsc-header dark:text-earth-50 flex items-center gap-2">
          <BookOpen className="h-6 w-6" /> Content Moderation
        </h1>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {statCards.map((s) => (
            <div key={s.label} className="bg-white dark:bg-earth-800 rounded-lg p-3 border border-earth-200 dark:border-earth-700 text-center">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-earth-500">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-earth-400" />
            <input
              type="text" placeholder="Search titles..."
              value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="w-full pl-9 pr-3 py-2 rounded-md border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
            />
          </div>
          <select
            value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            className="rounded-md border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-earth-900 dark:text-earth-100"
          >
            <option value="">All statuses</option>
            <option value="submitted">Submitted</option>
            <option value="staff_review">Staff Review</option>
            <option value="ai_review">AI Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="revision_requested">Revision Requested</option>
          </select>
        </div>

        {isLoading ? (
          <div className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto text-earth-400" /></div>
        ) : !data?.items.length ? (
          <div className="text-center py-12 text-earth-500">No submissions found</div>
        ) : (
          <div className="space-y-3">
            {data.items.map((item) => (
              <div key={item.id} className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-medium text-earth-900 dark:text-earth-100">{item.title}</h3>
                    <p className="text-sm text-earth-500">by {item.author_pen_name}</p>
                    <div className="flex items-center gap-2 mt-2">
                      {statusBadge(item.status)}
                      {item.content_rating && (
                        <span className="px-2 py-0.5 rounded text-xs bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-400">
                          {item.content_rating.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {reviewingId === item.id ? (
                      <div className="flex flex-col gap-2">
                        <select
                          value={ratingOverride}
                          onChange={(e) => setRatingOverride(e.target.value)}
                          className="text-sm rounded border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-2 py-1 w-48 text-earth-900 dark:text-earth-100"
                        >
                          <option value="">No rating</option>
                          <option value="g">G - General</option>
                          <option value="pg">PG - Parental Guidance</option>
                          <option value="pg13">PG-13</option>
                          <option value="t">Teen (13+)</option>
                          <option value="r">R - Restricted (17+)</option>
                          <option value="m">Mature (18+)</option>
                          <option value="nc17">NC-17 - Adults Only</option>
                          <option value="e">Everyone</option>
                          <option value="e10">Everyone 10+</option>
                        </select>
                        {ratingOverride && item.content_rating && ratingOverride !== item.content_rating && (
                          <span className="text-xs text-amber-600 dark:text-amber-400">
                            Overriding author's "{item.content_rating.toUpperCase()}"
                          </span>
                        )}
                        <textarea
                          value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)}
                          placeholder="Notes (optional)"
                          className="text-sm rounded border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-2 py-1 w-48 text-earth-900 dark:text-earth-100"
                          rows={2}
                        />
                        <div className="flex gap-1">
                          <button onClick={() => reviewMutation.mutate({ id: item.id, decision: 'approve', notes: reviewNotes, content_rating_override: ratingOverride || undefined })}
                            className="px-2 py-1 text-xs bg-sage-500 text-white rounded hover:bg-sage-600">Approve</button>
                          <button onClick={() => reviewMutation.mutate({ id: item.id, decision: 'reject', notes: reviewNotes, content_rating_override: ratingOverride || undefined })}
                            className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600">Reject</button>
                          <button onClick={() => reviewMutation.mutate({ id: item.id, decision: 'needs_revision', notes: reviewNotes, content_rating_override: ratingOverride || undefined })}
                            className="px-2 py-1 text-xs bg-amber-500 text-white rounded hover:bg-amber-600">Revise</button>
                          <button onClick={() => { setReviewingId(null); setReviewNotes(''); setRatingOverride('') }}
                            className="px-2 py-1 text-xs border border-earth-300 dark:border-earth-600 rounded">Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => { setReviewingId(item.id); setRatingOverride(item.content_rating || '') }}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs bg-lsc-blue text-white rounded hover:bg-lsc-blue/90">
                        <Eye className="h-3 w-3" /> Review
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {totalPages > 1 && (
              <div className="flex justify-between items-center pt-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                  className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50">Previous</button>
                <span className="text-sm text-earth-500">Page {page} of {totalPages}</span>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50">Next</button>
              </div>
            )}
          </div>
        )}
      </div>
    </StaffLayout>
  )
}
