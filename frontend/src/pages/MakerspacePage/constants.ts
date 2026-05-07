/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Makerspace constants and utilities
 */

export const DEFAULT_TIME_SLOTS = [
  '9:00 AM - 11:00 AM',
  '11:00 AM - 1:00 PM',
  '1:00 PM - 3:00 PM',
  '3:00 PM - 5:00 PM',
  '5:00 PM - 7:00 PM',
]

export function generateTimeSlotsFromHours(
  openTime: string,
  closeTime: string,
  slotDurationMinutes: number = 120
): string[] {
  const slots: string[] = []
  const [openHour = 0, openMin = 0] = openTime.split(':').map(Number)
  const [closeHour = 0, closeMin = 0] = closeTime.split(':').map(Number)
  const openMinutes = openHour * 60 + openMin
  const closeMinutes = closeHour * 60 + closeMin

  for (let startMinutes = openMinutes; startMinutes + slotDurationMinutes <= closeMinutes; startMinutes += slotDurationMinutes) {
    const endMinutes = startMinutes + slotDurationMinutes
    const formatTime = (minutes: number): string => {
      const hours = Math.floor(minutes / 60)
      const mins = minutes % 60
      const period = hours >= 12 ? 'PM' : 'AM'
      const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours
      return mins === 0 ? `${displayHours}:00 ${period}` : `${displayHours}:${mins.toString().padStart(2, '0')} ${period}`
    }
    slots.push(`${formatTime(startMinutes)} - ${formatTime(endMinutes)}`)
  }
  return slots
}
