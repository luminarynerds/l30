/**
 * Indie Vault Subscription Purchase
 * Purchase flow for ebook access cards
 */
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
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
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/i18n'

interface SubscriptionTier {
  id: string
  name: string
  price: number
  monthly_borrow_limit: number
  concurrent_borrow_limit: number
  featureKeys: string[]
  popular?: boolean
}

const TIERS: SubscriptionTier[] = [
  {
    id: 'basic',
    name: 'Basic',
    price: 25,
    monthly_borrow_limit: 5,
    concurrent_borrow_limit: 2,
    featureKeys: [
      'borrowsPerMonth',
      'concurrentBorrows',
      'accessToIndieCatalog',
      'emailSupport',
    ],
  },
  {
    id: 'standard',
    name: 'Standard',
    price: 35,
    monthly_borrow_limit: 15,
    concurrent_borrow_limit: 5,
    featureKeys: [
      'borrowsPerMonth',
      'concurrentBorrows',
      'accessToIndieCatalog',
      'prioritySupport',
      'monthlyReadingDigest',
    ],
    popular: true,
  },
  {
    id: 'unlimited',
    name: 'Unlimited',
    price: 50,
    monthly_borrow_limit: -1, // -1 = unlimited
    concurrent_borrow_limit: 10,
    featureKeys: [
      'unlimitedBorrows',
      'concurrentBorrows',
      'accessToIndieCatalog',
      'prioritySupport',
      'monthlyDigestAndStats',
      'earlyAccessToNewBooks',
    ],
  },
]

function getFeatureText(
  t: (key: string, opts?: Record<string, unknown>) => string,
  key: string,
  tier: SubscriptionTier
): string {
  const ns = 'indieVaultSubscription'
  if (key === 'borrowsPerMonth') {
    return t(`${ns}.${key}`, { count: tier.monthly_borrow_limit })
  }
  if (key === 'concurrentBorrows') {
    return t(`${ns}.${key}`, { count: tier.concurrent_borrow_limit })
  }
  return t(`${ns}.${key}`)
}

function TierCard({
  tier,
  isSelected,
  onSelect,
}: {
  tier: SubscriptionTier
  isSelected: boolean
  onSelect: () => void
}) {
  const { t } = useTranslation()
  return (
    <div
      onClick={onSelect}
      className={clsx(
        'relative rounded-xl p-6 cursor-pointer transition-all border-2',
        isSelected
          ? 'border-brand-accent bg-brand-accent/5 dark:bg-brand-accent/10'
          : 'border-brand-border dark:border-earth-600 hover:border-brand-accent'
      )}
    >
      {tier.popular && (
        <div className="absolute -top-3 left-6 bg-brand-accent text-white px-3 py-1 rounded-full text-xs font-semibold">
          {t('indieVaultSubscription.mostPopular')}
        </div>
      )}

      <h3 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">
        {tier.name}
      </h3>

      <div className="mb-4">
        <span className="text-4xl font-bold text-brand-accent">${tier.price}</span>
        <span className="text-brand-dark/60 dark:text-brand-cream/60 ml-2">{t('indieVaultSubscription.perYear')}</span>
      </div>

      <div className="space-y-3 mb-6">
        {tier.featureKeys.map((featureKey, idx) => (
          <div key={idx} className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
            <span className="text-sm text-brand-dark/80 dark:text-brand-cream/80">
              {getFeatureText(t, featureKey, tier)}
            </span>
          </div>
        ))}
      </div>

      <div className={clsx(
        'py-2 px-4 rounded-lg font-medium text-center',
        isSelected
          ? 'bg-brand-accent text-white'
          : 'bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream'
      )}>
        {isSelected ? t('indieVaultSubscription.selected') : t('indieVaultSubscription.choosePlan')}
      </div>
    </div>
  )
}

export default function IndieVaultSubscriptionPage(): React.ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [selectedTier, setSelectedTier] = useState<string>('standard')

  // Fetch tier pricing from backend, fall back to hardcoded TIERS
  const { data: backendTiers } = useQuery<Array<{
    tier: string
    display_name: string
    annual_fee: number
    max_concurrent_borrows: number
    max_monthly_borrows: number
  }>>({
    queryKey: ['ebook-access-card-tiers'],
    queryFn: async () => {
      const { fetchApi } = await import('@/lib/api-client')
      return fetchApi('/ebook-access-cards/tiers')
    },
    staleTime: 300_000,
  })

  const tiers: SubscriptionTier[] = backendTiers
    ? backendTiers.map((bt) => {
        const fallback = TIERS.find((t) => t.id === bt.tier)
        return {
          id: bt.tier,
          name: bt.display_name,
          price: bt.annual_fee,
          monthly_borrow_limit: bt.max_monthly_borrows >= 999 ? -1 : bt.max_monthly_borrows,
          concurrent_borrow_limit: bt.max_concurrent_borrows,
          featureKeys: fallback?.featureKeys ?? ['accessToIndieCatalog'],
          popular: fallback?.popular ?? false,
        }
      })
    : TIERS

  const purchaseMutation = useMutation({
    mutationFn: async (tierId: string) => {
      const { fetchApi } = await import('@/lib/api-client')
      return fetchApi<{ card_number: string; annual_fee: number }>('/ebook-access-cards/purchase', {
        method: 'POST',
        body: JSON.stringify({ tier: tierId }),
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

  const selectedPlan = tiers.find((t) => t.id === selectedTier)

  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
          {t('indieVaultSubscription.signInRequired')}
        </h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
          {t('indieVaultSubscription.signInToSubscribe')}
        </p>
        <Link
          to="/login"
          className="inline-block px-6 py-3 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90"
        >
          {t('indieVaultSubscription.signIn')}
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <Link
          to="/indie"
          className="inline-flex items-center gap-2 text-brand-accent hover:underline text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('indieVaultSubscription.backToCatalog')}
        </Link>

        <h1 className="text-4xl font-serif font-bold text-brand-dark dark:text-brand-cream">
          {t('indieVaultSubscription.ebookAccessSubscription')}
        </h1>

        <p className="text-lg text-brand-dark/70 dark:text-brand-cream/70 max-w-2xl mx-auto">
          {t('indieVaultSubscription.subscriptionDescription')}
        </p>

        <div className="flex justify-center gap-8 pt-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-brand-accent" />
            <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
              {t('indieVaultSubscription.thousandsOfTitles')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-accent" />
            <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
              {t('indieVaultSubscription.supportIndieAuthors')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-brand-accent" />
            <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
              {t('indieVaultSubscription.digitalDelivery')}
            </span>
          </div>
        </div>
      </div>

      {/* Tier Selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {tiers.map((tier) => (
          <TierCard
            key={tier.id}
            tier={tier}
            isSelected={selectedTier === tier.id}
            onSelect={() => setSelectedTier(tier.id)}
          />
        ))}
      </div>

      {/* Purchase Summary */}
      <div className="max-w-2xl mx-auto bg-brand-cream dark:bg-earth-800 rounded-xl p-6 space-y-4">
        <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">
          {t('indieVaultSubscription.orderSummary')}
        </h2>

        <div className="space-y-3 border-t border-brand-border dark:border-earth-700 pt-4">
          <div className="flex justify-between">
            <span className="text-brand-dark dark:text-brand-cream">{t('indieVaultSubscription.plan')}</span>
            <span className="font-semibold text-brand-dark dark:text-brand-cream">
              {t('indieVaultSubscription.planName', { name: selectedPlan?.name })}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-brand-dark dark:text-brand-cream">{t('indieVaultSubscription.duration')}</span>
            <span className="font-semibold text-brand-dark dark:text-brand-cream">
              {t('indieVaultSubscription.oneYear')}
            </span>
          </div>

          <div className="border-t border-brand-border dark:border-earth-700 pt-3 flex justify-between">
            <span className="text-lg font-bold text-brand-dark dark:text-brand-cream">
              {t('indieVaultSubscription.total')}
            </span>
            <span className="text-2xl font-bold text-brand-accent">
              ${selectedPlan?.price}.00
            </span>
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4 text-sm">
          <p className="text-earth-800 dark:text-brand-accent-light/80">
            💳 <strong>{t('indieVaultSubscription.securePayment')}</strong> {t('indieVaultSubscription.securePaymentDescription')}
          </p>
        </div>

        {/* Purchase Button */}
        <button
          onClick={() => purchaseMutation.mutate(selectedTier)}
          disabled={purchaseMutation.isPending}
          className={clsx(
            'w-full py-4 rounded-lg font-semibold text-white flex items-center justify-center gap-2 transition-colors',
            purchaseMutation.isPending
              ? 'bg-brand-accent/50 cursor-not-allowed'
              : 'bg-brand-accent hover:bg-brand-accent/90'
          )}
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
        <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60 text-center">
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
