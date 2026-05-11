/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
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
import { clean } from '@/lib/utils'
import { t } from '@/i18n'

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
  const [frequency, setFrequency] = useState<DeliveryFrequency>('on_demand')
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
      const request = await createDeliveryRequest(token, clean({
        item_id: itemId,
        frequency,
        delivery_notes: deliveryNotes || undefined,
        preferred_window: preferredWindow || undefined,
      }))

      setSuccess(true)
      setFrequency('on_demand')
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
          <div className="flex items-start gap-3 p-3 bg-status-danger-50 dark:bg-status-danger-900 border border-status-danger-200 dark:border-status-danger-800 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-status-danger-600/80 dark:text-status-danger-400/8080">{error}</p>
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
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream">
            Frequency
          </label>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as DeliveryFrequency)}
            className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
          >
            <option value="once">One-time delivery</option>
            <option value="weekly">Weekly</option>
            <option value="biweekly">Biweekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream">
            Preferred Time Window (optional)
          </label>
          <input
            type="text"
            value={preferredWindow}
            onChange={(e) => setPreferredWindow(e.target.value)}
            placeholder={t('placeholder.delivery.egMorningAfternoon9am12pm')}
            className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream">
            Delivery Notes (optional)
          </label>
          <textarea
            value={deliveryNotes}
            onChange={(e) => setDeliveryNotes(e.target.value)}
            placeholder={t('placeholder.delivery.egPleaseLeaveAt')}
            maxLength={500}
            rows={3}
            className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 resize-none"
          />
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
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
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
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
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
          Home Delivery Request
        </h3>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          Request items be delivered to your home. Perfect for mobility-limited
          patrons.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="flex items-start gap-3 p-4 bg-status-danger-50 dark:bg-status-danger-900 border border-status-danger-200 dark:border-status-danger-800 rounded-lg">
            <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-status-danger-600 dark:text-status-danger-400 mb-1">Error</p>
              <p className="text-sm text-status-danger-600/80 dark:text-status-danger-400/8080">{error}</p>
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
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              Item
            </label>
            <div className="px-3 py-2 bg-lsc-dark/5 dark:bg-earth-800 rounded-lg text-lsc-dark dark:text-lsc-cream">
              {itemTitle}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              Delivery Frequency
            </label>
            <select
              value={frequency}
              onChange={(e) =>
                setFrequency(e.target.value as DeliveryFrequency)
              }
              className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
            >
              <option value="once">One-time delivery</option>
              <option value="weekly">Weekly</option>
              <option value="biweekly">Biweekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream">
            Preferred Time Window (optional)
          </label>
          <input
            type="text"
            value={preferredWindow}
            onChange={(e) => setPreferredWindow(e.target.value)}
            placeholder={t('placeholder.delivery.egMorningAfternoon9am12pm')}
            className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream">
            Special Instructions (optional)
          </label>
          <textarea
            value={deliveryNotes}
            onChange={(e) => setDeliveryNotes(e.target.value)}
            placeholder={t('placeholder.delivery.egPleaseLeaveAt1')}
            maxLength={500}
            rows={4}
            className="w-full px-3 py-2 border border-sage/30 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 resize-none"
          />
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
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
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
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

        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
          A staff member will review your request and contact you within
          2 business days to confirm details.
        </p>
      </form>
    </div>
  )
}
