/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, LogIn, Settings, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import { US_STATES_LIST, US_STATES_MAP } from '@/components/ban-tracker/ban-tracker-data'
import {
  createSubscription,
  isDuplicateSubscriptionError,
  useBanTrackerSubscriptions,
  type BanTrackerSubscriptionCreatePayload,
  type SubscriptionBanType,
  type SubscriptionFrequency,
  type SubscriptionScope,
} from '@/hooks/useBanTrackerSubscriptions'

const PANEL_CLASS =
  'bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-6'

const SCOPE_OPTIONS: { value: SubscriptionScope; label: string }[] = [
  { value: 'any', label: 'All ban reports nationwide' },
  { value: 'state', label: 'A specific state' },
  { value: 'catalog', label: 'Books in our catalog' },
]

const BAN_TYPE_OPTIONS: { value: '' | SubscriptionBanType; label: string }[] = [
  { value: '', label: 'Any (banned, restricted, or challenged)' },
  { value: 'banned', label: 'Banned only' },
  { value: 'restricted', label: 'Restricted only' },
  { value: 'challenged', label: 'Challenged only' },
]

const FREQUENCY_OPTIONS: { value: SubscriptionFrequency; label: string }[] = [
  { value: 'weekly', label: 'Weekly digest' },
  { value: 'daily', label: 'Daily digest' },
]

function SubscribeForm({
  onCreated,
  onCancel,
}: {
  onCreated: () => void
  onCancel: () => void
}): React.ReactElement {
  const [scope, setScope] = useState<SubscriptionScope>('any')
  const [stateFilter, setStateFilter] = useState<string>('')
  const [banTypeFilter, setBanTypeFilter] = useState<'' | SubscriptionBanType>('')
  const [frequency, setFrequency] = useState<SubscriptionFrequency>('weekly')
  const [submitting, setSubmitting] = useState(false)

  const stateRequired = scope === 'state'
  const stateInvalid = stateRequired && !stateFilter

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (stateInvalid) {
      toast.error('Pick a state for state-scoped alerts.')
      return
    }
    setSubmitting(true)
    try {
      const payload: BanTrackerSubscriptionCreatePayload = {
        scope,
        frequency,
        state_filter: scope === 'state' ? stateFilter : null,
        ban_type_filter: banTypeFilter || null,
      }
      await createSubscription(payload)
      toast.success('Subscribed. We will let you know when new reports match.')
      onCreated()
    } catch (err: unknown) {
      if (isDuplicateSubscriptionError(err)) {
        toast.error('You already have a subscription with these filters.')
      } else {
        const message = err instanceof Error ? err.message : 'Could not create subscription'
        toast.error(message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="ban-tracker-sub-scope"
          className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1"
        >
          What to follow
        </label>
        <select
          id="ban-tracker-sub-scope"
          value={scope}
          onChange={(e) => setScope(e.target.value as SubscriptionScope)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose/50"
        >
          {SCOPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {scope === 'state' && (
        <div>
          <label
            htmlFor="ban-tracker-sub-state"
            className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1"
          >
            State<span aria-hidden="true"> *</span>
          </label>
          <select
            id="ban-tracker-sub-state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            required
            aria-invalid={stateInvalid}
            className="w-full px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose/50"
          >
            <option value="">Select state…</option>
            {US_STATES_LIST.map((s) => (
              <option key={s} value={s}>
                {US_STATES_MAP[s] ?? s}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label
          htmlFor="ban-tracker-sub-ban-type"
          className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1"
        >
          Report type
        </label>
        <select
          id="ban-tracker-sub-ban-type"
          value={banTypeFilter}
          onChange={(e) => setBanTypeFilter(e.target.value as '' | SubscriptionBanType)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose/50"
        >
          {BAN_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value || 'any'} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="ban-tracker-sub-frequency"
          className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1"
        >
          How often
        </label>
        <select
          id="ban-tracker-sub-frequency"
          value={frequency}
          onChange={(e) => setFrequency(e.target.value as SubscriptionFrequency)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose/50"
        >
          {FREQUENCY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose-dark disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          {submitting ? 'Subscribing…' : 'Subscribe'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

export function SubscribeCTA(): React.ReactElement {
  const { isAuthenticated } = useAuth()
  const { subscriptions, loading, refetch } = useBanTrackerSubscriptions()
  const [formOpen, setFormOpen] = useState(false)

  if (!isAuthenticated) {
    return (
      <section
        aria-labelledby="ban-tracker-cta-heading"
        className={PANEL_CLASS}
      >
        <div className="flex items-start gap-4">
          <Bell
            className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-1"
            aria-hidden="true"
          />
          <div className="flex-1">
            <h3
              id="ban-tracker-cta-heading"
              className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-1"
            >
              Get alerts when new bans are reported
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              Sign in to follow ban reports in your state, by category, or across our catalog.
            </p>
            <Link
              to="/login"
              state={{ from: '/ban-tracker' }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose-dark text-white text-sm font-semibold rounded-lg transition-colors"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              Sign in to subscribe
            </Link>
          </div>
        </div>
      </section>
    )
  }

  if (loading) {
    return (
      <section className={PANEL_CLASS} aria-busy="true">
        <div className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          Loading your subscriptions…
        </div>
      </section>
    )
  }

  if (subscriptions.length > 0) {
    return (
      <section
        aria-labelledby="ban-tracker-cta-heading"
        className={PANEL_CLASS}
      >
        <div className="flex items-start gap-4">
          <Bell
            className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-1"
            aria-hidden="true"
          />
          <div className="flex-1">
            <h3
              id="ban-tracker-cta-heading"
              className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-1"
            >
              You are following {subscriptions.length}{' '}
              {subscriptions.length === 1 ? 'category' : 'categories'}
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              Manage filters, frequency, and which alerts you receive.
            </p>
            <Link
              to="/account/ban-tracker-subscriptions"
              className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose-dark text-white text-sm font-semibold rounded-lg transition-colors"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
              Manage subscriptions
            </Link>
          </div>
        </div>
      </section>
    )
  }

  // Authenticated patron with zero subscriptions.
  return (
    <section
      aria-labelledby="ban-tracker-cta-heading"
      className={PANEL_CLASS}
    >
      <div className="flex items-start gap-4">
        <Bell
          className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-1"
          aria-hidden="true"
        />
        <div className="flex-1">
          <h3
            id="ban-tracker-cta-heading"
            className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-1"
          >
            Get alerts when new bans are reported
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
            Follow ban reports in your state, by category, or across our catalog. Daily or
            weekly digest, your choice.
          </p>
          {!formOpen ? (
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose-dark text-white text-sm font-semibold rounded-lg transition-colors"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              Get alerts
            </button>
          ) : (
            <SubscribeForm
              onCreated={() => {
                setFormOpen(false)
                refetch()
              }}
              onCancel={() => setFormOpen(false)}
            />
          )}
        </div>
      </div>
    </section>
  )
}

export default SubscribeCTA
