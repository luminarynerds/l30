/**
 * Type definitions for Staff Room Management Page
 */

import { StaffRoom, StaffReservation, StaffReservationDetail, StaffEquipment } from '../../../api/staff-rooms-api'

export type TabId = 'rooms' | 'reservations' | 'equipment' | 'schedule' | 'reports' | 'settings'

export interface RoomStats {
  totalRooms: number
  activeRooms: number
  pendingApprovals: number
  todayReservations: number
}

export interface RoomUtilizationReport {
  room_id: number
  room_name: string
  total_reservations: number
  total_hours_booked: number
  utilization_rate: number
  no_show_rate: number
}

export interface PopularTimesReport {
  peak_hour?: number
  peak_day?: string
  day_of_week?: Record<string, number>
}

export interface NoShowReport {
  total_reservations: number
  no_show_count: number
  no_show_rate: number
  repeat_no_show_patrons?: Array<{
    name: string
    email: string
    no_show_count: number
  }>
}

export interface RoomFilterOptions {
  roomTypeFilter: string
  includeInactive: boolean
}

export interface ReservationFilterOptions {
  status: string
  dateFrom: string
  dateTo: string
}

export interface RoomModalState {
  isOpen: boolean
  editingRoom: StaffRoom | null
}

export interface EquipmentModalState {
  isOpen: boolean
  editingEquipment: StaffEquipment | null
}
