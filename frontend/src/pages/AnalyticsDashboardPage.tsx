import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart3,
  BookOpen,
  Users,
  TrendingUp,
  AlertTriangle,
  DollarSign,
  Clock,
  Award,
  Calendar,
  ChevronDown,
  RefreshCw,
} from 'lucide-react'
import {
  getCirculationAnalytics,
  getCollectionHealth,
  getDriftingItems,
  getPatronEngagement,
  getTopReaders,
  getReadingAnalytics,
  getFineAnalytics,
  getPopularItems,
  getCirculationTrends,
  type CirculationAnalytics,
  type CollectionHealth,
  type DriftingItem,
  type PatronEngagement,
  type TopReader,
  type ReadingAnalytics,
  type FineAnalytics,
  type PopularItem,
  type CirculationTrend,
} from '@/services/api'

function StatCard({ title, value, icon: Icon, trend, color = 'blue' }: {
  title: string
  value: string | number
  icon: React.ElementType
  trend?: { value: number; label: string }
  color?: 'blue' | 'green' | 'orange' | 'red' | 'purple'
}) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    orange: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
    red: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
    purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  }

  return (
    <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-earth-600 dark:text-earth-400">{title}</p>
          <p className="text-2xl font-bold text-earth-900 dark:text-earth-100 mt-1">{value}</p>
          {trend && (
            <p className={`text-xs mt-1 ${trend.value >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend.value >= 0 ? '+' : ''}{trend.value}% {trend.label}
            </p>
          )}
        </div>
        <div className={`p-3 rounded-full ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  )
}

function SectionHeader({ title, icon: Icon }: { title: string; icon: React.ElementType }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <Icon className="w-5 h-5 text-lsc-orange" />
      <h2 className="text-lg font-semibold text-earth-900 dark:text-earth-100">{title}</h2>
    </div>
  )
}

export default function AnalyticsDashboardPage(): React.ReactElement {
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | 'year'>('30d')
  const [activeTab, setActiveTab] = useState<'overview' | 'circulation' | 'collection' | 'patrons' | 'reading' | 'fines'>('overview')

  const dateParams = {
    '7d': { start_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] },
    '30d': { start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] },
    '90d': { start_date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] },
    'year': { start_date: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] },
  }

  const { data: circulation, isLoading: loadingCirculation } = useQuery({
    queryKey: ['analytics', 'circulation', dateRange],
    queryFn: () => getCirculationAnalytics(dateParams[dateRange]),
  })

  const { data: collectionHealth, isLoading: loadingCollection } = useQuery({
    queryKey: ['analytics', 'collection-health'],
    queryFn: () => getCollectionHealth(),
  })

  const { data: driftingItems } = useQuery({
    queryKey: ['analytics', 'drifting-items'],
    queryFn: () => getDriftingItems({ per_page: 10 }),
  })

  const { data: patronEngagement, isLoading: loadingPatrons } = useQuery({
    queryKey: ['analytics', 'patron-engagement', dateRange],
    queryFn: () => getPatronEngagement(dateParams[dateRange]),
  })

  const { data: topReaders } = useQuery({
    queryKey: ['analytics', 'top-readers'],
    queryFn: () => getTopReaders({ limit: 10 }),
  })

  const { data: readingAnalytics, isLoading: loadingReading } = useQuery({
    queryKey: ['analytics', 'reading', dateRange],
    queryFn: () => getReadingAnalytics(dateParams[dateRange]),
  })

  const { data: fineAnalytics, isLoading: loadingFines } = useQuery({
    queryKey: ['analytics', 'fines', dateRange],
    queryFn: () => getFineAnalytics(dateParams[dateRange]),
  })

  const { data: popularItems } = useQuery({
    queryKey: ['analytics', 'popular-items'],
    queryFn: () => getPopularItems({ limit: 10 }),
  })

  const { data: trends } = useQuery({
    queryKey: ['analytics', 'trends'],
    queryFn: () => getCirculationTrends({ days: 30, include_forecast: true }),
  })

  const isLoading = loadingCirculation || loadingCollection || loadingPatrons || loadingReading || loadingFines

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'circulation', label: 'Circulation', icon: BookOpen },
    { id: 'collection', label: 'Collection', icon: BookOpen },
    { id: 'patrons', label: 'Patrons', icon: Users },
    { id: 'reading', label: 'Reading', icon: Clock },
    { id: 'fines', label: 'Fines', icon: DollarSign },
  ] as const

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-100">Analytics Dashboard</h1>
            <p className="text-earth-600 dark:text-earth-400 mt-1">Comprehensive library metrics and insights</p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
              className="px-4 py-2 rounded-lg border border-earth-300 dark:border-earth-600 bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="year">Last year</option>
            </select>
            <button className="p-2 rounded-lg bg-white dark:bg-earth-800 border border-earth-300 dark:border-earth-600 text-earth-600 dark:text-earth-400 hover:bg-earth-100 dark:hover:bg-earth-700">
              <RefreshCw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-lsc-orange text-white'
                  : 'bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-400 hover:bg-earth-100 dark:hover:bg-earth-700'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-lsc-orange"></div>
          </div>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-8">
                {/* Key Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard
                    title="Total Checkouts"
                    value={circulation?.total_checkouts?.toLocaleString() ?? 0}
                    icon={BookOpen}
                    color="blue"
                  />
                  <StatCard
                    title="Active Patrons"
                    value={patronEngagement?.active_patrons?.toLocaleString() ?? 0}
                    icon={Users}
                    color="green"
                  />
                  <StatCard
                    title="Collection Size"
                    value={collectionHealth?.total_items?.toLocaleString() ?? 0}
                    icon={BarChart3}
                    color="purple"
                  />
                  <StatCard
                    title="Reading Minutes"
                    value={readingAnalytics?.total_minutes_logged?.toLocaleString() ?? 0}
                    icon={Clock}
                    color="orange"
                  />
                </div>

                {/* Alerts & Popular Items */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Alerts */}
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                    <SectionHeader title="Attention Required" icon={AlertTriangle} />
                    <div className="space-y-3">
                      {(circulation?.overdue_items ?? 0) > 0 && (
                        <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                          <span className="text-red-700 dark:text-red-400">Overdue Items</span>
                          <span className="font-bold text-red-700 dark:text-red-400">{circulation?.overdue_items}</span>
                        </div>
                      )}
                      {(collectionHealth?.items_needing_repair ?? 0) > 0 && (
                        <div className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                          <span className="text-orange-700 dark:text-orange-400">Items Needing Repair</span>
                          <span className="font-bold text-orange-700 dark:text-orange-400">{collectionHealth?.items_needing_repair}</span>
                        </div>
                      )}
                      {(driftingItems?.items?.length ?? 0) > 0 && (
                        <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                          <span className="text-yellow-700 dark:text-yellow-400">Drifting Items (90+ days)</span>
                          <span className="font-bold text-yellow-700 dark:text-yellow-400">{driftingItems?.total}</span>
                        </div>
                      )}
                      {(fineAnalytics?.outstanding_balance ?? 0) > 0 && (
                        <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                          <span className="text-blue-700 dark:text-blue-400">Outstanding Fines</span>
                          <span className="font-bold text-blue-700 dark:text-blue-400">${(fineAnalytics?.outstanding_balance ?? 0).toFixed(2)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Popular Items */}
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                    <SectionHeader title="Popular Items" icon={TrendingUp} />
                    <div className="space-y-3">
                      {popularItems?.slice(0, 5).map((item, index) => (
                        <div key={item.id} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="w-6 h-6 rounded-full bg-lsc-orange/20 text-lsc-orange text-sm flex items-center justify-center font-medium">
                              {index + 1}
                            </span>
                            <div>
                              <p className="text-sm font-medium text-earth-900 dark:text-earth-100 line-clamp-1">{item.title}</p>
                              <p className="text-xs text-earth-500 dark:text-earth-400">{item.author ?? 'Unknown'}</p>
                            </div>
                          </div>
                          <span className="text-sm text-earth-600 dark:text-earth-400">{item.checkout_count} checkouts</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Top Readers */}
                <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                  <SectionHeader title="Top Readers" icon={Award} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {topReaders?.slice(0, 5).map((reader, index) => (
                      <div key={reader.user_id} className="text-center p-4 bg-earth-50 dark:bg-earth-700/50 rounded-lg">
                        <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center text-white font-bold ${
                          index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-amber-600' : 'bg-earth-400'
                        }`}>
                          {index + 1}
                        </div>
                        <p className="mt-2 font-medium text-earth-900 dark:text-earth-100 text-sm">{reader.name}</p>
                        <p className="text-xs text-earth-500 dark:text-earth-400">{reader.minutes_read.toLocaleString()} min</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Circulation Tab */}
            {activeTab === 'circulation' && circulation && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard title="Total Checkouts" value={circulation.total_checkouts} icon={BookOpen} color="blue" />
                  <StatCard title="Total Returns" value={circulation.total_returns} icon={BookOpen} color="green" />
                  <StatCard title="Active Checkouts" value={circulation.active_checkouts} icon={Clock} color="orange" />
                  <StatCard title="Overdue Items" value={circulation.overdue_items} icon={AlertTriangle} color="red" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                    <SectionHeader title="Checkouts by Type" icon={BarChart3} />
                    <div className="space-y-3">
                      {Object.entries(circulation.checkouts_by_type ?? {}).map(([type, count]) => (
                        <div key={type} className="flex items-center justify-between">
                          <span className="text-earth-600 dark:text-earth-400 capitalize">{type.replace('_', ' ')}</span>
                          <span className="font-medium text-earth-900 dark:text-earth-100">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                    <SectionHeader title="Daily Checkouts" icon={Calendar} />
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {circulation.checkouts_by_day?.slice(-10).map((day) => (
                        <div key={day.date} className="flex items-center justify-between">
                          <span className="text-sm text-earth-600 dark:text-earth-400">{new Date(day.date).toLocaleDateString()}</span>
                          <div className="flex items-center gap-2">
                            <div className="w-32 bg-earth-200 dark:bg-earth-700 rounded-full h-2">
                              <div
                                className="bg-lsc-orange h-2 rounded-full"
                                style={{ width: `${Math.min(100, (day.count / Math.max(...circulation.checkouts_by_day.map(d => d.count))) * 100)}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium text-earth-900 dark:text-earth-100 w-8 text-right">{day.count}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Collection Tab */}
            {activeTab === 'collection' && collectionHealth && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard title="Total Items" value={collectionHealth.total_items} icon={BookOpen} color="blue" />
                  <StatCard title="Available" value={collectionHealth.available_items} icon={BookOpen} color="green" />
                  <StatCard title="Checked Out" value={collectionHealth.checked_out_items} icon={Clock} color="orange" />
                  <StatCard title="Needs Repair" value={collectionHealth.items_needing_repair} icon={AlertTriangle} color="red" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                    <SectionHeader title="Items by Condition" icon={BarChart3} />
                    <div className="space-y-3">
                      {Object.entries(collectionHealth.items_by_condition ?? {}).map(([condition, count]) => (
                        <div key={condition} className="flex items-center justify-between">
                          <span className="text-earth-600 dark:text-earth-400 capitalize">{condition}</span>
                          <span className="font-medium text-earth-900 dark:text-earth-100">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                    <SectionHeader title="Items by Category" icon={BarChart3} />
                    <div className="space-y-3">
                      {Object.entries(collectionHealth.items_by_category ?? {}).slice(0, 8).map(([category, count]) => (
                        <div key={category} className="flex items-center justify-between">
                          <span className="text-earth-600 dark:text-earth-400 capitalize">{category.replace('_', ' ')}</span>
                          <span className="font-medium text-earth-900 dark:text-earth-100">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Drifting Items */}
                {driftingItems && driftingItems.items.length > 0 && (
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                    <SectionHeader title="Drifting Items (90-180 days since checkout)" icon={AlertTriangle} />
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-earth-200 dark:border-earth-700">
                            <th className="text-left py-2 text-sm font-medium text-earth-600 dark:text-earth-400">Title</th>
                            <th className="text-left py-2 text-sm font-medium text-earth-600 dark:text-earth-400">Author</th>
                            <th className="text-left py-2 text-sm font-medium text-earth-600 dark:text-earth-400">Location</th>
                            <th className="text-right py-2 text-sm font-medium text-earth-600 dark:text-earth-400">Days</th>
                            <th className="text-right py-2 text-sm font-medium text-earth-600 dark:text-earth-400">Total Checkouts</th>
                          </tr>
                        </thead>
                        <tbody>
                          {driftingItems.items.map((item) => (
                            <tr key={item.id} className="border-b border-earth-100 dark:border-earth-700/50">
                              <td className="py-2 text-sm text-earth-900 dark:text-earth-100">{item.title}</td>
                              <td className="py-2 text-sm text-earth-600 dark:text-earth-400">{item.author ?? '-'}</td>
                              <td className="py-2 text-sm text-earth-600 dark:text-earth-400">{item.location}</td>
                              <td className="py-2 text-sm text-right text-earth-900 dark:text-earth-100">{item.days_since_checkout}</td>
                              <td className="py-2 text-sm text-right text-earth-900 dark:text-earth-100">{item.total_checkouts}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Patrons Tab */}
            {activeTab === 'patrons' && patronEngagement && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard title="Active Patrons" value={patronEngagement.active_patrons} icon={Users} color="blue" />
                  <StatCard title="New This Month" value={patronEngagement.new_patrons_this_month} icon={Users} color="green" />
                  <StatCard title="With Checkouts" value={patronEngagement.patrons_with_checkouts} icon={BookOpen} color="orange" />
                  <StatCard title="Avg Checkouts/Patron" value={patronEngagement.avg_checkouts_per_patron.toFixed(1)} icon={TrendingUp} color="purple" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                    <SectionHeader title="Top Borrowers" icon={Award} />
                    <div className="space-y-3">
                      {patronEngagement.top_borrowers?.slice(0, 10).map((borrower, index) => (
                        <div key={borrower.patron_id} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="w-6 h-6 rounded-full bg-lsc-orange/20 text-lsc-orange text-sm flex items-center justify-center font-medium">
                              {index + 1}
                            </span>
                            <span className="text-earth-900 dark:text-earth-100">{borrower.name}</span>
                          </div>
                          <span className="text-earth-600 dark:text-earth-400">{borrower.checkouts} checkouts</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                    <SectionHeader title="Daily Activity" icon={Calendar} />
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {patronEngagement.patron_activity_by_day?.slice(-10).map((day) => (
                        <div key={day.date} className="flex items-center justify-between">
                          <span className="text-sm text-earth-600 dark:text-earth-400">{new Date(day.date).toLocaleDateString()}</span>
                          <span className="font-medium text-earth-900 dark:text-earth-100">{day.active} active</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Reading Tab */}
            {activeTab === 'reading' && readingAnalytics && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard title="Total Minutes" value={readingAnalytics.total_minutes_logged.toLocaleString()} icon={Clock} color="blue" />
                  <StatCard title="Books Completed" value={readingAnalytics.total_books_completed} icon={BookOpen} color="green" />
                  <StatCard title="Active Readers" value={readingAnalytics.active_readers} icon={Users} color="orange" />
                  <StatCard title="Avg Min/Reader" value={readingAnalytics.avg_minutes_per_reader.toFixed(0)} icon={TrendingUp} color="purple" />
                </div>

                <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                  <SectionHeader title="Daily Reading" icon={Calendar} />
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {readingAnalytics.reading_by_day?.slice(-14).map((day) => (
                      <div key={day.date} className="flex items-center justify-between">
                        <span className="text-sm text-earth-600 dark:text-earth-400">{new Date(day.date).toLocaleDateString()}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-32 bg-earth-200 dark:bg-earth-700 rounded-full h-2">
                            <div
                              className="bg-lsc-orange h-2 rounded-full"
                              style={{ width: `${Math.min(100, (day.minutes / Math.max(...readingAnalytics.reading_by_day.map(d => d.minutes))) * 100)}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium text-earth-900 dark:text-earth-100 w-16 text-right">{day.minutes.toLocaleString()} min</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Fines Tab */}
            {activeTab === 'fines' && fineAnalytics && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard title="Total Issued" value={`$${fineAnalytics.total_fines_issued.toFixed(2)}`} icon={DollarSign} color="blue" />
                  <StatCard title="Total Collected" value={`$${fineAnalytics.total_fines_collected.toFixed(2)}`} icon={DollarSign} color="green" />
                  <StatCard title="Total Waived" value={`$${fineAnalytics.total_fines_waived.toFixed(2)}`} icon={DollarSign} color="orange" />
                  <StatCard title="Outstanding" value={`$${fineAnalytics.outstanding_balance.toFixed(2)}`} icon={AlertTriangle} color="red" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                    <SectionHeader title="Fines by Reason" icon={BarChart3} />
                    <div className="space-y-3">
                      {Object.entries(fineAnalytics.fines_by_reason ?? {}).map(([reason, amount]) => (
                        <div key={reason} className="flex items-center justify-between">
                          <span className="text-earth-600 dark:text-earth-400 capitalize">{reason.replace('_', ' ')}</span>
                          <span className="font-medium text-earth-900 dark:text-earth-100">${(amount as number).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 border border-earth-200 dark:border-earth-700">
                    <SectionHeader title="Collection Rate" icon={TrendingUp} />
                    <div className="flex items-center justify-center h-48">
                      <div className="text-center">
                        <div className="text-5xl font-bold text-lsc-orange">{(fineAnalytics.collection_rate * 100).toFixed(1)}%</div>
                        <p className="mt-2 text-earth-600 dark:text-earth-400">of fines collected</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
