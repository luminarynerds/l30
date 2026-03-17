/**
 * Delivery Request Form Component
 *
 * Displayed on:
 * - Item detail page (one-click request)
 * - Account page (manual request)
 *
 * Allows patrons to request home delivery of items with frequency options.
 */

import React, { useState } from 'react'
import { AlertCircle, CheckCircle, Loader2, Package } from 'lucide-react'
import { SUCCESS_FEEDBACK_DURATION_MS } from '@/constants/timeouts'
import {
  createDeliveryRequest,
  DeliveryFrequency,
  DeliveryRequest,
} from '@/api/delivery-request-api'

interface DeliveryRequestFormProps {
  itemId: number
  itemTitle: string
  token: string
  onSuccess?: (request: DeliveryRequest) => void
  onError?: (error: string) => void
  compact?: boolean // Compact mode for item detail page
}

export const DeliveryRequestForm: React.FC<DeliveryRequestFormProps> = ({
  itemId,
  itemTitle,
  token,
  onSuccess,
  onError,
  compact = false,
}) => {
  const [frequency, setFrequency] = useState<DeliveryFrequency>('once')
  const [deliveryNotes, setDeliveryNotes] = useState('')
  const [preferredWindow, setPreferredWindow] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const request = await createDeliveryRequest(token, {
        item_id: itemId,
        frequency,
        delivery_notes: deliveryNotes || undefined,
        preferred_window: preferredWindow || undefined,
      })

      setSuccess(true)
      setFrequency('once')
      setDeliveryNotes('')
      setPreferredWindow('')

      onSuccess?.(request)

      // Reset success message after feedback duration
      setTimeout(() => setSuccess(false), SUCCESS_FEEDBACK_DURATION_MS)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to create delivery request'
      setError(message)
      onError?.(message)
    } finally {
      setLoading(false)
    }
  }

  if (compact) {
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-3 p-3 bg-rose/10 border border-rose/30 rounded-lg">
            <AlertCircle className="w-5 h-5 text-rose flex-shrink-0 mt-0.5" />
            <p className="text-sm text-rose/80">{error}</p>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 p-3 bg-green/10 border border-green/30 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green flex-shrink-0 mt-0.5" />
            <p className="text-sm text-green/80">
              Delivery request created! We'll review and contact you soon.
            </p>
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream">
            Frequency
          </label>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as DeliveryFrequency)}
            className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
          >
            <option value="once">One-time delivery</option>
            <option value="weekly">Weekly</option>
            <option value="biweekly">Biweekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream">
            Preferred Time Window (optional)
          </label>
          <input
            type="text"
            value={preferredWindow}
            onChange={(e) => setPreferredWindow(e.target.value)}
            placeholder="e.g., morning, afternoon, 9am-12pm"
            className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream">
            Delivery Notes (optional)
          </label>
          <textarea
            value={deliveryNotes}
            onChange={(e) => setDeliveryNotes(e.target.value)}
            placeholder="e.g., Please leave at side door, special handling instructions"
            maxLength={500}
            rows={3}
            className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 resize-none"
          />
          <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
            {deliveryNotes.length}/500
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-sage text-white rounded-lg hover:bg-sage/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Requesting Delivery...
            </>
          ) : (
            <>
              <Package className="w-4 h-4" />
              Request Delivery
            </>
          )}
        </button>
      </form>
    )
  }

  // Full form for account page
  return (
    <div className="space-y-6">
      <div className="p-4 bg-sage/10 border border-sage/20 rounded-lg">
        <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
          Home Delivery Request
        </h3>
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
          Request items be delivered to your home. Perfect for mobility-limited
          patrons.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="flex items-start gap-3 p-4 bg-rose/10 border border-rose/30 rounded-lg">
            <AlertCircle className="w-5 h-5 text-rose flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-rose mb-1">Error</p>
              <p className="text-sm text-rose/80">{error}</p>
            </div>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 p-4 bg-green/10 border border-green/30 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-green mb-1">Request Created</p>
              <p className="text-sm text-green/80">
                Your delivery request has been submitted. A staff member will
                review it and contact you within 2 business days.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream">
              Item
            </label>
            <div className="px-3 py-2 bg-brand-dark/5 dark:bg-earth-800 rounded-lg text-brand-dark dark:text-brand-cream">
              {itemTitle}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream">
              Delivery Frequency
            </label>
            <select
              value={frequency}
              onChange={(e) =>
                setFrequency(e.target.value as DeliveryFrequency)
              }
              className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
            >
              <option value="once">One-time delivery</option>
              <option value="weekly">Weekly</option>
              <option value="biweekly">Biweekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream">
            Preferred Time Window (optional)
          </label>
          <input
            type="text"
            value={preferredWindow}
            onChange={(e) => setPreferredWindow(e.target.value)}
            placeholder="e.g., morning, afternoon, 9am-12pm"
            className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream">
            Special Instructions (optional)
          </label>
          <textarea
            value={deliveryNotes}
            onChange={(e) => setDeliveryNotes(e.target.value)}
            placeholder="e.g., Please leave at side door, large print edition preferred, accessible entrance required"
            maxLength={500}
            rows={4}
            className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 resize-none"
          />
          <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
            {deliveryNotes.length}/500 characters
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-sage text-white rounded-lg hover:bg-sage/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Package className="w-4 h-4" />
                Submit Delivery Request
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
          A staff member will review your request and contact you within
          2 business days to confirm details.
        </p>
      </form>
    </div>
  )
}
