import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { BookOpen, Clock, Download, RotateCcw, Loader2, ExternalLink } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'
import { generateSlug } from '@/api/indie-catalog-api'
import { useTranslation} from '@/i18n'

interface ActiveBorrow {
  id: number
  ebook_id: number
  ebook_title: string
  ebook_cover_url: string | null
  author_pen_name: string
  borrowed_at: string
  due_at: string
  access_token: string
  status: string
  download_count: number
  max_downloads: number
}

export default function IndieMyBorrowsPage() {
  const { t } = useTranslation()
  const [now] = useState(() => Date.now())
  const queryClient = useQueryClient()

  const { data: borrows, isLoading } = useQuery<ActiveBorrow[]>({
    queryKey: ['indie-my-borrows'],
    queryFn: () => api.get(`${API_BASE}/indie/lending/borrows/active`),
    staleTime: 30_000,
  })

  const returnMutation = useMutation({
    mutationFn: (borrowId: number) =>
      api.post(`${API_BASE}/indie/lending/borrows/${borrowId}/return`, {}),
    onSuccess: () => {
      toast.success(t('toast.indieMyBorrows.bookReturned'))
      queryClient.invalidateQueries({ queryKey: ['indie-my-borrows'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('toast.indieMyBorrows.failedToReturnBook'))
    },
  })

  const daysLeft = (due: string) => {
    const d = Math.ceil((new Date(due).getTime() - now) / (1000 * 60 * 60 * 24))
    return d
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
          <BookOpen className="h-6 w-6" /> My Indie Books
        </h1>
        <Link to="/indie" className="text-sm text-lsc-blue hover:underline flex items-center gap-1">
          Browse more <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {isLoading ? (
        <div className="text-center py-16">
          <Loader2 className="h-8 w-8 motion-safe:animate-spin mx-auto text-lsc-dark/50 dark:text-lsc-cream/50" />
        </div>
      ) : !borrows?.length ? (
        <div className="text-center py-16 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
          <BookOpen className="h-12 w-12 mx-auto text-earth-300 dark:text-earth-600 mb-4" />
          <p className="text-earth-600 dark:text-earth-400 mb-2">{t('indieMyBorrows.noBorrowedIndieBooks')}</p>
          <Link to="/indie" className="text-lsc-blue hover:underline text-sm">
            Discover indie books to borrow
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {borrows.map((b) => {
            const days = daysLeft(b.due_at)
            const overdue = days < 0
            const urgent = days >= 0 && days <= 2

            return (
              <div key={b.id} className="flex gap-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-4">
                {b.ebook_cover_url ? (
                  <img
                    src={b.ebook_cover_url}
                    alt={b.ebook_title}
                    className="w-16 h-24 object-cover rounded-lg shrink-0"
                  />
                ) : (
                  <div className="w-16 h-24 bg-earth-100 dark:bg-earth-700 rounded-lg shrink-0 flex items-center justify-center">
                    <BookOpen className="h-6 w-6 text-earth-600" />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <Link
                    to={`/indie/book/${generateSlug(b.ebook_title, b.ebook_id)}`}
                    className="font-medium text-lsc-dark dark:text-lsc-cream hover:text-lsc-blue truncate block"
                    title={b.ebook_title}
                  >
                    {b.ebook_title}
                  </Link>
                  <p className="text-sm text-earth-600 dark:text-earth-400">{b.author_pen_name}</p>

                  <div className="flex items-center gap-4 mt-2 text-xs">
                    <span className="flex items-center gap-1 text-earth-600">
                      <Clock className="h-3 w-3" />
                      {overdue ? (
                        <span className="text-red-600 dark:text-red-400 font-medium">Overdue by {Math.abs(days)} day{Math.abs(days) !== 1 ? 's' : ''}</span>
                      ) : urgent ? (
                        <span className="text-amber-600 dark:text-amber-400 font-medium">Due in {days} day{days !== 1 ? 's' : ''}</span>
                      ) : (
                        <span>{days} day{days !== 1 ? 's' : ''} left</span>
                      )}
                    </span>
                    <span className="text-earth-600">
                      {b.download_count}/{b.max_downloads} downloads
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                  {b.download_count < b.max_downloads && (
                    <button
                      onClick={async () => {
                        try {
                          const resp = await fetch(`${API_BASE}/indie/lending/download/${b.access_token}`, {
                            credentials: 'include',
                          })
                          if (!resp.ok) {
                            const err = await resp.json().catch(() => null)
                            throw new Error(err?.detail || 'Download failed')
                          }
                          const blob = await resp.blob()
                          const url = URL.createObjectURL(blob)
                          const a = document.createElement('a')
                          a.href = url
                          a.download = `${b.ebook_title}.epub`
                          a.click()
                          URL.revokeObjectURL(url)
                          toast.success(t('toast.indieMyBorrows.downloadStarted'))
                        } catch (err) {
                          toast.error(err instanceof Error ? err.message : t('toast.myEbooks.downloadFailed'))
                        }
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs bg-lsc-blue text-white rounded-lg hover:bg-lsc-blue/90"
                    >
                      <Download className="h-3 w-3" /> Read
                    </button>
                  )}
                  <button
                    onClick={() => returnMutation.mutate(b.id)}
                    disabled={returnMutation.isPending}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs border border-lsc-border dark:border-earth-600 rounded-lg hover:bg-earth-50 dark:hover:bg-earth-750 text-earth-600 dark:text-earth-400"
                  >
                    {returnMutation.isPending && returnMutation.variables === b.id ? (
                      <Loader2 className="h-3 w-3 motion-safe:animate-spin" />
                    ) : (
                      <RotateCcw className="h-3 w-3" />
                    )} Return
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// Embeddable version for Account page tab
export function IndieBorrowsTab() {
  const { t } = useTranslation();
  const [now] = useState(() => Date.now())
  const queryClient = useQueryClient()

  const { data: borrows, isLoading } = useQuery<ActiveBorrow[]>({
    queryKey: ['indie-my-borrows'],
    queryFn: () => api.get(`${API_BASE}/indie/lending/borrows/active`),
    staleTime: 30_000,
  })

  const returnMutation = useMutation({
    mutationFn: (borrowId: number) =>
      api.post(`${API_BASE}/indie/lending/borrows/${borrowId}/return`, {}),
    onSuccess: () => {
      toast.success(t('toast.indieMyBorrows.bookReturned'))
      queryClient.invalidateQueries({ queryKey: ['indie-my-borrows'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : t('toast.indieMyBorrows.failedToReturnBook'))
    },
  })

  const daysLeft = (due: string) => {
    const d = Math.ceil((new Date(due).getTime() - now) / (1000 * 60 * 60 * 24))
    return d
  }

  if (isLoading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" /></div>
  }

  if (!borrows?.length) {
    return (
      <div className="text-center py-12">
        <BookOpen className="h-10 w-10 mx-auto text-earth-300 dark:text-earth-600 mb-3" />
        <p className="text-earth-600 dark:text-earth-400 mb-2">{t('indieMyBorrows.noBorrowedIndieBooks2')}</p>
        <Link to="/indie" className="text-lsc-blue hover:underline text-sm">Browse indie catalog</Link>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream">Indie Books</h2>
        <Link to="/indie/my-borrows" className="text-sm text-lsc-blue hover:underline">View all</Link>
      </div>
      <div className="space-y-3">
        {borrows.map((b) => {
          const days = daysLeft(b.due_at)
          const overdue = days < 0
          return (
    
            <div key={b.id} className="flex items-center gap-3 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-3">
              {b.ebook_cover_url ? (
                <img src={b.ebook_cover_url} alt={`Cover of ${b.ebook_title}`} className="w-10 h-14 object-cover rounded shrink-0" />
              ) : (
                <div className="w-10 h-14 bg-earth-100 dark:bg-earth-700 rounded shrink-0 flex items-center justify-center">
                  <BookOpen className="h-4 w-4 text-earth-600" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <Link to={`/indie/book/${generateSlug(b.ebook_title, b.ebook_id)}`} className="text-sm font-medium text-lsc-dark dark:text-lsc-cream hover:text-lsc-blue truncate block" title={b.ebook_title}>
                  {b.ebook_title}
                </Link>
                <p className="text-xs text-earth-600">{b.author_pen_name}</p>
                <p className={`text-xs mt-0.5 ${overdue ? 'text-red-600 dark:text-red-400' : 'text-earth-600'}`}>
                  {overdue ? `Overdue by ${Math.abs(days)}d` : `${days}d left`}
                </p>
              </div>
              <button
                onClick={() => returnMutation.mutate(b.id)}
                disabled={returnMutation.isPending}
                className="text-xs px-2 py-1 border border-lsc-border dark:border-earth-600 rounded hover:bg-earth-50 dark:hover:bg-earth-750 flex items-center gap-1"
              >
                {returnMutation.isPending && returnMutation.variables === b.id ? (
                  <Loader2 className="h-3 w-3 motion-safe:animate-spin" />
                ) : (
                  <RotateCcw className="h-3 w-3" />
                )} Return
              </button>
            </div>
          
  )
        })}
      </div>
    </div>
  )
}
