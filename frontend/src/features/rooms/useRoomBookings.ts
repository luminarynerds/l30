import { useState, useCallback } from 'react'
import api from '@/lib/api-client'
import { API_BASE } from '@/api/types'

interface Room {
  id: number
  name: string
  description: string | null
  branch_name: string | null
  room_type: string
  capacity: number
  floor: string | null
  room_number: string | null
  amenities: string[]
  requires_approval: boolean
  max_duration_minutes: number
  min_duration_minutes: number
  advance_booking_days: number
  image_url: string | null
  is_active: boolean
}

interface Booking {
  id: number
  room_id: number
  patron_id: number | null
  start_time: string
  end_time: string
  status: string
  purpose: string | null
  attendee_count: number
  equipment_requested: string[]
  approved_at: string | null
  rejection_reason: string | null
  created_at: string | null
}

export type { Room, Booking }

export function useRoomBookings() {
  const [rooms, setRooms] = useState<Room[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchRooms = useCallback(async (filters?: { room_type?: string; min_capacity?: number }) => {
    setLoading(true)
    try {
      let url = `${API_BASE}/rooms?`
      if (filters?.room_type) url += `room_type=${filters.room_type}&`
      if (filters?.min_capacity) url += `min_capacity=${filters.min_capacity}&`
      const data = await api.get(url)
      setRooms(data.items || [])
    } catch (err: any) {
      setError(err.message || 'Failed to load rooms')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchBookings = useCallback(async (page = 1) => {
    try {
      const data = await api.get(`${API_BASE}/rooms/bookings?page=${page}`)
      setBookings(data.items || [])
    } catch (err: any) {
      setError(err.message || 'Failed to load bookings')
    }
  }, [])

  const createBooking = useCallback(async (booking: {
    room_id: number
    start_time: string
    end_time: string
    purpose?: string
    attendee_count?: number
    equipment_requested?: string[]
  }) => {
    const result = await api.post(`${API_BASE}/rooms/bookings`, booking)
    await fetchBookings()
    return result
  }, [fetchBookings])

  const cancelBooking = useCallback(async (bookingId: number) => {
    await api.delete(`${API_BASE}/rooms/bookings/${bookingId}`)
    await fetchBookings()
  }, [fetchBookings])

  return { rooms, bookings, loading, error, fetchRooms, fetchBookings, createBooking, cancelBooking }
}