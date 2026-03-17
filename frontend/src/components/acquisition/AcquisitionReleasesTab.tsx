import { useState, useEffect, useCallback, useMemo } from "react"
import { API_BASE } from '@/api/types';
import {
  Calendar,
  TrendingUp,
  RefreshCw,
  ShoppingCart,
  BookOpen,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  X,
  ExternalLink,
  Star,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

const RELEASES_API = `${API_BASE}/releases`

interface ReleaseBook {
  id: string
  title: string
  subtitle?: string
  author_id: string
  author_name?: string
  release_date: string | null
  is_date_exact: boolean
  isbn_13: string | null
  isbn_10?: string | null
  age_rating: string
  cover_url: string | null
  description?: string | null
  publisher?: string | null
  page_count?: number | null
  list_price: number | null
  status: string
  raw_categories?: string[]
}

interface LibrarianRelease {
  book: ReleaseBook
  author_name: string
  library_status: string
  demand_score: number
  catalog_item_id: number | null
}

interface LibrarianReleasesResponse {
  items: LibrarianRelease[]
  total: number
  page: number
  per_page: number
}

interface Props {
  token: string
  vendors: { id: number; name: string }[]
  funds: { id: number; name: string; available_amount: number }[]
  onCreatePO: (selectedIds: string[], vendorId: number, fundId: number) => Promise<void>
  onSwitchToOrders: () => void
  formatMoney: (n: number) => string
}

type SortField = "release_date" | "demand" | "title" | "price"
type SortDir = "asc" | "desc"
type DateRange = "all" | "this_week" | "this_month" | "next_3_months" | "past"

const formatDate = (d: string | null, isExact: boolean) => {
  if (!d) return "TBA"
  const date = new Date(d)
  if (!isExact) return date.getFullYear().toString()
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

const getStatusBadge = (status: string) => {
  const styles: Record<string, string> = {
    new: "bg-earth-100 text-brand-accent dark:bg-earth-800/30 dark:text-brand-accent-light",
    owned: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    on_order: "bg-brand-cream text-brand-accent dark:bg-brand-dark/30 dark:text-brand-accent-light",
  }
  return styles[status] || "bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200"
}

const daysUntil = (dateStr: string | null): number | null => {
  if (!dateStr) return null
  const diff = new Date(dateStr).getTime() - new Date().getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export default function AcquisitionReleasesTab({ token, vendors, funds, onCreatePO, onSwitchToOrders, formatMoney }: Props) {
  const { t } = useTranslation()
  const [releases, setReleases] = useState<LibrarianRelease[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const perPage = 25
  const [isLoading, setIsLoading] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [selectedReleases, setSelectedReleases] = useState<string[]>([])
  const [detailRelease, setDetailRelease] = useState<LibrarianRelease | null>(null)

  // Filters
  const [libraryStatusFilter, setLibraryStatusFilter] = useState("")
  const [ageFilter, setAgeFilter] = useState("")
  const [dateRange, setDateRange] = useState<DateRange>("all")
  const [sortField, setSortField] = useState<SortField>("release_date")
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  // PO modal
  const [showPOModal, setShowPOModal] = useState(false)
  const [poVendorId, setPOVendorId] = useState(0)
  const [poFundId, setPOFundId] = useState(0)

  const loadReleases = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (libraryStatusFilter) params.set("library_status", libraryStatusFilter)
      if (ageFilter) params.set("age_rating", ageFilter)
      params.set("page", page.toString())
      params.set("per_page", perPage.toString())
      const res = await fetch(`${RELEASES_API}/librarian/releases?${params}`, {
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error("Failed to load releases")
      const data: LibrarianReleasesResponse = await res.json()
      setReleases(data.items)
      setTotal(data.total)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load releases")
    } finally {
      setIsLoading(false)
    }
  }, [token, libraryStatusFilter, ageFilter, page, perPage])

  useEffect(() => {
    loadReleases()
  }, [loadReleases])

  // Reset page when filters change
  useEffect(() => {
    setPage(1)
  }, [libraryStatusFilter, ageFilter])

  // Client-side date range filtering and sorting
  const filteredAndSorted = useMemo(() => {
    let items = [...releases]

    // Date range filter (client-side since API doesn't support it directly)
    if (dateRange !== "all") {
      const now = new Date()
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      items = items.filter((r) => {
        if (!r.book.release_date) return dateRange === "all"
        const rd = new Date(r.book.release_date)
        switch (dateRange) {
          case "this_week": {
            const weekEnd = new Date(today)
            weekEnd.setDate(weekEnd.getDate() + 7)
            return rd >= today && rd <= weekEnd
          }
          case "this_month": {
            const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59)
            return rd >= today && rd <= monthEnd
          }
          case "next_3_months": {
            const qEnd = new Date(today)
            qEnd.setDate(qEnd.getDate() + 90)
            return rd >= today && rd <= qEnd
          }
          case "past":
            return rd < today
          default:
            return true
        }
      })
    }

    // Sort
    items.sort((a, b) => {
      let cmp = 0
      switch (sortField) {
        case "release_date": {
          const da = a.book.release_date ? new Date(a.book.release_date).getTime() : Infinity
          const db = b.book.release_date ? new Date(b.book.release_date).getTime() : Infinity
          cmp = da - db
          break
        }
        case "demand":
          cmp = a.demand_score - b.demand_score
          break
        case "title":
          cmp = a.book.title.localeCompare(b.book.title)
          break
        case "price": {
          const pa = a.book.list_price ?? 0
          const pb = b.book.list_price ?? 0
          cmp = pa - pb
          break
        }
      }
      return sortDir === "desc" ? -cmp : cmp
    })

    return items
  }, [releases, dateRange, sortField, sortDir])

  // Summary stats (computed from full page of data)
  const stats = useMemo(() => {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const weekEnd = new Date(today)
    weekEnd.setDate(weekEnd.getDate() + 7)
    const monthEnd = new Date(today)
    monthEnd.setDate(monthEnd.getDate() + 30)

    return {
      total: total,
      thisWeek: releases.filter((r) => {
        if (!r.book.release_date) return false
        const rd = new Date(r.book.release_date)
        return rd >= today && rd <= weekEnd
      }).length,
      thisMonth: releases.filter((r) => {
        if (!r.book.release_date) return false
        const rd = new Date(r.book.release_date)
        return rd >= today && rd <= monthEnd
      }).length,
      newOnly: releases.filter((r) => r.library_status === "new").length,
      highDemand: releases.filter((r) => r.demand_score >= 3).length,
    }
  }, [releases, total])

  const handleRefreshAll = async () => {
    setIsRefreshing(true)
    try {
      const res = await fetch(`${RELEASES_API}/librarian/refresh-all`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ force: false }),
      })
      if (!res.ok) throw new Error("Failed to refresh")
      const data = await res.json()
      toast.success(`Refreshed: ${data.books_added ?? 0} added, ${data.books_updated ?? 0} updated`)
      loadReleases()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to refresh")
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleToggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortField(field)
      setSortDir(field === "demand" ? "desc" : "asc")
    }
  }

  const selectableReleases = filteredAndSorted.filter((r) => r.library_status === "new")
  const allSelectableSelected = selectableReleases.length > 0 && selectableReleases.every((r) => selectedReleases.includes(r.book.id))

  const handleSelectAll = () => {
    const pageIds = selectableReleases.map((r) => r.book.id)
    if (allSelectableSelected) {
      setSelectedReleases((prev) => prev.filter((id) => !pageIds.includes(id)))
    } else {
      setSelectedReleases((prev) => [...new Set([...prev, ...pageIds])])
    }
  }

  const handleOpenPOModal = () => {
    if (selectedReleases.length === 0) {
      toast.error("Select releases first")
      return
    }
    if (vendors.length === 0 || funds.length === 0) {
      toast.error(t('components.acquisition.acquisitionReleasesTab.ensureVendorsAndFundsExist'))
      return
    }
    setPOVendorId(vendors[0]?.id || 0)
    setPOFundId(funds[0]?.id || 0)
    setShowPOModal(true)
  }

  const handleConfirmPO = async () => {
    if (poVendorId === 0 || poFundId === 0) {
      toast.error(t('components.acquisition.acquisitionReleasesTab.selectAVendorAndFund'))
      return
    }
    try {
      await onCreatePO(selectedReleases, poVendorId, poFundId)
      setSelectedReleases([])
      setShowPOModal(false)
      onSwitchToOrders()
    } catch {
      // Error handled by parent
    }
  }

  const totalPages = Math.ceil(total / perPage)

  const SortHeader = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <button
      onClick={() => handleToggleSort(field)}
      className="flex items-center gap-1 text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase hover:text-brand-accent"
    >
      {children}
      <ArrowUpDown className={"w-3 h-3 " + (sortField === field ? "text-brand-accent" : "opacity-40")} />
    </button>
  )

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl p-4">
          <div className="flex items-center gap-2 text-sm text-brand-dark/70 dark:text-brand-cream/70">
            <BookOpen aria-hidden="true" className="w-4 h-4" />
            Total Upcoming
          </div>
          <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream mt-1">{stats.total}</p>
        </div>
        <div className="bg-earth-50 dark:bg-earth-800/20 rounded-xl p-4">
          <div className="flex items-center gap-2 text-sm text-brand-accent dark:text-brand-accent-light">
            <Clock aria-hidden="true" className="w-4 h-4" />
            This Week
          </div>
          <p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light mt-1">{stats.thisWeek}</p>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4">
          <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
            <Calendar aria-hidden="true" className="w-4 h-4" />
            This Month
          </div>
          <p className="text-2xl font-bold text-green-700 dark:text-green-300 mt-1">{stats.thisMonth}</p>
        </div>
        <div className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-4">
          <div className="flex items-center gap-2 text-sm text-brand-accent">
            <TrendingUp aria-hidden="true" className="w-4 h-4" />
            High Demand
          </div>
          <p className="text-2xl font-bold text-brand-accent mt-1">{stats.highDemand}</p>
          <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50 mt-0.5">{stats.newOnly} not in library</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={libraryStatusFilter}
          onChange={(e) => setLibraryStatusFilter(e.target.value)}
          aria-label={t('components.acquisition.acquisitionReleasesTab.filterByLibraryStatus')}
          className="px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm"
        >
          <option value="">All Status</option>
          <option value="new">{t('components.acquisition.acquisitionReleasesTab.newNotInLibrary')}</option>
          <option value="owned">Already Owned</option>
          <option value="on_order">On Order</option>
        </select>

        <select
          value={ageFilter}
          onChange={(e) => setAgeFilter(e.target.value)}
          aria-label={t('components.acquisition.acquisitionReleasesTab.filterByAgeRating')}
          className="px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm"
        >
          <option value="">All Ages</option>
          <option value="child">Children</option>
          <option value="teen">Teen</option>
          <option value="adult">Adult</option>
        </select>

        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value as DateRange)}
          aria-label={t('components.acquisition.acquisitionReleasesTab.filterByDateRange')}
          className="px-3 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm"
        >
          <option value="all">All Dates</option>
          <option value="this_week">This Week</option>
          <option value="this_month">This Month</option>
          <option value="next_3_months">Next 3 Months</option>
          <option value="past">Already Released</option>
        </select>

        <div className="flex-1" />

        <button
          onClick={handleRefreshAll}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-3 py-2 bg-brand-cream hover:bg-brand-cream/80 dark:bg-brand-surface dark:hover:bg-brand-surface/90 text-brand-dark dark:text-earth-300 rounded-xl text-sm font-medium"
        >
          <RefreshCw aria-hidden="true" className={"w-4 h-4 " + (isRefreshing ? "motion-safe:animate-spin" : "")} />
          Refresh
        </button>

        {selectedReleases.length > 0 && (
          <button
            onClick={handleOpenPOModal}
            className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium"
          >
            <ShoppingCart aria-hidden="true" className="w-4 h-4" />
            Create PO ({selectedReleases.length})
          </button>
        )}
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <RefreshCw className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="text-center py-12">
          <Calendar aria-hidden="true" className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
          <p className="text-brand-dark/70 dark:text-brand-cream/80 font-medium">{t('components.acquisition.acquisitionReleasesTab.noUpcomingReleasesFound')}</p>
          <p className="text-sm text-brand-dark/50 dark:text-brand-cream/50 mt-1">
            Follow authors in the Release Radar to track their upcoming books, then refresh here.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-brand-border dark:border-earth-700 rounded-xl">
            <table className="w-full">
              <thead className="bg-brand-cream dark:bg-brand-surface/50">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allSelectableSelected}
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded border-brand-border text-brand-accent"
                      aria-label={t('components.acquisition.acquisitionReleasesTab.selectAllNewReleases')}
                      title={t('components.acquisition.acquisitionReleasesTab.selectAllNewReleases2')}
                    />
                  </th>
                  <th className="px-4 py-3 text-left">
                    <SortHeader field="release_date">Release</SortHeader>
                  </th>
                  <th className="px-4 py-3 text-left">
                    <SortHeader field="title">Title / Author</SortHeader>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    ISBN
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Age
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3 text-center">
                    <SortHeader field="demand">Demand</SortHeader>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <SortHeader field="price">Price</SortHeader>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                {filteredAndSorted.map((release) => {
                  const days = daysUntil(release.book.release_date)
                  const isUrgent = days !== null && days >= 0 && days <= 7
                  return (
                    <tr
                      key={release.book.id}
                      className={"hover:bg-brand-cream/50 dark:hover:bg-brand-surface/30 cursor-pointer " + (isUrgent ? "bg-orange-50/50 dark:bg-orange-900/10" : "")}
                      onClick={() => setDetailRelease(release)}
                    >
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedReleases.includes(release.book.id)}
                          onChange={(e) =>
                            setSelectedReleases(
                              e.target.checked
                                ? [...selectedReleases, release.book.id]
                                : selectedReleases.filter((id) => id !== release.book.id)
                            )
                          }
                          disabled={release.library_status !== "new"}
                          className="w-4 h-4 rounded border-brand-border text-brand-accent disabled:opacity-50"
                        />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                          {formatDate(release.book.release_date, release.book.is_date_exact)}
                        </div>
                        {days !== null && days >= 0 && (
                          <div className={"text-xs mt-0.5 " + (isUrgent ? "text-brand-accent font-medium" : "text-brand-dark/50 dark:text-brand-cream/50")}>
                            {days === 0 ? "Today" : days === 1 ? "Tomorrow" : `${days} days`}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {release.book.cover_url ? (
                            <img
                              src={release.book.cover_url}
                              alt=""
                              className="w-8 h-12 object-cover rounded shadow-sm flex-shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-12 bg-brand-cream dark:bg-brand-surface rounded flex items-center justify-center flex-shrink-0">
                              <BookOpen className="w-4 h-4 text-brand-dark/30 dark:text-brand-cream/30" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-brand-dark dark:text-brand-cream truncate max-w-xs">
                              {release.book.title}
                            </p>
                            <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 truncate">
                              {release.author_name}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-brand-dark/60 dark:text-brand-cream/70">
                        {release.book.isbn_13 || "-"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            "px-2 py-0.5 text-xs font-medium rounded capitalize " +
                            (release.book.age_rating === "child"
                              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : release.book.age_rating === "teen"
                                ? "bg-earth-100 text-brand-accent dark:bg-earth-800/30 dark:text-brand-accent-light"
                                : "bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200")
                          }
                        >
                          {release.book.age_rating}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={"px-2 py-0.5 text-xs font-medium rounded " + getStatusBadge(release.library_status)}>
                          {release.library_status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {release.demand_score > 0 ? (
                          <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-accent">
                            <TrendingUp aria-hidden="true" className="w-3 h-3" />
                            {release.demand_score}
                          </span>
                        ) : (
                          <span className="text-brand-dark/40 dark:text-brand-cream/40">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-brand-dark/70 dark:text-brand-cream/80">
                        {release.book.list_price ? formatMoney(release.book.list_price) : "-"}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">
                Showing {(page - 1) * perPage + 1}-{Math.min(page * perPage, total)} of {total} releases
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-xl border border-brand-border dark:border-earth-700 disabled:opacity-30 hover:bg-brand-cream dark:hover:bg-brand-surface"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-medium text-brand-dark dark:text-brand-cream px-2">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="p-2 rounded-xl border border-brand-border dark:border-earth-700 disabled:opacity-30 hover:bg-brand-cream dark:hover:bg-brand-surface"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Release Detail Slide-over */}
      {detailRelease && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Release details">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDetailRelease(null)} />
          <div className="relative w-full max-w-lg bg-brand-white dark:bg-earth-800 shadow-xl overflow-y-auto">
            <div className="sticky top-0 bg-brand-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700 px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream truncate pr-4">
                Release Details
              </h2>
              <button
                onClick={() => setDetailRelease(null)}
                className="p-2 text-brand-dark/70 hover:text-brand-dark dark:text-brand-cream/70 dark:hover:text-brand-cream rounded-xl"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Cover + title */}
              <div className="flex gap-4">
                {detailRelease.book.cover_url ? (
                  <img
                    src={detailRelease.book.cover_url}
                    alt={`Cover of ${detailRelease.book.title}`}
                    className="w-24 h-36 object-cover rounded-lg shadow-md flex-shrink-0"
                  />
                ) : (
                  <div className="w-24 h-36 bg-brand-cream dark:bg-brand-surface rounded-lg flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-8 h-8 text-brand-dark/20 dark:text-brand-cream/20" />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                    {detailRelease.book.title}
                  </h3>
                  {detailRelease.book.subtitle && (
                    <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mt-0.5">
                      {detailRelease.book.subtitle}
                    </p>
                  )}
                  <p className="text-brand-dark/70 dark:text-brand-cream/70 mt-1">{detailRelease.author_name}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <span className={"px-2 py-0.5 text-xs font-medium rounded " + getStatusBadge(detailRelease.library_status)}>
                      {detailRelease.library_status.replace("_", " ")}
                    </span>
                    <span
                      className={
                        "px-2 py-0.5 text-xs font-medium rounded capitalize " +
                        (detailRelease.book.age_rating === "child"
                          ? "bg-green-100 text-green-700"
                          : detailRelease.book.age_rating === "teen"
                            ? "bg-earth-100 text-brand-accent"
                            : "bg-earth-100 text-earth-700 dark:text-earth-200")
                      }
                    >
                      {detailRelease.book.age_rating}
                    </span>
                  </div>
                </div>
              </div>

              {/* Key info grid */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-brand-dark/50 dark:text-brand-cream/50">Release Date</p>
                  <p className="font-medium text-brand-dark dark:text-brand-cream">
                    {formatDate(detailRelease.book.release_date, detailRelease.book.is_date_exact)}
                    {(() => {
                      const d = daysUntil(detailRelease.book.release_date)
                      if (d === null) return null
                      if (d < 0) return <span className="text-xs text-brand-dark/50 dark:text-brand-cream/50 ml-1">(released)</span>
                      if (d === 0) return <span className="text-xs text-brand-accent ml-1">(today)</span>
                      return <span className="text-xs text-brand-dark/50 dark:text-brand-cream/50 ml-1">({d} days)</span>
                    })()}
                  </p>
                </div>
                <div>
                  <p className="text-brand-dark/50 dark:text-brand-cream/50">List Price</p>
                  <p className="font-medium text-brand-dark dark:text-brand-cream">
                    {detailRelease.book.list_price ? formatMoney(detailRelease.book.list_price) : "Not available"}
                  </p>
                </div>
                <div>
                  <p className="text-brand-dark/50 dark:text-brand-cream/50">ISBN-13</p>
                  <p className="font-mono text-brand-dark dark:text-brand-cream">{detailRelease.book.isbn_13 || "-"}</p>
                </div>
                <div>
                  <p className="text-brand-dark/50 dark:text-brand-cream/50">ISBN-10</p>
                  <p className="font-mono text-brand-dark dark:text-brand-cream">{detailRelease.book.isbn_10 || "-"}</p>
                </div>
                {detailRelease.book.publisher && (
                  <div>
                    <p className="text-brand-dark/50 dark:text-brand-cream/50">Publisher</p>
                    <p className="font-medium text-brand-dark dark:text-brand-cream">{detailRelease.book.publisher}</p>
                  </div>
                )}
                {detailRelease.book.page_count && (
                  <div>
                    <p className="text-brand-dark/50 dark:text-brand-cream/50">Pages</p>
                    <p className="font-medium text-brand-dark dark:text-brand-cream">{detailRelease.book.page_count}</p>
                  </div>
                )}
                <div>
                  <p className="text-brand-dark/50 dark:text-brand-cream/50">Patron Demand</p>
                  <p className="font-medium text-brand-accent flex items-center gap-1">
                    {detailRelease.demand_score > 0 ? (
                      <>
                        <Star className="w-4 h-4" />
                        {detailRelease.demand_score} follower{detailRelease.demand_score !== 1 ? "s" : ""} tracking
                      </>
                    ) : (
                      <span className="text-brand-dark/50 dark:text-brand-cream/50">No followers yet</span>
                    )}
                  </p>
                </div>
              </div>

              {/* Description */}
              {detailRelease.book.description && (
                <div>
                  <p className="text-sm font-medium text-brand-dark/50 dark:text-brand-cream/50 mb-2">Description</p>
                  <p className="text-sm text-brand-dark/80 dark:text-brand-cream/80 leading-relaxed">
                    {detailRelease.book.description}
                  </p>
                </div>
              )}

              {/* Categories */}
              {detailRelease.book.raw_categories && detailRelease.book.raw_categories.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-brand-dark/50 dark:text-brand-cream/50 mb-2">Categories</p>
                  <div className="flex flex-wrap gap-2">
                    {detailRelease.book.raw_categories.map((cat, i) => (
                      <span key={i} className="px-2 py-1 text-xs bg-brand-cream dark:bg-brand-surface rounded-lg text-brand-dark/70 dark:text-brand-cream/70">
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="border-t border-brand-border dark:border-earth-700 pt-4 space-y-3">
                {detailRelease.library_status === "new" && (
                  <button
                    onClick={() => {
                      if (!selectedReleases.includes(detailRelease.book.id)) {
                        setSelectedReleases([...selectedReleases, detailRelease.book.id])
                      }
                      setDetailRelease(null)
                      handleOpenPOModal()
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Add to Purchase Order
                  </button>
                )}
                {detailRelease.library_status === "owned" && detailRelease.catalog_item_id && (
                  <a
                    href={`/catalog/${detailRelease.catalog_item_id}`}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream rounded-xl font-medium hover:bg-brand-cream dark:hover:bg-brand-surface"
                  >
                    <ExternalLink className="w-4 h-4" />
                    View in Catalog
                  </a>
                )}
                {detailRelease.library_status === "on_order" && (
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    <AlertCircle className="w-4 h-4" />
                    This title is already on order
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create PO Modal */}
      {showPOModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
            <div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
              <h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">
                Create Purchase Order
              </h2>
              <button
                onClick={() => setShowPOModal(false)}
                className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark rounded-xl"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                Creating PO from {selectedReleases.length} upcoming release{selectedReleases.length !== 1 ? "s" : ""}
              </p>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Vendor *</label>
                <select
                  value={poVendorId}
                  onChange={(e) => setPOVendorId(parseInt(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                >
                  <option value={0}>Select vendor...</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1">Fund *</label>
                <select
                  value={poFundId}
                  onChange={(e) => setPOFundId(parseInt(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                >
                  <option value={0}>Select fund...</option>
                  {funds.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} (Available: {formatMoney(f.available_amount)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-brand-border dark:border-earth-700">
                <button
                  type="button"
                  onClick={() => setShowPOModal(false)}
                  className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-xl font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmPO}
                  disabled={poVendorId === 0 || poFundId === 0}
                  className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Create PO
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}