/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Staff Session In-Progress View
 *
 * Real-time session management during tech help sessions.
 */

import { useState, useEffect } from 'react'
import { Play, Pause, CheckCircle, Clock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { differenceInMinutes } from 'date-fns'
import * as techBookingAPI from '@/api/tech-booking-api'
import { useTranslation } from '@/i18n'

interface SessionInProgressViewProps {
  booking: techBookingAPI.BookingDetailResponse
  onSessionEnd: () => void
}

export function SessionInProgressView({
  booking,
  onSessionEnd,
}: SessionInProgressViewProps) {
  const { t } = useTranslation()
  const [elapsed, setElapsed] = useState(0)
  const [isActive, setIsActive] = useState(true)

  const startTime = new Date(booking.start_time)
  const endTime = new Date(booking.end_time)
  const totalMinutes = differenceInMinutes(endTime, startTime)

  // Update elapsed time
  useEffect(() => {
    if (!isActive) return

    const interval = setInterval(() => {
      setElapsed((prev) => Math.min(prev + 1, totalMinutes * 60))
    }, 1000)

    return () => clearInterval(interval)
  }, [isActive, totalMinutes])

  const minutes = Math.floor(elapsed / 60)
  const seconds = elapsed % 60
  const percentComplete = (elapsed / (totalMinutes * 60)) * 100

  return (
    <Card className="border-lsc-rose/50 bg-earth-50 dark:bg-earth-800/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-earth-900 dark:text-earth-200">Session In Progress</CardTitle>
            <p className="text-sm text-lsc-rose dark:text-lsc-rose-light mt-1">
              {booking.topic.replace(/_/g, ' ')} - {booking.contact_name}
            </p>
          </div>
          <Badge className="bg-status-success-500">Live</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Timer */}
        <div className="space-y-2">
          <div className="text-center">
            <div className="text-5xl font-bold text-lsc-rose dark:text-lsc-rose-light font-mono">
              {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              of {totalMinutes} minutes
            </p>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-2 overflow-hidden">
            <div
              className="bg-lsc-rose h-full transition-all duration-300"
              style={{ width: `${percentComplete}%` }}
            />
          </div>
        </div>

        {/* Session Info */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="p-2 bg-lsc-white dark:bg-earth-800 rounded border dark:border-earth-700">
            <div className="text-lsc-dark/70 dark:text-lsc-cream/70">Skill Level</div>
            <div className="font-medium">{booking.skill_level.charAt(0).toUpperCase() + booking.skill_level.slice(1)}</div>
          </div>
          <div className="p-2 bg-lsc-white dark:bg-earth-800 rounded border dark:border-earth-700">
            <div className="text-lsc-dark/70 dark:text-lsc-cream/70">Patron Name</div>
            <div className="font-medium truncate" title={booking.contact_name || 'N/A'}>{booking.contact_name || 'N/A'}</div>
          </div>
        </div>

        {/* Quick Notes Section */}
        <div className="space-y-2">
          <label className="text-sm font-semibold">Quick Notes</label>
          <textarea
            placeholder={t('components.techBooking.sessionInProgressView.whatTopicsAreYouCovering')}
            className="w-full p-2 border rounded text-sm resize-none h-20 focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light focus:border-transparent"
            defaultValue={booking.description || ''}
          />
        </div>

        {/* Controls */}
        <div className="flex gap-2">
          <Button
            variant={isActive ? 'danger' : 'default'}
            size="sm"
            onClick={() => setIsActive(!isActive)}
            className="flex-1"
          >
            {isActive ? (
              <>
                <Pause className="w-4 h-4 mr-2" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Resume
              </>
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onSessionEnd}
            className="flex-1"
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            End Session
          </Button>
        </div>

        {/* Time Warnings */}
        {elapsed > (totalMinutes * 60 * 0.8) && (
          <div className="p-3 bg-status-warning-100 dark:bg-status-warning-900/30 border border-status-warning-500 dark:border-status-warning-700 rounded text-sm text-status-warning-900 dark:text-status-warning-100">
            <Clock className="w-4 h-4 inline mr-2" />
            Session ending soon. Remember to save your notes!
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default SessionInProgressView
