import type { ConsortiumMemberStatus, BillingStatus } from '../../../api/consortium-api'

// Status badge styles
export const STATUS_STYLES: Record<ConsortiumMemberStatus, { bg: string; text: string }> = {
  PENDING: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400' },
  ACTIVE: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400' },
  SUSPENDED: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400' },
  WITHDRAWN: { bg: 'bg-earth-100 dark:bg-earth-900/30', text: 'text-earth-700 dark:text-earth-300' },
  EXPELLED: { bg: 'bg-red-200 dark:bg-red-900/50', text: 'text-red-800 dark:text-red-300' },
}

export const BILLING_STATUS_STYLES: Record<BillingStatus, { bg: string; text: string }> = {
  PENDING: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400' },
  INVOICED: { bg: 'bg-earth-100 dark:bg-earth-800/30', text: 'text-brand-accent dark:text-brand-accent-light' },
  PAID: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400' },
  OVERDUE: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400' },
  DISPUTED: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-400' },
  CANCELLED: { bg: 'bg-earth-100 dark:bg-earth-900/30', text: 'text-earth-700 dark:text-earth-300' },
}

export const MEMBER_TYPE_LABELS: Record<string, string> = {
  FULL: 'Full Member',
  ASSOCIATE: 'Associate',
  AFFILIATE: 'Affiliate',
  FOUNDING: 'Founding Member',
}
