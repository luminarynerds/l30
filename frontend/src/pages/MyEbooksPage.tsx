/**
 * My Ebooks Page
 * View active ebook checkouts from MetisLib
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  Loader2,
  Clock,
  Download,
  RotateCcw,
  Library,
  ArrowLeft,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import { getMyMetisLibCheckouts, returnMetisLibEbook, type MetisLibCheckout } from '@/api/domains/catalog/metislib-api'

function CheckoutCard({ checkout, onReturn, isReturning }: { checkout: MetisLibCheckout; onReturn: (accessId: number) => void; isReturning: boolean }): React.ReactElement {
  const [coverFailed, setCoverFailed] = useState(false)
  const daysLeft = checkout.expires_at
    ? Math.max(0, Math.ceil((new Date(checkout.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm p-4 flex gap-4">
      {/* Cover */}
      <div className="w-16 h-24 bg-brand-cream dark:bg-brand-surface rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
        {checkout.cover_url && !coverFailed ? (
          <img
            src={checkout.cover_url}
            alt={`Cover of ${checkout.title}`}
            className="w-full h-full object-cover"
            onError={() => setCoverFailed(true)}
          />
        ) : (
          <BookOpen className="w-6 h-6 text-brand-accent/30" aria-hidden="true" />
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <Link to={`/ebooks/${checkout.ebook_id}`} className="hover:text-brand-accent transition-colors">
          <h3 className="font-serif font-semibold text-brand-dark dark:text-brand-cream truncate">
            {checkout.title}
          </h3>
        </Link>
        <p className="text-sm text-earth-500 dark:text-earth-400 truncate">
          {checkout.author_name}
        </p>

        <div className="flex items-center gap-3 mt-2 flex-wrap">
          <span className="text-xs px-2 py-0.5 rounded bg-earth-100 text-earth-600 dark:bg-earth-700 dark:text-earth-300 uppercase">
            {checkout.format}
          </span>
          {daysLeft !== null && (
            <span className={clsx(
              'flex items-center gap-1 text-xs',
              daysLeft <= 3 ? 'text-red-600 dark:text-red-400' : 'text-earth-500 dark:text-earth-400'
            )}>
              <Clock className="w-3 h-3" />
              {daysLeft === 0 ? 'Expires today' : `${daysLeft} day${daysLeft !== 1 ? 's' : ''} left`}
            </span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 items-end">
        {checkout.download_url && (
          <a
            href={checkout.download_url}
            className="flex items-center gap-1.5 px-3 py-2 bg-brand-accent text-white rounded-lg text-sm font-medium hover:bg-brand-accent/90 transition-colors"
          >
            <Download className="w-4 h-4" />
            Read
          </a>
        )}
        <button
          onClick={() => onReturn(checkout.access_id)}
          disabled={isReturning}
          className="flex items-center gap-1 px-3 py-1.5 text-xs border border-earth-300 dark:border-earth-600 rounded-lg hover:bg-earth-50 dark:hover:bg-earth-750 text-earth-600 dark:text-earth-400"
        >
          <RotateCcw className="w-3 h-3" /> Return
        </button>
      </div>
    </div>
  )
}

export default function MyEbooksPage(): React.ReactElement {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: checkouts, isLoading, error } = useQuery({
    queryKey: ['metislib-checkouts'],
    queryFn: getMyMetisLibCheckouts,
    enabled: !!user,
  })

  const returnMutation = useMutation({
    mutationFn: (accessId: number) => returnMetisLibEbook(accessId),
    onSuccess: () => {
      toast.success('Ebook returned')
      queryClient.invalidateQueries({ queryKey: ['metislib-checkouts'] })
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : 'Failed to return ebook')
    },
  })

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <BookOpen className="w-16 h-16 text-earth-300 dark:text-earth-600 mx-auto mb-4" />
        <h1 className="font-serif text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">
          My Ebooks
        </h1>
        <p className="text-earth-500 dark:text-earth-400 mb-4">
          Sign in to view your borrowed ebooks.
        </p>
        <Link to="/login" className="text-brand-accent hover:underline">
          Sign in
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <nav className="text-sm text-earth-500 dark:text-earth-400 mb-2">
            <Link to="/ebooks" className="flex items-center gap-1 hover:text-brand-accent transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Ebooks
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Library className="w-7 h-7 text-brand-accent" />
            <h1 className="font-serif text-2xl font-bold text-brand-dark dark:text-brand-cream">
              My Ebooks
            </h1>
          </div>
        </div>
        <Link
          to="/ebooks"
          className="text-sm text-brand-accent hover:underline"
        >
          Browse more
        </Link>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-brand-accent animate-spin" />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="text-center py-20">
          <p className="text-earth-500 dark:text-earth-400">
            Unable to load your ebooks. Please try again later.
          </p>
        </div>
      )}

      {/* Checkouts list */}
      {checkouts && checkouts.length > 0 && (
        <div className="space-y-3">
          {checkouts.map((checkout) => (
            <CheckoutCard
              key={checkout.access_id}
              checkout={checkout}
              onReturn={(id) => returnMutation.mutate(id)}
              isReturning={returnMutation.isPending}
            />
          ))}
        </div>
      )}

      {/* Empty */}
      {checkouts && checkouts.length === 0 && (
        <div className="text-center py-20">
          <BookOpen className="w-12 h-12 text-earth-300 dark:text-earth-600 mx-auto mb-4" />
          <h3 className="font-serif text-lg text-brand-dark dark:text-brand-cream mb-1">
            No ebooks checked out
          </h3>
          <p className="text-earth-500 dark:text-earth-400 mb-4">
            Browse our digital collection and borrow something to read.
          </p>
          <Link
            to="/ebooks"
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            Browse Ebooks
          </Link>
        </div>
      )}
    </div>
  )
}
