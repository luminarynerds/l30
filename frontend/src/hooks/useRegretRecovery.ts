/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * useRegretRecovery Hook
 *
 * Pre-flight check for destructive actions: fetches the regret recovery
 * timeline from the backend before showing a confirmation dialog.
 *
 * The timeline tells users:
 * - Can they undo within 5 minutes?
 * - Can they undo within 1 hour?
 * - Can they undo with help within 1 day?
 * - Can they undo with IT help within 1 week?
 * - Is it truly gone forever after that?
 *
 * Regret is human. Recovery should be possible.
 */

import { useState, useCallback } from 'react'
import { get } from '@/lib/api-client'

export interface RecoveryWindow {
  timeframe: string
  seconds: number
  difficulty: 'self_service' | 'staff_help' | 'admin_help' | 'it_help' | 'impossible'
  method: string
  available: boolean
}

export interface RegretRecoveryTimeline {
  action_key: string
  action_label: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  requires_confirmation: boolean
  requires_typed_confirmation: boolean
  soft_delete: boolean
  windows: RecoveryWindow[]
  what_is_lost: string
  what_is_kept: string
  reassurance: string
}

export interface ConfirmationRequirements {
  action_key: string
  requires_confirmation: boolean
  requires_typed_confirmation: boolean
  severity: 'low' | 'medium' | 'high' | 'critical'
  timeline: RegretRecoveryTimeline
}

interface UseRegretRecoveryReturn {
  /** Fetch the recovery timeline for a specific action key */
  fetchTimeline: (actionKey: string) => Promise<RegretRecoveryTimeline | null>
  /** Pre-flight check: should this endpoint show a confirmation dialog? */
  checkConfirmation: (method: string, path: string) => Promise<ConfirmationRequirements | null>
  /** The most recently fetched timeline */
  timeline: RegretRecoveryTimeline | null
  /** Whether a fetch is in progress */
  isLoading: boolean
  /** Any error from the last fetch */
  error: string | null
}

export function useRegretRecovery(): UseRegretRecoveryReturn {
  const [timeline, setTimeline] = useState<RegretRecoveryTimeline | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchTimeline = useCallback(async (actionKey: string): Promise<RegretRecoveryTimeline | null> => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await get<RegretRecoveryTimeline>(
        `/undo/regret-timeline/${encodeURIComponent(actionKey)}`
      )
      setTimeline(result)
      return result
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch recovery timeline'
      setError(message)
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  const checkConfirmation = useCallback(async (method: string, path: string): Promise<ConfirmationRequirements | null> => {
    setIsLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ method, path })
      const result = await get<ConfirmationRequirements>(
        `/undo/confirm-before?${params.toString()}`
      )
      setTimeline(result.timeline)
      return result
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to check confirmation requirements'
      setError(message)
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  return {
    fetchTimeline,
    checkConfirmation,
    timeline,
    isLoading,
    error,
  }
}

/**
 * Human-friendly labels for recovery difficulty levels.
 */
export const DIFFICULTY_LABELS: Record<RecoveryWindow['difficulty'], string> = {
  self_service: 'You can fix this yourself',
  staff_help: 'A staff member can help',
  admin_help: 'An admin can help',
  it_help: 'IT support needed',
  impossible: 'Cannot be recovered',
}

/**
 * Severity color mapping for UI display.
 */
export const SEVERITY_COLORS: Record<RegretRecoveryTimeline['severity'], {
  bg: string
  text: string
  border: string
  icon: string
}> = {
  low: {
    bg: 'bg-earth-50 dark:bg-earth-800/20',
    text: 'text-earth-800 dark:text-lsc-orange-light/80',
    border: 'border-earth-200 dark:border-earth-700',
    icon: 'text-lsc-orange dark:text-lsc-orange-light',
  },
  medium: {
    bg: 'bg-amber-50 dark:bg-amber-900/20',
    text: 'text-amber-800 dark:text-amber-200',
    border: 'border-amber-200 dark:border-amber-800',
    icon: 'text-amber-600 dark:text-amber-400',
  },
  high: {
    bg: 'bg-orange-50 dark:bg-orange-900/20',
    text: 'text-orange-800 dark:text-orange-200',
    border: 'border-orange-200 dark:border-orange-800',
    icon: 'text-orange-600 dark:text-orange-400',
  },
  critical: {
    bg: 'bg-red-50 dark:bg-red-900/20',
    text: 'text-red-800 dark:text-red-200',
    border: 'border-red-200 dark:border-red-800',
    icon: 'text-red-600 dark:text-red-400',
  },
}
