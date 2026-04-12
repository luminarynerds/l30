import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react'
import {
  BookOpen, Users, TrendingUp, BarChart3, Library,
  Loader2, ArrowRight,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from '@/i18n'
import { API_BASE } from '@/api/types'

interface PublicOverview {
  total_items_in_collection: number
  total_cardholders: number
  checkouts_today: number
  checkouts_this_month: number
  checkouts_this_year: number
  active_checkouts: number
}

interface MonthlyTrend {
  month: string
  checkouts: number
}

interface PopularItem {
  id: number
  title: string
  author: string
  checkout_count: number
}

export default function PublicLibraryStatsPage(): React.ReactElement {
  const { t } = useTranslation()
  const [isLoading, setIsLoading] = useState(true)
  const [overview, setOverview] = useState<PublicOverview | null>(null)
  const [trends, setTrends] = useState<MonthlyTrend[]>([])
  const [popular, setPopular] = useState<PopularItem[]>([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [overviewRes, trendsRes, popularRes] = await Promise.allSettled([
        fetch(`${API_BASE}/public/stats/overview`),
        fetch(`${API_BASE}/public/stats/monthly-trends?months=12`),
        fetch(`${API_BASE}/public/stats/popular-items?limit=10&days=30`),
      ])

      if (overviewRes.status === 'fulfilled' && overviewRes.value.ok) {
        setOverview(await overviewRes.value.json())
      }
      if (trendsRes.status === 'fulfilled' && trendsRes.value.ok) {
        const data = await trendsRes.value.json()
        setTrends(data.trends || [])
      }
      if (popularRes.status === 'fulfilled' && popularRes.value.ok) {
        const data = await popularRes.value.json()
        setPopular(data.items || [])
      }
    } catch (error) {
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-library-600" />
      </div>
    )
  }

  const formatNumber = (n: number) => n.toLocaleString()

  const heroStats = overview ? [
    { label: t('publicStats.collection', 'Items in Collection'), value: formatNumber(overview.total_items_in_collection), icon: Library },
    { label: t('publicStats.cardholders', 'Active Cardholders'), value: formatNumber(overview.total_cardholders), icon: Users },
    { label: t('publicStats.checkoutsToday', 'Checkouts Today'), value: formatNumber(overview.checkouts_today), icon: BookOpen },
    { label: t('publicStats.checkoutsYear', 'Checkouts This Year'), value: formatNumber(overview.checkouts_this_year), icon: TrendingUp },
  ] : []

  // Find max for bar chart scaling
  const maxCheckouts = Math.max(...trends.map((t) => t.checkouts), 1)

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-earth-900 dark:text-earth-100 flex items-center justify-center gap-3">
          <BarChart3 className="w-10 h-10 text-library-600" />
          {t('publicStats.title', 'Library By the Numbers')}
        </h1>
        <p className="text-earth-600 dark:text-earth-400 mt-2 text-lg">
          {t('publicStats.subtitle', 'See how our community uses the library')}
        </p>
      </div>

      {/* Hero Stats */}
      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
          {heroStats.map((stat) => {
            const Icon = stat.icon
            return (
              <div key={stat.label} className="bg-white dark:bg-earth-800 rounded-2xl border border-earth-200 dark:border-earth-700 p-6 text-center">
                <Icon className="w-8 h-8 text-library-600 mx-auto mb-3" />
                <p className="text-3xl font-bold text-earth-900 dark:text-earth-100">{stat.value}</p>
                <p className="text-sm text-earth-500 dark:text-earth-400 mt-1">{stat.label}</p>
              </div>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Monthly Trends */}
        {trends.length > 0 && (
          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-earth-200 dark:border-earth-700 p-6">
            <h2 className="text-xl font-semibold text-earth-900 dark:text-earth-100 mb-6">
              {t('publicStats.monthlyTrends', 'Monthly Checkouts')}
            </h2>
            <div className="space-y-3">
              {trends.map((trend) => {
                const pct = (trend.checkouts / maxCheckouts) * 100
                return (
                  <div key={trend.month} className="flex items-center gap-3">
                    <span className="text-xs text-earth-500 dark:text-earth-400 w-16 text-right font-mono">
                      {trend.month}
                    </span>
                    <div className="flex-1 bg-earth-100 dark:bg-earth-700 rounded-full h-6 overflow-hidden">
                      <div
                        className="bg-library-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(pct, 2)}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-earth-700 dark:text-earth-300 w-12 text-right">
                      {formatNumber(trend.checkouts)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Popular Items */}
        {popular.length > 0 && (
          <div className="bg-white dark:bg-earth-800 rounded-2xl border border-earth-200 dark:border-earth-700 p-6">
            <h2 className="text-xl font-semibold text-earth-900 dark:text-earth-100 mb-6">
              {t('publicStats.popularItems', 'Most Popular This Month')}
            </h2>
            <ol className="space-y-3">
              {popular.map((item, idx) => (
                <li key={item.id} className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-library-100 dark:bg-library-900/30 text-library-700 dark:text-library-300 text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/catalog/${item.id}`}
                      className="text-sm font-medium text-earth-900 dark:text-earth-100 hover:text-library-600 transition-colors truncate block"
                      title={item.title}
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-earth-500 dark:text-earth-400">{item.author}</p>
                  </div>
                  <span className="text-xs text-earth-500 dark:text-earth-400 flex-shrink-0">
                    {item.checkout_count} checkouts
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* CTA */}
      <div className="mt-12 text-center bg-library-50 dark:bg-library-900/20 rounded-2xl border border-library-200 dark:border-library-800 p-8">
        <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-100 mb-2">
          {t('publicStats.joinCta', 'Join Our Community')}
        </h2>
        <p className="text-earth-600 dark:text-earth-400 mb-4">
          {t('publicStats.joinCtaDescription', 'Get a library card and start exploring our collection today.')}
        </p>
        <Link
          to="/card-application"
          className="inline-flex items-center gap-2 px-6 py-3 bg-library-600 hover:bg-library-700 text-white rounded-lg transition-colors font-medium"
        >
          {t('publicStats.getCard', 'Get a Library Card')}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  )
}
