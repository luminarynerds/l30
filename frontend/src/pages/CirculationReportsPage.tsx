import { useState, useEffect, useCallback } from "react"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import { 
  Loader2, RefreshCw, BookOpen, Clock, AlertTriangle, DollarSign, 
  TrendingUp, Package, BarChart3, Download
} from "lucide-react"
import toast from "react-hot-toast"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface DailyStats {
  date: string
  checkouts_today: number
  returns_today: number
  active_checkouts: number
  overdue_count: number
}

interface HoldStats {
  pending_holds: number
  ready_for_pickup: number
  avg_wait_days: number | null
}

interface FineStats {
  outstanding_total: number
  paid_this_month: number
  waived_this_month: number
  patrons_with_fines: number
}

interface PopularItem {
  catalog_item_id: number
  title: string
  author: string
  checkout_count: number
}

interface OverdueItem {
  checkout_id: number
  patron_name: string
  patron_email: string
  item_title: string
  due_date: string
  days_overdue: number
}

interface TrendDataPoint {
  date: string
  checkouts: number
}

interface InventorySummary {
  total_copies: number
  total_titles: number
  by_condition: Record<string, number>
}

export default function CirculationReportsPage(): React.ReactElement {
  const { token, isLoading: authLoading, isAuthenticated } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  const [dailyStats, setDailyStats] = useState<DailyStats | null>(null)
  const [holdStats, setHoldStats] = useState<HoldStats | null>(null)
  const [fineStats, setFineStats] = useState<FineStats | null>(null)
  const [popularItems, setPopularItems] = useState<PopularItem[]>([])
  const [overdueItems, setOverdueItems] = useState<OverdueItem[]>([])
  const [trendData, setTrendData] = useState<TrendDataPoint[]>([])
  const [inventorySummary, setInventorySummary] = useState<InventorySummary | null>(null)
  const [trendDays, setTrendDays] = useState(30)

  const fetchData = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const fetchJson = async (url: string) => {
        const r = await fetch(url, { headers })
        if (!r.ok) throw new Error(`API error: ${r.status}`)
        return r.json()
      }
      const [daily, holds, fines, popular, overdue, trends, inventory] = await Promise.all([
        fetchJson(`/api/v1/reports/circulation/daily`),
        fetchJson(`/api/v1/reports/circulation/holds`),
        fetchJson(`/api/v1/reports/circulation/fines`),
        fetchJson(`/api/v1/reports/circulation/popular?days=${trendDays}&limit=10`),
        fetchJson(`/api/v1/reports/circulation/overdue?per_page=10`),
        fetchJson(`/api/v1/reports/circulation/trends?days=${trendDays}`),
        fetchJson(`/api/v1/reports/inventory/summary`),
      ])
      setDailyStats(daily)
      setHoldStats(holds)
      setFineStats(fines)
      setPopularItems(popular.items || [])
      setOverdueItems(overdue.items || [])
      setTrendData(trends.data || [])
      setInventorySummary(inventory)
    } catch (err) {
      console.error(err)
      toast.error("Failed to load reports")
    } finally {
      setIsLoading(false)
    }
  }, [token, trendDays])

  useEffect(() => {
    if (isAuthenticated && token) fetchData()
  }, [isAuthenticated, token, fetchData])

  const formatMoney = (amount: number) => `$${amount.toFixed(2)}`
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString()

  const exportToCSV = (data: unknown[], filename: string) => {
    if (data.length === 0) return
    const headers = Object.keys(data[0] as object).join(",")
    const rows = data.map(row => Object.values(row as object).join(",")).join("\n")
    const csv = `${headers}\n${rows}`
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
  }

  if (authLoading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!isAuthenticated) return <></>

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="reports" />
        <main className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Circulation Reports
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-dark/70">
                Analytics and statistics for library operations
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select aria-label="Select time range"
                value={trendDays}
                onChange={(e) => setTrendDays(Number(e.target.value))}
                className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              >
                <option value={7}>Last 7 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
              </select>
              <button
                onClick={fetchData}
                className="flex items-center gap-2 px-4 py-2 text-lsc-orange hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-2xl transition-colors"
              >
                <RefreshCw aria-hidden="true" className="w-4 h-4" />
                Refresh
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-2xl flex items-center justify-center">
                  <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Today's Checkouts</p>
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {dailyStats?.checkouts_today || 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-dark/30 rounded-2xl flex items-center justify-center">
                  <AlertTriangle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Overdue Items</p>
                  <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange">
                    {dailyStats?.overdue_count || 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-lsc-cream dark:bg-earth-800/30 rounded-2xl flex items-center justify-center">
                  <Clock aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Ready for Pickup</p>
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {holdStats?.ready_for_pickup || 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-2xl flex items-center justify-center">
                  <DollarSign aria-hidden="true" className="w-5 h-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Outstanding Fines</p>
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                    {formatMoney(fineStats?.outstanding_total || 0)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Secondary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Active Checkouts</p>
              <p className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                {dailyStats?.active_checkouts || 0}
              </p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Pending Holds</p>
              <p className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                {holdStats?.pending_holds || 0}
              </p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Fines Collected (Month)</p>
              <p className="text-xl font-semibold text-lsc-orange dark:text-lsc-orange">
                {formatMoney(fineStats?.paid_this_month || 0)}
              </p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Returns Today</p>
              <p className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                {dailyStats?.returns_today || 0}
              </p>
            </div>
          </div>

          {/* Trends Chart */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                <TrendingUp aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                Checkout Trends
              </h2>
            </div>
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0EDE8" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(v) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    stroke="#8B7B6A"
                    fontSize={12}
                  />
                  <YAxis stroke="#8B7B6A" fontSize={12} />
                  <Tooltip 
                    labelFormatter={(v) => formatDate(v as string)}
                    contentStyle={{ backgroundColor: "#FFFFFF", border: "1px solid #F0EDE8", borderRadius: "8px" }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="checkouts" 
                    stroke="#4A6B5D" 
                    strokeWidth={2}
                    dot={{ fill: "#4A6B5D", strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-lsc-dark/70">
                No trend data available
              </div>
            )}
          </div>

          {/* Two Column Layout */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Popular Items */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-lsc-orange" />
                  Most Popular Items
                </h2>
                <button
                  onClick={() => exportToCSV(popularItems, "popular-items.csv")}
                  className="text-sm text-lsc-dark/70 hover:text-lsc-orange flex items-center gap-1"
                >
                  <Download aria-hidden="true" className="w-4 h-4" />
                  Export
                </button>
              </div>
              {popularItems.length > 0 ? (
                <div className="space-y-3">
                  {popularItems.slice(0, 5).map((item, idx) => (
                    <div key={item.catalog_item_id} className="flex items-center gap-3">
                      <span className="w-6 h-6 bg-lsc-cream dark:bg-earth-800/30 rounded-full flex items-center justify-center text-xs font-medium text-lsc-orange dark:text-lsc-dark/50">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{item.title}</p>
                        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 truncate">{item.author}</p>
                      </div>
                      <span className="text-sm font-medium text-lsc-orange dark:text-lsc-orange">
                        {item.checkout_count} checkouts
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-lsc-dark/70 text-center py-8">No checkout data available</p>
              )}
            </div>

            {/* Overdue Items */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                  <AlertTriangle aria-hidden="true" className="w-5 h-5 text-red-500" />
                  Overdue Items
                </h2>
                <button
                  onClick={() => exportToCSV(overdueItems, "overdue-items.csv")}
                  className="text-sm text-lsc-dark/70 hover:text-lsc-orange flex items-center gap-1"
                >
                  <Download aria-hidden="true" className="w-4 h-4" />
                  Export
                </button>
              </div>
              {overdueItems.length > 0 ? (
                <div className="space-y-3">
                  {overdueItems.slice(0, 5).map((item) => (
                    <div key={item.checkout_id} className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{item.item_title}</p>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">{item.patron_name}</p>
                      </div>
                      <span className="text-sm font-medium text-red-600 dark:text-red-400 whitespace-nowrap">
                        {item.days_overdue} days late
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-lsc-orange text-center py-8 flex items-center justify-center gap-2">
                  <span className="text-2xl">🎉</span>
                  No overdue items!
                </p>
              )}
            </div>
          </div>

          {/* Inventory Summary */}
          {inventorySummary && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2 mb-4">
                <Package aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                Inventory Summary
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Total Titles</p>
                  <p className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                    {inventorySummary.total_titles.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Total Copies</p>
                  <p className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                    {inventorySummary.total_copies.toLocaleString()}
                  </p>
                </div>
                {Object.entries(inventorySummary.by_condition).map(([condition, count]) => (
                  <div key={condition}>
                    <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 capitalize">{condition}</p>
                    <p className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">{count}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fine Statistics */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6">
            <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2 mb-4">
              <DollarSign aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
              Fine Collection Summary
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Outstanding</p>
                <p className="text-xl font-semibold text-red-600 dark:text-red-400">
                  {formatMoney(fineStats?.outstanding_total || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Collected This Month</p>
                <p className="text-xl font-semibold text-lsc-orange dark:text-lsc-orange">
                  {formatMoney(fineStats?.paid_this_month || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Waived This Month</p>
                <p className="text-xl font-semibold text-lsc-dark/70 dark:text-lsc-dark/70">
                  {formatMoney(fineStats?.waived_this_month || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-dark/70">Patrons with Fines</p>
                <p className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
                  {fineStats?.patrons_with_fines || 0}
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
