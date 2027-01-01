/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useActiveHolds } from '@/hooks/useActiveHolds'

export interface HoldPositionInfo {
  hasHold: boolean
  isLoading?: boolean
  position: number
  totalAhead: number
  estimatedReadyDate: Date | null
  holdStatus: 'pending' | 'ready' | null
}

const STANDARD_CHECKOUT_DAYS = 21

export function useHoldPosition(itemId: number | undefined) {
  const { data: holds, isLoading } = useActiveHolds(!!itemId)
  const activeHold = itemId === undefined ? undefined : holds?.get(itemId)

  if (!activeHold) {
    return {
      hasHold: false,
      isLoading,
      position: 0,
      totalAhead: 0,
      estimatedReadyDate: null,
      holdStatus: null,
    } as HoldPositionInfo
  }

  const position = activeHold.position
  const totalAhead = Math.max(0, position - 1)
  const estimatedReadyDate = new Date()
  estimatedReadyDate.setDate(estimatedReadyDate.getDate() + totalAhead * STANDARD_CHECKOUT_DAYS)

  return {
    hasHold: true,
    position,
    totalAhead,
    estimatedReadyDate,
    holdStatus: activeHold.status as 'pending' | 'ready',
  } as HoldPositionInfo
}
