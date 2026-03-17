import { useState, useEffect } from "react"
import { Loader2, Send, X, AlertTriangle, Wifi } from "lucide-react"
import toast from "react-hot-toast"
import {
  getVendorEDIProfile,
  sendEDIOrder,
  type VendorEDIProfile,
} from "@/api/domains/admin/edi-api"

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
        toast.success(
          `EDI order sent successfully (ICN: ${result.interchange_control_number ?? "N/A"})`
        )
        onSuccess()
        onClose()
      } else {
        toast.error(result.error ?? result.message ?? "Failed to send EDI order")
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to send EDI order"
      )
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
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md">
        {/* Header */}
        <div className="px-6 py-4 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-brand-accent/10 dark:bg-brand-accent/20 rounded-full">
              <Send className="w-5 h-5 text-brand-accent" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
                Send EDI Order
              </h2>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                {poNumber}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={sending}
            className="p-2 hover:bg-brand-border dark:hover:bg-earth-700 rounded-full transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-brand-dark dark:text-brand-cream" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 text-brand-accent animate-spin" />
              <span className="ml-3 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                Loading EDI profile...
              </span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-red-900 dark:text-red-200">
                  Error Loading Profile
                </p>
                <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                  {error}
                </p>
              </div>
            </div>
          )}

          {!loading && !error && !profile && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-amber-900 dark:text-amber-200">
                  No EDI Profile
                </p>
                <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                  No EDI profile configured for this vendor. Set up EDI in
                  Admin &gt; EDI Settings.
                </p>
              </div>
            </div>
          )}

          {!loading && !error && profile && !profile.is_enabled && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-amber-900 dark:text-amber-200">
                  EDI Profile Disabled
                </p>
                <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                  The EDI profile for {vendorName} is currently disabled. Enable
                  it in Admin &gt; EDI Settings before sending orders.
                </p>
              </div>
            </div>
          )}

          {!loading && !error && profile && profile.is_enabled && (
            <div className="space-y-4">
              {profile.is_test_mode && (
                <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-xl px-4 py-3 flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" />
                  <span className="text-sm font-medium text-earth-800 dark:text-brand-accent-light/80">
                    Test Mode Enabled — order will not be transmitted to vendor
                  </span>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-brand-border/50 dark:border-earth-700/50">
                  <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    Vendor
                  </span>
                  <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                    {vendorName}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-brand-border/50 dark:border-earth-700/50">
                  <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    EDI Standard
                  </span>
                  <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                    {formatStandard(profile.edi_standard)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-brand-border/50 dark:border-earth-700/50">
                  <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    Transport
                  </span>
                  <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                    {formatProtocol(profile.transport_protocol)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-brand-border/50 dark:border-earth-700/50">
                  <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    Items
                  </span>
                  <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                    {itemCount}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    Total Amount
                  </span>
                  <span className="text-sm font-semibold text-brand-accent">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-brand-border dark:border-earth-700 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            disabled={sending}
            className="px-5 py-2 text-brand-dark dark:text-brand-cream hover:bg-brand-border dark:hover:bg-earth-700 rounded-xl font-medium transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          {profile && profile.is_enabled && (
            <button
              onClick={handleSend}
              disabled={sending}
              className="flex items-center gap-2 px-5 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium transition-colors disabled:opacity-70"
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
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
    </div>
  )
}
