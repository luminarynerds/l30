/**
 * Utility functions for Staff Room Management Page
 */

/**
 * Get status color classes based on reservation status
 */
export const getStatusColor = (status: string): string => {
  switch (status) {
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
    case 'confirmed':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
    case 'checked_in':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
    case 'completed':
      return 'bg-earth-100 text-earth-800 dark:bg-earth-700 dark:text-earth-300'
    case 'cancelled':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
    case 'no_show':
      return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
    case 'rejected':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
    default:
      return 'bg-earth-100 text-earth-800 dark:bg-earth-700 dark:text-earth-300'
  }
}

/**
 * Format status text for display
 */
export const formatStatus = (status: string): string => {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}

/**
 * Format date and time with locale support
 */
export const formatDateTime = (dateStr: string, locale: string = 'en-US'): string => {
  const date = new Date(dateStr)
  return date.toLocaleString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/**
 * Get room type label from value
 */
export const getRoomTypeLabel = (value: string): string => {
  const ROOM_TYPES = [
    { value: 'study_room', label: 'Study Room' },
    { value: 'meeting_room', label: 'Meeting Room' },
    { value: 'computer_lab', label: 'Computer Lab' },
    { value: 'event_space', label: 'Event Space' },
    { value: 'quiet_room', label: 'Quiet Room' },
    { value: 'group_study', label: 'Group Study' },
    { value: 'recording_studio', label: 'Recording Studio' },
    { value: 'makerspace', label: 'Makerspace' },
  ]
  return ROOM_TYPES.find((t) => t.value === value)?.label || value
}

/**
 * Get amenity by ID
 */
export const getAmenityById = (amenityId: string) => {
  const AMENITIES = [
    { id: 'wifi', label: 'WiFi' },
    { id: 'projector', label: 'Projector' },
    { id: 'whiteboard', label: 'Whiteboard' },
    { id: 'monitor', label: 'Display Monitor' },
    { id: 'phone', label: 'Conference Phone' },
    { id: 'coffee', label: 'Coffee/Refreshments' },
    { id: 'accessible', label: 'Wheelchair Accessible' },
  ]
  return AMENITIES.find((a) => a.id === amenityId)
}
