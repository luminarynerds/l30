/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import React, { useState } from 'react'
import {
  Calendar,
  CheckCircle,
  X,
} from 'lucide-react'
import { useTranslation } from '@/i18n'

interface Event {
  event_id: number
  title: string
  start_time?: string
  end_time?: string
  location?: string
  category?: string
  audience?: string
}

interface EventCancellationFormProps {
  closureId: number
  closureReason: string
  startDate: string
  endDate: string
  affectedEvents: Event[]
  onCancelEvents?: (eventIds: number[], message: string) => Promise<void>
  isLoading?: boolean
}

export const EventCancellationForm: React.FC<EventCancellationFormProps> = ({
  closureId: _closureId,
  closureReason,
  startDate: _startDate,
  endDate: _endDate,
  affectedEvents,
  onCancelEvents,
  isLoading,
}) => {
  const { t } = useTranslation()
  const [selectedEvents, setSelectedEvents] = useState<number[]>(
    affectedEvents.map((e) => e.event_id)
  )
  const [cancellationMessage, setCancellationMessage] = useState(
    `Due to an unexpected ${closureReason.toLowerCase()}, we have made the difficult decision to cancel this event. We sincerely apologize for any inconvenience and appreciate your understanding.`
  )
  const [notifyAttendees, setNotifyAttendees] = useState(true)
  const [cancelledEventIds, setCancelledEventIds] = useState<number[]>([])

  const handleToggleEvent = (eventId: number) => {
    setSelectedEvents((prev) =>
      prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId]
    )
  }

  const handleSelectAll = () => {
    if (selectedEvents.length === affectedEvents.length) {
      setSelectedEvents([])
    } else {
      setSelectedEvents(affectedEvents.map((e) => e.event_id))
    }
  }

  const handleCancel = async () => {
    if (selectedEvents.length === 0) return

    try {
      await onCancelEvents?.(selectedEvents, cancellationMessage)
      setCancelledEventIds([...cancelledEventIds, ...selectedEvents])
      setSelectedEvents([])
    } catch (err: unknown) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
    }
  }

  const remainingEvents = affectedEvents.filter(
    (e) => !cancelledEventIds.includes(e.event_id)
  )
  const cancelledCount = cancelledEventIds.length

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Calendar className="w-5 h-5 text-status-warning-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-status-warning-900 dark:text-status-warning-200">
              {affectedEvents.length} event(s) scheduled during closure
            </h3>
            <p className="text-sm text-status-warning-800 dark:text-status-warning-300 mt-1">
              Select events to cancel and notify attendees. You can reschedule them later.
            </p>
          </div>
        </div>
      </div>

      {/* Status Summary */}
      {cancelledCount > 0 && (
        <div className="bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg p-4 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-status-success-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-status-success-800 dark:text-status-success-300">
            <p className="font-medium">
              {cancelledCount} event(s) cancelled
            </p>
            <p className="mt-1">
              Attendees have been notified. {remainingEvents.length} event(s) remaining.
            </p>
          </div>
        </div>
      )}

      {/* Events List */}
      {remainingEvents.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">
              Events to Cancel ({selectedEvents.length}/{remainingEvents.length})
            </h4>
            <button
              onClick={handleSelectAll}
              className="text-sm text-lsc-rose dark:text-lsc-rose-light hover:text-lsc-rose dark:text-lsc-rose-light font-medium"
            >
              {selectedEvents.length === remainingEvents.length
                ? 'Deselect All'
                : 'Select All'}
            </button>
          </div>

          <div className="space-y-3">
            {remainingEvents.map((event) => (
              <div
                key={event.event_id}
                className="border border-lsc-border dark:border-earth-700 rounded-lg p-4 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={selectedEvents.includes(event.event_id)}
                    onChange={() => handleToggleEvent(event.event_id)}
                    className="w-5 h-5 rounded border-lsc-border dark:border-earth-700 text-lsc-rose dark:text-lsc-rose-light cursor-pointer mt-0.5"
                  />
                  <div className="flex-1">
                    <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {event.title}
                    </h4>
                    <div className="grid grid-cols-2 gap-3 mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {event.start_time && (
                        <div>
                          <span className="font-medium">Time:</span>{' '}
                          {new Date(event.start_time).toLocaleString()}
                        </div>
                      )}
                      {event.location && (
                        <div>
                          <span className="font-medium">Location:</span>{' '}
                          {event.location}
                        </div>
                      )}
                      {event.category && (
                        <div>
                          <span className="font-medium">Category:</span>{' '}
                          {event.category}
                        </div>
                      )}
                      {event.audience && (
                        <div>
                          <span className="font-medium">Audience:</span>{' '}
                          {event.audience}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cancellation Message */}
      {selectedEvents.length > 0 && (
        <div>
          <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">
            Cancellation Message
          </h4>
          <div className="space-y-2">
            <textarea
              value={cancellationMessage}
              onChange={(e) => setCancellationMessage(e.target.value)}
              rows={4}
              placeholder={t('components.closureManagement.eventCancellationForm.messageToSendToEvent')}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light font-sm dark:bg-earth-800 dark:text-earth-50"
            />
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              This message will be sent to all registered attendees via email.
            </p>
          </div>
        </div>
      )}

      {/* Notification Options */}
      {selectedEvents.length > 0 && (
        <div className="border border-lsc-border dark:border-earth-700 rounded-lg p-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={notifyAttendees}
              onChange={(e) => setNotifyAttendees(e.target.checked)}
              className="w-4 h-4 rounded border-lsc-border dark:border-earth-700"
            />
            <span className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
              Notify attendees via email
            </span>
          </label>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 ml-6">
            {notifyAttendees
              ? `${selectedEvents.length} event(s) - attendees will receive cancellation notice`
              : `${selectedEvents.length} event(s) - no notifications will be sent`}
          </p>
        </div>
      )}

      {/* Preview Message */}
      {selectedEvents.length > 0 && notifyAttendees && (
        <div>
          <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">Email Preview</h4>
          <div className="bg-earth-50 dark:bg-earth-900 border border-lsc-border dark:border-earth-700 rounded-lg p-4">
            <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded p-4 max-h-40 overflow-y-auto text-sm">
              <p className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">Subject: Event Cancelled</p>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-pre-wrap">
                {`Dear Attendee,\\We regret to inform you that the following event has been cancelled:\\${selectedEvents
                  .map((id) => {
                    const event = remainingEvents.find(
                      (e) => e.event_id === id
                    )
                    return event?.title
                  })
                  .join(', ')}\\${cancellationMessage}\\Thank you for your understanding.\\Best regards,Your Library Team`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        {selectedEvents.length > 0 && (
          <>
            <button
              onClick={handleCancel}
              disabled={isLoading}
              className="flex-1 py-3 bg-status-danger-600 hover:bg-status-danger-700 text-white rounded font-medium flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <X className="w-5 h-5" />
              {isLoading ? 'Cancelling...' : `Cancel ${selectedEvents.length} Event(s)`}
            </button>
          </>
        )}
      </div>

      {affectedEvents.length === 0 && (
        <div className="bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg p-4 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-status-success-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-status-success-800 dark:text-status-success-300">
            <p className="font-medium">No events scheduled</p>
            <p className="mt-1">
              There are no events scheduled during the closure period.
            </p>
          </div>
        </div>
      )}

      {remainingEvents.length === 0 && affectedEvents.length > 0 && (
        <div className="bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg p-4 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-status-success-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-status-success-800 dark:text-status-success-300">
            <p className="font-medium">All events cancelled</p>
            <p className="mt-1">
              All {cancelledCount} event(s) have been successfully cancelled and attendees notified.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
