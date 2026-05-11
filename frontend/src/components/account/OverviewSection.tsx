/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Account Overview Tab
 *
 * Displays account summary with accessibility-first design:
 * - Clear visual hierarchy
 * - Status indicators with color + icon + text
 * - Progress bars for limits
 * - Quick action cards for common tasks
 * - Skeleton loading states
 * - Friendly empty states
 */
import React from 'react'
import {
  Book,
  Clock,
  CreditCard,
  AlertCircle,
  CheckCircle,
  ChevronRight,
  Calendar,
  Sparkles,
  BarChart3,
  HelpCircle,
  IdCard,
  Award,
} from 'lucide-react'
import { Checkout, Hold, FinesSummary } from '../../api/api'
import {
  StatCard,
  DueDate,
  StatusBadge,
  ProgressBar,
} from './StatusIndicators'
import { OverviewSkeleton } from './SkeletonLoaders'
import { EmptyCheckouts, EmptyHolds } from './EmptyStates'
import { QuickActionsCard } from './QuickActionsCard'
import { GettingStartedChecklist } from '../onboarding'
import { useTranslation } from '@/i18n'

interface OverviewSectionProps {
  checkouts: Checkout[]
  checkoutsLoading: boolean
  holds: Hold[]
  holdsLoading: boolean
  finesSummary: FinesSummary
  onRenewAll?: () => Promise<void>
  onTabChange?: (tab: string) => void
  checkoutLimit?: number
  holdLimit?: number
}

/**
 * Checks if a checkout is overdue
 */
function isOverdue(dueDate: string): boolean {
  return new Date(dueDate) < new Date()
}

/**
 * Gets days until due (negative if overdue)
 */
function getDaysUntilDue(dueDate: string): number {
  const due = new Date(dueDate)
  const now = new Date()
  return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  checkouts,
  checkoutsLoading,
  holds,
  holdsLoading,
  finesSummary,
  onRenewAll,
  onTabChange,
  checkoutLimit = 25,
  holdLimit = 10,
// eslint-disable-next-line complexity
}) => {
  const { t } = useTranslation()
  // Show skeleton while loading
  if (checkoutsLoading && holdsLoading) {
    return <OverviewSkeleton />
  }

  const activeCheckouts = checkouts.filter(
    (c) => c.status === 'active' || c.status === 'overdue'
  )
  const overdueCheckouts = checkouts.filter((c) => isOverdue(c.due_date))
  const activeHolds = holds.filter(
    (h) => h.status === 'pending' || h.status === 'ready'
  )
  const readyHolds = holds.filter((h) => h.status === 'ready')
  const outstandingFines = Number(finesSummary?.total_outstanding ?? 0)

  // Determine status types for stat cards
  const checkoutStatus =
    overdueCheckouts.length > 0
      ? 'error'
      : activeCheckouts.length >= checkoutLimit * 0.8
      ? 'warning'
      : 'success'

  const holdStatus =
    readyHolds.length > 0
      ? 'success'
      : activeHolds.length >= holdLimit * 0.8
      ? 'warning'
      : 'neutral'

  const fineStatus =
    outstandingFines > 10
      ? 'error'
      : outstandingFines > 0
      ? 'warning'
      : 'success'

  // Sort checkouts by due date (soonest first)
  const sortedCheckouts = [...activeCheckouts].sort(
    (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
  )

  // Sort holds: ready first, then by position
  const sortedHolds = [...activeHolds].sort((a, b) => {
    if (a.status === 'ready' && b.status !== 'ready') return -1
    if (b.status === 'ready' && a.status !== 'ready') return 1
    return (a.position ?? 0) - (b.position ?? 0)
  })

  return (
    <div className="space-y-8">
      {/* Welcome message */}
      <div>
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Account Overview
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Here's a summary of your library account. Everything in one place.
        </p>
      </div>

      {/* Getting Started Checklist for new patrons */}
      <GettingStartedChecklist variant="card" />

      {/* Alert Banner for urgent items */}
      {(overdueCheckouts.length > 0 || readyHolds.length > 0) && (
        <div
          role="alert"
          className={`
            p-4 rounded-xl flex items-start gap-4
            ${
              overdueCheckouts.length > 0
                ? 'bg-status-danger-50 dark:bg-status-danger-900/20 border-2 border-status-danger-200 dark:border-status-danger-800'
                : 'bg-status-success-50 dark:bg-status-success-900/20 border-2 border-status-success-200 dark:border-status-success-800'
            }
          `}
        >
          <div
            className={`
            flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center
            ${
              overdueCheckouts.length > 0
                ? 'bg-status-danger-100 dark:bg-status-danger-900/30'
                : 'bg-status-success-100 dark:bg-status-success-900/30'
            }
          `}
          >
            {overdueCheckouts.length > 0 ? (
              <AlertCircle className="w-5 h-5 text-status-danger-600 dark:text-status-danger-400" />
            ) : (
              <Sparkles className="w-5 h-5 text-status-success-600 dark:text-status-success-400" />
            )}
          </div>
          <div className="flex-1">
            {overdueCheckouts.length > 0 ? (
              <>
                <h3 className="font-serif font-semibold text-status-danger-800 dark:text-status-danger-200 mb-1">
                  You have {overdueCheckouts.length} overdue{' '}
                  {overdueCheckouts.length === 1 ? 'item' : 'items'}
                </h3>
                <p className="text-sm text-status-danger-700 dark:text-status-danger-300">
                  No worries - you can renew most items online right now, or return them at any branch.
                  Late fees are capped, so they won't keep growing indefinitely.
                </p>
              </>
            ) : (
              <>
                <h3 className="font-serif font-semibold text-status-success-800 dark:text-status-success-200 mb-1">
                  {readyHolds.length} {readyHolds.length === 1 ? 'hold is' : 'holds are'} ready for pickup!
                </h3>
                <p className="text-sm text-status-success-700 dark:text-status-success-300">
                  Visit the library to pick up your items before they expire.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Summary Cards with clear status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          icon={<Book className="w-6 h-6" />}
          label="Checked Out"
          value={activeCheckouts.length}
          {...(overdueCheckouts.length > 0
            ? { subtext: `${overdueCheckouts.length} overdue` }
            : checkoutLimit
            ? { subtext: `of ${checkoutLimit} limit` }
            : {}
          )}
          status={checkoutStatus}
          {...(onTabChange ? { onClick: () => onTabChange('checkouts') } : {})}
        />

        <StatCard
          icon={<Clock className="w-6 h-6" />}
          label="Holds"
          value={activeHolds.length}
          {...(readyHolds.length > 0
            ? { subtext: `${readyHolds.length} ready for pickup` }
            : holdLimit
            ? { subtext: `of ${holdLimit} limit` }
            : {}
          )}
          status={holdStatus}
          {...(onTabChange ? { onClick: () => onTabChange('holds') } : {})}
        />

        <StatCard
          icon={<CreditCard className="w-6 h-6" />}
          label="Fines"
          value={outstandingFines > 0 ? `$${outstandingFines.toFixed(2)}` : '$0.00'}
          subtext={
            outstandingFines > 10
              ? 'Pay online, by phone, or at any branch'
              : outstandingFines > 0
              ? 'Small balance - pay anytime, no rush'
              : 'No fines - you\'re all set!'
          }
          status={fineStatus}
        />
      </div>

      {/* Fines reassurance for patrons with outstanding balances */}
      {outstandingFines > 0 && (
        <div className="p-4 bg-status-warning-50/50 dark:bg-status-warning-900/10 border border-status-warning-200/50 dark:border-status-warning-800/50 rounded-xl">
          <p className="text-sm text-status-warning-800 dark:text-status-warning-200">
            <span className="font-medium">About your fines:</span> Daily late fees are capped at $0.25/day per item
            (max $5.00 per item). You can pay online, at any branch, or by phone.
            Fines under $10.00 won't affect your borrowing privileges.
          </p>
        </div>
      )}

      {/* Usage Progress Bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-cream dark:bg-earth-800 rounded-xl">
        <ProgressBar
          current={activeCheckouts.length}
          max={checkoutLimit}
          label="Checkout Limit"
        />
        <ProgressBar
          current={activeHolds.length}
          max={holdLimit}
          label="Hold Limit"
        />
      </div>

      {/* Quick Actions */}
      {onRenewAll && (
        <QuickActionsCard
          activeCheckouts={activeCheckouts.length}
          overdueCount={overdueCheckouts.length}
          readyHoldsCount={readyHolds.length}
          outstandingFines={outstandingFines}
          onRenewAll={onRenewAll}
        />
      )}

      {/* Reading Insights Link */}
      <a
        href="/my-reading-insights"
        className="flex items-center gap-4 bg-gradient-to-r from-lsc-rose/5 to-category-50 dark:from-lsc-rose/10 dark:to-category-900/10 rounded-xl p-4 border border-lsc-rose/20 hover:border-lsc-rose/40 transition-colors group"
      >
        <div className="w-10 h-10 rounded-xl bg-lsc-rose/10 flex items-center justify-center flex-shrink-0">
          <BarChart3 className="w-5 h-5 text-lsc-rose" />
        </div>
        <div className="flex-1">
          <h4 className="font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors">My Reading Insights</h4>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('components.account.overviewSection.discoverTrendsAndPatternsIn')}</p>
        </div>
        <ChevronRight className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-rose transition-colors" />
      </a>

      {/* Reading Certificates Link */}
      <a
        href="/reading/certificates"
        className="flex items-center gap-4 bg-gradient-to-r from-status-warning-50 to-orange-50 dark:from-status-warning-900/10 dark:to-orange-900/10 rounded-xl p-4 border border-lsc-rose/20 hover:border-lsc-rose/40 transition-colors group"
      >
        <div className="w-10 h-10 rounded-xl bg-lsc-rose/10 flex items-center justify-center flex-shrink-0">
          <Award className="w-5 h-5 text-lsc-rose" />
        </div>
        <div className="flex-1">
          <h4 className="font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors">Reading Certificates</h4>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">View certificates earned from reading programs</p>
        </div>
        <ChevronRight className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-rose transition-colors" />
      </a>

      {/* Items Due Soon */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Items Due Soon
          </h3>
          {activeCheckouts.length > 3 && onTabChange && (
            <button
              onClick={() => onTabChange('checkouts')}
              className="text-sm text-lsc-rose hover:text-lsc-rose/80 flex items-center gap-1"
            >
              View all
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {checkoutsLoading ? (
          <div className="motion-safe:animate-pulse space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 bg-sage/20 dark:bg-earth-700 rounded-xl"
              />
            ))}
          </div>
        ) : sortedCheckouts.length === 0 ? (
          <EmptyCheckouts />
        ) : (
          <div className="space-y-3">
            {sortedCheckouts.slice(0, 5).map((checkout) => {
              const daysUntil = getDaysUntilDue(checkout.due_date)
              const overdue = daysUntil < 0

              return (
                <div
                  key={checkout.id}
                  className={`
                    p-4 rounded-xl border-2 transition-colors
                    ${
                      overdue
                        ? 'border-status-danger-200 dark:border-status-danger-800 bg-status-danger-50 dark:bg-status-danger-900/10'
                        : daysUntil <= 3
                        ? 'border-status-warning-200 dark:border-status-warning-800 bg-status-warning-50/50 dark:bg-status-warning-900/10'
                        : 'border-sage/20 dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                    }
                  `}
                >
                  <div className="flex items-start gap-4">
                    {/* Book icon placeholder */}
                    <div className="flex-shrink-0 w-12 h-16 rounded-lg bg-cream dark:bg-lsc-dark flex items-center justify-center">
                      <Book className="w-6 h-6 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={checkout.item_title ?? undefined}>
                        {checkout.item_title}
                      </h4>
                      {checkout.item_author && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={`by ${checkout.item_author}`}>
                          by {checkout.item_author}
                        </p>
                      )}
                      <div className="mt-2">
                        <DueDate dueDate={checkout.due_date} />
                      </div>
                    </div>

                    <div className="flex-shrink-0">
                      {overdue ? (
                        <StatusBadge status="error" label="Overdue" />
                      ) : daysUntil === 0 ? (
                        <StatusBadge status="warning" label="Due Today" />
                      ) : daysUntil === 1 ? (
                        <StatusBadge status="warning" label="Due Tomorrow" />
                      ) : daysUntil <= 3 ? (
                        <StatusBadge status="warning" label={`${daysUntil} days`} />
                      ) : (
                        <StatusBadge status="success" label="On Time" />
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Active Holds */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Your Holds
          </h3>
          {activeHolds.length > 3 && onTabChange && (
            <button
              onClick={() => onTabChange('holds')}
              className="text-sm text-lsc-rose hover:text-lsc-rose/80 flex items-center gap-1"
            >
              View all
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {holdsLoading ? (
          <div className="motion-safe:animate-pulse space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-20 bg-sage/20 dark:bg-earth-700 rounded-xl"
              />
            ))}
          </div>
        ) : sortedHolds.length === 0 ? (
          <EmptyHolds />
        ) : (
          <div className="space-y-3">
            {sortedHolds.slice(0, 5).map((hold) => (
              <div
                key={hold.id}
                className={`
                  p-4 rounded-xl border-2 transition-colors
                  ${
                    hold.status === 'ready'
                      ? 'border-status-success-200 dark:border-status-success-800 bg-status-success-50 dark:bg-status-success-900/10'
                      : 'border-sage/20 dark:border-earth-700 bg-lsc-white dark:bg-earth-800'
                  }
                `}
              >
                <div className="flex items-start gap-4">
                  {/* Book icon placeholder */}
                  <div
                    className={`
                    flex-shrink-0 w-12 h-16 rounded-lg flex items-center justify-center
                    ${
                      hold.status === 'ready'
                        ? 'bg-status-success-100 dark:bg-status-success-900/30'
                        : 'bg-cream dark:bg-lsc-dark'
                    }
                  `}
                  >
                    {hold.status === 'ready' ? (
                      <CheckCircle className="w-6 h-6 text-status-success-600 dark:text-status-success-400" />
                    ) : (
                      <Clock className="w-6 h-6 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-lsc-dark dark:text-lsc-cream truncate" title={hold.item_title ?? undefined}>
                      {hold.item_title}
                    </h4>
                    {hold.item_author && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 truncate" title={`by ${hold.item_author}`}>
                        by {hold.item_author}
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-2 text-sm">
                      {hold.status === 'ready' ? (
                        <span className="text-status-success-700 dark:text-status-success-300 flex items-center gap-1">
                          <CheckCircle className="w-4 h-4" />
                          Ready for pickup
                          {hold.expires_at && (
                            <span className="text-status-success-600 dark:text-status-success-400">
                              {' '}
                              - pick up by{' '}
                              {new Date(hold.expires_at).toLocaleDateString()}
                            </span>
                          )}
                        </span>
                      ) : (
                        <span className="text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Position {hold.position} in queue - your spot is saved
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex-shrink-0">
                    <StatusBadge
                      status={hold.status === 'ready' ? 'success' : 'info'}
                      label={hold.status === 'ready' ? 'Ready' : 'Waiting'}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Helpful tip for new users */}
      {activeCheckouts.length === 0 && activeHolds.length === 0 && (
        <div className="p-6 bg-gradient-to-r from-lsc-rose/5 to-sage/5 dark:from-lsc-rose/10 dark:to-sage/10 rounded-xl">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-lsc-rose/10 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-lsc-rose" />
            </div>
            <div>
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
                Ready to explore?
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                Browse our catalog to find books, movies, music, and more. You can
                search by title, author, or subject - or just browse by category.
                If something catches your eye but isn't available, place a hold and
                we'll save it for you.
              </p>
              <a
                href="/catalog"
                className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-rose text-white rounded-xl font-medium hover:bg-lsc-rose/90 transition-colors"
              >
                Browse Catalog
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Library card info - reassurance about expiration */}
      <div className="p-4 bg-earth-50/50 dark:bg-earth-800/10 border border-lsc-border/50 dark:border-earth-700/50 rounded-xl">
        <div className="flex items-start gap-3">
          <IdCard className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-earth-900 dark:text-lsc-rose-light/80">
              About your library card
            </h4>
            <p className="text-sm text-earth-800 dark:text-lsc-rose-light mt-1">
              Library cards are valid for one year and can be renewed for free at any branch or online.
              We'll send you a reminder before it expires. Even if your card lapses, your holds,
              reading history, and account data are never lost - just renew to pick up where you left off.
            </p>
          </div>
        </div>
      </div>

      {/* Questions welcome - reduce fear of asking */}
      <div className="p-4 bg-sage/5 dark:bg-sage/5 border border-sage/20 dark:border-sage/10 rounded-xl">
        <div className="flex items-start gap-3">
          <HelpCircle className="w-5 h-5 text-sage flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              Questions? We're here to help
            </h4>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              There are no silly questions at the library. Whether you need help finding a book,
              understanding your account, or using our digital resources, our staff love helping.
              Visit any service desk, call us, or{' '}
              <a href="/faq" className="text-lsc-rose hover:underline">check our FAQ</a>.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
