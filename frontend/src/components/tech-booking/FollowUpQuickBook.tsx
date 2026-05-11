/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Follow-Up Quick Book Component
 *
 * One-click follow-up session rebooking based on recommendations.
 */

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Zap, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { addDays, format } from 'date-fns'
import * as techBookingAPI from '@/api/tech-booking-api'
import { useTranslation} from '@/i18n'
import { clean } from '@/lib/utils'

interface FollowUpQuickBookProps {
  originalBooking: techBookingAPI.BookingDetailResponse
  onFollowUpBooked: (booking: techBookingAPI.TechAssistanceBooking) => void
}

export function FollowUpQuickBook({
  originalBooking,
  onFollowUpBooked,
}: FollowUpQuickBookProps) {
  const { t } = useTranslation()
  const [suggestedTiming, setSuggestedTiming] = useState('1 week')
  const [showBooking, setShowBooking] = useState(false)

  const followUp = originalBooking.follow_ups?.[0]
  const impact = originalBooking.impact_tracking

  const createFollowUpMutation = useMutation({
    mutationFn: async () => {
      // Calculate suggested date based on timing
      let daysToAdd = 7 // default 1 week
      if (suggestedTiming === '2 weeks') daysToAdd = 14
      if (suggestedTiming === '2 weeks') daysToAdd = 14
      if (suggestedTiming === '1 month') daysToAdd = 30

      const suggestedDate = addDays(new Date(), daysToAdd)
      const startTime = new Date(suggestedDate)
      startTime.setHours(10, 0, 0, 0) // Default 10 AM

      const endTime = new Date(startTime)
      endTime.setHours(11, 0, 0, 0) // 1 hour session

      return techBookingAPI.createBooking(clean({
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        topic: originalBooking.topic,
        skill_level: 'intermediate', // Assume improved from original
        description: `Follow-up session: ${originalBooking.session_notes?.[0]?.recommendations || 'Continue learning'}`,
        contact_name: originalBooking.contact_name,
        contact_email: originalBooking.contact_email,
        contact_phone: originalBooking.contact_phone,
      }))
    },
    onSuccess: (booking) => {
      toast.success(t('components.techBooking.followUpQuickBook.followUpSessionBookedConfirmation'))
      onFollowUpBooked(booking)
      setShowBooking(false)
    },
    onError: (error: Error) => {
      toast.error(error?.message || t('toast.tech-booking.failedToBookFollowup'))
    },
  })

  if (!followUp || !impact) return null

  const confidenceImprovement = impact.confidence_after
    ? impact.confidence_after - (impact.confidence_before || 0)
    : 0

  const shouldSuggestFollowUp =
    !impact.goal_achieved || confidenceImprovement < 2 || !impact.interested_in_future_sessions

  if (!shouldSuggestFollowUp && followUp.status === 'not_needed')
    return null

  return (
    <Card className="border-category-500 bg-gradient-to-r from-category-50 to-lsc-rose/10 dark:from-category-900/20 dark:to-lsc-rose/20">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-category-600" />
            <CardTitle className="text-category-900 dark:text-category-100">
              {followUp?.status === 'pending' ? 'Follow-up Recommended' : 'Quick Rebook'}
            </CardTitle>
          </div>
          {impact.interested_in_future_sessions && (
            <Badge className="bg-status-success-600">Patron Interested</Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Recommendation Details */}
        <div className="space-y-3">
          <div className="p-3 bg-lsc-white dark:bg-earth-800 rounded border border-category-200 dark:border-category-700">
            <h4 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Why a Follow-up?
            </h4>
            <ul className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
              {!impact.goal_achieved && (
                <li className="flex items-center gap-2">
                  <span className="text-category-600">•</span>
                  Primary goal not yet achieved
                </li>
              )}
              {confidenceImprovement < 2 && (
                <li className="flex items-center gap-2">
                  <span className="text-category-600">•</span>
                  More practice recommended ({confidenceImprovement} level improvement)
                </li>
              )}
              {impact.interested_in_future_sessions && (
                <li className="flex items-center gap-2">
                  <span className="text-category-600">•</span>
                  Patron expressed interest in continuing
                </li>
              )}
            </ul>
          </div>

          {/* Staff Recommendation */}
          {impact.staff_recommendation && (
            <div className="p-3 bg-earth-50 dark:bg-earth-800/20 rounded border border-lsc-border dark:border-earth-700">
              <h4 className="text-sm font-semibold text-earth-900 dark:text-earth-200 mb-1">
                Recommendation
              </h4>
              <p className="text-sm text-earth-800 dark:text-lsc-rose-light">{impact.staff_recommendation}</p>
            </div>
          )}
        </div>

        {/* Timing Selection */}
        {!showBooking ? (
          <Button
            onClick={() => setShowBooking(true)}
            className="w-full bg-category-600 hover:bg-category-700 text-white"
            size="lg"
          >
            <Zap className="w-4 h-4 mr-2" />
            Book Follow-up Session
          </Button>
        ) : (
          <div className="space-y-3 p-3 bg-lsc-white dark:bg-earth-800 rounded border border-category-300 dark:border-category-700">
            <Label htmlFor="timing" className="text-sm font-semibold">
              When should the follow-up be?
            </Label>
            <Select value={suggestedTiming} onValueChange={setSuggestedTiming}>
              <SelectTrigger id="timing">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1 week">1 Week ({format(addDays(new Date(), 7), 'MMM d')})</SelectItem>
                <SelectItem value="2 weeks">2 Weeks ({format(addDays(new Date(), 14), 'MMM d')})</SelectItem>
                <SelectItem value="1 month">1 Month ({format(addDays(new Date(), 30), 'MMM d')})</SelectItem>
              </SelectContent>
            </Select>

            <div className="p-3 bg-category-50 dark:bg-category-900/20 rounded text-sm text-category-900 dark:text-category-100">
              <div className="font-semibold mb-1">Session Details:</div>
              <div>Topic: {originalBooking.topic.replace(/_/g, ' ')}</div>
              <div>Duration: 1 hour</div>
              <div>{t('components.techBooking.followUpQuickBook.timeAmCanRescheduleAfter')}</div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={() => createFollowUpMutation.mutate()}
                disabled={createFollowUpMutation.isPending}
                className="flex-1 bg-status-success-600 hover:bg-status-success-700"
              >
                {createFollowUpMutation.isPending ? (
                  'Booking...'
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Confirm Booking
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowBooking(false)}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Alternative: Patron Decides Later */}
        <div className="text-center">
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
            Patron can also rebook anytime from their booking history
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

export default FollowUpQuickBook
