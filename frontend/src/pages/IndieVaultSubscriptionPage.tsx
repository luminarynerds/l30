/**
 * Indie Vault Subscription Purchase
 * Single-plan purchase flow: $35/year flat, unlimited reading
 */
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import {
  CreditCard,
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowLeft,
  BookOpen,
  Users,
  Zap,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/i18n'

const PLAN = {
  id: 'standard',
  price: 35,
  features: [
    'unlimitedBorrows',
    'tenConcurrentBorrows',
    'accessToIndieCatalog',
    'prioritySupport',
    'monthlyReadingDigest',
    'earlyAccessToNewBooks',
  ],
}

export default function IndieVaultSubscriptionPage(): React.ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()

  const purchaseMutation = useMutation({
    mutationFn: async () => {
      const { fetchApi } = await import('@/lib/api-client')
      return fetchApi<{ card_number: string; annual_fee: number }>('/ebook-access-cards/purchase', {
        method: 'POST',
        body: JSON.stringify({ tier: PLAN.id }),
      })
    },
    onSuccess: () => {
      toast.success(t('indieVaultSubscription.subscriptionCreatedCheckYourEmail'))
      navigate('/indie/vault/my-subscription')
    },
    onError: () => {
      toast.error(t('indieVaultSubscription.failedToCreateSubscriptionPlease'))
    },
  })

  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieVaultSubscription.signInRequired')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          {t('indieVaultSubscription.signInToSubscribe')}
        </p>
        <Link
          to="/login"
          className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
        >
          {t('indieVaultSubscription.signIn')}
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <Link
          to="/indie"
          className="inline-flex items-center gap-2 text-lsc-orange hover:underline text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('indieVaultSubscription.backToCatalog')}
        </Link>

        <h1 className="text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          {t('indieVaultSubscription.ebookAccessSubscription')}
        </h1>

        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70 max-w-2xl mx-auto">
          {t('indieVaultSubscription.subscriptionDescription')}
        </p>

        <div className="flex justify-center gap-8 pt-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-lsc-orange" />
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              {t('indieVaultSubscription.growingIndieCatalog')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-lsc-orange" />
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              {t('indieVaultSubscription.supportIndieAuthors')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-lsc-orange" />
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              {t('indieVaultSubscription.digitalDelivery')}
            </span>
          </div>
        </div>
      </div>

      {/* Single Plan Card */}
      <div className="rounded-xl border-2 border-lsc-orange bg-lsc-orange/5 dark:bg-lsc-orange/10 p-8 text-center space-y-6">
        <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
          {t('indieVaultSubscription.indieCard')}
        </h2>

        <div>
          <span className="text-5xl font-bold text-lsc-orange">${PLAN.price}</span>
          <span className="text-lsc-dark/60 dark:text-lsc-cream/60 ml-2 text-lg">{t('indieVaultSubscription.perYear')}</span>
        </div>

        <div className="max-w-sm mx-auto space-y-3 text-left">
          {PLAN.features.map((featureKey, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
              <span className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                {t(`indieVaultSubscription.${featureKey}`)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Purchase Section */}
      <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-6 space-y-4">
        <div className="space-y-3 border-b border-lsc-border dark:border-earth-700 pb-4">
          <div className="flex justify-between">
            <span className="text-lsc-dark dark:text-lsc-cream">{t('indieVaultSubscription.plan')}</span>
            <span className="font-semibold text-lsc-dark dark:text-lsc-cream">
              {t('indieVaultSubscription.indieCard')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-lsc-dark dark:text-lsc-cream">{t('indieVaultSubscription.duration')}</span>
            <span className="font-semibold text-lsc-dark dark:text-lsc-cream">
              {t('indieVaultSubscription.oneYear')}
            </span>
          </div>
        </div>

        <div className="flex justify-between items-center">
          <span className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
            {t('indieVaultSubscription.total')}
          </span>
          <span className="text-2xl font-bold text-lsc-orange">
            ${PLAN.price}.00
          </span>
        </div>

        {/* Info Box */}
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4 text-sm">
          <p className="text-earth-800 dark:text-lsc-orange-light/80">
            <strong>{t('indieVaultSubscription.securePayment')}</strong> {t('indieVaultSubscription.securePaymentDescription')}
          </p>
        </div>

        {/* Purchase Button */}
        <button
          onClick={() => purchaseMutation.mutate()}
          disabled={purchaseMutation.isPending}
          className={`w-full py-4 rounded-lg font-semibold text-white flex items-center justify-center gap-2 transition-colors ${
            purchaseMutation.isPending
              ? 'bg-lsc-orange/50 cursor-not-allowed'
              : 'bg-lsc-orange hover:bg-lsc-orange/90'
          }`}
        >
          {purchaseMutation.isPending ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              {t('indieVaultSubscription.processing')}
            </>
          ) : (
            <>
              <CreditCard className="w-5 h-5" />
              {t('indieVaultSubscription.purchaseSubscription')}
            </>
          )}
        </button>

        {/* Terms */}
        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 text-center">
          {t('indieVaultSubscription.byPurchasingYouAgree')}{' '}
          <Link to="/terms" className="underline hover:no-underline">
            {t('indieVaultSubscription.termsOfService')}
          </Link>{' '}
          {t('indieVaultSubscription.and')}{' '}
          <Link to="/privacy" className="underline hover:no-underline">
            {t('indieVaultSubscription.privacyPolicy')}
          </Link>
        </p>
      </div>
    </div>
  )
}
