/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react'
import {
  Calendar,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { useTranslation } from '@/i18n'
import { getStatusBadge } from './utils'
import type { useMakerspace } from './useMakerspace'

type MakerspaceReturn = ReturnType<typeof useMakerspace>

interface BookingTabProps {
  resourcesData: MakerspaceReturn['resourcesData']
  resourcesLoading: MakerspaceReturn['resourcesLoading']
  selectedEquipment: MakerspaceReturn['selectedEquipment']
  setSelectedEquipment: MakerspaceReturn['setSelectedEquipment']
  selectedDate: MakerspaceReturn['selectedDate']
  setSelectedDate: MakerspaceReturn['setSelectedDate']
  selectedTime: MakerspaceReturn['selectedTime']
  setSelectedTime: MakerspaceReturn['setSelectedTime']
  timeSlots: MakerspaceReturn['timeSlots']
  myReservationsData: MakerspaceReturn['myReservationsData']
  reservationsLoading: MakerspaceReturn['reservationsLoading']
  hasResourceCertification: MakerspaceReturn['hasResourceCertification']
  handleBookingSubmit: MakerspaceReturn['handleBookingSubmit']
  createReservationMutation: MakerspaceReturn['createReservationMutation']
}

const BookingTab: React.FC<BookingTabProps> = ({
  resourcesData,
  resourcesLoading,
  selectedEquipment,
  setSelectedEquipment,
  selectedDate,
  setSelectedDate,
  selectedTime,
  setSelectedTime,
  timeSlots,
  myReservationsData,
  reservationsLoading,
  hasResourceCertification,
  handleBookingSubmit,
  createReservationMutation,
}) => {
  const { t } = useTranslation()

  // Get available resources
  const availableResources = resourcesData?.items?.filter((r) => r.status === 'available') || []

  return (
    <div>
      {/* Booking Form */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-6">
          Reserve Equipment Time
        </h3>

        {resourcesLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange mr-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Loading equipment...</p>
          </div>
        ) : availableResources.length === 0 ? (
          <div className="py-8 text-center">
            <AlertCircle className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              No equipment currently available for booking. Please try again later.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Equipment Selection */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                Select Equipment
              </label>
              <select
                value={selectedEquipment}
                onChange={(e) => setSelectedEquipment(e.target.value ? Number(e.target.value) : '')}
                className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
              >
                <option value="">Choose equipment...</option>
                {availableResources.map((resource) => (
                  <option key={resource.id} value={resource.id}>
                    {resource.name} - {resource.resource_type.replace('_', ' ')}
                    {resource.requires_certification && !hasResourceCertification(resource.id) ? ' (Certification Required)' : ''}
                  </option>
                ))}
              </select>
              {selectedEquipment && !hasResourceCertification(selectedEquipment as number) && (
                <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  You need certification for this equipment. Visit the Certifications tab to enroll.
                </p>
              )}
            </div>

          {/* Date Selection */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              Select Date
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
          </div>

          {/* Time Selection */}
          <div>
            <label id="time-slot-label" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              Select Time Slot
            </label>
            <div
              role="listbox"
              aria-labelledby="time-slot-label"
              aria-required="true"
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3"
            >
              {timeSlots.map((slot, index) => (
                <button
                  key={slot}
                  role="option"
                  aria-selected={selectedTime === slot}
                  tabIndex={selectedTime === slot || (!selectedTime && index === 0) ? 0 : -1}
                  onClick={() => setSelectedTime(slot)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                      e.preventDefault()
                      const nextIndex = (index + 1) % timeSlots.length
                      const nextSlot = timeSlots[nextIndex]
                      if (nextSlot) setSelectedTime(nextSlot)
                    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                      e.preventDefault()
                      const prevIndex = (index - 1 + timeSlots.length) % timeSlots.length
                      const prevSlot = timeSlots[prevIndex]
                      if (prevSlot) setSelectedTime(prevSlot)
                    }
                  }}
                  className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 ${
                    selectedTime === slot
                      ? 'bg-lsc-orange text-white border-earth-600'
                      : 'bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80 border-lsc-border dark:border-earth-700 hover:border-earth-400'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          {/* Booking Rules */}
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-4">
            <h4 className="font-medium text-lsc-dark dark:text-earth-50 mb-2">Booking Guidelines</h4>
            <ul className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
              <li>{t('makerspace.sessionsAreLimitedToHours')}</li>
              <li>{t('makerspace.cancelAtLeastHoursIn')}</li>
              <li>{t('makerspace.bringYourOwnMaterialsOr')}</li>
              <li>{t('makerspace.libraryCardRequiredForAll')}</li>
            </ul>
          </div>

            {/* Submit Button */}
            <button
              onClick={handleBookingSubmit}
              disabled={!selectedEquipment || !selectedDate || !selectedTime || createReservationMutation.isPending}
              className={`w-full px-6 py-3 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 ${
                selectedEquipment && selectedDate && selectedTime && !createReservationMutation.isPending
                  ? 'bg-lsc-orange hover:bg-lsc-orange/90 text-white'
                  : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 cursor-not-allowed'
              }`}
            >
              {createReservationMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  Creating Reservation...
                </>
              ) : (
                'Confirm Booking'
              )}
            </button>
          </div>
        )}
      </div>

      {/* My Bookings Section */}
      <div className="mt-8">
        <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-4">
          Your Upcoming Reservations
        </h3>
        {reservationsLoading ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-orange mb-2" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Loading reservations...</p>
          </div>
        ) : myReservationsData?.items && myReservationsData.items.length > 0 ? (
          <div className="space-y-3">
            {myReservationsData.items.map((reservation) => (
              <div
                key={reservation.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-medium text-lsc-dark dark:text-earth-50">
                      {reservation.resource_name || 'Equipment'}
                    </h4>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {new Date(reservation.start_time).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}{' '}
                      {new Date(reservation.start_time).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}{' '}
                      -{' '}
                      {new Date(reservation.end_time).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  {getStatusBadge(reservation.status)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
            <Calendar aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              No upcoming reservations. Reserve equipment time above!
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default BookingTab
