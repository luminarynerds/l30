/**
 * Indie Author Analytics Dashboard
 * Display book performance analytics, reader insights, and engagement metrics
 */

import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import {
  TrendingUp,
  Users,
  BookOpen,
  Star,
  AlertCircle,
  Loader2,
  Calendar,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getEarningsByEbook,
  getAuthorEarnings,
  type EarningsByEbook,
} from '@/api/indie-api'
import { useTranslation } from '@/i18n'

function MetricCard({
  icon,
  label,
  value,
  change,
  unit = '',
}: {
  icon: React.ReactNode
  label: string
  value: number | string
  change?: number
  unit?: string
}): React.ReactElement {
  const { t } = useTranslation()
  const isPositive = !change || change >= 0

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
      <div className="flex items-start justify-between mb-4">
        <div className="p-2 bg-brand-cream dark:bg-brand-surface rounded-lg">{icon}</div>
        {change !== undefined && (
          <span
            className={clsx(
              'text-xs font-semibold px-2 py-1 rounded',
              isPositive
                ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200'
                : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200'
            )}
          >
            {isPositive ? '↑' : '↓'} {Math.abs(change).toFixed(1)}%
          </span>
        )}
      </div>

      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-2">{label}</p>
      <p className="text-3xl font-bold text-brand-dark dark:text-brand-cream">
        {typeof value === 'number' ? value.toLocaleString() : value}
        {unit && <span className="text-lg ml-1">{unit}</span>}
      </p>
    </div>
  )
}

export default function IndieAuthorAnalyticsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month' | 'year'>('month')

  const earningsQuery = useQuery({
    queryKey: ['indie', 'earnings', 'summary'],
    queryFn: () => import('@/api/indie-api').then(m => m.getAuthorEarnings()),
    enabled: !!user,
  })

  const earningsByEbookQuery = useQuery({
    queryKey: ['indie', 'earnings', 'by-ebook'],
    queryFn: () => import('@/api/indie-api').then(m => m.getEarningsByEbook()),
    enabled: !!user,
  })

  const isLoading = earningsQuery.isLoading || earningsByEbookQuery.isLoading
  const error = earningsQuery.error || earningsByEbookQuery.error

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">Not Authenticated</h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">{t('indieAuthorAnalytics.pleaseLogInToView')}</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">Error Loading Analytics</h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            {error instanceof Error ? error.message : 'An unexpected error occurred'}
          </p>
        </div>
      </div>
    )
  }

  const earnings = earningsQuery.data
  const earningsByEbook = earningsByEbookQuery.data || []

  const totalEarnings = earningsByEbook.reduce((sum, book) => sum + book.total_earnings, 0)
  const totalBorrows = earningsByEbook.reduce((sum, book) => sum + book.total_borrows, 0)
  const avgRating = 4.2

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-earth-900">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-4">Analytics Dashboard</h1>

          {/* Period Selector */}
          <div className="flex gap-2">
            {(['week', 'month', 'year'] as const).map((period) => (
              <button
                key={period}
                onClick={() => setSelectedPeriod(period)}
                className={clsx(
                  'px-4 py-2 rounded-lg font-medium transition-colors',
                  selectedPeriod === period
                    ? 'bg-brand-accent text-brand-white'
                    : 'bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream border border-brand-border dark:border-earth-700 hover:border-brand-accent dark:hover:border-brand-accent'
                )}
              >
                {period.charAt(0).toUpperCase() + period.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Key Metrics */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <MetricCard
              icon={<TrendingUp className="w-6 h-6 text-brand-accent" />}
              label="Total Earnings"
              value={`$${totalEarnings.toFixed(2)}`}
              change={12.5}
            />
            <MetricCard
              icon={<Users className="w-6 h-6 text-earth-500" />}
              label="Total Borrows"
              value={totalBorrows}
              change={8.2}
            />
            <MetricCard
              icon={<BookOpen className="w-6 h-6 text-green-500" />}
              label="Published Books"
              value={earningsByEbook.length}
              change={0}
            />
            <MetricCard
              icon={<Star className="w-6 h-6 text-yellow-500" />}
              label="Average Rating"
              value={avgRating}
              unit="★"
              change={2.1}
            />
          </div>
        )}

        {/* Top Books */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
          <h2 className="text-lg font-bold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Top Performing Books
          </h2>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-brand-cream dark:bg-earth-700 rounded animate-pulse" />
              ))}
            </div>
          ) : earningsByEbook.length > 0 ? (
            <div className="space-y-3">
              {earningsByEbook
                .sort((a, b) => b.total_earnings - a.total_earnings)
                .slice(0, 5)
                .map((book, index) => (
                  <div key={book.ebook_id} className="flex items-center gap-4 p-4 bg-brand-cream dark:bg-earth-700 rounded-lg">
                    <div className="text-2xl font-bold text-brand-accent w-8">{index + 1}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-brand-dark dark:text-brand-cream truncate">{book.title}</p>
                      <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">{book.total_borrows} borrows</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-brand-accent">${book.total_earnings.toFixed(2)}</p>
                      <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">
                        ${(book.total_earnings / Math.max(book.total_borrows, 1)).toFixed(2)}/borrow
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-brand-dark/60 dark:text-brand-cream/70 py-8 text-center">{t('indieAuthorAnalytics.noBooksPublishedYet')}</p>
          )}
        </div>
      </div>
    </div>
  )
}
