/**
 * Booking Confirmation Modal
 *
 * Displays after successful booking with details and next steps.
 */

import { useState } from 'react'
import { CheckCircle, Calendar, Clock, User, Mail, Bell, Copy } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import * as techBookingAPI from '@/api/tech-booking-api'

interface BookingConfirmationModalProps {
  isOpen: boolean
  booking: techBookingAPI.TechAssistanceBooking
  onClose: () => void
}

export function BookingConfirmationModal({
  isOpen,
  booking,
  onClose,
}: BookingConfirmationModalProps) {
  const [wantReminder, setWantReminder] = useState(true)
  const [copied, setCopied] = useState(false)

  const startTime = new Date(booking.start_time)
  const endTime = new Date(booking.end_time)
  const duration = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60))

  const handleCopyConfirmation = () => {
    const confirmationText = `
Tech Help Session Confirmation
Booking ID: ${booking.id}
Topic: ${booking.topic.replace(/_/g, ' ')}
Date: ${format(startTime, 'EEEE, MMMM d, yyyy')}
Time: ${format(startTime, 'h:mm a')} - ${format(endTime, 'h:mm a')}
Duration: ${duration} minutes
Skill Level: ${booking.skill_level}
    `.trim()

    navigator.clipboard.writeText(confirmationText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('Confirmation copied to clipboard')
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Session Booked!" size="lg">
      <div className="space-y-6">
        {/* Subtitle */}
        <div className="flex items-center gap-2 -mt-2">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Your tech help session is confirmed</p>
        </div>

        {/* Booking Details */}
        <div className="space-y-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <h3 className="font-semibold text-blue-900 dark:text-blue-100">Session Details</h3>

          <div className="space-y-2 text-sm">
            <div className="flex items-start gap-2">
              <span className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70 min-w-24">Topic:</span>
              <span className="text-lsc-dark dark:text-lsc-cream">{booking.topic.replace(/_/g, ' ').toUpperCase()}</span>
            </div>

            <div className="flex items-start gap-2">
              <Calendar className="w-4 h-4 text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5" />
              <div className="text-lsc-dark dark:text-lsc-cream">
                {format(startTime, 'EEEE, MMMM d, yyyy')}
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5" />
              <div className="text-lsc-dark dark:text-lsc-cream">
                {format(startTime, 'h:mm a')} - {format(endTime, 'h:mm a')} ({duration} min)
              </div>
            </div>

            <div className="flex items-start gap-2">
              <User className="w-4 h-4 text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5" />
              <div className="text-lsc-dark dark:text-lsc-cream">
                Skill Level: <span className="font-medium">{booking.skill_level.charAt(0).toUpperCase() + booking.skill_level.slice(1)}</span>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <span className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70 min-w-24">Status:</span>
              <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200 text-xs font-medium rounded-full">
                {booking.status.replace(/_/g, ' ').toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Confirmation Code */}
        <div className="space-y-2">
          <Label className="text-sm font-semibold">Confirmation ID</Label>
          <div className="flex items-center gap-2 p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded border border-lsc-border dark:border-earth-700">
            <code className="flex-1 font-mono text-sm text-lsc-dark dark:text-lsc-cream">{booking.id}</code>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleCopyConfirmation}
              className="px-2"
            >
              {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        {/* Reminder Preference */}
        <div className="flex items-center space-x-2 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
          <Checkbox
            id="reminder"
            checked={wantReminder}
            onCheckedChange={(checked) => setWantReminder(checked as boolean)}
          />
          <Label htmlFor="reminder" className="text-sm cursor-pointer flex-1">
            <div className="flex items-center gap-1">
              <Bell className="w-4 h-4" />
              Send email reminder 24 hours before
            </div>
          </Label>
        </div>

        {/* Next Steps */}
        <div className="space-y-2 p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded border border-lsc-border dark:border-earth-700">
          <h4 className="font-semibold text-sm text-lsc-dark dark:text-lsc-cream">What's Next?</h4>
          <ol className="space-y-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 list-decimal list-inside">
            <li>Check your email for confirmation details</li>
            <li>Arrive 5 minutes early to your session</li>
            <li>Our staff will help you achieve your tech goals!</li>
            <li>After the session, you'll receive resource materials</li>
          </ol>
        </div>

        {/* Contact Info */}
        {booking.contact_email && (
          <div className="flex items-start gap-2 p-3 bg-lsc-cream/50 dark:bg-earth-700/50 rounded border border-lsc-border dark:border-earth-700 text-sm">
            <Mail className="w-4 h-4 text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium text-lsc-dark dark:text-lsc-cream">Confirmation sent to:</div>
              <div className="text-lsc-dark/70 dark:text-lsc-cream/70">{booking.contact_email}</div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
          <Button onClick={onClose} className="flex-1">
            Done
          </Button>
          <Button variant="outline" onClick={() => window.location.href = '/tech-booking'} className="flex-1">
            View All Bookings
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export default BookingConfirmationModal
