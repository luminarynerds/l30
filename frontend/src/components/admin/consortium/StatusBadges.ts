/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import type { ConsortiumMemberStatus, BillingStatus } from '../../../api/consortium-api'

// Status badge styles
export const STATUS_STYLES: Record<ConsortiumMemberStatus, { bg: string; text: string }> = {
  pending: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400' },
  active: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400' },
  suspended: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400' },
  withdrawn: { bg: 'bg-earth-100 dark:bg-earth-900/30', text: 'text-earth-700 dark:text-earth-300' },
  expelled: { bg: 'bg-red-200 dark:bg-red-900/50', text: 'text-red-800 dark:text-red-300' },
}

export const BILLING_STATUS_STYLES: Record<BillingStatus, { bg: string; text: string }> = {
  pending: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400' },
  invoiced: { bg: 'bg-earth-100 dark:bg-earth-800/30', text: 'text-lsc-orange dark:text-lsc-orange-light' },
  paid: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400' },
  overdue: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400' },
  disputed: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-400' },
  cancelled: { bg: 'bg-earth-100 dark:bg-earth-900/30', text: 'text-earth-700 dark:text-earth-300' },
}

export const MEMBER_TYPE_LABELS: Record<string, string> = {
  FULL: 'Full Member',
  ASSOCIATE: 'Associate',
  AFFILIATE: 'Affiliate',
  FOUNDING: 'Founding Member',
}
