/**
 * Indie Vault Subscription Purchase
 * Purchase flow for ebook access cards
 */
import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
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
  features: string[]
  popular?: boolean
}

const TIERS: SubscriptionTier[] = [
  {
    id: 'basic',
    name: 'Basic',
    price: 25,
    monthly_borrow_limit: 5,
    concurrent_borrow_limit: 2,
    features: [
      '5 borrows per month',
      '2 concurrent borrows',
      'Access to indie catalog',
      'Email support',
    ],
  },
  {
    id: 'standard',
    name: 'Standard',
    price: 35,
    monthly_borrow_limit: 15,
    concurrent_borrow_limit: 5,
    features: [
      '15 borrows per month',
      '5 concurrent borrows',
      'Access to indie catalog',
      'Priority support',
      'Monthly reading digest',
    ],
    popular: true,
  },
  {
    id: 'unlimited',
    name: 'Unlimited',
    price: 50,
    monthly_borrow_limit: -1, // -1 = unlimited
    concurrent_borrow_limit: 10,
    features: [
      'Unlimited borrows',
      '10 concurrent borrows',
      'Access to indie catalog',
      'Priority support',
      'Monthly digest + stats',
      'Early access to new books',
    ],
  },
]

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
          ? 'border-lsc-orange bg-lsc-orange/5 dark:bg-lsc-orange/10'
          : 'border-lsc-border dark:border-earth-600 hover:border-lsc-orange'
      )}
    >
      {tier.popular && (
        <div className="absolute -top-3 left-6 bg-lsc-orange text-white px-3 py-1 rounded-full text-xs font-semibold">
          Most Popular
        </div>
      )}

      <h3 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-2">
        {tier.name}
      </h3>

      <div className="mb-4">
        <span className="text-4xl font-bold text-lsc-orange">${tier.price}</span>
        <span className="text-lsc-dark/60 dark:text-lsc-cream/60 ml-2">/year</span>
      </div>

      <div className="space-y-3 mb-6">
        {tier.features.map((feature, idx) => (
          <div key={idx} className="flex items-start gap-2">
            <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
            <span className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
              {feature}
            </span>
          </div>
        ))}
      </div>

      <div className={clsx(
        'py-2 px-4 rounded-lg font-medium text-center',
        isSelected
          ? 'bg-lsc-orange text-white'
          : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream'
      )}>
        {isSelected ? 'Selected' : 'Choose Plan'}
      </div>
    </div>
  )
}

export default function IndieVaultSubscriptionPage(): React.ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [selectedTier, setSelectedTier] = useState<string>('standard')

  // Debug: Log component mount
  useEffect(() => {
    console.log('IndieVaultSubscriptionPage mounted', { user })
  }, [user])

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
      navigate('/indie/vault/cards')
    },
    onError: () => {
      toast.error(t('indieVaultSubscription.failedToCreateSubscriptionPlease'))
    },
  })

  const selectedPlan = TIERS.find((t) => t.id === selectedTier)

  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Sign In Required
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          Sign in to purchase an ebook access subscription.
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

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <Link
          to="/indie"
          className="inline-flex items-center gap-2 text-lsc-orange hover:underline text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Catalog
        </Link>

        <h1 className="text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Ebook Access Subscription
        </h1>

        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/70 max-w-2xl mx-auto">
          Get unlimited access to our indie ebook collection. One-time annual payment, no commitment.
        </p>

        <div className="flex justify-center gap-8 pt-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-lsc-orange" />
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              Thousands of titles
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-lsc-orange" />
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              Support indie authors
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-lsc-orange" />
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              Digital delivery
            </span>
          </div>
        </div>
      </div>

      {/* Tier Selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {TIERS.map((tier) => (
          <TierCard
            key={tier.id}
            tier={tier}
            isSelected={selectedTier === tier.id}
            onSelect={() => setSelectedTier(tier.id)}
          />
        ))}
      </div>

      {/* Purchase Summary */}
      <div className="max-w-2xl mx-auto bg-lsc-cream dark:bg-earth-800 rounded-xl p-6 space-y-4">
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          Order Summary
        </h2>

        <div className="space-y-3 border-t border-lsc-border dark:border-earth-700 pt-4">
          <div className="flex justify-between">
            <span className="text-lsc-dark dark:text-lsc-cream">Plan:</span>
            <span className="font-semibold text-lsc-dark dark:text-lsc-cream">
              {selectedPlan?.name} Plan
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-lsc-dark dark:text-lsc-cream">Duration:</span>
            <span className="font-semibold text-lsc-dark dark:text-lsc-cream">
              1 Year
            </span>
          </div>

          <div className="border-t border-lsc-border dark:border-earth-700 pt-3 flex justify-between">
            <span className="text-lg font-bold text-lsc-dark dark:text-lsc-cream">
              Total:
            </span>
            <span className="text-2xl font-bold text-lsc-orange">
              ${selectedPlan?.price}.00
            </span>
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4 text-sm">
          <p className="text-earth-800 dark:text-lsc-orange-light/80">
            💳 <strong>Secure Payment:</strong> You'll be directed to our secure payment processor. Your subscription automatically renews each year.
          </p>
        </div>

        {/* Purchase Button */}
        <button
          onClick={() => purchaseMutation.mutate(selectedTier)}
          disabled={purchaseMutation.isPending}
          className={clsx(
            'w-full py-4 rounded-lg font-semibold text-white flex items-center justify-center gap-2 transition-colors',
            purchaseMutation.isPending
              ? 'bg-lsc-orange/50 cursor-not-allowed'
              : 'bg-lsc-orange hover:bg-lsc-orange/90'
          )}
        >
          {purchaseMutation.isPending ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <CreditCard className="w-5 h-5" />
              Purchase Subscription
            </>
          )}
        </button>

        {/* Terms */}
        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 text-center">
          By purchasing, you agree to our{' '}
          <Link to="/terms" className="underline hover:no-underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="underline hover:no-underline">
            Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  )
}
