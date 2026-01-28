/**
 * Account Overview Tab
 * Displays account summary, recent checkouts, and active holds
 */
import React from 'react'
import {
  Book,
  Clock,
  DollarSign,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { Checkout, Hold, FinesSummary } from '../../services/api'

interface OverviewSectionProps {
  checkouts: Checkout[]
  checkoutsLoading: boolean
  holds: Hold[]
  holdsLoading: boolean
  finesSummary: FinesSummary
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
 * Checks if a checkout is overdue
 */
function isOverdue(dueDate: string): boolean {
  return new Date(dueDate) < new Date()
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  checkouts,
  checkoutsLoading,
  holds,
  holdsLoading,
  finesSummary,
}) => {
  return (
    <div>
      <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">
        Account Overview
      </h2>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-sage/10 rounded-2xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <Book className="w-6 h-6 text-lsc-dark/70 dark:text-lsc-cream/70" />
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Active Checkouts</span>
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            {checkouts.filter((c) => c.status === 'active' || c.status === 'overdue').length}
          </p>
        </div>

        <div className="bg-amber/10 rounded-2xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="w-6 h-6 text-amber" />
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Active Holds</span>
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            {holds.filter((h) => h.status === 'pending' || h.status === 'ready').length}
          </p>
        </div>

        <div className="bg-red-50 rounded-2xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign className="w-6 h-6 text-red-600" />
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Outstanding Fines</span>
          </div>
          <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            ${Number(finesSummary.total_outstanding ?? 0).toFixed(2)}
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Recent Checkouts */}
        <div>
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
            Recent Checkouts
          </h3>
          {checkoutsLoading ? (
            <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
          ) : checkouts.length === 0 ? (
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No active checkouts</p>
          ) : (
            <div className="space-y-2">
              {checkouts.slice(0, 3).map((checkout) => (
                <div
                  key={checkout.id}
                  className="flex items-center justify-between p-3 bg-cream dark:bg-earth-800 rounded-2xl"
                >
                  <div>
                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {checkout.item_title}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      Due {formatDate(checkout.due_date)}
                    </p>
                  </div>
                  {isOverdue(checkout.due_date) && (
                    <AlertCircle className="w-5 h-5 text-red-600" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Holds */}
        <div>
          <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
            Active Holds
          </h3>
          {holdsLoading ? (
            <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
          ) : holds.length === 0 ? (
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No active holds</p>
          ) : (
            <div className="space-y-2">
              {holds.slice(0, 3).map((hold) => (
                <div
                  key={hold.id}
                  className="flex items-center justify-between p-3 bg-cream dark:bg-earth-800 rounded-2xl"
                >
                  <div>
                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {hold.item_title}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {hold.status === 'ready'
                        ? 'Ready for pickup'
                        : `Position: ${hold.position}`}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs rounded-full ${
                      hold.status === 'ready'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-amber/20 text-amber'
                    }`}
                  >
                    {hold.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
