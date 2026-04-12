/**
 * Indie Author Analytics Dashboard
 * Real analytics with timeseries charts, engagement metrics, and top books.
 * Replaces the scaffold that had hardcoded values.
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import {
  TrendingUp,
  Users,
  BookOpen,
  Heart,
  List,
  MessageCircle,
  UserPlus,
  DollarSign,
  Calendar,
  Loader2,
  AlertCircle,
  ArrowUpDown,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getBorrowTimeseries,
  getFollowerTimeseries,
  getTopBooks,
  getEngagementSummary,
  getEarningsTimeseries,
  getEventPerformance,
  type BorrowTimeseries,
  type FollowerStats,
  type TopBook,
  type EngagementSummary,
  type EarningsTimeseries,
  type EventPerformance,
} from '@/api/domains/content/indie-engagement-api'
import { t } from '@/i18n'

type Period = 'day' | 'week' | 'month'
type TopBookSort = 'borrows' | 'favorites' | 'earnings'

function MetricCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string | number
}): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-lsc-cream dark:bg-lsc-brown rounded-lg">{icon}</div>
        <div>
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">{label}</p>
          <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
        </div>
      </div>
    </div>
  )
}

function ChartSection({
  title,
  icon: Icon,
  children,
}: {
  title: string
  icon: React.ElementType
  children: React.ReactNode
}): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-6">
      <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
        <Icon className="w-5 h-5 text-lsc-orange" />
        {title}
      </h2>
      {children}
    </div>
  )
}

export default function IndieAuthorAnalyticsPage(): React.ReactElement {
  const { user } = useAuth()
  const [period, setPeriod] = useState<Period>('week')
  const [topBookSort, setTopBookSort] = useState<TopBookSort>('borrows')

  const borrowsQuery = useQuery({
    queryKey: ['analytics-borrows', period],
    queryFn: () => getBorrowTimeseries(period),
    enabled: !!user,
  })

  const followersQuery = useQuery({
    queryKey: ['analytics-followers', period],
    queryFn: () => getFollowerTimeseries(period),
    enabled: !!user,
  })

  const topBooksQuery = useQuery({
    queryKey: ['analytics-top-books', topBookSort],
    queryFn: () => getTopBooks(topBookSort, 10),
    enabled: !!user,
  })

  const engagementQuery = useQuery({
    queryKey: ['analytics-engagement', period],
    queryFn: () => getEngagementSummary(period),
    enabled: !!user,
  })

  const earningsQuery = useQuery({
    queryKey: ['analytics-earnings', period],
    queryFn: () => getEarningsTimeseries(period),
    enabled: !!user,
  })

  const eventsQuery = useQuery({
    queryKey: ['analytics-events'],
    queryFn: getEventPerformance,
    enabled: !!user,
  })

  if (!user) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
        <h1 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Not Authenticated
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Please sign in to view analytics.
        </p>
        <Link to="/login" className="text-lsc-orange hover:underline mt-2 inline-block">
          Sign in
        </Link>
      </div>
    )
  }

  const anyLoading =
    borrowsQuery.isLoading ||
    followersQuery.isLoading ||
    topBooksQuery.isLoading ||
    engagementQuery.isLoading

  const borrows: BorrowTimeseries | undefined = borrowsQuery.data
  const followers: FollowerStats | undefined = followersQuery.data
  const topBooks: TopBook[] = topBooksQuery.data || []
  const engagement: EngagementSummary | undefined = engagementQuery.data
  const earnings: EarningsTimeseries | undefined = earningsQuery.data
  const events: EventPerformance[] = eventsQuery.data || []

  return (
    
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Analytics Dashboard
        </h1>

        {/* Period selector */}
        <div className="flex gap-2" role="group" aria-label={t('aria.indieAuthorAnalytics.timePeriod')}>
          {(['day', 'week', 'month'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={clsx(
                'px-4 py-2 rounded-lg font-medium text-sm transition-colors',
                period === p
                  ? 'bg-lsc-orange text-white'
                  : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-earth-700 hover:border-lsc-orange'
              )}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Engagement summary cards */}
      {anyLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-20 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard
            icon={<Heart className="w-5 h-5 text-red-500" />}
            label="Favorites"
            value={engagement?.favorites ?? 0}
          />
          <MetricCard
            icon={<List className="w-5 h-5 text-blue-500" />}
            label="List Appearances"
            value={engagement?.reading_list_appearances ?? 0}
          />
          <MetricCard
            icon={<MessageCircle className="w-5 h-5 text-purple-500" />}
            label="Update Reactions"
            value={engagement?.update_reactions ?? 0}
          />
          <MetricCard
            icon={<UserPlus className="w-5 h-5 text-green-500" />}
            label="New Followers"
            value={engagement?.new_followers ?? 0}
          />
        </div>
      )}

      {/* Charts row */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Borrows chart */}
        <ChartSection title="Borrows" icon={BookOpen}>
          {borrowsQuery.isLoading ? (
            <div className="flex items-center justify-center h-48">
              <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : borrows && borrows.timeseries.length > 0 ? (
            <div>
              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-3">
                Total: <strong>{borrows.total}</strong> borrows this {borrows.period}
              </p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={borrows.timeseries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-lsc-border dark:text-earth-700" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    tick={{ fontSize: '0.6875rem' }}
                    stroke="currentColor"
                    className="text-lsc-dark/50 dark:text-lsc-cream/50"
                  />
                  <YAxis tick={{ fontSize: '0.6875rem' }} stroke="currentColor" className="text-lsc-dark/50 dark:text-lsc-cream/50" />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'var(--tw-bg-opacity, #fff)', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.75rem' }}
                    labelFormatter={(d) => new Date(d).toLocaleDateString()}
                  />
                  <Bar dataKey="count" fill="#e87b35" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-lsc-dark/50 dark:text-lsc-cream/50 text-center py-8">
              No borrow data for this period.
            </p>
          )}
        </ChartSection>

        {/* Followers chart */}
        <ChartSection title="Followers" icon={Users}>
          {followersQuery.isLoading ? (
            <div className="flex items-center justify-center h-48">
              <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
            </div>
          ) : followers && followers.timeseries.length > 0 ? (
            <div>
              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-3">
                Total followers: <strong>{followers.total}</strong>
              </p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={followers.timeseries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-lsc-border dark:text-earth-700" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    tick={{ fontSize: '0.6875rem' }}
                    stroke="currentColor"
                    className="text-lsc-dark/50 dark:text-lsc-cream/50"
                  />
                  <YAxis tick={{ fontSize: '0.6875rem' }} stroke="currentColor" className="text-lsc-dark/50 dark:text-lsc-cream/50" />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'var(--tw-bg-opacity, #fff)', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.75rem' }}
                    labelFormatter={(d) => new Date(d).toLocaleDateString()}
                  />
                  <Bar dataKey="count" fill="#4ade80" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-lsc-dark/50 dark:text-lsc-cream/50 text-center py-8">
              No follower data for this period.
            </p>
          )}
        </ChartSection>
      </div>

      {/* Earnings chart */}
      <ChartSection title="Earnings" icon={DollarSign}>
        {earningsQuery.isLoading ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
          </div>
        ) : earnings && earnings.timeseries.length > 0 ? (
          <div>
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-3">
              Total: <strong>${earnings.total.toFixed(2)}</strong> this {earnings.period}
            </p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={earnings.timeseries}>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-lsc-border dark:text-earth-700" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  tick={{ fontSize: '0.6875rem' }}
                  stroke="currentColor"
                  className="text-lsc-dark/50 dark:text-lsc-cream/50"
                />
                <YAxis
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fontSize: '0.6875rem' }}
                  stroke="currentColor"
                  className="text-lsc-dark/50 dark:text-lsc-cream/50"
                />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--tw-bg-opacity, #fff)', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '0.75rem' }}
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={((value: number) => [`$${value.toFixed(2)}`, 'Earnings']) as any}
                  labelFormatter={(d) => new Date(d).toLocaleDateString()}
                />
                <Bar dataKey="amount" fill="#a78bfa" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-lsc-dark/50 dark:text-lsc-cream/50 text-center py-8">
            No earnings data for this period.
          </p>
        )}
      </ChartSection>

      {/* Top books table */}
      <ChartSection title="Top Books" icon={TrendingUp}>
        <div className="flex gap-2 mb-4" role="group" aria-label={t('aria.indieAuthorAnalytics.sortTopBooksBy')}>
          {(['borrows', 'favorites', 'earnings'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setTopBookSort(s)}
              className={clsx(
                'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1',
                topBookSort === s
                  ? 'bg-lsc-orange text-white'
                  : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-earth-600'
              )}
            >
              <ArrowUpDown className="w-3 h-3" />
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {topBooksQuery.isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-lsc-cream dark:bg-earth-700 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : topBooks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-lsc-border dark:border-earth-700">
                  <th className="text-left py-2 px-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">#</th>
                  <th className="text-left py-2 px-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Book</th>
                  <th className="text-right py-2 px-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Borrows</th>
                  <th className="text-right py-2 px-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Favorites</th>
                  <th className="text-right py-2 px-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Rating</th>
                  <th className="text-right py-2 px-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Earnings</th>
                </tr>
              </thead>
              <tbody>
                {topBooks.map((book, i) => (
                  <tr
                    key={book.id}
                    className="border-b border-lsc-border/50 dark:border-earth-700/50 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50"
                  >
                    <td className="py-2.5 px-3 font-bold text-lsc-orange">{i + 1}</td>
                    <td className="py-2.5 px-3">
                      <Link
                        to={`/indie/book/${book.slug || book.id}`}
                        className="font-medium text-lsc-dark dark:text-lsc-cream hover:text-lsc-orange"
                      >
                        {book.title}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 text-right text-lsc-dark dark:text-lsc-cream">
                      {book.borrows.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right text-lsc-dark dark:text-lsc-cream">
                      {book.favorites.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right text-lsc-dark dark:text-lsc-cream">
                      {book.avg_rating ? book.avg_rating.toFixed(1) : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-lsc-orange">
                      ${book.earnings.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-lsc-dark/50 dark:text-lsc-cream/50 text-center py-8">
            No published books yet.
          </p>
        )}
      </ChartSection>

      {/* Event performance */}
      {events.length > 0 && (
        <ChartSection title="Event Performance" icon={Calendar}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-lsc-border dark:border-earth-700">
                  <th className="text-left py-2 px-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Event</th>
                  <th className="text-left py-2 px-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Date</th>
                  <th className="text-right py-2 px-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">RSVPs</th>
                  <th className="text-right py-2 px-3 font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Questions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr
                    key={event.event_id}
                    className="border-b border-lsc-border/50 dark:border-earth-700/50"
                  >
                    <td className="py-2.5 px-3 font-medium text-lsc-dark dark:text-lsc-cream">
                      {event.event_title}
                    </td>
                    <td className="py-2.5 px-3 text-lsc-dark/60 dark:text-lsc-cream/60">
                      {event.start_time
                        ? new Date(event.start_time).toLocaleDateString()
                        : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-lsc-dark dark:text-lsc-cream">
                      {event.rsvp_count}
                    </td>
                    <td className="py-2.5 px-3 text-right text-lsc-dark dark:text-lsc-cream">
                      {event.questions_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartSection>
      )}
    </div>
  
  )
}
