/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Makerspace utility functions (presentational helpers)
 */
import React from 'react'

export function getStatusBadge(status: string): React.ReactElement | null {
  switch (status) {
    case 'available':
      return React.createElement(
        'span',
        { className: 'px-2 py-0.5 rounded text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' },
        'Available'
      )
    case 'in_use':
      return React.createElement(
        'span',
        { className: 'px-2 py-0.5 rounded text-xs font-medium bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light' },
        'In Use'
      )
    case 'maintenance':
      return React.createElement(
        'span',
        { className: 'px-2 py-0.5 rounded text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' },
        'Maintenance'
      )
    case 'offline':
      return React.createElement(
        'span',
        { className: 'px-2 py-0.5 rounded text-xs font-medium bg-earth-100 dark:bg-earth-900/30 text-earth-700 dark:text-earth-300' },
        'Offline'
      )
    default:
      return null
  }
}

const JOB_STATUS_MAP: Record<string, { bg: string; text: string; label: string }> = {
  pending_review: { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400', label: 'Pending Review' },
  approved: { bg: 'bg-earth-100 dark:bg-earth-800/30', text: 'text-lsc-orange dark:text-lsc-orange-light', label: 'Approved' },
  queued: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-700 dark:text-purple-400', label: 'In Queue' },
  in_progress: { bg: 'bg-orange-100 dark:bg-orange-900/30', text: 'text-orange-700 dark:text-orange-400', label: 'Printing' },
  completed: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400', label: 'Completed' },
  ready_pickup: { bg: 'bg-teal-100 dark:bg-teal-900/30', text: 'text-teal-700 dark:text-teal-400', label: 'Ready for Pickup' },
  picked_up: { bg: 'bg-earth-100 dark:bg-earth-900/30', text: 'text-earth-700 dark:text-earth-300', label: 'Picked Up' },
  cancelled: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400', label: 'Cancelled' },
  failed: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400', label: 'Failed' },
}

const FALLBACK_STATUS = { bg: 'bg-earth-100 dark:bg-earth-900/30', text: 'text-earth-700 dark:text-earth-300', label: 'Unknown' }

export function getJobStatusBadge(status: string): React.ReactElement {
  const config = JOB_STATUS_MAP[status] ?? FALLBACK_STATUS
  return React.createElement(
    'span',
    { className: `px-2 py-0.5 rounded text-xs font-medium ${config.bg} ${config.text}` },
    config.label
  )
}
