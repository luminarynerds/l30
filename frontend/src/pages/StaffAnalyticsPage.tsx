import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  Loader2,
  RefreshCw,
  BarChart3,
  TrendingUp,
  DollarSign,
  Users,
  BookOpen,
  Calendar,
  Download,
  Filter,
  ChevronDown,
  ChevronUp,
  PieChart,
  Activity,
  Clock,
  AlertTriangle,
  CheckCircle,
  CreditCard,
  Banknote,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Share2,
} from "lucide-react"
import toast from "react-hot-toast"
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts"
import {
  AccessibleChartWrapper,
  formatCurrency as formatCurrencyAccessible,
  formatPercent,
  formatDateValue,
} from "../components/charts/AccessibleChartWrapper"
import {
  getAnalyticsCirculationTrends,
  getAnalyticsPopularItems,
  getAnalyticsFinesSummary,
  getAnalyticsPatronStats,
  getAnalyticsCollectionUsage,
  getAnalyticsFineAging,
  getAnalyticsPaymentMethods,
  getAnalyticsWaivedFines,
  type CirculationTrendData,
  type PopularItemData,
  type FinesSummaryData,
  type PatronStatsData,
  type CollectionUsageData,
  type FineAgingData,
  type PaymentMethodData,
  type WaivedFineData,
} from "../services/analytics-api"

type AnalyticsTab = "circulation" | "popular" | "fines" | "patrons" | "collection"

const CHART_COLORS = [
  "#E07A3A", // lsc-orange
  "#6A4C3B", // lsc-brown
  "#2C2520", // lsc-dark
  "#86C5C1", // teal
  "#F4A261", // sandy
  "#E76F51", // coral
  "#2A9D8F", // dark teal
  "#264653", // dark blue
]

interface DateRange {
  startDate: string
  endDate: string
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount)
}

function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-US").format(num)
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })
}

function formatShortDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "2-digit",
  })
}

function ChangeIndicator({ value, inverse = false }: { value: number; inverse?: boolean }) {
  const isPositive = inverse ? value < 0 : value > 0
  const isNegative = inverse ? value > 0 : value < 0

  if (value === 0) {
    return (
      <span className="flex items-center text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
        <Minus className="w-4 h-4 mr-1" aria-hidden="true" />
        No change
      </span>
    )
  }

  return (
    <span
      className={`flex items-center text-sm ${
        isPositive
          ? "text-green-600 dark:text-green-400"
          : isNegative
          ? "text-red-600 dark:text-red-400"
          : "text-lsc-dark/60 dark:text-lsc-cream/60"
      }`}
    >
      {isPositive ? (
        <ArrowUpRight className="w-4 h-4 mr-1" aria-hidden="true" />
      ) : (
        <ArrowDownRight className="w-4 h-4 mr-1" aria-hidden="true" />
      )}
      {Math.abs(value).toFixed(1)}%
    </span>
  )
}

// ============== Tab Components ==============

function CirculationTab({
  token,
  dateRange,
}: {
  token: string
  dateRange: DateRange
}) {
  const [data, setData] = useState<CirculationTrendData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true)
      try {
        const result = await getAnalyticsCirculationTrends(token, dateRange.startDate, dateRange.endDate)
        setData(result)
      } catch (error) {
        toast.error("Failed to load circulation data")
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [token, dateRange])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="text-center py-12 text-lsc-dark/60 dark:text-lsc-cream/60">
        No circulation data available
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Checkouts</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                {formatNumber(data.totalCheckouts)}
              </p>
            </div>
          </div>
          <ChangeIndicator value={data.checkoutChange} />
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Returns</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                {formatNumber(data.totalReturns)}
              </p>
            </div>
          </div>
          <ChangeIndicator value={data.returnChange} />
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Daily Average</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                {formatNumber(Math.round(data.dailyAverage))}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Overdue Items</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {formatNumber(data.overdueCount)}
              </p>
            </div>
          </div>
          <ChangeIndicator value={data.overdueChange} inverse />
        </div>
      </div>

      {/* Trend Chart */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
        <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
          Circulation Trends
        </h3>
        <AccessibleChartWrapper
          title="Circulation Trends"
          description="Daily checkouts and returns over the selected period"
          data={data.trends}
          columns={[
            { key: "date", label: "Date", format: formatDateValue },
            { key: "checkouts", label: "Checkouts" },
            { key: "returns", label: "Returns" },
          ]}
          summary={`Circulation trends showing ${data.trends.length} days. Total checkouts: ${formatNumber(data.totalCheckouts)}. Total returns: ${formatNumber(data.totalReturns)}.`}
          emptyMessage="No circulation trend data available"
        >
          <ResponsiveContainer width="100%" height={350}>
            <AreaChart data={data.trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="date"
                tickFormatter={formatDate}
                stroke="#6b7280"
                fontSize={12}
              />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip
                labelFormatter={(value) => formatShortDate(value as string)}
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
              />
              <Legend />
              <Area
                type="monotone"
                dataKey="checkouts"
                name="Checkouts"
                stroke={CHART_COLORS[0]}
                fill={CHART_COLORS[0]}
                fillOpacity={0.3}
              />
              <Area
                type="monotone"
                dataKey="returns"
                name="Returns"
                stroke={CHART_COLORS[1]}
                fill={CHART_COLORS[1]}
                fillOpacity={0.3}
              />
            </AreaChart>
          </ResponsiveContainer>
        </AccessibleChartWrapper>
      </div>

      {/* Day of Week Analysis */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
        <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
          Activity by Day of Week
        </h3>
        <AccessibleChartWrapper
          title="Activity by Day of Week"
          description="Average checkouts and returns grouped by day of week"
          data={data.byDayOfWeek}
          columns={[
            { key: "day", label: "Day" },
            { key: "checkouts", label: "Checkouts" },
            { key: "returns", label: "Returns" },
          ]}
          emptyMessage="No day of week data available"
        >
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.byDayOfWeek}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="day" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
              />
              <Legend />
              <Bar dataKey="checkouts" name="Checkouts" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
              <Bar dataKey="returns" name="Returns" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </AccessibleChartWrapper>
      </div>
    </div>
  )
}

function PopularItemsTab({
  token,
  dateRange,
}: {
  token: string
  dateRange: DateRange
}) {
  const [data, setData] = useState<PopularItemData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [viewMode, setViewMode] = useState<"checkouts" | "holds">("checkouts")

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true)
      try {
        const result = await getAnalyticsPopularItems(token, dateRange.startDate, dateRange.endDate)
        setData(result)
      } catch (error) {
        toast.error("Failed to load popular items data")
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [token, dateRange])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="text-center py-12 text-lsc-dark/60 dark:text-lsc-cream/60">
        No popular items data available
      </div>
    )
  }

  const currentItems = viewMode === "checkouts" ? data.topCheckouts : data.topHolds

  return (
    <div className="space-y-6">
      {/* View Toggle */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setViewMode("checkouts")}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            viewMode === "checkouts"
              ? "bg-lsc-orange text-white"
              : "bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/20"
          }`}
        >
          Most Checked Out
        </button>
        <button
          onClick={() => setViewMode("holds")}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            viewMode === "holds"
              ? "bg-lsc-orange text-white"
              : "bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/20"
          }`}
        >
          Most Requested (Holds)
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Top Items List */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            Top 10 {viewMode === "checkouts" ? "Checkouts" : "Holds"}
          </h3>
          <div className="space-y-3">
            {currentItems.slice(0, 10).map((item, idx) => (
              <div key={item.itemId} className="flex items-center gap-3">
                <span className="w-7 h-7 bg-lsc-cream dark:bg-earth-700 rounded-full flex items-center justify-center text-sm font-semibold text-lsc-orange">
                  {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">
                    {item.title}
                  </p>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 truncate">
                    {item.author}
                  </p>
                </div>
                <span className="text-sm font-semibold text-lsc-orange">
                  {formatNumber(item.count)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <PieChart className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            By Category
          </h3>
          <AccessibleChartWrapper
            title="Items by Category"
            description="Distribution of popular items across categories"
            data={data.byCategory}
            columns={[
              { key: "category", label: "Category" },
              { key: "count", label: "Count" },
            ]}
            emptyMessage="No category data available"
          >
            <ResponsiveContainer width="100%" height={280}>
              <RechartsPieChart>
                <Pie
                  data={data.byCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  dataKey="count"
                  nameKey="category"
                  label={(entry) => entry.category}
                >
                  {data.byCategory.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                  }}
                />
                <Legend />
              </RechartsPieChart>
            </ResponsiveContainer>
          </AccessibleChartWrapper>
        </div>
      </div>

      {/* Trending Items */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
        <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
          Trending (Biggest Growth)
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.trending.slice(0, 6).map((item) => (
            <div
              key={item.itemId}
              className="p-4 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-xl"
            >
              <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate mb-1">
                {item.title}
              </p>
              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 truncate mb-2">
                {item.author}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {formatNumber(item.count)} checkouts
                </span>
                <span className="text-sm font-semibold text-green-600 dark:text-green-400 flex items-center">
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  {item.growthPercent.toFixed(0)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function FinesTab({
  token,
  dateRange,
}: {
  token: string
  dateRange: DateRange
}) {
  const [summary, setSummary] = useState<FinesSummaryData | null>(null)
  const [aging, setAging] = useState<FineAgingData | null>(null)
  const [payments, setPayments] = useState<PaymentMethodData | null>(null)
  const [waivers, setWaivers] = useState<WaivedFineData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true)
      try {
        const [summaryData, agingData, paymentsData, waiversData] = await Promise.all([
          getAnalyticsFinesSummary(token, dateRange.startDate, dateRange.endDate),
          getAnalyticsFineAging(token),
          getAnalyticsPaymentMethods(token, dateRange.startDate, dateRange.endDate),
          getAnalyticsWaivedFines(token, dateRange.startDate, dateRange.endDate),
        ])
        setSummary(summaryData)
        setAging(agingData)
        setPayments(paymentsData)
        setWaivers(waiversData)
      } catch (error) {
        toast.error("Failed to load fine analytics")
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [token, dateRange])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!summary) {
    return (
      <div className="text-center py-12 text-lsc-dark/60 dark:text-lsc-cream/60">
        No fine data available
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-red-600 dark:text-red-400" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Outstanding</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {formatCurrency(summary.totalOutstanding)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Collected</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {formatCurrency(summary.totalCollected)}
              </p>
            </div>
          </div>
          <ChangeIndicator value={summary.collectionChange} />
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Waived</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                {formatCurrency(summary.totalWaived)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Patrons with Fines</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                {formatNumber(summary.patronsWithFines)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Collection Trends */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            Collection Trends
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={summary.trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" tickFormatter={formatDate} stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(v) => `$${v}`} />
              <Tooltip
                labelFormatter={(value) => formatShortDate(value as string)}
                formatter={(value: number) => formatCurrency(value)}
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="collected"
                name="Collected"
                stroke={CHART_COLORS[3]}
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="assessed"
                name="New Fines"
                stroke={CHART_COLORS[5]}
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Fine Aging */}
        {aging && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
              Outstanding by Age
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={aging.brackets} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" stroke="#6b7280" fontSize={12} tickFormatter={(v) => `$${v}`} />
                <YAxis type="category" dataKey="bracket" stroke="#6b7280" fontSize={12} width={80} />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="amount" fill={CHART_COLORS[0]} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Payment Methods */}
        {payments && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
              Payment Methods
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <RechartsPieChart>
                <Pie
                  data={payments.methods}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={90}
                  dataKey="amount"
                  nameKey="method"
                  label={(entry) => `${entry.method}: ${formatCurrency(entry.amount)}`}
                  labelLine={false}
                >
                  {payments.methods.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                  }}
                />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Waiver Summary */}
        {waivers && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
              Waived Fines Summary
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Total Waived</span>
                <span className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  {formatCurrency(waivers.totalWaived)}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Number of Waivers</span>
                <span className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  {formatNumber(waivers.count)}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded-lg">
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Average Waiver</span>
                <span className="font-semibold text-lsc-dark dark:text-lsc-cream">
                  {formatCurrency(waivers.averageAmount)}
                </span>
              </div>
              <div className="mt-4">
                <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Top Waiver Reasons
                </p>
                <div className="space-y-2">
                  {waivers.topReasons.slice(0, 5).map((reason, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between text-sm text-lsc-dark/70 dark:text-lsc-cream/70"
                    >
                      <span className="truncate flex-1">{reason.reason}</span>
                      <span className="ml-2 font-medium">{reason.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function PatronsTab({
  token,
  dateRange,
}: {
  token: string
  dateRange: DateRange
}) {
  const [data, setData] = useState<PatronStatsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true)
      try {
        const result = await getAnalyticsPatronStats(token, dateRange.startDate, dateRange.endDate)
        setData(result)
      } catch (error) {
        toast.error("Failed to load patron analytics")
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [token, dateRange])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="text-center py-12 text-lsc-dark/60 dark:text-lsc-cream/60">
        No patron data available
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Patrons</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                {formatNumber(data.totalPatrons)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">New Registrations</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {formatNumber(data.newRegistrations)}
              </p>
            </div>
          </div>
          <ChangeIndicator value={data.registrationChange} />
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl flex items-center justify-center">
              <Activity className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Active (30 days)</p>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                {formatNumber(data.activePatrons)}
              </p>
            </div>
          </div>
          <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
            {((data.activePatrons / data.totalPatrons) * 100).toFixed(1)}% engagement
          </span>
        </div>

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-xl flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Blocked</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {formatNumber(data.blockedPatrons)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Registration Trends */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
        <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
          Registration Trends
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data.registrationTrends}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="date" tickFormatter={formatDate} stroke="#6b7280" fontSize={12} />
            <YAxis stroke="#6b7280" fontSize={12} />
            <Tooltip
              labelFormatter={(value) => formatShortDate(value as string)}
              contentStyle={{
                backgroundColor: "#fff",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
              }}
            />
            <Area
              type="monotone"
              dataKey="registrations"
              name="New Registrations"
              stroke={CHART_COLORS[0]}
              fill={CHART_COLORS[0]}
              fillOpacity={0.3}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Activity Distribution */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            Patron Activity Distribution
          </h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.activityDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="range" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
              />
              <Bar dataKey="count" name="Patrons" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Active Patrons */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            Top Active Patrons
          </h3>
          <div className="space-y-3">
            {data.topActivePatrons.slice(0, 10).map((patron, idx) => (
              <div key={patron.patronId} className="flex items-center gap-3">
                <span className="w-7 h-7 bg-lsc-cream dark:bg-earth-700 rounded-full flex items-center justify-center text-sm font-semibold text-lsc-orange">
                  {idx + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">
                    {patron.name}
                  </p>
                </div>
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {formatNumber(patron.checkoutCount)} checkouts
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function CollectionTab({
  token,
  dateRange,
}: {
  token: string
  dateRange: DateRange
}) {
  const [data, setData] = useState<CollectionUsageData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true)
      try {
        const result = await getAnalyticsCollectionUsage(token, dateRange.startDate, dateRange.endDate)
        setData(result)
      } catch (error) {
        toast.error("Failed to load collection analytics")
      } finally {
        setIsLoading(false)
      }
    }
    fetchData()
  }, [token, dateRange])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="text-center py-12 text-lsc-dark/60 dark:text-lsc-cream/60">
        No collection data available
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Titles</p>
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
            {formatNumber(data.totalTitles)}
          </p>
        </div>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Copies</p>
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
            {formatNumber(data.totalCopies)}
          </p>
        </div>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Turnover Rate</p>
          <p className="text-2xl font-bold text-lsc-orange">
            {data.turnoverRate.toFixed(2)}
          </p>
        </div>
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Items Never Circulated</p>
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
            {formatNumber(data.neverCirculated)}
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Usage by Category */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <PieChart className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            Usage by Category
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <RechartsPieChart>
              <Pie
                data={data.byCategory}
                cx="50%"
                cy="50%"
                outerRadius={100}
                dataKey="checkouts"
                nameKey="category"
                label={(entry) => entry.category}
              >
                {data.byCategory.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
              />
            </RechartsPieChart>
          </ResponsiveContainer>
        </div>

        {/* Turnover by Category */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            Turnover Rate by Category
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.byCategory} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" stroke="#6b7280" fontSize={12} />
              <YAxis type="category" dataKey="category" stroke="#6b7280" fontSize={12} width={100} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
              />
              <Bar dataKey="turnoverRate" name="Turnover Rate" fill={CHART_COLORS[0]} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Details Table */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
        <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
          Collection Details by Category
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-lsc-border dark:border-earth-700">
                <th className="text-left p-3 text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                  Category
                </th>
                <th className="text-right p-3 text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                  Titles
                </th>
                <th className="text-right p-3 text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                  Copies
                </th>
                <th className="text-right p-3 text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                  Checkouts
                </th>
                <th className="text-right p-3 text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                  Turnover
                </th>
                <th className="text-right p-3 text-sm font-semibold text-lsc-dark dark:text-lsc-cream">
                  % of Collection
                </th>
              </tr>
            </thead>
            <tbody>
              {data.byCategory.map((category, idx) => (
                <tr
                  key={category.category}
                  className={idx % 2 === 0 ? "bg-lsc-cream/30 dark:bg-earth-700/30" : ""}
                >
                  <td className="p-3 text-lsc-dark dark:text-lsc-cream font-medium">
                    {category.category}
                  </td>
                  <td className="p-3 text-right text-lsc-dark/70 dark:text-lsc-cream/70">
                    {formatNumber(category.titles)}
                  </td>
                  <td className="p-3 text-right text-lsc-dark/70 dark:text-lsc-cream/70">
                    {formatNumber(category.copies)}
                  </td>
                  <td className="p-3 text-right text-lsc-dark/70 dark:text-lsc-cream/70">
                    {formatNumber(category.checkouts)}
                  </td>
                  <td className="p-3 text-right font-medium text-lsc-orange">
                    {category.turnoverRate.toFixed(2)}
                  </td>
                  <td className="p-3 text-right text-lsc-dark/70 dark:text-lsc-cream/70">
                    {category.percentOfCollection.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ============== Main Component ==============

export default function StaffAnalyticsPage(): React.ReactElement {
  const { token, isLoading: authLoading, isAuthenticated, user } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<AnalyticsTab>("circulation")
  const [showFilters, setShowFilters] = useState(false)

  // Date range state - default to last 30 days
  const [dateRange, setDateRange] = useState<DateRange>(() => {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - 30)
    return {
      startDate: start.toISOString().split("T")[0],
      endDate: end.toISOString().split("T")[0],
    }
  })

  // Quick date range presets
  const applyPreset = (days: number) => {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - days)
    setDateRange({
      startDate: start.toISOString().split("T")[0],
      endDate: end.toISOString().split("T")[0],
    })
  }

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  const handleExport = () => {
    toast.success("Export functionality coming soon!")
  }

  const tabs = [
    { id: "circulation" as const, label: "Circulation", icon: Activity },
    { id: "popular" as const, label: "Popular Items", icon: TrendingUp },
    { id: "fines" as const, label: "Fine Analytics", icon: DollarSign },
    { id: "patrons" as const, label: "Patron Analytics", icon: Users },
    { id: "collection" as const, label: "Collection", icon: BookOpen },
  ]

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!isAuthenticated || !user || user.role === "PATRON") {
    return <></>
  }

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="reports" />

        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Analytics Dashboard
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                Comprehensive library analytics and reporting
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate("/admin/analytics/sharing")}
                className="flex items-center gap-2 px-4 py-2 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
                title="View Social Sharing Analytics"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                Sharing
              </button>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors ${
                  showFilters
                    ? "bg-lsc-orange text-white"
                    : "text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/20"
                }`}
              >
                <Filter className="w-4 h-4" aria-hidden="true" />
                Filters
                {showFilters ? (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <button
                onClick={handleExport}
                className="flex items-center gap-2 px-4 py-2 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-xl transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                Export
              </button>
            </div>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
              <div className="flex flex-col md:flex-row md:items-end gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    <Calendar className="w-4 h-4 inline mr-2" aria-hidden="true" />
                    Date Range
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={dateRange.startDate}
                      onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                      className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                    />
                    <span className="text-lsc-dark/60 dark:text-lsc-cream/60">to</span>
                    <input
                      type="date"
                      value={dateRange.endDate}
                      onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                      className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Quick:</span>
                  {[
                    { days: 7, label: "7d" },
                    { days: 30, label: "30d" },
                    { days: 90, label: "90d" },
                    { days: 365, label: "1y" },
                  ].map((preset) => (
                    <button
                      key={preset.days}
                      onClick={() => applyPreset(preset.days)}
                      className="px-3 py-1 text-sm font-medium rounded-lg bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange hover:text-white transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="border-b border-lsc-border dark:border-earth-700">
            <div className="flex gap-1 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-3 font-medium whitespace-nowrap transition-colors border-b-2 ${
                      activeTab === tab.id
                        ? "border-lsc-orange text-lsc-orange"
                        : "border-transparent text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream"
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tab Content */}
          <div className="min-h-[500px]">
            {activeTab === "circulation" && token && (
              <CirculationTab token={token} dateRange={dateRange} />
            )}
            {activeTab === "popular" && token && (
              <PopularItemsTab token={token} dateRange={dateRange} />
            )}
            {activeTab === "fines" && token && (
              <FinesTab token={token} dateRange={dateRange} />
            )}
            {activeTab === "patrons" && token && (
              <PatronsTab token={token} dateRange={dateRange} />
            )}
            {activeTab === "collection" && token && (
              <CollectionTab token={token} dateRange={dateRange} />
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
