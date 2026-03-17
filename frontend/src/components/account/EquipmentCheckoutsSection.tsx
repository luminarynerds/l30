/**
 * Equipment Checkouts Section
 * Displays user's equipment checkouts with return instructions and deposit info
 */
import React, { useState, useEffect, useCallback } from 'react'
import {
  RefreshCw,
  Loader2,
  Laptop,
  Calendar,
  Clock,
  AlertCircle,
  Info,
  CheckCircle2,
  Package,
  DollarSign,
} from 'lucide-react'
import {
  EquipmentCheckout,
  getMyEquipmentCheckouts,
  renewEquipmentCheckout,
  formatEquipmentType,
  isCheckoutOverdue,
  parseAccessories,
} from '../../api/equipment-api'

interface EquipmentCheckoutsSectionProps {
  token: string
}

/**
 * Formats date to localized string
 */
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/**
 * Formats currency amount
 */
function formatCurrency(amount: string | number): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(num)
}

/**
 * Get icon for equipment type
 */
function getEquipmentIcon(type: string | null) {
  // All equipment types use the Laptop icon as a generic tech device icon
  return <Laptop className="w-5 h-5" />
}

export const EquipmentCheckoutsSection: React.FC<EquipmentCheckoutsSectionProps> = ({
  token,
}) => {
  const [checkouts, setCheckouts] = useState<EquipmentCheckout[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [renewingId, setRenewingId] = useState<number | null>(null)
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const fetchCheckouts = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getMyEquipmentCheckouts(token, false)
      setCheckouts(data)
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : 'Failed to load equipment checkouts')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchCheckouts()
  }, [fetchCheckouts])

  const handleRenew = async (checkoutId: number) => {
    setRenewingId(checkoutId)
    try {
      const updated = await renewEquipmentCheckout(token, checkoutId)
      setCheckouts((prev) =>
        prev.map((c) => (c.id === checkoutId ? updated : c))
      )
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : 'Renewal failed')
    } finally {
      setRenewingId(null)
    }
  }

  const toggleExpand = (checkoutId: number) => {
    setExpandedId(expandedId === checkoutId ? null : checkoutId)
  }

  // Filter to only show active checkouts
  const activeCheckouts = checkouts.filter(
    (c) => c.status === 'active' || c.status === 'overdue'
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-brand-dark dark:text-brand-cream flex items-center gap-2">
          <Laptop className="w-6 h-6" />
          My Equipment
        </h2>
        <button
          onClick={fetchCheckouts}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-cream transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'motion-safe:animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-dark/70 dark:text-brand-cream/70" />
        </div>
      ) : activeCheckouts.length === 0 ? (
        <div className="text-center py-12">
          <Laptop className="w-12 h-12 text-sage/30 mx-auto mb-3" />
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            No equipment currently checked out
          </p>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
            Visit our service desk to borrow laptops, hotspots, and more
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeCheckouts.map((checkout) => {
            const isOverdue = isCheckoutOverdue(checkout)
            const isExpanded = expandedId === checkout.id
            const accessories = parseAccessories(checkout.included_accessories)
            const hasDeposit = parseFloat(checkout.deposit_amount) > 0

            return (
              <div
                key={checkout.id}
                className={`rounded-xl border-2 overflow-hidden ${
                  isOverdue
                    ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20'
                    : 'border-sage/20 bg-cream dark:bg-earth-800'
                }`}
              >
                {/* Main checkout info */}
                <div className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        {getEquipmentIcon(checkout.equipment_type)}
                        <h3 className="font-semibold text-brand-dark dark:text-brand-cream text-lg">
                          {checkout.equipment_name || 'Equipment'}
                        </h3>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-sage/20 text-brand-dark/70 dark:text-brand-cream/70">
                          {formatEquipmentType(checkout.equipment_type)}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 mt-3 text-sm flex-wrap">
                        <div className="flex items-center gap-1 text-brand-dark/70 dark:text-brand-cream/70">
                          <Calendar className="w-4 h-4" />
                          <span>Checked out: {formatDate(checkout.checked_out_at)}</span>
                        </div>
                        <div
                          className={`flex items-center gap-1 ${
                            isOverdue
                              ? 'text-red-600 font-semibold'
                              : 'text-brand-dark/70 dark:text-brand-cream/70'
                          }`}
                        >
                          <Clock className="w-4 h-4" />
                          <span>Due: {formatDate(checkout.due_date)}</span>
                          {isOverdue && <AlertCircle className="w-4 h-4 ml-1" />}
                        </div>
                        {hasDeposit && (
                          <div className="flex items-center gap-1 text-brand-dark/70 dark:text-brand-cream/70">
                            <DollarSign className="w-4 h-4" />
                            <span>Deposit: {formatCurrency(checkout.deposit_amount)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 ml-4">
                      {/* Expand/collapse button for return instructions */}
                      {(checkout.return_instructions || accessories.length > 0) && (
                        <button
                          onClick={() => toggleExpand(checkout.id)}
                          className="px-3 py-2 text-sage hover:text-sage/80 transition-colors flex items-center gap-1"
                          aria-expanded={isExpanded}
                        >
                          <Info className="w-4 h-4" />
                          <span className="text-sm">
                            {isExpanded ? 'Hide' : 'Return Info'}
                          </span>
                        </button>
                      )}

                      <button
                        onClick={() => handleRenew(checkout.id)}
                        disabled={renewingId === checkout.id || checkout.renewal_count >= 1}
                        className="px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors disabled:opacity-50 flex items-center gap-2"
                        title={
                          checkout.renewal_count >= 1
                            ? 'Maximum renewals reached'
                            : 'Renew checkout'
                        }
                      >
                        {renewingId === checkout.id ? (
                          <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                        ) : (
                          <RefreshCw className="w-4 h-4" />
                        )}
                        Renew
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded return instructions panel */}
                {isExpanded && (
                  <div className="border-t-2 border-sage/10 bg-white/50 dark:bg-earth-700/50 p-4">
                    {checkout.return_instructions && (
                      <div className="mb-4">
                        <h4 className="font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2 mb-2">
                          <AlertCircle className="w-4 h-4 text-brand-accent" />
                          Return Instructions
                        </h4>
                        <p className="text-brand-dark/80 dark:text-brand-cream/80 bg-brand-accent/10 p-3 rounded-lg">
                          {checkout.return_instructions}
                        </p>
                      </div>
                    )}

                    {accessories.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2 mb-2">
                          <Package className="w-4 h-4 text-sage" />
                          Included Accessories (return with equipment)
                        </h4>
                        <ul className="space-y-1">
                          {accessories.map((accessory, idx) => (
                            <li
                              key={idx}
                              className="flex items-center gap-2 text-brand-dark/80 dark:text-brand-cream/80"
                            >
                              <CheckCircle2 className="w-4 h-4 text-sage" />
                              {accessory}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {hasDeposit && (
                      <div className="mt-4 p-3 bg-earth-50 dark:bg-earth-800/20 rounded-lg">
                        <p className="text-sm text-earth-800 dark:text-brand-accent-light/80">
                          <strong>Deposit Note:</strong> Your deposit of{' '}
                          {formatCurrency(checkout.deposit_amount)} will be refunded upon
                          return of the equipment in good condition.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
