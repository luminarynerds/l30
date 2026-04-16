import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Users, Search, CheckCircle, XCircle, Loader2, ChevronDown, ChevronRight, Book, Copy } from 'lucide-react'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell';
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { useTranslation} from '@/i18n'

interface Author {
  id: number
  pen_name: string
  user_id: number
  verification_status: string
  stripe_account_id: string | null
  total_ebooks: number
  total_earnings: number
  created_at: string
}

interface AuthorEbook {
  id: number
  title: string
  submission_status: string
  cover_url: string | null
  created_at: string | null
}

interface AuthorListResponse {
  authors: Author[]
  total: number
  page: number
  page_size: number
}

export default function AdminIndieAuthorsPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [expandedAuthor, setExpandedAuthor] = useState<number | null>(null)

  const { data, isLoading, error } = useQuery<AuthorListResponse>({
    queryKey: ['indie-admin-authors', page, search, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), page_size: '20' })
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      return api.get(`${API_BASE}/indie/admin/authors?${params}`)
    },
    staleTime: 30_000,
  })

  const actionMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: string }) =>
      api.post(`${API_BASE}/indie/admin/authors/${id}/${action}`),
    onSuccess: (_, { action }) => {
      const pastTense: Record<string, string> = { verify: 'verified', suspend: 'suspended', reinstate: 'reinstated' }
      toast.success(t('toast.adminIndieAuthors.authorPasttenseactionactionSuccessfully', { pastTenseactionaction: pastTense[action] ?? action }))
      queryClient.invalidateQueries({ queryKey: ['indie-admin-authors'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('toast.circulation.actionFailed'))
    },
  })

  const ebooksQuery = useQuery<AuthorEbook[]>({
    queryKey: ['indie-admin-author-ebooks', expandedAuthor],
    queryFn: () => api.get(`${API_BASE}/indie/admin/authors/${expandedAuthor}/ebooks`),
    enabled: expandedAuthor !== null,
    staleTime: 60_000,
  })

  const copyId = (id: number) => {
    navigator.clipboard.writeText(String(id))
    toast.success(t('toast.adminIndieAuthors.ebookIdIdCopied', { id: id }))
  }

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      verified: 'bg-sage-100 text-sage-800 dark:bg-sage-900/30 dark:text-sage-300',
      pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
      suspended: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
      rejected: 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300',
    }
    const labels: Record<string, string> = { rejected: 'returned' }
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[status] || colors.pending}`}>
        {labels[status] ?? status}
      </span>
    )
  }

  const totalPages = data ? Math.ceil(data.total / 20) : 0

  return (
    <AdminShell title="Indie Author Management">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-lsc-header dark:text-earth-50 flex items-center gap-2">
            <Users className="h-6 w-6" /> Indie Author Management
          </h1>
          <span className="text-sm text-earth-600">{data?.total ?? 0} authors</span>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-earth-600" />
            <input
              type="text"
              placeholder={t('admin.adminIndieAuthors.searchByPenName')}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-header dark:text-earth-100"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            className="rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-lsc-header dark:text-earth-100"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="suspended">Suspended</option>
            <option value="rejected">Returned</option>
          </select>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4 text-red-700 dark:text-red-300">
            <strong>Error:</strong> {error instanceof Error ? error.message : 'Failed to load authors'}
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto text-earth-600" /></div>
        ) : !data?.authors.length ? (
          <div className="text-center py-12 text-earth-600">No authors found</div>
        ) : (
          <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-earth-50 dark:bg-earth-750 text-earth-600 dark:text-earth-400">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Author</th>
                    <th className="text-left px-4 py-3 font-medium">Status</th>
                    <th className="text-right px-4 py-3 font-medium">eBooks</th>
                    <th className="text-right px-4 py-3 font-medium">Earnings</th>
                    <th className="text-center px-4 py-3 font-medium">Stripe</th>
                    <th className="text-right px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                  {data.authors.map((a) => (
                    <>
                    <tr key={a.id} className="hover:bg-earth-50 dark:hover:bg-earth-750">
                      <td className="px-4 py-3 text-lsc-header dark:text-earth-100 font-medium">
                        <button
                          onClick={() => setExpandedAuthor(expandedAuthor === a.id ? null : a.id)}
                          className="flex items-center gap-1.5 hover:text-lsc-orange transition-colors"
                        >
                          {expandedAuthor === a.id ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                          {a.pen_name}
                        </button>
                      </td>
                      <td className="px-4 py-3">{statusBadge(a.verification_status)}</td>
                      <td className="px-4 py-3 text-right text-earth-600 dark:text-earth-400">{a.total_ebooks}</td>
                      <td className="px-4 py-3 text-right text-earth-600 dark:text-earth-400">${a.total_earnings.toFixed(2)}</td>
                      <td className="px-4 py-3 text-center">
                        {a.stripe_account_id ? (
                          <CheckCircle className="h-4 w-4 text-sage-500 mx-auto" />
                        ) : (
                          <XCircle className="h-4 w-4 text-earth-300 mx-auto" />
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {a.verification_status !== 'verified' && (
                            <button
                              onClick={() => actionMutation.mutate({ id: a.id, action: 'verify' })}
                              className="px-2 py-1 text-xs bg-sage-100 text-sage-700 rounded hover:bg-sage-200 dark:bg-sage-900/30 dark:text-sage-300"
                            >Verify</button>
                          )}
                          {a.verification_status !== 'suspended' && (
                            <button
                              onClick={() => actionMutation.mutate({ id: a.id, action: 'suspend' })}
                              className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300"
                            >Suspend</button>
                          )}
                          {a.verification_status === 'suspended' && (
                            <button
                              onClick={() => actionMutation.mutate({ id: a.id, action: 'reinstate' })}
                              className="px-2 py-1 text-xs bg-amber-100 text-amber-700 rounded hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-300"
                            >Reinstate</button>
                          )}
                        </div>
                      </td>
                    </tr>
                    {expandedAuthor === a.id && (
                      <tr key={`${a.id}-ebooks`} className="bg-earth-50/50 dark:bg-earth-750/50">
                        <td colSpan={6} className="px-4 py-3">
                          {ebooksQuery.isLoading ? (
                            <div className="flex items-center gap-2 text-earth-600 text-sm py-2">
                              <Loader2 className="h-4 w-4 animate-spin" /> Loading ebooks...
                            </div>
                          ) : !ebooksQuery.data?.length ? (
                            <div className="text-sm text-earth-600 py-2">No ebooks found</div>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="text-xs font-medium text-earth-600 uppercase tracking-wide mb-2">
                                eBooks by {a.pen_name}
                              </div>
                              {ebooksQuery.data.map((ebook) => (
                                <div key={ebook.id} className="flex items-center gap-3 py-1.5 px-3 rounded-lg bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700">
                                  <Book className="h-4 w-4 text-earth-600 shrink-0" />
                                  <span className="text-sm font-medium text-lsc-header dark:text-earth-100 flex-1 truncate" title={ebook.title}>{ebook.title}</span>
                                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                    ebook.submission_status === 'approved' ? 'bg-sage-100 text-sage-700 dark:bg-sage-900/30 dark:text-sage-300' :
                                    ebook.submission_status === 'submitted' || ebook.submission_status === 'staff_review' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' :
                                    'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-400'
                                  }`}>{ebook.submission_status}</span>
                                  <button
                                    onClick={() => copyId(ebook.id)}
                                    className="flex items-center gap-1 px-2 py-1 text-xs font-mono bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-300 rounded hover:bg-earth-200 dark:hover:bg-earth-600 transition-colors"
                                    title="Copy ebook ID"
                                  >
                                    ID: {ebook.id} <Copy className="h-3 w-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="flex justify-between items-center px-4 py-3 border-t border-earth-200 dark:border-earth-700">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50"
                >Previous</button>
                <span className="text-sm text-earth-600">Page {page} of {totalPages}</span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50"
                >Next</button>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  )
}
