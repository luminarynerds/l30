/**
 * Smart CTA panel for indie ebook detail page.
 * Renders different actions based on patron type and buy-now status.
 */
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  BookMarked,
  CheckCircle,
  Clock,
  Heart,
  Loader2,
  ShoppingCart,
} from 'lucide-react'
import { useTranslation } from '@/i18n'
import { useAuth } from '@/contexts/AuthContext'
import {
  borrowEbook,
  joinWaitlist,
  getPatronType,
  getBuyNowStatus,
  purchaseDigitalAccess,
  type IndieEbookPublic,
} from '@/api/domains/content/indie-api'
import toast from 'react-hot-toast'

interface EbookActionPanelProps {
  book: IndieEbookPublic
}

export default function EbookActionPanel({ book }: EbookActionPanelProps) {
  const { t } = useTranslation()
  const { user } = useAuth()

  const isAvailable = (book.available_copies ?? 0) > 0

  // Get UTM params from URL
  const searchParams = new URLSearchParams(window.location.search)
  const utmSource = searchParams.get('utm_source') || 'direct'
  const utmMedium = searchParams.get('utm_medium') || 'web'
  const utmCampaign = searchParams.get('utm_campaign') || ''

  const patronQuery = useQuery({
    queryKey: ['indie', 'patron-type'],
    queryFn: getPatronType,
  })

  const buyNowQuery = useQuery({
    queryKey: ['indie', 'buy-now-status', book.id],
    queryFn: () => getBuyNowStatus(book.id),
  })

  const borrowMutation = useMutation({
    mutationFn: borrowEbook,
    onSuccess: () => toast.success(t('indieBookDetail.borrowSuccess')),
    onError: (error: Error) => toast.error(error.message || 'Failed to borrow ebook'),
  })

  const waitlistMutation = useMutation({
    mutationFn: joinWaitlist,
    onSuccess: () => toast.success(t('indieBookDetail.holdSuccess')),
    onError: (error: Error) => toast.error(error.message || 'Failed to join waitlist'),
  })

  const purchaseMutation = useMutation({
    mutationFn: () => purchaseDigitalAccess(book.id, utmSource, utmMedium, utmCampaign),
    onSuccess: (data) => {
      const serial = data.collectible_card_serial ? ` Collectible card: ${data.collectible_card_serial}` : ''
      toast.success(`Purchase complete!${serial}`)
    },
    onError: (error: Error) => toast.error(error.message || 'Purchase failed'),
  })

  const isLoading = patronQuery.isLoading || buyNowQuery.isLoading
  const patronType = patronQuery.data?.patron_type ?? 'anonymous'
  const showBuyNow = buyNowQuery.data?.show_buy_now ?? false
  const price = buyNowQuery.data?.price ?? 20

  if (isLoading) {
    return (
      <div className="bg-brand-cream dark:bg-earth-800 rounded-xl p-4 flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-brand-accent" />
      </div>
    )
  }

  return (
    <div className="bg-brand-cream dark:bg-earth-800 rounded-xl p-4">
      {/* Availability status */}
      <div className="flex items-center justify-between mb-3">
        {isAvailable ? (
          <span className="flex items-center gap-2 text-green-600 dark:text-green-400 font-medium">
            <CheckCircle className="w-5 h-5" />
            {t('indieBookDetail.availableNow')}
          </span>
        ) : (
          <span className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-medium">
            <Clock className="w-5 h-5" />
            {t('indieBookDetail.allCopiesOut')}
          </span>
        )}
        <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
          {book.available_copies}/{book.total_copies} {t('indieBookDetail.copies')}
        </span>
      </div>

      {/* CTA buttons — vary by patron type */}
      {patronType === 'resident_cardholder' && (
        <>
          {isAvailable ? (
            <button
              onClick={() => borrowMutation.mutate(book.id)}
              disabled={borrowMutation.isPending}
              className="w-full py-3 bg-brand-accent text-white rounded-xl font-medium hover:bg-brand-accent/90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {borrowMutation.isPending ? (
                <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
              ) : (
                <BookMarked className="w-5 h-5" />
              )}
              {t('indieBookDetail.borrowFor', { days: String(book.borrow_duration_days) })}
            </button>
          ) : (
            <button
              onClick={() => waitlistMutation.mutate(book.id)}
              disabled={waitlistMutation.isPending}
              className="w-full py-3 border-2 border-brand-accent text-brand-accent rounded-xl font-medium hover:bg-brand-accent/10 disabled:opacity-50"
            >
              {t('indieBookDetail.placeHold')}
            </button>
          )}

          {/* Secondary: Support the Author (only when Buy Now triggered and not available) */}
          {showBuyNow && !isAvailable && (
            <button
              onClick={() => purchaseMutation.mutate()}
              disabled={purchaseMutation.isPending}
              className="w-full mt-3 py-2.5 text-sm border border-green-600/30 text-green-700 dark:text-green-400 rounded-xl hover:bg-green-50 dark:hover:bg-green-900/10 flex items-center justify-center gap-2"
            >
              <Heart className="w-4 h-4" />
              {t('indieBookDetail.supportTheAuthor', { price: String(price) })}
            </button>
          )}
        </>
      )}

      {patronType === 'out_of_county_subscriber' && (
        <>
          {isAvailable ? (
            <button
              onClick={() => borrowMutation.mutate(book.id)}
              disabled={borrowMutation.isPending}
              className="w-full py-3 bg-brand-accent text-white rounded-xl font-medium hover:bg-brand-accent/90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {borrowMutation.isPending ? (
                <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
              ) : (
                <BookMarked className="w-5 h-5" />
              )}
              {t('indieBookDetail.borrowFor', { days: String(book.borrow_duration_days) })}
            </button>
          ) : (
            <>
              <button
                onClick={() => waitlistMutation.mutate(book.id)}
                disabled={waitlistMutation.isPending}
                className="w-full py-3 border-2 border-brand-accent text-brand-accent rounded-xl font-medium hover:bg-brand-accent/10 disabled:opacity-50"
              >
                {t('indieBookDetail.placeHold')}
              </button>
              {showBuyNow && (
                <button
                  onClick={() => purchaseMutation.mutate()}
                  disabled={purchaseMutation.isPending}
                  className="w-full mt-3 py-3 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {t('indieBookDetail.buyNow', { price: String(price) })}
                </button>
              )}
            </>
          )}
        </>
      )}

      {(patronType === 'anonymous' || patronType === 'authenticated_visitor') && (
        <>
          {showBuyNow ? (
            <>
              <button
                onClick={() => {
                  if (!user) {
                    toast.error('Please sign in to purchase')
                    return
                  }
                  purchaseMutation.mutate()
                }}
                disabled={purchaseMutation.isPending}
                className="w-full py-3 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {purchaseMutation.isPending ? (
                  <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                ) : (
                  <ShoppingCart className="w-5 h-5" />
                )}
                {t('indieBookDetail.buyNow', { price: String(price) })}
              </button>
              <Link
                to="/indie/vault/subscribe"
                className="w-full mt-3 py-2.5 text-sm border border-brand-accent text-brand-accent rounded-xl font-medium text-center hover:bg-brand-accent/10 block"
              >
                {t('indieBookDetail.subscribeForAccess')}
              </Link>
            </>
          ) : (
            <Link
              to="/login"
              className="block w-full py-3 bg-brand-accent text-white rounded-xl font-medium text-center hover:bg-brand-accent/90"
            >
              {t('indieBookDetail.signInToBorrow')}
            </Link>
          )}
        </>
      )}
    </div>
  )
}
