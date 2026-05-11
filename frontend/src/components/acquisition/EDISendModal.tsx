/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from "react"
import { Loader2, Send, X, AlertTriangle, Wifi } from "lucide-react"
import toast from "react-hot-toast"
import {
  getVendorEDIProfile,
  sendEDIOrder,
  type VendorEDIProfile,
} from "@/api/domains/admin/edi-api"
import { t } from '@/i18n'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

interface EDISendModalProps {
  isOpen: boolean
  onClose: () => void
  poId: number
  poNumber: string
  vendorName: string
  vendorId: number
  itemCount: number
  totalAmount: number
  onSuccess: () => void
}

export default function EDISendModal({
  isOpen,
  onClose,
  poId,
  poNumber,
  vendorName,
  vendorId,
  itemCount,
  totalAmount,
  onSuccess,
}: EDISendModalProps) {
  const [profile, setProfile] = useState<VendorEDIProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return

    let cancelled = false

    async function fetchProfile() {
      setLoading(true)
      setError(null)
      setProfile(null)

      try {
        const result = await getVendorEDIProfile(vendorId)
        if (!cancelled) {
          setProfile(result)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load EDI profile"
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchProfile()
    return () => {
      cancelled = true
    }
  }, [isOpen, vendorId])

  const handleSend = async () => {
    setSending(true)
    try {
      const result = await sendEDIOrder(poId)
      if (result.success) {
        toast.success(t('toast.acquisition.ediOrderSentSuccessfullyIcn', { interchangecontrolnumberNA: result.interchange_control_number ?? "N/A" }))
        onSuccess()
        onClose()
      } else {
        toast.error(result.error ?? result.message ?? "Failed to send EDI order")
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('toast.acquisition.failedToSendEdiOrder'))
    } finally {
      setSending(false)
    }
  }

  if (!isOpen) return null

  const formatProtocol = (protocol: string) => protocol.toUpperCase()
  const formatStandard = (standard: string) =>
    standard === "edifact" ? "EDIFACT" : "X12"
  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount)

  return (
    <ModalBackdrop onClose={onClose} title="Send EDI Order">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
        {/* Header */}
        <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-lsc-rose/10 dark:bg-lsc-rose/20 rounded-full">
              <Send className="w-5 h-5 text-lsc-rose" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                Send EDI Order
              </h2>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                {poNumber}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={sending}
            className="p-2 hover:bg-lsc-border dark:hover:bg-earth-700 rounded-full transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 text-lsc-rose motion-safe:animate-spin" />
              <span className="ml-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Loading EDI profile...
              </span>
            </div>
          )}

          {error && (
            <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-status-danger-900 dark:text-status-danger-200">
                  Error Loading Profile
                </p>
                <p className="text-sm text-status-danger-700 dark:text-status-danger-300 mt-1">
                  {error}
                </p>
              </div>
            </div>
          )}

          {!loading && !error && !profile && (
            <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-status-warning-600 dark:text-status-warning-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-status-warning-900 dark:text-status-warning-200">
                  No EDI Profile
                </p>
                <p className="text-sm text-status-warning-700 dark:text-status-warning-300 mt-1">
                  No EDI profile configured for this vendor. Set up EDI in
                  Admin &gt; EDI Settings.
                </p>
              </div>
            </div>
          )}

          {!loading && !error && profile && !profile.is_enabled && (
            <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-status-warning-600 dark:text-status-warning-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-status-warning-900 dark:text-status-warning-200">
                  EDI Profile Disabled
                </p>
                <p className="text-sm text-status-warning-700 dark:text-status-warning-300 mt-1">
                  The EDI profile for {vendorName} is currently disabled. Enable
                  it in Admin &gt; EDI Settings before sending orders.
                </p>
              </div>
            </div>
          )}

          {!loading && !error && profile && profile.is_enabled && (
            <div className="space-y-4">
              {profile.is_test_mode && (
                <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl px-4 py-3 flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-lsc-rose dark:text-lsc-rose-light" />
                  <span className="text-sm font-medium text-earth-800 dark:text-lsc-rose-light/80">
                    Test Mode Enabled — order will not be transmitted to vendor
                  </span>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-lsc-border/50 dark:border-earth-700/50">
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    Vendor
                  </span>
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                    {vendorName}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-lsc-border/50 dark:border-earth-700/50">
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    EDI Standard
                  </span>
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                    {formatStandard(profile.edi_standard)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-lsc-border/50 dark:border-earth-700/50">
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    Transport
                  </span>
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                    {formatProtocol(profile.transport_protocol)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-lsc-border/50 dark:border-earth-700/50">
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    Items
                  </span>
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                    {itemCount}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    Total Amount
                  </span>
                  <span className="text-sm font-semibold text-lsc-rose">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-lsc-border dark:border-earth-700 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            disabled={sending}
            className="px-5 py-2 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-earth-700 rounded-xl font-medium transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          {profile && profile.is_enabled && (
            <button
              onClick={handleSend}
              disabled={sending}
              className="flex items-center gap-2 px-5 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl font-medium transition-colors disabled:opacity-70"
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Order
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </ModalBackdrop>
  )
}
