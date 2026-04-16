import {
  Sparkles,
  Users,
  MousePointerClick,
  BookOpen,
  TrendingUp,
  AlertCircle,
  BarChart3,
  Loader2,
} from 'lucide-react'
import { AdminShell } from '../../components/shells/AdminShell'
import type { RecommendationStats } from '../../api/recommendations-api'

interface StatCardProps {
  title: string
  value: string
  icon: React.ElementType
  color: 'orange' | 'blue' | 'green' | 'purple'
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps): React.ReactElement {
  const colorClasses = {
    orange: 'bg-orange-50 dark:bg-orange-900/20 text-lsc-orange',
    blue: 'bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light',
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  }

  return (

    <AdminShell title="Recommendations">    <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-earth-600 dark:text-earth-300">{title}</p>
          <p className="text-2xl font-bold text-earth-900 dark:text-white">{value}</p>
        </div>
      </div>
    </div>
  </AdminShell>
  )
}

interface StatisticsTabProps {
  stats: RecommendationStats
  isLoading: boolean
  hasError: boolean
}

export function StatisticsTab({ stats, isLoading, hasError }: StatisticsTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 text-lsc-orange motion-safe:animate-spin" />
      </div>
    )
  }

  if (hasError) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-earth-300 dark:text-earth-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-earth-900 dark:text-white">Statistics Not Available</h3>
        <p className="mt-2 text-earth-600 dark:text-earth-300">
          The statistics API endpoint is not available. Statistics will be shown when the recommendation
          system is fully configured.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Recommendations Served"
          value={stats.total_recommendations_served.toLocaleString()}
          icon={Sparkles}
          color="orange"
        />
        <StatCard
          title="Unique Users"
          value={stats.unique_users_served.toLocaleString()}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Click-Through Rate"
          value={`${(stats.click_through_rate * 100).toFixed(1)}%`}
          icon={MousePointerClick}
          color="green"
        />
        <StatCard
          title="Avg Items Shown"
          value={stats.average_items_shown.toFixed(1)}
          icon={BookOpen}
          color="purple"
        />
      </div>

      {/* Algorithm Performance */}
      {stats.algorithm_performance.length > 0 && (
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
          <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-lsc-orange" />
            Algorithm Performance
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-earth-200 dark:border-earth-700">
                  <th className="text-left py-2 text-sm font-medium text-earth-600 dark:text-earth-300">
                    Algorithm
                  </th>
                  <th className="text-right py-2 text-sm font-medium text-earth-600 dark:text-earth-300">
                    Recommendations
                  </th>
                  <th className="text-right py-2 text-sm font-medium text-earth-600 dark:text-earth-300">
                    CTR
                  </th>
                  <th className="text-right py-2 text-sm font-medium text-earth-600 dark:text-earth-300">
                    Avg Position
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.algorithm_performance.map((perf) => (
                  <tr
                    key={perf.algorithm}
                    className="border-b border-earth-100 dark:border-earth-700/50"
                  >
                    <td className="py-3 text-earth-900 dark:text-white">{perf.algorithm}</td>
                    <td className="py-3 text-right text-earth-600 dark:text-earth-300">
                      {perf.recommendations_count.toLocaleString()}
                    </td>
                    <td className="py-3 text-right text-earth-600 dark:text-earth-300">
                      {(perf.click_through_rate * 100).toFixed(1)}%
                    </td>
                    <td className="py-3 text-right text-earth-600 dark:text-earth-300">
                      {perf.avg_position.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Most Recommended Items */}
      {stats.most_recommended_items.length > 0 && (
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
          <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-lsc-orange" />
            Most Recommended Items
          </h3>
          <div className="space-y-3">
            {stats.most_recommended_items.slice(0, 10).map((item, index) => (
              <div
                key={item.item_id}
                className="flex items-center justify-between p-3 bg-earth-50 dark:bg-earth-700/50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-earth-600 dark:text-earth-300 w-6">
                    {index + 1}
                  </span>
                  <span className="font-medium text-earth-900 dark:text-white">{item.title}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm text-earth-600 dark:text-earth-300">
                    {item.times_recommended} recs
                  </p>
                  <p className="text-xs text-earth-600 dark:text-earth-300">
                    {(item.ctr * 100).toFixed(1)}% CTR
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {stats.total_recommendations_served === 0 && (
        <div className="text-center py-12">
          <BarChart3 className="h-12 w-12 text-earth-300 dark:text-earth-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-earth-900 dark:text-white">No Statistics Yet</h3>
          <p className="mt-2 text-earth-600 dark:text-earth-300">
            Statistics will appear here once the recommendation system starts serving recommendations.
          </p>
        </div>
      )}
    </div>
  )
}
