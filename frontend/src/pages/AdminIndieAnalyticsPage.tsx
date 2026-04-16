import { useQuery } from '@tanstack/react-query'
import { BarChart3, Users, BookOpen, TrendingUp, Loader2 } from 'lucide-react'
import { AdminShell } from '../components/shells/AdminShell';
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'

interface PlatformOverview {
  total_authors: number
  verified_authors: number
  total_ebooks: number
  approved_ebooks: number
  total_borrows: number
  active_borrows: number
  total_revenue: number
}

interface TopBook {
  id: number
  title: string
  author_pen_name: string
  borrow_count: number
}

interface TopAuthor {
  id: number
  pen_name: string
  ebook_count: number
  total_borrows: number
  total_earnings: number
}

interface Dashboard {
  overview: PlatformOverview
  top_books: TopBook[]
  top_authors: TopAuthor[]
}

export default function AdminIndieAnalyticsPage() {
  const { data, isLoading } = useQuery<Dashboard>({
    queryKey: ['indie-analytics-dashboard'],
    queryFn: () => api.get(`${API_BASE}/indie/admin/analytics/dashboard`),
    staleTime: 2 * 60_000,
  })

  const fmt = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const o = data?.overview

  const stats = [
    { label: 'Authors', value: o?.total_authors ?? 0, sub: `${o?.verified_authors ?? 0} verified`, icon: Users },
    { label: 'eBooks', value: o?.total_ebooks ?? 0, sub: `${o?.approved_ebooks ?? 0} approved`, icon: BookOpen },
    { label: 'Borrows', value: o?.total_borrows ?? 0, sub: `${o?.active_borrows ?? 0} active`, icon: TrendingUp },
    { label: 'Revenue', value: fmt(o?.total_revenue ?? 0), sub: 'all time', icon: BarChart3 },
  ]

  return (
    <AdminShell title="Indie Platform Analytics">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-lsc-header dark:text-earth-50 flex items-center gap-2">
          <BarChart3 className="h-6 w-6" /> Indie Platform Analytics
        </h1>

        {isLoading ? (
          <div className="text-center py-16"><Loader2 className="h-8 w-8 animate-spin mx-auto text-earth-600" /></div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {stats.map((s) => (
                <div key={s.label} className="bg-white dark:bg-earth-800 rounded-lg p-4 border border-earth-200 dark:border-earth-700">
                  <div className="flex items-center gap-2 text-sm text-earth-600 dark:text-earth-400">
                    <s.icon className="h-4 w-4" /> {s.label}
                  </div>
                  <div className="text-2xl font-bold text-lsc-header dark:text-earth-50 mt-1">{s.value}</div>
                  <div className="text-xs text-earth-600 mt-0.5">{s.sub}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Books */}
              <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
                <div className="px-4 py-3 border-b border-earth-200 dark:border-earth-700">
                  <h2 className="font-semibold text-lsc-header dark:text-earth-100 flex items-center gap-2">
                    <BookOpen className="h-4 w-4" /> Top Books
                  </h2>
                </div>
                {!data?.top_books.length ? (
                  <div className="text-center py-8 text-earth-600 text-sm">No data yet</div>
                ) : (
                  <div className="divide-y divide-earth-200 dark:divide-earth-700">
                    {data.top_books.map((b, i) => (
                      <div key={b.id} className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-earth-600 w-6">{i + 1}</span>
                          <div>
                            <div className="text-sm font-medium text-lsc-header dark:text-earth-100">{b.title}</div>
                            <div className="text-xs text-earth-600">{b.author_pen_name}</div>
                          </div>
                        </div>
                        <span className="text-sm font-medium text-lsc-blue">{b.borrow_count} borrows</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Top Authors */}
              <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
                <div className="px-4 py-3 border-b border-earth-200 dark:border-earth-700">
                  <h2 className="font-semibold text-lsc-header dark:text-earth-100 flex items-center gap-2">
                    <Users className="h-4 w-4" /> Top Authors
                  </h2>
                </div>
                {!data?.top_authors.length ? (
                  <div className="text-center py-8 text-earth-600 text-sm">No data yet</div>
                ) : (
                  <div className="divide-y divide-earth-200 dark:divide-earth-700">
                    {data.top_authors.map((a, i) => (
                      <div key={a.id} className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-earth-600 w-6">{i + 1}</span>
                          <div>
                            <div className="text-sm font-medium text-lsc-header dark:text-earth-100">{a.pen_name}</div>
                            <div className="text-xs text-earth-600">{a.ebook_count} books · {a.total_borrows} borrows</div>
                          </div>
                        </div>
                        <span className="text-sm font-medium text-sage-600">{fmt(a.total_earnings)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  )
}
