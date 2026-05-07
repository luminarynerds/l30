/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react'

export function useCountdown(startTime: string): { timeLeft: string | null; isUrgent: boolean } {
  const [timeLeft, setTimeLeft] = useState<string | null>(null)
  const [isUrgent, setIsUrgent] = useState(false)

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date()
      const eventStart = new Date(startTime)
      const diff = eventStart.getTime() - now.getTime()

      // Only show countdown for events within 24 hours
      if (diff <= 0 || diff > 24 * 60 * 60 * 1000) {
        setTimeLeft(null)
        setIsUrgent(false)
        return
      }

      const hours = Math.floor(diff / (1000 * 60 * 60))
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

      // Urgent if less than 2 hours
      setIsUrgent(hours < 2)

      if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m`)
      } else {
        setTimeLeft(`${minutes}m`)
      }
    }

    calculateTimeLeft()
    const interval = setInterval(calculateTimeLeft, 60000) // Update every minute

    return () => clearInterval(interval)
  }, [startTime])

  return { timeLeft, isUrgent }
}
