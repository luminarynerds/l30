import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Search, Loader2, Eye, ShoppingCart } from 'lucide-react'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell';
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import {
  getProcurementCatalog,
  purchaseCopies,
  getPurchaseHistory,
  type ProcurementEbook,
  type ProcurementCatalogResponse,
  type OrderHistoryResponse,
} from '@/api/domains/content/procurement-api'
import { clean } from '@/lib/utils'
import { t } from '@/i18n'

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

type TabKey = 'review' | 'acquire' | 'history'

export default function AdminIndieContentPage() {
  const queryClient = useQueryClient()

  // Tab state
  const [activeTab, setActiveTab] = useState<TabKey>('review')

  // --- Content Review state ---
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [reviewingId, setReviewingId] = useState<number | null>(null)
  const [reviewNotes, setReviewNotes] = useState('')
  const [ratingOverride, setRatingOverride] = useState('')

  // --- Acquire Titles state ---
  const [catalogPage, setCatalogPage] = useState(1)
  const [catalogSearch, setCatalogSearch] = useState('')
  const catalogQtyRefs = useRef<Record<number, number>>({})
  const [purchaseTarget, setPurchaseTarget] = useState<{
    ebook_id: number
    title: string
    copies: number
    price: number
  } | null>(null)
  const [poNumber, setPoNumber] = useState('')

  // --- Purchase History state ---
  const [historyPage, setHistoryPage] = useState(1)

  // ==================== Content Review Queries ====================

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
      toast.success(t('toast.adminIndieContent.contentDecisionapproveapproveddecisiondeclinedeclinedreturnedforrevision', { decisionapproveapproveddecisiondeclinedeclinedreturnedforrevision: decision === 'approve' ? 'approved' : decision === 'decline' ? 'declined' : 'returned for revision' }))
      setReviewingId(null)
      setReviewNotes('')
      setRatingOverride('')
      queryClient.invalidateQueries({ queryKey: ['indie-admin-content'] })
      queryClient.invalidateQueries({ queryKey: ['indie-content-stats'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('toast.dNALinksTab.reviewFailed'))
    },
  })

  // ==================== Procurement Queries ====================

  const { data: catalogData, isLoading: catalogLoading } = useQuery<ProcurementCatalogResponse>({
    queryKey: ['procurement-catalog', catalogPage, catalogSearch],
    queryFn: () => getProcurementCatalog(clean({ q: catalogSearch || undefined, page: catalogPage, per_page: 20 })),
    staleTime: 30_000,
    enabled: activeTab === 'acquire',
  })

  const purchaseMutation = useMutation({
    mutationFn: purchaseCopies,
    onSuccess: (res) => {
      toast.success(t('toast.adminIndieContent.orderOrdernumberPlacedCopiesCopies', { ordernumber: res.order_number, copies: res.copies, toFixed2: res.amount.toFixed(2) }))
      setPurchaseTarget(null)
      setPoNumber('')
      queryClient.invalidateQueries({ queryKey: ['procurement-catalog'] })
      queryClient.invalidateQueries({ queryKey: ['purchase-history'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('toast.indie.purchaseFailed'))
    },
  })

  const { data: historyData, isLoading: historyLoading } = useQuery<OrderHistoryResponse>({
    queryKey: ['purchase-history', historyPage],
    queryFn: () => getPurchaseHistory({ page: historyPage, page_size: 20 }),
    staleTime: 30_000,
    enabled: activeTab === 'history',
  })

  // ==================== Helpers ====================

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      approved: 'bg-sage-100 text-sage-800 dark:bg-sage-900/30 dark:text-sage-300',
      submitted: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light',
      staff_review: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
      automated_review: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
      declined: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
      returned: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
      draft: 'bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-400',
      completed: 'bg-sage-100 text-sage-800 dark:bg-sage-900/30 dark:text-sage-300',
      pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
      cancelled: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
    }
    const labels: Record<string, string> = { declined: 'declined', returned: 'returned' }
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[status] || colors.draft}`}>
        {(labels[status] ?? status).replace(/_/g, ' ')}
      </span>
    )
  }

  const statCards = [
    { label: 'Total', value: stats?.total_submissions ?? 0, color: 'text-earth-600 dark:text-earth-200' },
    { label: 'Pending', value: stats?.pending_review ?? 0, color: 'text-amber-600' },
    { label: 'Approved', value: stats?.approved ?? 0, color: 'text-sage-600' },
    { label: 'Returned', value: stats?.rejected ?? 0, color: 'text-red-600' },
    { label: 'Flagged', value: stats?.flagged ?? 0, color: 'text-orange-600' },
  ]

  const totalPages = data ? Math.ceil(data.total / 20) : 0
  const catalogTotalPages = catalogData?.pages ?? 0
  const historyTotalPages = historyData?.pages ?? 0

  const handleOpenPurchaseModal = (ebook: ProcurementEbook) => {
    const qty = catalogQtyRefs.current[ebook.id] || 1
    setPurchaseTarget({
      ebook_id: ebook.id,
      title: ebook.title,
      copies: qty,
      price: ebook.price_per_copy ?? 10,
    })
    setPoNumber('')
  }

  const handleConfirmPurchase = () => {
    if (!purchaseTarget) return
    purchaseMutation.mutate(clean({
      ebook_id: purchaseTarget.ebook_id,
      copies: purchaseTarget.copies,
      po_number: poNumber || undefined,
    }))
  }

  return (
    <AdminShell title="Content Moderation">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-lsc-header dark:text-earth-50 flex items-center gap-2">
          <BookOpen className="h-6 w-6" /> Content Moderation
        </h1>

        {/* Tab Bar */}
        <div className="flex gap-1 border-b border-earth-200 dark:border-earth-700">
          {(['review', 'acquire', 'history'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-lsc-orange text-lsc-orange'
                  : 'border-transparent text-earth-600 hover:text-earth-700 dark:hover:text-earth-300'
              }`}
            >
              {tab === 'review' ? 'Content Review' : tab === 'acquire' ? 'Acquire Titles' : 'Purchase History'}
            </button>
          ))}
        </div>

        {/* ==================== Content Review Tab ==================== */}
        {activeTab === 'review' && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {statCards.map((s) => (
                <div key={s.label} className="bg-white dark:bg-earth-800 rounded-lg p-3 border border-earth-200 dark:border-earth-700 text-center">
                  <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-xs text-earth-600">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-earth-600" />
                <input
                  type="text" placeholder={t('placeholder.adminIndieContent.searchTitles')}
                  value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-header dark:text-earth-100"
                />
              </div>
              <select
                value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
                className="rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-lsc-header dark:text-earth-100"
              >
                <option value="">All statuses</option>
                <option value="submitted">Submitted</option>
                <option value="staff_review">Staff Review</option>
                <option value="automated_review">Automated Review</option>
                <option value="approved">Approved</option>
                <option value="declined">Declined</option>
                <option value="returned">Returned</option>
              </select>
            </div>

            {isLoading ? (
              <div className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto text-earth-600" /></div>
            ) : !data?.items.length ? (
              <div className="text-center py-12 text-earth-600">No submissions found</div>
            ) : (
              <div className="space-y-3">
                {data.items.map((item) => (
                  <div key={item.id} className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-medium text-lsc-header dark:text-earth-100">{item.title}</h3>
                        <p className="text-sm text-earth-600">by {item.author_pen_name}</p>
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
                              className="text-sm rounded border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-2 py-1 w-48 text-lsc-header dark:text-earth-100"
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
                              placeholder={t('placeholder.adminIndieContent.notesOptional')}
                              className="text-sm rounded border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-2 py-1 w-48 text-lsc-header dark:text-earth-100"
                              rows={2}
                            />
                            <div className="flex gap-1">
                              <button onClick={() => reviewMutation.mutate(clean({ id: item.id, decision: 'approve', notes: reviewNotes, content_rating_override: ratingOverride || undefined }))}
                                className="px-2 py-1 text-xs bg-sage-500 text-white rounded hover:bg-sage-600">Approve</button>
                              <button onClick={() => reviewMutation.mutate(clean({ id: item.id, decision: 'decline', notes: reviewNotes, content_rating_override: ratingOverride || undefined }))}
                                className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600">Decline</button>
                              <button onClick={() => reviewMutation.mutate(clean({ id: item.id, decision: 'return', notes: reviewNotes, content_rating_override: ratingOverride || undefined }))}
                                className="px-2 py-1 text-xs bg-amber-500 text-white rounded hover:bg-amber-600">Return</button>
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
                    <span className="text-sm text-earth-600">Page {page} of {totalPages}</span>
                    <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                      className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50">Next</button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ==================== Acquire Titles Tab ==================== */}
        {activeTab === 'acquire' && (
          <>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-earth-600" />
              <input
                type="text"
                placeholder={t('placeholder.adminIndieContent.searchIndieCatalog')}
                value={catalogSearch}
                onChange={(e) => { setCatalogSearch(e.target.value); setCatalogPage(1) }}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-header dark:text-earth-100"
              />
            </div>

            {catalogLoading ? (
              <div className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto text-earth-600" /></div>
            ) : !catalogData?.items.length ? (
              <div className="text-center py-12 text-earth-600">
                <ShoppingCart className="h-8 w-8 mx-auto mb-2 text-earth-300" />
                No titles found
              </div>
            ) : (
              <div className="space-y-3">
                {catalogData.items.map((ebook) => (
                  <div key={ebook.id} className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4">
                    <div className="flex gap-4">
                      {/* Cover thumbnail */}
                      <div className="w-16 h-24 bg-earth-100 dark:bg-earth-700 rounded flex-shrink-0 flex items-center justify-center overflow-hidden">
                        {ebook.cover_url ? (
                          <img src={ebook.cover_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <BookOpen className="h-6 w-6 text-earth-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-lsc-header dark:text-earth-100 truncate">{ebook.title}</h3>
                        <p className="text-sm text-earth-600">{ebook.author_name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm font-medium text-sage-600">${ebook.price_per_copy?.toFixed(2) ?? '10.00'}</span>
                          {ebook.copies_owned > 0 && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-sage-100 text-sage-700 dark:bg-sage-900/30 dark:text-sage-300">
                              {ebook.copies_owned} owned
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          defaultValue={1}
                          onChange={(e) => { catalogQtyRefs.current[ebook.id] = Number(e.target.value) }}
                          className="rounded border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-2 py-1 text-sm text-lsc-header dark:text-earth-100"
                        >
                          {[1,2,3,4,5,6,7,8,9,10].map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                        <button
                          onClick={() => handleOpenPurchaseModal(ebook)}
                          className="px-3 py-1.5 text-xs bg-sage-600 text-white rounded hover:bg-sage-700"
                        >
                          Purchase
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {catalogTotalPages > 1 && (
                  <div className="flex justify-between items-center pt-2">
                    <button onClick={() => setCatalogPage((p) => Math.max(1, p - 1))} disabled={catalogPage === 1}
                      className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50">Previous</button>
                    <span className="text-sm text-earth-600">Page {catalogPage} of {catalogTotalPages}</span>
                    <button onClick={() => setCatalogPage((p) => Math.min(catalogTotalPages, p + 1))} disabled={catalogPage === catalogTotalPages}
                      className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50">Next</button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ==================== Purchase History Tab ==================== */}
        {activeTab === 'history' && (
          <>
            {historyLoading ? (
              <div className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto text-earth-600" /></div>
            ) : !historyData?.items.length ? (
              <div className="text-center py-12 text-earth-600">No purchase history yet</div>
            ) : (
              <div className="space-y-3">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-earth-200 dark:border-earth-700 text-left">
                        <th className="pb-2 font-medium text-earth-600">Date</th>
                        <th className="pb-2 font-medium text-earth-600">Order #</th>
                        <th className="pb-2 font-medium text-earth-600">Title</th>
                        <th className="pb-2 font-medium text-earth-600 text-right">Qty</th>
                        <th className="pb-2 font-medium text-earth-600 text-right">Amount</th>
                        <th className="pb-2 font-medium text-earth-600">PO #</th>
                        <th className="pb-2 font-medium text-earth-600">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-earth-100 dark:divide-earth-700">
                      {historyData.items.map((order) => (
                        <tr key={order.id} className="text-lsc-header dark:text-earth-100">
                          <td className="py-2 pr-3 whitespace-nowrap text-earth-600 text-xs">
                            {order.created_at ? new Date(order.created_at).toLocaleDateString() : '-'}
                          </td>
                          <td className="py-2 pr-3 whitespace-nowrap font-mono text-xs">{order.order_number}</td>
                          <td className="py-2 pr-3 truncate max-w-[12.5rem]" title={order.title}>{order.title}</td>
                          <td className="py-2 pr-3 text-right">{order.copies_purchased}</td>
                          <td className="py-2 pr-3 text-right font-medium">${order.amount.toFixed(2)}</td>
                          <td className="py-2 pr-3 text-earth-600 text-xs">{order.po_number || '-'}</td>
                          <td className="py-2">{statusBadge(order.status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {historyTotalPages > 1 && (
                  <div className="flex justify-between items-center pt-2">
                    <button onClick={() => setHistoryPage((p) => Math.max(1, p - 1))} disabled={historyPage === 1}
                      className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50">Previous</button>
                    <span className="text-sm text-earth-600">Page {historyPage} of {historyTotalPages}</span>
                    <button onClick={() => setHistoryPage((p) => Math.min(historyTotalPages, p + 1))} disabled={historyPage === historyTotalPages}
                      className="px-3 py-1 text-sm rounded border border-earth-300 dark:border-earth-600 disabled:opacity-50">Next</button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* ==================== Purchase Confirmation Modal ==================== */}
      {purchaseTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-earth-800 rounded-xl p-6 max-w-md w-full mx-4 shadow-lg">
            <h3 className="text-lg font-semibold text-lsc-header dark:text-earth-100 mb-4">Confirm Purchase</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-earth-600">Title</span>
                <span className="text-lsc-header dark:text-earth-100 font-medium text-right max-w-[60%] truncate">{purchaseTarget.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-earth-600">Copies</span>
                <span className="text-lsc-header dark:text-earth-100">{purchaseTarget.copies}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-earth-600">Price per copy</span>
                <span className="text-lsc-header dark:text-earth-100">${purchaseTarget.price.toFixed(2)}</span>
              </div>
              <div className="border-t border-earth-200 dark:border-earth-700 pt-2 flex justify-between font-semibold">
                <span>Total</span>
                <span className="text-sage-600">${(purchaseTarget.copies * purchaseTarget.price).toFixed(2)}</span>
              </div>
              <div>
                <label className="block text-earth-600 mb-1">PO Number (optional)</label>
                <input
                  type="text"
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  placeholder={t('placeholder.adminIndieContent.egPo2026001')}
                  className="w-full rounded border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-header dark:text-earth-100"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setPurchaseTarget(null)} className="flex-1 px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg text-sm text-lsc-header dark:text-earth-100">
                Cancel
              </button>
              <button
                onClick={handleConfirmPurchase}
                disabled={purchaseMutation.isPending}
                className="flex-1 px-4 py-2 bg-sage-600 text-white rounded-lg text-sm hover:bg-sage-700 disabled:opacity-50"
              >
                {purchaseMutation.isPending ? 'Processing...' : 'Confirm Purchase'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  )
}
