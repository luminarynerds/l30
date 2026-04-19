/**
 * Indie My Subscription Page
 * Shows the user's current ebook access card subscription and management controls.
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { CreditCard, Loader2, AlertCircle, RefreshCw, XCircle, CheckCircle, BookOpen } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import ConfirmDialog from '@/components/ConfirmDialog'
import { fetchApi, isApiError } from '@/lib/api-client'
import { t } from '@/i18n'

interface EbookAccessCard {
  id: number
  card_number: string
  tier: string
  status: string
  annual_fee: number
  starts_at: string
  expires_at: string
  max_concurrent_borrows: number
  max_monthly_borrows: number
  borrows_this_month: number
  total_borrows: number
  auto_renew: boolean
  can_borrow: boolean
  created_at: string
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function statusBadge(status: string): string {
  switch (status) {
    case 'active':
      return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
    case 'cancelled':
      return 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
    case 'expired':
      return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
    default:
      return 'bg-earth-100 dark:bg-earth-700 text-earth-600 dark:text-earth-400'
  }
}

export default function IndieMySubscriptionPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [now] = useState(() => Date.now())

  const {
    data: card,
    isLoading,
    isError,
  } = useQuery<EbookAccessCard | null>({
    queryKey: ['ebook-access-card', 'my-card'],
    queryFn: async () => {
      try {
        return await fetchApi<EbookAccessCard>('/ebook-access-cards/my-card')
      } catch (error) {
        if (isApiError(error) && error.status === 404) return null
        throw error
      }
    },
    enabled: !!user,
    retry: false,
  })

  const cancelMutation = useMutation({
    mutationFn: () =>
      fetchApi<{ message: string; expires_at: string }>(
        '/ebook-access-cards/my-card/cancel',
        { method: 'POST' }
      ),
    onSuccess: () => {
      toast.success(t('toast.indieMySubscription.subscriptionCancelledAccessRemainsUntil'))
      queryClient.invalidateQueries({ queryKey: ['ebook-access-card'] })
    },
    onError: () => {
      toast.error(t('toast.indieMySubscription.failedToCancelSubscriptionPlease'))
    },
  })

  const renewMutation = useMutation({
    mutationFn: () =>
      fetchApi<EbookAccessCard>('/ebook-access-cards/my-card/renew', {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: () => {
      toast.success(t('toast.indieMySubscription.subscriptionRenewedSuccessfully'))
      queryClient.invalidateQueries({ queryKey: ['ebook-access-card'] })
    },
    onError: () => {
      toast.error(t('toast.indieMySubscription.failedToRenewSubscriptionPlease'))
    },
  })

  // Not logged in
  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Sign In Required
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          Please sign in to view your subscription.
        </p>
        <Link
          to="/login"
          className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
        >
          Sign In
        </Link>
      </div>
    )
  }

  // Loading
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
      </div>
    )
  }

  // No active card (404 from backend)
  if (isError || !card) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <CreditCard className="w-16 h-16 mx-auto mb-4 text-lsc-orange/40" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          No Active Subscription
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          You don't have an active eBook access card yet. Subscribe to start borrowing indie eBooks.
        </p>
        <Link
          to="/indie/vault/subscribe"
          className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 font-medium"
        >
          <BookOpen className="w-5 h-5" />
          Get Your Indie Card
        </Link>
      </div>
    )
  }

  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(card.expires_at).getTime() - now) / (1000 * 60 * 60 * 24))
  )

  return (
    
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div>
        <Link
          to="/indie"
          className="text-sm text-lsc-orange hover:underline mb-2 inline-block"
        >
          &larr; Back to Catalog
        </Link>
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-3">
          <CreditCard className="w-8 h-8 text-lsc-orange" />
          My Subscription
        </h1>
      </div>

      {/* Card Details */}
      <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 overflow-hidden">
        {/* Card Header */}
        <div className="bg-gradient-to-r from-lsc-orange to-lsc-orange/80 px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-white/80 text-sm font-medium">Ebook Access Card</p>
            <p className="text-white text-xl font-mono font-bold tracking-wider">
              {card.card_number}
            </p>
          </div>
          <div className="text-right">
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${statusBadge(card.status)}`}>
              {card.status.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-6 space-y-6">
          {/* Plan and Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-earth-600 dark:text-earth-400 uppercase tracking-wider mb-1">Plan</p>
              <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                Indie Card
              </p>
            </div>
            <div>
              <p className="text-xs text-earth-600 dark:text-earth-400 uppercase tracking-wider mb-1">Annual Fee</p>
              <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                ${card.annual_fee.toFixed(2)}/yr
              </p>
            </div>
            <div>
              <p className="text-xs text-earth-600 dark:text-earth-400 uppercase tracking-wider mb-1">Total Borrows</p>
              <p className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                {card.total_borrows}
              </p>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4 border-t border-earth-200 dark:border-earth-700 pt-4">
            <div>
              <p className="text-xs text-earth-600 dark:text-earth-400 uppercase tracking-wider mb-1">Start Date</p>
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                {formatDate(card.starts_at)}
              </p>
            </div>
            <div>
              <p className="text-xs text-earth-600 dark:text-earth-400 uppercase tracking-wider mb-1">Expires</p>
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                {formatDate(card.expires_at)}
                <span className="text-xs text-earth-600 dark:text-earth-400 ml-2">
                  ({daysLeft} day{daysLeft !== 1 ? 's' : ''} left)
                </span>
              </p>
            </div>
          </div>

          {/* This Month */}
          <div className="border-t border-earth-200 dark:border-earth-700 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-earth-600 dark:text-earth-400 uppercase tracking-wider">
                This Month
              </p>
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                {card.borrows_this_month} borrow{card.borrows_this_month !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Can Borrow Status */}
          <div className="flex items-center gap-2 border-t border-earth-200 dark:border-earth-700 pt-4">
            {card.can_borrow ? (
              <>
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                <span className="text-sm font-medium text-green-700 dark:text-green-400">
                  You can borrow ebooks
                </span>
              </>
            ) : (
              <>
                <XCircle className="w-5 h-5 text-red-500 dark:text-red-400" />
                <span className="text-sm font-medium text-red-600 dark:text-red-400">
                  Borrow limit reached for this month
                </span>
              </>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="px-6 pb-6 flex flex-wrap gap-3">
          {card.status === 'active' && (
            <button
              onClick={() => setConfirmOpen(true)}
              disabled={cancelMutation.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
            >
              {cancelMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4" />
              )}
              Cancel Subscription
            </button>
          )}

          {(card.status === 'cancelled' || card.status === 'expired') && (
            <button
              onClick={() => renewMutation.mutate()}
              disabled={renewMutation.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50"
            >
              {renewMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Renew Subscription
            </button>
          )}

          <Link
            to="/indie"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-earth-300 dark:border-earth-600 text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-earth-50 dark:hover:bg-earth-750"
          >
            <BookOpen className="w-4 h-4" />
            Browse Catalog
          </Link>
        </div>
      </div>
      <ConfirmDialog isOpen={confirmOpen} title="Cancel subscription?" message="Are you sure you want to cancel your subscription?" confirmText="Cancel Subscription" confirmVariant="warning" onConfirm={() => { cancelMutation.mutate(); setConfirmOpen(false) }} onCancel={() => setConfirmOpen(false)} />
    </div>
  
  )
}
