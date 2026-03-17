import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Users,
  BarChart3,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Loader2,
} from 'lucide-react'
import { getMarketingAnalytics } from '@/api/marketing-api'
import StatCard from './StatCard'
import { useTranslation } from '@/i18n'

export default function AnalyticsTab({ token }: { token: string }): React.ReactElement {
  const { t } = useTranslation()
  const [dateRange, setDateRange] = useState<number>(30)

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['marketing-analytics', dateRange],
    queryFn: () => getMarketingAnalytics(token, { days: dateRange }),
  })

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="bg-white dark:bg-earth-800 rounded-xl p-8 text-center">
        <BarChart3 className="w-12 h-12 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-4" />
        <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('analyticsTab.noAnalyticsDataAvailable')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <div className="flex justify-end">
        <select
          value={dateRange}
          onChange={(e) => setDateRange(Number(e.target.value))}
          className="px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last year</option>
        </select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Subscribers"
          value={analytics.total_subscribers.toLocaleString()}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Active Subscribers"
          value={analytics.active_subscribers.toLocaleString()}
          icon={CheckCircle}
          color="green"
        />
        <StatCard
          title="New This Month"
          value={`+${analytics.new_subscribers_this_month}`}
          icon={TrendingUp}
          color="orange"
          trend={analytics.subscriber_growth_rate}
        />
        <StatCard
          title="Unsubscribed"
          value={analytics.unsubscribed_this_month}
          icon={TrendingDown}
          color="red"
        />
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
          <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">Email Performance</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-brand-dark/70 dark:text-brand-cream/80">Average Open Rate</span>
              <span className="text-xl font-bold text-green-600 dark:text-green-400">
                {analytics.average_open_rate.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-brand-cream dark:bg-brand-surface rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full"
                style={{ width: `${Math.min(100, analytics.average_open_rate)}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-brand-dark/70 dark:text-brand-cream/80">Average Click Rate</span>
              <span className="text-xl font-bold text-brand-accent dark:text-brand-accent-light">
                {analytics.average_click_rate.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-brand-cream dark:bg-brand-surface rounded-full h-2">
              <div
                className="bg-earth-500 h-2 rounded-full"
                style={{ width: `${Math.min(100, analytics.average_click_rate * 5)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
          <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">Subscribers by Frequency</h3>
          <div className="space-y-3">
            {Object.entries(analytics.subscribers_by_frequency).map(([freq, count]) => (
              <div key={freq} className="flex items-center justify-between">
                <span className="text-brand-dark/70 dark:text-brand-cream/80 capitalize">{freq}</span>
                <div className="flex items-center gap-3">
                  <div className="w-24 bg-brand-cream dark:bg-brand-surface rounded-full h-2">
                    <div
                      className="bg-brand-accent h-2 rounded-full"
                      style={{
                        width: `${(count / analytics.active_subscribers) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-medium text-brand-dark dark:text-brand-cream w-12 text-right">
                    {count.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interest Distribution */}
      <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
        <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">Subscribers by Interest</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {analytics.subscribers_by_interest.map((item) => (
            <div key={item.interest} className="text-center p-4 bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl">
              <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                {item.count.toLocaleString()}
              </p>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">{item.interest}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Subscriber Trend */}
      <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
        <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">Subscriber Growth Trend</h3>
        <div className="h-48 flex items-end gap-1">
          {analytics.subscriber_trend.slice(-30).map((point) => {
            const maxCount = Math.max(...analytics.subscriber_trend.map((p) => p.count))
            const minCount = Math.min(...analytics.subscriber_trend.map((p) => p.count))
            const range = maxCount - minCount || 1
            const height = ((point.count - minCount) / range) * 100 + 20
            return (
              <div
                key={point.date}
                className="flex-1 bg-brand-accent/70 hover:bg-brand-accent rounded-t transition-colors"
                style={{ height: `${height}%` }}
                title={`${point.date}: ${point.count.toLocaleString()} subscribers`}
              />
            )
          })}
        </div>
        <div className="flex justify-between mt-2 text-xs text-brand-dark/50 dark:text-brand-cream/70">
          <span>30 days ago</span>
          <span>Today</span>
        </div>
      </div>
    </div>
  )
}
