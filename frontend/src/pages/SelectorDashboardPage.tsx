import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { StaffLayout } from '../components/staff/StaffLayout'
import { StatCard, StatGrid, Button } from '../components/ui'
import { Modal } from '../components/ui/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import StatusBadge from '../components/acquisition/StatusBadge'
import { useAuth } from '../contexts/AuthContext'
import {
  Inbox, Lightbulb, ListChecks, ShoppingCart,
  X, Plus, Search, ChevronDown, ChevronRight,
  RefreshCw, Loader2, Trash2,
  Package, FileText, Mail, Eye, EyeOff,
} from 'lucide-react'
import {
  getReviewQueue,
  approveRequest,
  declineRequest,
  getDeclineTemplates,
  getFulfillmentStats,
} from '../api/purchase-requests-api'
import type { PurchaseRequestStaff } from '../api/purchase-requests-api'
import {
  getSelectionList,
  addToSelectionList,
  removeFromSelectionList,
  convertSelectionToPO,
  getCollectionIntelligenceReport,
  addInsightToPurchaseConsideration,
  searchExternalCatalogs,
  checkISBNInCatalog,
  lookupISBN,
  getVendors,
  getFunds,
} from '../api/domains/admin/acquisition-api'
import type {
  SelectionListItem,
  CollectionIntelligenceReport,
  CollectionInsightItem,
  ExternalSearchResult,
  CatalogCheckResult,
} from '../api/domains/admin/acquisition-api'
import {
  getPurchaseOrders as getPOs,
  emailPurchaseOrderToVendor,
  submitPOForApproval,
} from '../api/domains/admin/acquisition-po-api'
import type {
  PurchaseOrderResponse,
} from '../api/domains/admin/acquisition-po-api'
import { useTranslation} from '@/i18n'
import { t } from '@/i18n'

// ─── Tab type ───────────────────────────────────────────────────
type SelectorTab = 'requests' | 'intelligence' | 'selection' | 'orders'

const TAB_CONFIG: { id: SelectorTab; label: string; icon: React.ElementType }[] = [
  { id: 'requests', label: 'Requests', icon: Inbox },
  { id: 'intelligence', label: 'Intelligence', icon: Lightbulb },
  { id: 'selection', label: 'Selection List', icon: ListChecks },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
]

// ─── Helpers ────────────────────────────────────────────────────
function formatDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatCurrency(n: number | null | undefined): string {
  if (n == null) return '—'
  return `$${n.toFixed(2)}`
}

const INSIGHT_LABELS: Record<string, string> = {
  patrons_searched_missing: 'Patron Searches Not Found',
  popular_titles_not_owned: 'Popular Titles Not Owned',
  series_missing_volumes: 'Series Missing Volumes',
  high_hold_ratio_items: 'High Hold-to-Copy Ratio',
  outdated_subjects: 'Outdated Subject Areas',
  peer_library_gaps: 'Peer Library Gaps',
  missing_award_winners: 'Missing Award Winners',
  trending_topics_without_coverage: 'Trending Topics Gap',
}

// ═══════════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════
export default function SelectorDashboardPage(): React.ReactElement {
  const { token } = useAuth()
  const [activeTab, setActiveTab] = useState<SelectorTab>('requests')

  // ─── Summary queries ──────────────────────────────────────────
  const { data: fulfillmentStats } = useQuery({
    queryKey: ['selectors', 'requests-summary'],
    queryFn: () => getFulfillmentStats(token!),
    enabled: !!token,
  })

  const { data: selectionData } = useQuery({
    queryKey: ['selectors', 'selection-list'],
    queryFn: () => getSelectionList({ per_page: 200 }),
  })

  const { data: ordersData } = useQuery({
    queryKey: ['selectors', 'orders'],
    queryFn: () => getPOs(),
  })

  const { data: intelReport } = useQuery({
    queryKey: ['selectors', 'intelligence'],
    queryFn: () => getCollectionIntelligenceReport(),
    enabled: activeTab === 'intelligence',
    staleTime: 5 * 60 * 1000,
  })

  const requestCount = (fulfillmentStats?.pending_count ?? 0) + (fulfillmentStats?.under_review_count ?? 0)
  const selectionCount = selectionData?.total ?? 0
  const draftOrPendingCount = (ordersData?.items ?? []).filter(
    o => o.status === 'draft' || o.status === 'pending_approval'
  ).length
  const insightCount = intelReport
    ? Object.values(intelReport).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0)
    : 0

  const scrollToTab = (tab: SelectorTab) => setActiveTab(tab)

  return (
    <StaffLayout title="Selector Dashboard" subtitle="Collection development workflow">
      {/* ─── Summary bar ──────────────────────────────────────── */}
      <StatGrid columns={4}>
        <StatCard title="Patron Requests" value={requestCount} icon={Inbox} color="orange" onClick={() => scrollToTab('requests')} />
        <StatCard title="Selection List" value={selectionCount} icon={ListChecks} color="blue" onClick={() => scrollToTab('selection')} />
        <StatCard title="Active Orders" value={draftOrPendingCount} icon={ShoppingCart} color="green" onClick={() => scrollToTab('orders')} />
        <StatCard title="Insights" value={insightCount} icon={Lightbulb} color="purple" onClick={() => scrollToTab('intelligence')} />
      </StatGrid>

      {/* ─── Tab bar ──────────────────────────────────────────── */}
      <div className="mt-6 border-b border-earth-200 dark:border-earth-700" role="tablist" aria-label={t('aria.selectorDashboard.selectorTabs')}>
        <div className="flex gap-1">
          {TAB_CONFIG.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === id
                  ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light'
                  : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream hover:border-earth-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Tab panels ───────────────────────────────────────── */}
      <div className="mt-6" role="tabpanel">
        {activeTab === 'requests' && <RequestsPanel token={token} />}
        {activeTab === 'intelligence' && <IntelligencePanel report={intelReport ?? null} />}
        {activeTab === 'selection' && <SelectionListPanel />}
        {activeTab === 'orders' && <OrdersPanel />}
      </div>
    </StaffLayout>
  )
}

// ═══════════════════════════════════════════════════════════════════
//  REQUESTS PANEL
// ═══════════════════════════════════════════════════════════════════
function RequestsPanel({ token }: { token: string | null }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [declineTarget, setDeclineTarget] = useState<PurchaseRequestStaff | null>(null)
  const [declineReason, setDeclineReason] = useState('')

  const { data: queue, isLoading } = useQuery({
    queryKey: ['selectors', 'requests', page],
    queryFn: () => getReviewQueue(token!, page, 'pending'),
    enabled: !!token,
  })

  const { data: templates } = useQuery({
    queryKey: ['selectors', 'decline-templates'],
    queryFn: () => getDeclineTemplates(token!),
    enabled: !!token && !!declineTarget,
  })

  // Selection list for dup checking
  const { data: selList } = useQuery({
    queryKey: ['selectors', 'selection-list'],
    queryFn: () => getSelectionList({ per_page: 200 }),
  })

  // Catalog dup checks for visible ISBNs
  const visibleIsbns = useMemo(
    () => (queue?.items ?? []).map(r => r.isbn).filter((isbn): isbn is string => !!isbn),
    [queue]
  )

  const { data: catalogChecks } = useQuery({
    queryKey: ['selectors', 'catalog-checks', visibleIsbns],
    queryFn: async () => {
      const results: Record<string, CatalogCheckResult> = {}
      await Promise.all(
        visibleIsbns.map(async isbn => {
          try {
            results[isbn] = await checkISBNInCatalog(isbn)
          } catch { /* skip */ }
        })
      )
      return results
    },
    enabled: visibleIsbns.length > 0,
    staleTime: 60_000,
  })

  // Check selection list for dups client-side
  const onSelectionList = useMemo(() => {
    const titles = new Set((selList?.items ?? []).map(i => i.title.toLowerCase()))
    const isbns = new Set((selList?.items ?? []).filter(i => i.isbn).map(i => i.isbn!))
    return (req: PurchaseRequestStaff) => {
      if (req.isbn && isbns.has(req.isbn)) return true
      return titles.has(req.title.toLowerCase())
    }
  }, [selList])

  const quickAddMut = useMutation({
    mutationFn: async (req: PurchaseRequestStaff) => {
      await approveRequest(req.id, token!)
      const data: Parameters<typeof addToSelectionList>[0] = {
        title: req.title,
        source: 'patron_request',
        notes: `From patron request #${req.id}`,
      }
      if (req.author) data.author = req.author
      if (req.isbn) data.isbn = req.isbn
      if (req.publisher) data.publisher = req.publisher
      if (req.publication_year) data.publication_year = req.publication_year
      return addToSelectionList(data)
    },
    onSuccess: () => {
      toast.success(t('selectorDashboard.approvedAndAddedToSelection'))
      queryClient.invalidateQueries({ queryKey: ['selectors'] })
    },
    onError: () => toast.error(t('toast.selectorDashboard.failedToQuickadd')),
  })

  const declineMut = useMutation({
    mutationFn: () => declineRequest(declineTarget!.id, token!, declineReason),
    onSuccess: () => {
      toast.success(t('toast.selectorDashboard.requestDeclined'))
      setDeclineTarget(null)
      setDeclineReason('')
      queryClient.invalidateQueries({ queryKey: ['selectors'] })
    },
    onError: () => toast.error(t('toast.selectorDashboard.failedToDecline')),
  })

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-lsc-orange" /></div>
  }

  const items = queue?.items ?? []

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <div className="text-center py-12 text-lsc-dark/50 dark:text-lsc-cream/50">
          <Inbox className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No pending requests</p>
          <p className="text-sm mt-1">{t('selectorDashboard.allPatronPurchaseRequestsHave')}</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-earth-200 dark:border-earth-700 bg-earth-50 dark:bg-earth-900/50">
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Patron</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Title</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Author</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">ISBN</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Submitted</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Status</th>
                <th className="text-right px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map(req => {
                const inCatalog = req.isbn && catalogChecks?.[req.isbn]?.in_catalog
                const onList = onSelectionList(req)
                return (
                  <tr
                    key={req.id}
                    className="border-b border-earth-100 dark:border-earth-700/50 hover:bg-earth-50 dark:hover:bg-earth-700/30 transition-all duration-200"
                  >
                    <td className="px-4 py-3 text-lsc-dark dark:text-lsc-cream">{req.patron_name ?? '—'}</td>
                    <td className="px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">{req.title}</td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70">{req.author ?? '—'}</td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70 font-mono text-xs">{req.isbn ?? '—'}</td>
                    <td className="px-4 py-3 text-lsc-dark/60 dark:text-lsc-cream/60">{formatDate(req.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5 flex-wrap">
                        {inCatalog && (
                          <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-earth-200 dark:bg-earth-600 text-earth-600 dark:text-earth-300">
                            In catalog
                          </span>
                        )}
                        {onList && (
                          <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
                            On list
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => quickAddMut.mutate(req)}
                          isLoading={quickAddMut.isPending && quickAddMut.variables?.id === req.id}
                          leftIcon={<Plus className="w-3.5 h-3.5" />}
                        >
                          Quick Add
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => { setDeclineTarget(req); setDeclineReason('') }}
                          leftIcon={<X className="w-3.5 h-3.5" />}
                        >
                          Decline
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {queue && queue.total > queue.per_page && (
        <div className="flex justify-center gap-2 mt-4">
          <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
            Previous
          </Button>
          <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 flex items-center px-3">
            Page {page} of {Math.ceil(queue.total / queue.per_page)}
          </span>
          <Button size="sm" variant="secondary" disabled={page >= Math.ceil(queue.total / queue.per_page)} onClick={() => setPage(p => p + 1)}>
            Next
          </Button>
        </div>
      )}

      {/* Decline modal */}
      <Modal
        isOpen={!!declineTarget}
        onClose={() => setDeclineTarget(null)}
        title={`Decline: ${declineTarget?.title ?? ''}`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeclineTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => declineMut.mutate()} isLoading={declineMut.isPending} disabled={!declineReason.trim()}>
              Decline Request
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {templates && templates.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Quick reasons</label>
              <div className="flex flex-wrap gap-2">
                {templates.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setDeclineReason(t.message)}
                    className={`rounded-full px-3 py-1 text-xs border transition-colors ${
                      declineReason === t.message
                        ? 'border-lsc-orange bg-lsc-orange/10 text-lsc-orange'
                        : 'border-earth-300 dark:border-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70 hover:border-lsc-orange'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Reason</label>
            <textarea
              value={declineReason}
              onChange={e => setDeclineReason(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
              placeholder={t('selectorDashboard.enterTheReasonForDeclining')}
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════
//  INTELLIGENCE PANEL
// ═══════════════════════════════════════════════════════════════════
function IntelligencePanel({ report }: { report: CollectionIntelligenceReport | null }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient()
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<ExternalSearchResult[]>([])
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set())

  const handleSearch = async () => {
    if (!searchQuery.trim()) return
    setIsSearching(true)
    try {
      const result = await searchExternalCatalogs({ q: searchQuery })
      setSearchResults(result.results)
    } catch {
      toast.error(t('toast.selectionList.searchFailed'))
    } finally {
      setIsSearching(false)
    }
  }

  const addSearchResultMut = useMutation({
    mutationFn: (item: ExternalSearchResult) => {
      const data: Parameters<typeof addToSelectionList>[0] = {
        title: item.title,
        source: item.source,
      }
      if (item.author) data.author = item.author
      if (item.isbn) data.isbn = item.isbn
      if (item.publisher) data.publisher = item.publisher
      if (item.publication_year) data.publication_year = item.publication_year
      if (item.price != null) data.price = item.price
      if (item.format) data.format = item.format
      return addToSelectionList(data)
    },
    onSuccess: () => {
      toast.success(t('selectorDashboard.addedToSelectionList'))
      queryClient.invalidateQueries({ queryKey: ['selectors', 'selection-list'] })
    },
    onError: () => toast.error(t('toast.indieBookDetail.failedToAdd')),
  })

  const buildInsightData = (item: CollectionInsightItem) => {
    const data: Parameters<typeof addInsightToPurchaseConsideration>[0] = {
      title: item.title,
      notes: item.reason,
      source: item.source,
      source_id: item.key,
    }
    if (item.author) data.author = item.author
    if (item.isbn) data.isbn = item.isbn
    return data
  }

  const addInsightMut = useMutation({
    mutationFn: (item: CollectionInsightItem) =>
      addInsightToPurchaseConsideration(buildInsightData(item)),
    onSuccess: () => {
      toast.success(t('selectorDashboard.addedToSelectionList2'))
      queryClient.invalidateQueries({ queryKey: ['selectors', 'selection-list'] })
    },
    onError: () => toast.error(t('selectorDashboard.failedToAddInsight')),
  })

  const addAllInsightsMut = useMutation({
    mutationFn: async (items: CollectionInsightItem[]) => {
      for (const item of items) {
        await addInsightToPurchaseConsideration(buildInsightData(item))
      }
    },
    onSuccess: () => {
      toast.success(t('selectorDashboard.allItemsAddedToSelection'))
      queryClient.invalidateQueries({ queryKey: ['selectors', 'selection-list'] })
    },
    onError: () => toast.error(t('selectorDashboard.failedToAddSomeItems')),
  })

  const toggleCard = (key: string) => {
    setExpandedCards(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className="space-y-6">
      {/* ─── External search ─────────────────────────────────── */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4">
        <h3 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">Search External Catalogs</h3>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              placeholder={t('selectorDashboard.searchByTitleAuthorOr')}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
          </div>
          <Button onClick={handleSearch} isLoading={isSearching} leftIcon={<Search className="w-4 h-4" />}>
            Search
          </Button>
        </div>

        {/* Search results */}
        {searchResults.length > 0 && (
          <div className="mt-4 space-y-2 max-h-80 overflow-y-auto">
            {searchResults.map((r, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-earth-50 dark:bg-earth-700/50 border border-earth-200 dark:border-earth-600">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm text-lsc-dark dark:text-lsc-cream truncate" title={r.title}>{r.title}</p>
                  <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                    {r.author ?? 'Unknown'} {r.isbn ? `· ${r.isbn}` : ''} {r.price != null ? `· ${formatCurrency(r.price)}` : ''}
                  </p>
                  <span className="text-xs text-lsc-dark/40 dark:text-lsc-cream/60">{r.source}</span>
                </div>
                <Button
                  size="sm"
                  onClick={() => addSearchResultMut.mutate(r)}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ─── Intelligence cards ──────────────────────────────── */}
      {!report ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-lsc-orange" /></div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Collection Intelligence</h3>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => queryClient.invalidateQueries({ queryKey: ['selectors', 'intelligence'] })}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Refresh
            </Button>
          </div>

          {(Object.entries(report) as [string, CollectionInsightItem[]][]).map(([key, items]) => {
            if (!Array.isArray(items) || items.length === 0) return null
            const expanded = expandedCards.has(key)
            return (
              <div key={key} className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 overflow-hidden">
                <button
                  onClick={() => toggleCard(key)}
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-earth-50 dark:hover:bg-earth-700/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {expanded ? <ChevronDown className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" /> : <ChevronRight className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50" />}
                    <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{INSIGHT_LABELS[key] ?? key}</span>
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-lsc-orange/10 text-lsc-orange">
                      {items.length}
                    </span>
                  </div>
                  {expanded && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={e => { e.stopPropagation(); addAllInsightsMut.mutate(items) }}
                      isLoading={addAllInsightsMut.isPending}
                    >
                      Add All
                    </Button>
                  )}
                </button>
                {expanded && (
                  <div className="border-t border-earth-200 dark:border-earth-700 divide-y divide-earth-100 dark:divide-earth-700/50">
                    {items.map((item, i) => (
                      <div key={i} className="flex items-center justify-between px-4 py-2.5 hover:bg-earth-50 dark:hover:bg-earth-700/20">
                        <div className="min-w-0 flex-1 mr-3">
                          <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate" title={item.title}>{item.title}</p>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 truncate" title={`${item.author ?? ''} — ${item.reason}`}>{item.author ?? ''} — {item.reason}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => addInsightMut.mutate(item)}
                          leftIcon={<Plus className="w-3.5 h-3.5" />}
                        >
                          Add
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════
//  SELECTION LIST PANEL
// ═══════════════════════════════════════════════════════════════════
function SelectionListPanel() {
  const { t } = useTranslation();
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [priorityFilter, setPriorityFilter] = useState<string>('')
  const [showConvertModal, setShowConvertModal] = useState(false)
  const [convertVendor, setConvertVendor] = useState<number | null>(null)
  const [convertFund, setConvertFund] = useState<number | null>(null)
  const [removeTarget, setRemoveTarget] = useState<SelectionListItem | null>(null)

  const { data: selData, isLoading } = useQuery({
    queryKey: ['selectors', 'selection-list', priorityFilter],
    queryFn: () => getSelectionList(priorityFilter ? { priority: priorityFilter, per_page: 200 } : { per_page: 200 }),
  })

  const { data: vendorsData } = useQuery({
    queryKey: ['selectors', 'vendors'],
    queryFn: () => getVendors({ status: 'active' }),
    enabled: showConvertModal,
  })

  const { data: fundsData } = useQuery({
    queryKey: ['selectors', 'funds'],
    queryFn: () => getFunds({ status: 'active' }),
    enabled: showConvertModal,
  })

  // Price lookups for items with ISBNs
  const itemsWithIsbn = useMemo(
    () => (selData?.items ?? []).filter(i => i.isbn && !i.price),
    [selData]
  )
  const isbnList = useMemo(() => itemsWithIsbn.map(i => i.isbn!), [itemsWithIsbn])

  const { data: priceLookups } = useQuery({
    queryKey: ['selectors', 'price-lookups', isbnList],
    queryFn: async () => {
      const results: Record<string, number | null> = {}
      await Promise.all(
        isbnList.map(async isbn => {
          try {
            const resp = await lookupISBN(isbn)
            results[isbn] = resp.result?.estimated_price ?? null
          } catch { /* skip */ }
        })
      )
      return results
    },
    enabled: isbnList.length > 0,
    staleTime: 5 * 60 * 1000,
  })

  const removeMut = useMutation({
    mutationFn: (id: number) => removeFromSelectionList(id),
    onSuccess: () => {
      toast.success(t('toast.selectionList.itemRemoved'))
      setRemoveTarget(null)
      setSelected(prev => { const next = new Set(prev); next.delete(removeMut.variables!); return next })
      queryClient.invalidateQueries({ queryKey: ['selectors'] })
    },
    onError: () => toast.error(t('toast.shelf.failedToRemove')),
  })

  const convertMut = useMutation({
    mutationFn: () =>
      convertSelectionToPO({
        item_ids: Array.from(selected),
        vendor_id: convertVendor!,
        fund_id: convertFund!,
      }),
    onSuccess: data => {
      toast.success(t('toast.selectorDashboard.purchaseOrderCreatedPoPurchaseorderid', { purchaseorderid: data.purchase_order_id }))
      setShowConvertModal(false)
      setSelected(new Set())
      setConvertVendor(null)
      setConvertFund(null)
      queryClient.invalidateQueries({ queryKey: ['selectors'] })
    },
    onError: () => toast.error(t('selectorDashboard.failedToConvertToPo')),
  })

  const items = selData?.items ?? []
  const allSelected = items.length > 0 && selected.size === items.length

  const toggleAll = () => {
    if (allSelected) setSelected(new Set())
    else setSelected(new Set(items.map(i => i.id)))
  }

  const toggleOne = (id: number) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const getPrice = (item: SelectionListItem): number | null => {
    if (item.price != null) return item.price
    if (item.isbn && priceLookups?.[item.isbn] != null) return priceLookups[item.isbn] ?? null
    return null
  }

  const selectedItems = items.filter(i => selected.has(i.id))
  const runningTotal = selectedItems.reduce((sum, i) => sum + (getPrice(i) ?? 0), 0)

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-lsc-orange" /></div>
  }

  return (
    <div className="space-y-4">
      {/* ─── Toolbar ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <select
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-1.5 text-sm text-lsc-dark dark:text-lsc-cream"
          >
            <option value="">All priorities</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
            <option value="low">Low</option>
          </select>
        </div>

        {selected.size > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {selected.size} selected
            </span>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setShowConvertModal(true)}
              leftIcon={<ShoppingCart className="w-3.5 h-3.5" />}
            >
              Convert to PO
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                if (selected.size === 1) {
                  const item = items.find(i => i.id === Array.from(selected)[0])
                  if (item) setRemoveTarget(item)
                }
              }}
              disabled={selected.size !== 1}
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            >
              Remove
            </Button>
          </div>
        )}
      </div>

      {/* ─── Table ───────────────────────────────────────────── */}
      {items.length === 0 ? (
        <div className="text-center py-12 text-lsc-dark/50 dark:text-lsc-cream/50">
          <ListChecks className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">{t('selectorDashboard.selectionListIsEmpty')}</p>
          <p className="text-sm mt-1">{t('selectorDashboard.addItemsFromPatronRequests')}</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-earth-200 dark:border-earth-700 bg-earth-50 dark:bg-earth-900/50">
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="rounded border-earth-300 dark:border-earth-600 text-lsc-orange focus:ring-lsc-orange"
                  />
                </th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Title</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Author</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">ISBN</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Source</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Priority</th>
                <th className="text-right px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Price</th>
                <th className="text-left px-4 py-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Added</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => {
                const price = getPrice(item)
                return (
                  <tr
                    key={item.id}
                    className={`border-b border-earth-100 dark:border-earth-700/50 transition-colors ${
                      selected.has(item.id) ? 'bg-lsc-orange/5 dark:bg-lsc-orange/10' : 'hover:bg-earth-50 dark:hover:bg-earth-700/30'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.has(item.id)}
                        onChange={() => toggleOne(item.id)}
                        className="rounded border-earth-300 dark:border-earth-600 text-lsc-orange focus:ring-lsc-orange"
                      />
                    </td>
                    <td className="px-4 py-3 font-medium text-lsc-dark dark:text-lsc-cream">{item.title}</td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70">{item.author ?? '—'}</td>
                    <td className="px-4 py-3 text-lsc-dark/70 dark:text-lsc-cream/70 font-mono text-xs">{item.isbn ?? '—'}</td>
                    <td className="px-4 py-3 text-lsc-dark/60 dark:text-lsc-cream/60 text-xs">{item.source ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        item.priority === 'high' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                          : item.priority === 'low' ? 'bg-earth-200 dark:bg-earth-600 text-earth-600 dark:text-earth-300'
                          : 'bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light'
                      }`}>
                        {item.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-lsc-dark dark:text-lsc-cream">
                      {price != null ? formatCurrency(price) : (
                        <span className="text-lsc-dark/30 dark:text-lsc-cream/60">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-lsc-dark/60 dark:text-lsc-cream/60">{formatDate(item.requested_at)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ─── Running total sticky bar ────────────────────────── */}
      {selected.size > 0 && (
        <div className="sticky bottom-4 bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 px-4 py-3 flex items-center justify-between shadow-lg">
          <span className="text-sm text-lsc-dark dark:text-lsc-cream">
            <strong>{selected.size}</strong> items selected
          </span>
          <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
            Est. total: <strong className="text-lsc-orange">{formatCurrency(runningTotal)}</strong>
          </span>
        </div>
      )}

      {/* ─── Convert to PO modal ─────────────────────────────── */}
      <Modal
        isOpen={showConvertModal}
        onClose={() => setShowConvertModal(false)}
        title={t('selectorDashboard.convertToPurchaseOrder')}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowConvertModal(false)}>Cancel</Button>
            <Button
              onClick={() => convertMut.mutate()}
              isLoading={convertMut.isPending}
              disabled={!convertVendor || !convertFund}
            >
              Create Purchase Order
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Creating a PO for {selected.size} item{selected.size > 1 ? 's' : ''} ({formatCurrency(runningTotal)} estimated)
          </p>
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Vendor</label>
            <select
              value={convertVendor ?? ''}
              onChange={e => setConvertVendor(Number(e.target.value) || null)}
              className="w-full rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream"
            >
              <option value="">Select vendor...</option>
              {(vendorsData?.items ?? []).map(v => (
                <option key={v.id} value={v.id}>{v.name} ({v.code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">Fund</label>
            <select
              value={convertFund ?? ''}
              onChange={e => setConvertFund(Number(e.target.value) || null)}
              className="w-full rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream"
            >
              <option value="">Select fund...</option>
              {(fundsData?.items ?? []).map(f => (
                <option key={f.id} value={f.id}>{f.name} ({f.code}) — {formatCurrency(f.available_amount)} avail</option>
              ))}
            </select>
          </div>
        </div>
      </Modal>

      {/* ─── Remove confirm ──────────────────────────────────── */}
      <ConfirmDialog
        isOpen={!!removeTarget}
        title="Remove Item"
        message={`Remove "${removeTarget?.title}" from selection list?`}
        confirmText="Yes, remove"
        confirmVariant="danger"
        onConfirm={() => { if (removeTarget) removeMut.mutate(removeTarget.id) }}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════
//  ORDERS PANEL
// ═══════════════════════════════════════════════════════════════════
function OrdersPanel() {
  const { t } = useTranslation();
  const queryClient = useQueryClient()
  const [showCompleted, setShowCompleted] = useState(false)
  const [emailTarget, setEmailTarget] = useState<PurchaseOrderResponse | null>(null)

  const { data: posData, isLoading } = useQuery({
    queryKey: ['selectors', 'orders'],
    queryFn: () => getPOs(),
  })

  const emailMut = useMutation({
    mutationFn: (poId: number) => emailPurchaseOrderToVendor(poId),
    onSuccess: () => {
      toast.success(t('selectorDashboard.poEmailedToVendor'))
      setEmailTarget(null)
      queryClient.invalidateQueries({ queryKey: ['selectors', 'orders'] })
    },
    onError: () => toast.error(t('selectorDashboard.failedToEmailVendor')),
  })

  const submitForApprovalMut = useMutation({
    mutationFn: (poId: number) => submitPOForApproval(poId),
    onSuccess: () => {
      toast.success(t('toast.selectorDashboard.submittedForApproval'))
      queryClient.invalidateQueries({ queryKey: ['selectors', 'orders'] })
    },
    onError: () => toast.error(t('toast.selectorDashboard.failedToSubmit')),
  })

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-lsc-orange" /></div>
  }

  const allOrders = posData?.items ?? []
  const activeStatuses = ['draft', 'pending_approval', 'approved', 'submitted', 'partially_received']
  const statusGroups: { label: string; statuses: string[] }[] = [
    { label: 'Drafts', statuses: ['draft'] },
    { label: 'Pending Approval', statuses: ['pending_approval'] },
    { label: 'Approved', statuses: ['approved'] },
    { label: 'Submitted / In Transit', statuses: ['submitted', 'partially_received'] },
  ]

  if (showCompleted) {
    statusGroups.push({ label: 'Completed', statuses: ['received', 'cancelled'] })
  }

  const filteredOrders = showCompleted ? allOrders : allOrders.filter(o => activeStatuses.includes(o.status))

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          onClick={() => setShowCompleted(prev => !prev)}
          className="flex items-center gap-1.5 text-sm text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
        >
          {showCompleted ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          {showCompleted ? 'Hide completed' : 'Show completed'}
        </button>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="text-center py-12 text-lsc-dark/50 dark:text-lsc-cream/50">
          <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No purchase orders</p>
          <p className="text-sm mt-1">{t('selectorDashboard.convertSelectionListItemsTo')}</p>
        </div>
      ) : (
        statusGroups.map(group => {
          const groupOrders = allOrders.filter(o => group.statuses.includes(o.status))
          if (groupOrders.length === 0) return null
          return (
            <div key={group.label}>
              <h3 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{group.label}</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {groupOrders.map(po => (
                  <div
                    key={po.id}
                    className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream">{po.po_number}</p>
                        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">{po.vendor_name ?? 'No vendor'}</p>
                      </div>
                      <StatusBadge status={po.status} size="sm" />
                    </div>
                    <div className="flex items-center justify-between text-sm mb-3">
                      <span className="text-lsc-dark/60 dark:text-lsc-cream/60">{po.total_items} items</span>
                      <span className="font-medium text-lsc-dark dark:text-lsc-cream">{formatCurrency(po.total_amount)}</span>
                    </div>
                    <div className="flex gap-2">
                      {po.status === 'draft' && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => submitForApprovalMut.mutate(po.id)}
                          isLoading={submitForApprovalMut.isPending && submitForApprovalMut.variables === po.id}
                          leftIcon={<FileText className="w-3.5 h-3.5" />}
                          fullWidth
                        >
                          Submit for Approval
                        </Button>
                      )}
                      {po.status === 'approved' && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => setEmailTarget(po)}
                          leftIcon={<Mail className="w-3.5 h-3.5" />}
                          fullWidth
                        >
                          Send to Vendor
                        </Button>
                      )}
                      {po.status === 'submitted' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Package className="w-3.5 h-3.5" />}
                          fullWidth
                          disabled
                        >
                          Receive (use Acquisitions page)
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })
      )}

      {/* ─── Email vendor confirm ────────────────────────────── */}
      <ConfirmDialog
        isOpen={!!emailTarget}
        title="Send to Vendor"
        message={`Email PO ${emailTarget?.po_number ?? ''} to ${emailTarget?.vendor_name ?? 'vendor'}?`}
        confirmText="Yes, send"
        confirmVariant="primary"
        onConfirm={() => { if (emailTarget) emailMut.mutate(emailTarget.id) }}
        onCancel={() => setEmailTarget(null)}
        loading={emailMut.isPending}
      />
    </div>
  )
}
