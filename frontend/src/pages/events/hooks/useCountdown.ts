/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react'

/**
 * Minutes remaining until `startTime`, recomputed every minute.
 *
 * Calm by design: returns `minutesUntil` only while the event is within the
 * next hour (and not yet started); otherwise null. Cards render a soft
 * "Starting soon" label from this — no hour-scale countdown, no alarm, no
 * urgency styling. Events further out use a relative date label instead.
 */
export function useCountdown(startTime: string): { minutesUntil: number | null } {
  const [minutesUntil, setMinutesUntil] = useState<number | null>(null)

  useEffect(() => {
    const recompute = () => {
      const diff = new Date(startTime).getTime() - Date.now()
      // Only surface within the final hour before start.
      if (diff <= 0 || diff > 60 * 60 * 1000) {
        setMinutesUntil(null)
        return
      }
      setMinutesUntil(Math.max(1, Math.ceil(diff / 60000)))
    }

    recompute()
    const interval = setInterval(recompute, 60000) // Update every minute

    return () => clearInterval(interval)
  }, [startTime])

  return { minutesUntil }
}
