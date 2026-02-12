/**
 * Constants for Staff Room Management Page
 */

import {
  Wifi, Projector, Monitor, Phone, Coffee, Accessibility
} from 'lucide-react'

export const ROOM_TYPES = [
  { value: 'study_room', label: 'Study Room' },
  { value: 'meeting_room', label: 'Meeting Room' },
  { value: 'computer_lab', label: 'Computer Lab' },
  { value: 'event_space', label: 'Event Space' },
  { value: 'quiet_room', label: 'Quiet Room' },
  { value: 'group_study', label: 'Group Study' },
  { value: 'recording_studio', label: 'Recording Studio' },
  { value: 'makerspace', label: 'Makerspace' },
]

export const AMENITIES = [
  { id: 'wifi', label: 'WiFi', icon: Wifi },
  { id: 'projector', label: 'Projector', icon: Projector },
  { id: 'whiteboard', label: 'Whiteboard', icon: Monitor },
  { id: 'monitor', label: 'Display Monitor', icon: Monitor },
  { id: 'phone', label: 'Conference Phone', icon: Phone },
  { id: 'coffee', label: 'Coffee/Refreshments', icon: Coffee },
  { id: 'accessible', label: 'Wheelchair Accessible', icon: Accessibility },
]

export const RESERVATION_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'checked_in', label: 'Checked In' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'no_show', label: 'No Show' },
]

export const DEFAULT_BOOKING_RULES = {
  maxBookingHours: 2,
  advanceBookingDays: 14,
  minNoticeHours: 1,
  cancellationWindow: 2,
}
