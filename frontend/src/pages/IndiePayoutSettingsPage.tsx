/**
 * Indie Author Payout Settings
 * Configure payout frequency, minimum threshold, Stripe Connect, and notification preferences
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Settings,
  DollarSign,
  Bell,
  CreditCard,
  CheckCircle,
  AlertCircle,
  Loader2,
  ExternalLink,
  Unlink,
  ChevronLeft,
  Building2,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getPayoutSettings,
  updatePayoutSettings,
  getStripeAccountStatus,
  initiateStripeConnect,
  disconnectStripeAccount,
  type PayoutFrequency,
  type PayoutSettingsUpdate,
} from '@/api/indie-api'
import { getFiscalSponsorInfo } from '@/api/domains/content/indie-api'
import { useTranslation } from '@/i18n'

const FREQUENCY_LABELS: Record<PayoutFrequency, { label: string; description: string }> = {
  manual: { label: 'Manual', description: 'Only when processed by admin' },
  weekly: { label: 'Weekly', description: 'Every Sunday' },
  biweekly: { label: 'Biweekly', description: 'Every other Sunday' },
  monthly: { label: 'Monthly', description: 'Last day of each month' },
  quarterly: { label: 'Quarterly', description: 'Last day of each quarter' },
}

export default function IndiePayoutSettingsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [confirmDisconnect, setConfirmDisconnect] = useState(false)

  const settingsQuery = useQuery({
    queryKey: ['indie', 'payout-settings'],
    queryFn: getPayoutSettings,
    enabled: !!user,
  })

  const stripeQuery = useQuery({
    queryKey: ['indie', 'stripe-status'],
    queryFn: getStripeAccountStatus,
    enabled: !!user,
  })

  const sponsorQuery = useQuery({
    queryKey: ['indie', 'fiscal-sponsor'],
    queryFn: getFiscalSponsorInfo,
  })

  const updateMutation = useMutation({
    mutationFn: updatePayoutSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['indie', 'payout-settings'] })
      setSaveMessage({ type: 'success', text: 'Settings saved successfully' })
      setSaving(false)
      setTimeout(() => setSaveMessage(null), 3000)
    },
    onError: (error: Error) => {
      setSaveMessage({ type: 'error', text: error.message })
      setSaving(false)
    },
  })

  const connectMutation = useMutation({
    mutationFn: initiateStripeConnect,
    onSuccess: (data) => {
      window.location.href = data.authorization_url
    },
    onError: (error: Error) => {
      setSaveMessage({ type: 'error', text: error.message })
    },
  })

  const disconnectMutation = useMutation({
    mutationFn: disconnectStripeAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['indie', 'stripe-status'] })
      setConfirmDisconnect(false)
      setSaveMessage({ type: 'success', text: 'Stripe account disconnected' })
      setTimeout(() => setSaveMessage(null), 3000)
    },
    onError: (error: Error) => {
      setSaveMessage({ type: 'error', text: error.message })
      setConfirmDisconnect(false)
    },
  })

  function handleSettingChange(update: PayoutSettingsUpdate) {
    setSaving(true)
    updateMutation.mutate(update)
  }

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-brand-dark dark:text-brand-cream mb-2">Not Authenticated</h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">{t('indiePayoutSettings.pleaseLogInToManage')}</p>
        </div>
      </div>
    )
  }

  const settings = settingsQuery.data
  const stripe = stripeQuery.data
  const isLoading = settingsQuery.isLoading || stripeQuery.isLoading

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-earth-900">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Back Link */}
        <Link
          to="/indie/earnings"
          className="inline-flex items-center gap-1 text-sm text-brand-dark/60 dark:text-brand-cream/60 hover:text-brand-accent transition-colors mb-6"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Earnings
        </Link>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-2 flex items-center gap-3">
            <Settings className="w-8 h-8 text-brand-accent" />
            Payout Settings
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            Configure how and when you receive your earnings
          </p>
        </div>

        {/* Save Message */}
        {saveMessage && (
          <div
            className={clsx(
              'mb-6 p-4 rounded-xl flex items-center gap-3',
              saveMessage.type === 'success'
                ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300'
                : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
            )}
          >
            {saveMessage.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            {saveMessage.text}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Fiscal Sponsor Info */}
            {sponsorQuery.data && sponsorQuery.data.mode !== 'library' && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-5 flex items-start gap-4">
                <Building2 className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-1">
                    Payments handled by {sponsorQuery.data.sponsor_name || 'our fiscal sponsor'}
                  </h3>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                    Your royalties are processed through{' '}
                    <strong>{sponsorQuery.data.sponsor_name || 'our fiscal sponsor'}</strong>,
                    a 501(c)(3) nonprofit. They handle payment processing, tax reporting (1099s),
                    and fund transfers so the library doesn't have to.
                    {sponsorQuery.data.contact_email && (
                      <> Questions? Contact{' '}
                        <a
                          href={`mailto:${sponsorQuery.data.contact_email}`}
                          className="text-brand-accent dark:text-brand-accent-light hover:underline"
                        >
                          {sponsorQuery.data.contact_email}
                        </a>.
                      </>
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* Stripe Connect Section */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
              <h2 className="text-lg font-bold text-brand-dark dark:text-brand-cream mb-1 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-brand-accent" />
                Payment Method
              </h2>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mb-4">
                {sponsorQuery.data?.mode === 'library'
                  ? 'Connect your Stripe account to receive payouts directly to your bank'
                  : `Connect your Stripe account to receive payouts from ${sponsorQuery.data?.sponsor_name || 'our fiscal sponsor'}`
                }
              </p>

              {stripe?.connected ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                    <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="font-medium text-green-800 dark:text-green-200">Stripe Account Connected</p>
                      <p className="text-sm text-green-700 dark:text-green-300 mt-0.5">
                        {stripe.payouts_enabled
                          ? 'Payouts are enabled. You will receive payments to your linked bank account.'
                          : 'Account connected but payouts are not yet enabled. Please complete Stripe onboarding.'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-sm">
                    <div className="p-3 bg-brand-cream dark:bg-earth-700 rounded-lg text-center">
                      <p className="text-brand-dark/60 dark:text-brand-cream/60">Charges</p>
                      <p className={clsx('font-semibold mt-1', stripe.charges_enabled ? 'text-green-600' : 'text-amber-600')}>
                        {stripe.charges_enabled ? 'Enabled' : 'Pending'}
                      </p>
                    </div>
                    <div className="p-3 bg-brand-cream dark:bg-earth-700 rounded-lg text-center">
                      <p className="text-brand-dark/60 dark:text-brand-cream/60">Payouts</p>
                      <p className={clsx('font-semibold mt-1', stripe.payouts_enabled ? 'text-green-600' : 'text-amber-600')}>
                        {stripe.payouts_enabled ? 'Enabled' : 'Pending'}
                      </p>
                    </div>
                    <div className="p-3 bg-brand-cream dark:bg-earth-700 rounded-lg text-center">
                      <p className="text-brand-dark/60 dark:text-brand-cream/60">Details</p>
                      <p className={clsx('font-semibold mt-1', stripe.details_submitted ? 'text-green-600' : 'text-amber-600')}>
                        {stripe.details_submitted ? 'Complete' : 'Incomplete'}
                      </p>
                    </div>
                  </div>

                  {confirmDisconnect ? (
                    <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                      <p className="text-sm text-red-700 dark:text-red-300 mb-3">
                        Are you sure? You won't receive payouts until you connect a new account.
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => disconnectMutation.mutate()}
                          disabled={disconnectMutation.isPending}
                          className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
                        >
                          {disconnectMutation.isPending && <Loader2 className="w-3 h-3 animate-spin" />}
                          Yes, Disconnect
                        </button>
                        <button
                          onClick={() => setConfirmDisconnect(false)}
                          className="px-4 py-2 bg-brand-cream dark:bg-earth-700 text-brand-dark dark:text-brand-cream rounded-lg text-sm hover:bg-brand-border"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDisconnect(true)}
                      className="text-sm text-red-500 hover:text-red-600 flex items-center gap-1"
                    >
                      <Unlink className="w-3 h-3" />
                      Disconnect Stripe Account
                    </button>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => connectMutation.mutate()}
                  disabled={connectMutation.isPending}
                  className="px-6 py-3 bg-[#635bff] text-white rounded-lg font-medium hover:bg-[#5851db] transition-colors flex items-center gap-2 disabled:opacity-50"
                >
                  {connectMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ExternalLink className="w-4 h-4" />
                  )}
                  Connect with Stripe
                </button>
              )}
            </div>

            {/* Payout Frequency Section */}
            {settings && (
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
                <h2 className="text-lg font-bold text-brand-dark dark:text-brand-cream mb-1 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-brand-accent" />
                  Payout Schedule
                </h2>
                <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mb-4">
                  Choose how often you want to receive payouts
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
                  {(settings.available_frequencies || ['manual', 'weekly', 'biweekly', 'monthly', 'quarterly'] as PayoutFrequency[]).map((freq) => {
                    const info = FREQUENCY_LABELS[freq] || { label: freq, description: '' }
                    const isSelected = settings.payout_frequency === freq
                    return (
                      <button
                        key={freq}
                        onClick={() => handleSettingChange({ payout_frequency: freq })}
                        disabled={saving}
                        className={clsx(
                          'p-4 rounded-lg border-2 text-left transition-all',
                          isSelected
                            ? 'border-brand-accent bg-brand-accent/5 dark:bg-brand-accent/10'
                            : 'border-brand-border dark:border-earth-700 hover:border-brand-accent/50'
                        )}
                      >
                        <p className={clsx('font-semibold', isSelected ? 'text-brand-accent' : 'text-brand-dark dark:text-brand-cream')}>
                          {info.label}
                        </p>
                        <p className="text-xs text-brand-dark/60 dark:text-brand-cream/60 mt-1">{info.description}</p>
                      </button>
                    )
                  })}
                </div>

                {/* Minimum Payout Amount */}
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                    Minimum Payout Amount
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-dark/40 dark:text-brand-cream/40">$</span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        defaultValue={settings.minimum_payout_amount}
                        onBlur={(e) => {
                          const value = parseFloat(e.target.value)
                          if (value >= 1 && value !== settings.minimum_payout_amount) {
                            handleSettingChange({ minimum_payout_amount: value })
                          }
                        }}
                        className="pl-7 pr-4 py-2 w-32 border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:border-brand-accent focus:outline-none"
                      />
                    </div>
                    <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">
                      Payouts are held until your balance reaches this amount
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Notification Preferences */}
            {settings && (
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
                <h2 className="text-lg font-bold text-brand-dark dark:text-brand-cream mb-1 flex items-center gap-2">
                  <Bell className="w-5 h-5 text-brand-accent" />
                  Notifications
                </h2>
                <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mb-4">
                  Choose what email notifications you receive
                </p>

                <div className="space-y-4">
                  {[
                    { key: 'notify_on_payout' as const, label: 'Payout processed', description: t('indiePayoutSettings.getNotifiedWhenAPayout') },
                    { key: 'notify_on_checkout' as const, label: 'Book borrowed', description: t('indiePayoutSettings.getNotifiedWhenSomeoneBorrows') },
                    { key: 'notify_earnings_summary' as const, label: 'Earnings summary', description: t('indiePayoutSettings.receivePeriodicEarningsSummaryEmails') },
                  ].map(({ key, label, description }) => (
                    <label key={key} className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings[key]}
                        onChange={(e) => handleSettingChange({ [key]: e.target.checked })}
                        disabled={saving}
                        className="mt-1 w-4 h-4 rounded border-brand-border text-brand-accent focus:ring-brand-accent"
                      />
                      <div>
                        <p className="font-medium text-brand-dark dark:text-brand-cream">{label}</p>
                        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60">{description}</p>
                      </div>
                    </label>
                  ))}

                  <div className="pt-3 border-t border-brand-border dark:border-earth-700">
                    <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                      Notification Email
                    </label>
                    <input
                      type="email"
                      defaultValue={settings.notification_email}
                      onBlur={(e) => {
                        const value = e.target.value.trim()
                        if (value && value !== settings.notification_email) {
                          handleSettingChange({ notification_email: value })
                        }
                      }}
                      className="px-4 py-2 w-full max-w-sm border border-brand-border dark:border-earth-700 rounded-lg bg-brand-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream focus:border-brand-accent focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Tax Compliance Link */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
              <h2 className="text-lg font-bold text-brand-dark dark:text-brand-cream mb-1">Tax Information</h2>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/60 mb-4">
                {sponsorQuery.data?.mode === 'library'
                  ? 'Manage your tax ID, W-9 form, and view your 1099-NEC status'
                  : `Tax reporting (1099-NEC) is handled by ${sponsorQuery.data?.sponsor_name || 'our fiscal sponsor'}. You may still need to provide a W-9.`
                }
              </p>
              <Link
                to="/indie/tax"
                className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg text-sm hover:bg-brand-accent/90 transition-colors"
              >
                Manage Tax Information
                <ChevronLeft className="w-4 h-4 rotate-180" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
