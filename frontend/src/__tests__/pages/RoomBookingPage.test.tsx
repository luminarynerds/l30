/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * RoomBookingPage Edge Case Tests
 *
 * Tests boundary conditions and error handling:
 * - Empty rooms list
 * - Guest count exceeding capacity
 * - Form validation (missing required fields)
 * - HTTP error handling (409 conflict, 401 unauthorized, network failures)
 * - Double-submit prevention
 * - Slot selection and reset behavior
 * - Success screen states (confirmed vs pending approval)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '../utils/test-utils'
import userEvent from '@testing-library/user-event'
import RoomBookingPage from '@/pages/RoomBookingPage'
import { API_BASE } from '@/api/types'

// Mock i18n — the component uses t() without destructuring from useTranslation
const tFn = (key: string, fallback?: string) => {
  const translations: Record<string, string> = {
    'roomBooking.pleaseFillInAllRequired': 'Please fill in all required fields',
    'roomBooking.roomReservationSubmittedForApproval': 'Room reservation submitted for approval!',
    'roomBooking.thisTimeSlotIsNo': 'This time slot is no longer available. Please select another.',
    'roomBooking.pleaseLogInToMake': 'Please log in to make a reservation',
    'roomBooking.yourRoomReservationHasBeen': 'Your room reservation has been confirmed! You will receive a confirmation email at',
    'roomBooking.noRoomsAvailableAtThis': 'No rooms available at this time',
    'roomBooking.pleaseCheckBackLaterOr': 'Please check back later or contact the front desk.',
    'roomBooking.selectARoomFirst': 'Select a room first',
    'roomBooking.noAvailableTimeSlotsFor': 'No available time slots for this date.',
    'roomBooking.trySelectingADifferentDate': 'Try selecting a different date or room.',
  }
  return translations[key] || fallback || key
}
vi.mock('@/i18n', () => ({
  useTranslation: () => ({ t: tFn, language: 'en', setLanguage: vi.fn(), isRTL: false }),
}))
// Mock react-hot-toast
const mockToastError = vi.fn()
const mockToastSuccess = vi.fn()
vi.mock('react-hot-toast', () => ({
  default: {
    error: (...args: unknown[]) => mockToastError(...args),
    success: (...args: unknown[]) => mockToastSuccess(...args),
  },
}))

// Mock API client
const mockGet = vi.fn()
const mockPost = vi.fn()
vi.mock('@/lib/api-client', () => ({
  default: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
  },
  api: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
  },
}))

// Sample room data
const STUDY_ROOM = {
  id: 1,
  name: 'Study Room A',
  description: 'A quiet study room',
  branch_name: null,
  room_type: 'study_room',
  capacity: 4,
  floor: '1st Floor',
  room_number: '101',
  amenities: ['WiFi', 'Power Outlets'],
  requires_approval: false,
  max_duration_minutes: 120,
  min_duration_minutes: 30,
  advance_booking_days: 14,
  image_url: null,
  is_active: true,
}

const MEETING_ROOM = {
  id: 2,
  name: 'Meeting Room B',
  description: 'A large meeting room',
  branch_name: null,
  room_type: 'meeting_room',
  capacity: 12,
  floor: '2nd Floor',
  room_number: '201',
  amenities: ['WiFi', 'Projector', 'Whiteboard'],
  requires_approval: true,
  max_duration_minutes: 240,
  min_duration_minutes: 60,
  advance_booking_days: 30,
  image_url: null,
  is_active: true,
}

const MOCK_ROOMS_RESPONSE = {
  items: [STUDY_ROOM, MEETING_ROOM],
  total: 2,
  page: 1,
  per_page: 20,
}

const MOCK_AVAILABILITY = {
  room_id: 1,
  room_name: 'Study Room A',
  date: '2026-03-15',
  available_slots: [
    {
      start_time: '2026-03-15T10:00:00Z',
      end_time: '2026-03-15T11:00:00Z',
      duration_minutes: 60,
    },
    {
      start_time: '2026-03-15T14:00:00Z',
      end_time: '2026-03-15T15:00:00Z',
      duration_minutes: 60,
    },
  ],
  reservations: [],
}

const MOCK_EMPTY_AVAILABILITY = {
  room_id: 1,
  room_name: 'Study Room A',
  date: '2026-03-15',
  available_slots: [],
  reservations: [
    { id: 99, start_time: '2026-03-15T09:00:00Z', end_time: '2026-03-15T21:00:00Z', status: 'confirmed' },
  ],
}

// Helper: find the date input (type="date")
function getDateInput(): HTMLInputElement {
  return document.querySelector('input[type="date"]') as HTMLInputElement
}

// Helper: find the guest count input (type="number")
function getGuestInput(): HTMLInputElement {
  return document.querySelector('input[type="number"]') as HTMLInputElement
}

// Helper: get the room radio by value
function getRoomRadio(roomId: number): HTMLInputElement {
  return document.querySelector(`input[type="radio"][value="${roomId}"]`) as HTMLInputElement
}

// Helper: select a room and set a date, then wait for slots
async function selectRoomAndDate(
  user: ReturnType<typeof userEvent.setup>,
  roomId: number,
  date: string,
) {
  await user.click(getRoomRadio(roomId))
  fireEvent.change(getDateInput(), { target: { value: date } })
}

describe('RoomBookingPage Edge Cases', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Default: rooms load successfully
    mockGet.mockImplementation((url: string) => {
      if (url.startsWith(`${API_BASE}/rooms?`)) return Promise.resolve(MOCK_ROOMS_RESPONSE)
      if (url.includes('/availability')) return Promise.resolve(MOCK_AVAILABILITY)
      return Promise.resolve({})
    })
  })

  // ================================================================
  // Empty / loading states
  // ================================================================

  describe('Empty and Error States', () => {
    it('shows "no rooms available" when API returns empty list', async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.startsWith(`${API_BASE}/rooms?`)) {
          return Promise.resolve({ items: [], total: 0, page: 1, per_page: 20 })
        }
        return Promise.resolve({})
      })

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('No rooms available at this time')).toBeInTheDocument()
      })
    })

    it('shows error message when rooms API fails', async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.startsWith(`${API_BASE}/rooms?`)) {
          return Promise.reject({ message: 'Server error' })
        }
        return Promise.resolve({})
      })

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Server error')).toBeInTheDocument()
      })
    })

    it('shows loading spinner while rooms are being fetched', () => {
      mockGet.mockReturnValue(new Promise(() => {}))

      render(<RoomBookingPage />)

      expect(screen.getByText('Loading available rooms...')).toBeInTheDocument()
    })
  })

  // ================================================================
  // Room selection and date interaction
  // ================================================================

  describe('Room and Date Interaction', () => {
    it('disables date input until a room is selected', async () => {
      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      expect(getDateInput()).toBeDisabled()
      expect(screen.getByText('Select a room first')).toBeInTheDocument()
    })

    it('shows "requires approval" badge for meeting rooms', async () => {
      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Requires approval')).toBeInTheDocument()
      })
    })

    it('shows approval notice when a room requiring approval is selected', async () => {
      const user = userEvent.setup()

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Meeting Room B')).toBeInTheDocument()
      })

      await user.click(getRoomRadio(2))

      expect(screen.getByText(/Approval Required/)).toBeInTheDocument()
    })
  })

  // ================================================================
  // Availability edge cases
  // ================================================================

  describe('Availability Edge Cases', () => {
    it('shows "no available time slots" when day is fully booked', async () => {
      const user = userEvent.setup()

      mockGet.mockImplementation((url: string) => {
        if (url.startsWith(`${API_BASE}/rooms?`)) return Promise.resolve(MOCK_ROOMS_RESPONSE)
        if (url.includes('/availability')) return Promise.resolve(MOCK_EMPTY_AVAILABILITY)
        return Promise.resolve({})
      })

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      await selectRoomAndDate(user, 1, '2026-03-15')

      await waitFor(() => {
        expect(screen.getByText('No available time slots for this date.')).toBeInTheDocument()
      })
    })

    it('shows toast error when availability API fails', async () => {
      const user = userEvent.setup()

      mockGet.mockImplementation((url: string) => {
        if (url.startsWith(`${API_BASE}/rooms?`)) return Promise.resolve(MOCK_ROOMS_RESPONSE)
        if (url.includes('/availability')) return Promise.reject({ message: 'Availability service unavailable' })
        return Promise.resolve({})
      })

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      await selectRoomAndDate(user, 1, '2026-03-15')

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Availability service unavailable')
      })
    })

    it('clears selected slot when room changes', async () => {
      const user = userEvent.setup()

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      // Select study room and date
      await selectRoomAndDate(user, 1, '2026-03-15')

      // Wait for slots to appear
      await waitFor(() => {
        expect(screen.getAllByText('60 min').length).toBeGreaterThan(0)
      })

      // Switch to meeting room - should clear availability/slot
      await user.click(getRoomRadio(2))

      // Submit button should still be disabled (no slot selected)
      const submitButton = screen.getByRole('button', { name: /submit for approval/i })
      expect(submitButton).toBeDisabled()
    })
  })

  // ================================================================
  // Guest count validation
  // ================================================================

  describe('Guest Count Validation', () => {
    it('shows capacity warning when guest count exceeds room capacity', async () => {
      const user = userEvent.setup()

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      // Select room (capacity 4)
      await user.click(getRoomRadio(1))

      // Set guest count to 5
      const guestInput = getGuestInput()
      await user.clear(guestInput)
      await user.type(guestInput, '5')

      expect(screen.getByText('Exceeds room capacity of 4')).toBeInTheDocument()
    })

    it('prevents submission when guest count exceeds capacity', async () => {
      const user = userEvent.setup()

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      await selectRoomAndDate(user, 1, '2026-03-15')

      await waitFor(() => {
        expect(screen.getAllByText('60 min').length).toBeGreaterThan(0)
      })

      // Select a slot
      const slotButtons = screen.getAllByText('60 min')
      await user.click(slotButtons[0]!)

      // Set guest count above capacity
      const guestInput = getGuestInput()
      await user.clear(guestInput)
      await user.type(guestInput, '10')

      // Fill required fields
      await user.type(screen.getByPlaceholderText('John Doe'), 'Test User')
      await user.type(screen.getByPlaceholderText('john@example.com'), 'test@example.com')

      // Submit via fireEvent to bypass native validation
      const form = document.querySelector('form') as HTMLFormElement
      fireEvent.submit(form)

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith(
          expect.stringContaining('exceeds room capacity')
        )
      })
      expect(mockPost).not.toHaveBeenCalled()
    })
  })

  // ================================================================
  // Form validation edge cases
  // ================================================================

  describe('Form Validation', () => {
    it('shows error toast when submitting without required fields', async () => {
      const user = userEvent.setup()

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      await selectRoomAndDate(user, 1, '2026-03-15')

      await waitFor(() => {
        expect(screen.getAllByText('60 min').length).toBeGreaterThan(0)
      })

      // Select a slot
      const slotButtons = screen.getAllByText('60 min')
      await user.click(slotButtons[0]!)

      // Don't fill name/email - submit via fireEvent to bypass native validation
      const form = document.querySelector('form') as HTMLFormElement
      fireEvent.submit(form)

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Please fill in all required fields')
      })
      expect(mockPost).not.toHaveBeenCalled()
    })

    it('disables submit button when no room is selected', async () => {
      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      const submitButton = screen.getByRole('button', { name: /reserve room/i })
      expect(submitButton).toBeDisabled()
    })

    it('disables submit button when no time slot is selected', async () => {
      const user = userEvent.setup()

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      await user.click(getRoomRadio(1))

      const submitButton = screen.getByRole('button', { name: /reserve room/i })
      expect(submitButton).toBeDisabled()
    })
  })

  // ================================================================
  // Submission error handling
  // ================================================================

  describe('Submission Error Handling', () => {
    async function fillAndSubmitForm() {
      const user = userEvent.setup()

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      await selectRoomAndDate(user, 1, '2026-03-15')

      await waitFor(() => {
        expect(screen.getAllByText('60 min').length).toBeGreaterThan(0)
      })

      const slotButtons = screen.getAllByText('60 min')
      await user.click(slotButtons[0]!)

      await user.type(screen.getByPlaceholderText('John Doe'), 'Test User')
      await user.type(screen.getByPlaceholderText('john@example.com'), 'test@example.com')

      const submitButton = screen.getByRole('button', { name: /reserve room/i })
      await user.click(submitButton)

      return user
    }

    it('handles 409 conflict by refreshing availability', async () => {
      mockPost.mockRejectedValueOnce({ status: 409, message: 'Conflict' })

      const refreshedAvailability = {
        ...MOCK_AVAILABILITY,
        available_slots: [
          {
            start_time: '2026-03-15T16:00:00Z',
            end_time: '2026-03-15T17:00:00Z',
            duration_minutes: 60,
          },
        ],
      }

      mockGet.mockImplementation((url: string) => {
        if (url.startsWith(`${API_BASE}/rooms?`)) return Promise.resolve(MOCK_ROOMS_RESPONSE)
        if (url.includes('/availability')) return Promise.resolve(refreshedAvailability)
        return Promise.resolve({})
      })

      await fillAndSubmitForm()

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith(
          'This time slot is no longer available. Please select another.'
        )
      })
    })

    it('handles 401 unauthorized with login prompt', async () => {
      mockPost.mockRejectedValueOnce({ status: 401, message: 'Unauthorized' })

      await fillAndSubmitForm()

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Please log in to make a reservation')
      })
    })

    it('handles generic server error', async () => {
      mockPost.mockRejectedValueOnce({ status: 500, message: 'Internal server error' })

      await fillAndSubmitForm()

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Internal server error')
      })
    })

    it('handles network error with fallback message', async () => {
      mockPost.mockRejectedValueOnce({})

      await fillAndSubmitForm()

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith('Failed to submit reservation')
      })
    })
  })

  // ================================================================
  // Success screen edge cases
  // ================================================================

  describe('Success Screen', () => {
    it('shows confirmed status for auto-approved study room', async () => {
      const user = userEvent.setup()
      mockPost.mockResolvedValueOnce({ status: 'confirmed', id: 123 })

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      await selectRoomAndDate(user, 1, '2026-03-15')

      await waitFor(() => {
        expect(screen.getAllByText('60 min').length).toBeGreaterThan(0)
      })

      const slotButtons = screen.getAllByText('60 min')
      await user.click(slotButtons[0]!)

      await user.type(screen.getByPlaceholderText('John Doe'), 'Test User')
      await user.type(screen.getByPlaceholderText('john@example.com'), 'test@example.com')

      await user.click(screen.getByRole('button', { name: /reserve room/i }))

      await waitFor(() => {
        expect(screen.getByText('Reservation Confirmed!')).toBeInTheDocument()
      })

      expect(mockToastSuccess).toHaveBeenCalledWith('Room reservation confirmed!')
    })

    it('shows pending status for meeting room requiring approval', async () => {
      const user = userEvent.setup()
      mockPost.mockResolvedValueOnce({ status: 'pending', id: 124 })

      mockGet.mockImplementation((url: string) => {
        if (url.startsWith(`${API_BASE}/rooms?`)) return Promise.resolve(MOCK_ROOMS_RESPONSE)
        if (url.includes('/availability')) {
          return Promise.resolve({
            room_id: 2,
            room_name: 'Meeting Room B',
            date: '2026-03-15',
            available_slots: [
              {
                start_time: '2026-03-15T10:00:00Z',
                end_time: '2026-03-15T12:00:00Z',
                duration_minutes: 120,
              },
            ],
            reservations: [],
          })
        }
        return Promise.resolve({})
      })

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Meeting Room B')).toBeInTheDocument()
      })

      await selectRoomAndDate(user, 2, '2026-03-15')

      await waitFor(() => {
        expect(screen.getByText('120 min')).toBeInTheDocument()
      })

      await user.click(screen.getByText('120 min'))
      await user.type(screen.getByPlaceholderText('John Doe'), 'Test User')
      await user.type(screen.getByPlaceholderText('john@example.com'), 'test@example.com')

      await user.click(screen.getByRole('button', { name: /submit for approval/i }))

      await waitFor(() => {
        expect(screen.getByText('Reservation Submitted for Approval')).toBeInTheDocument()
      })

      expect(screen.getByText(/requires staff approval/)).toBeInTheDocument()
      expect(mockToastSuccess).toHaveBeenCalledWith('Room reservation submitted for approval!')
    })

    it('resets form when "Book Another Room" is clicked', async () => {
      const user = userEvent.setup()
      mockPost.mockResolvedValueOnce({ status: 'confirmed', id: 125 })

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      await selectRoomAndDate(user, 1, '2026-03-15')

      await waitFor(() => {
        expect(screen.getAllByText('60 min').length).toBeGreaterThan(0)
      })

      const slotButtons = screen.getAllByText('60 min')
      await user.click(slotButtons[0]!)
      await user.type(screen.getByPlaceholderText('John Doe'), 'Test User')
      await user.type(screen.getByPlaceholderText('john@example.com'), 'test@example.com')

      await user.click(screen.getByRole('button', { name: /reserve room/i }))

      await waitFor(() => {
        expect(screen.getByText('Reservation Confirmed!')).toBeInTheDocument()
      })

      await user.click(screen.getByText('Book Another Room'))

      await waitFor(() => {
        expect(screen.getByText('Book a Room')).toBeInTheDocument()
      })

      expect(screen.getByText('Select a room first')).toBeInTheDocument()
    })
  })

  // ================================================================
  // Double-submit prevention
  // ================================================================

  describe('Double Submit Prevention', () => {
    it('disables submit button while submission is in progress', async () => {
      const user = userEvent.setup()
      mockPost.mockReturnValue(new Promise(() => {}))

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      await selectRoomAndDate(user, 1, '2026-03-15')

      await waitFor(() => {
        expect(screen.getAllByText('60 min').length).toBeGreaterThan(0)
      })

      const slotButtons = screen.getAllByText('60 min')
      await user.click(slotButtons[0]!)

      await user.type(screen.getByPlaceholderText('John Doe'), 'Test User')
      await user.type(screen.getByPlaceholderText('john@example.com'), 'test@example.com')

      await user.click(screen.getByRole('button', { name: /reserve room/i }))

      await waitFor(() => {
        expect(screen.getByText('Submitting...')).toBeInTheDocument()
      })

      const disabledButton = screen.getByRole('button', { name: /submitting/i })
      expect(disabledButton).toBeDisabled()
      expect(mockPost).toHaveBeenCalledTimes(1)
    })
  })

  // ================================================================
  // Amenities display
  // ================================================================

  describe('Amenities Display', () => {
    it('shows amenities when a room with amenities is selected', async () => {
      const user = userEvent.setup()

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      await user.click(getRoomRadio(1))

      await waitFor(() => {
        expect(screen.getByText('Room Amenities')).toBeInTheDocument()
      })
    })
  })

  // ================================================================
  // Submit button text
  // ================================================================

  describe('Submit Button Text', () => {
    it('says "Reserve Room" for auto-approved rooms', async () => {
      const user = userEvent.setup()

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Study Room A')).toBeInTheDocument()
      })

      await selectRoomAndDate(user, 1, '2026-03-15')

      await waitFor(() => {
        expect(screen.getAllByText('60 min').length).toBeGreaterThan(0)
      })

      const slotButtons = screen.getAllByText('60 min')
      await user.click(slotButtons[0]!)

      expect(screen.getByRole('button', { name: /reserve room/i })).toBeInTheDocument()
    })

    it('says "Submit for Approval" for rooms requiring approval', async () => {
      const user = userEvent.setup()

      mockGet.mockImplementation((url: string) => {
        if (url.startsWith(`${API_BASE}/rooms?`)) return Promise.resolve(MOCK_ROOMS_RESPONSE)
        if (url.includes('/availability')) {
          return Promise.resolve({
            room_id: 2,
            room_name: 'Meeting Room B',
            date: '2026-03-15',
            available_slots: [
              {
                start_time: '2026-03-15T10:00:00Z',
                end_time: '2026-03-15T12:00:00Z',
                duration_minutes: 120,
              },
            ],
            reservations: [],
          })
        }
        return Promise.resolve({})
      })

      render(<RoomBookingPage />)

      await waitFor(() => {
        expect(screen.getByText('Meeting Room B')).toBeInTheDocument()
      })

      await selectRoomAndDate(user, 2, '2026-03-15')

      await waitFor(() => {
        expect(screen.getByText('120 min')).toBeInTheDocument()
      })

      await user.click(screen.getByText('120 min'))

      expect(screen.getByRole('button', { name: /submit for approval/i })).toBeInTheDocument()
    })
  })
})