/**
 * Hook for managing room statistics and reports
 */

import { useQuery } from '@tanstack/react-query'
import {
  getRoomUtilizationReport,
  getPopularTimesReport,
  getNoShowReport,
  type StaffRoom,
  type StaffReservation,
} from '../../../../api/staff-rooms-api'
import { RoomStats, RoomUtilizationReport, PopularTimesReport, NoShowReport } from '../types'
import { useMemo } from 'react'

interface UseRoomStatsOptions {
  token: string | null
  enabled?: boolean
  rooms?: StaffRoom[]
  allReservations?: StaffReservation[]
  pendingReservations?: StaffReservation[]
  reportStartDate?: string
  reportEndDate?: string
}

export function useRoomStats(options: UseRoomStatsOptions) {
  const {
    token,
    enabled = true,
    rooms = [],
    allReservations = [],
    pendingReservations = [],
    reportStartDate = '',
    reportEndDate = '',
  } = options

  // Fetch utilization report
  const utilizationQuery = useQuery({
    queryKey: ['room-utilization', reportStartDate, reportEndDate],
    queryFn: async () => {
      if (!token) return []
      return await getRoomUtilizationReport(token, reportStartDate, reportEndDate)
    },
    enabled: !!token && enabled && !!reportStartDate && !!reportEndDate,
  })

  // Fetch popular times report
  const popularTimesQuery = useQuery({
    queryKey: ['room-popular-times', reportStartDate, reportEndDate],
    queryFn: async () => {
      if (!token) return null
      return await getPopularTimesReport(token, reportStartDate, reportEndDate)
    },
    enabled: !!token && enabled && !!reportStartDate && !!reportEndDate,
  })

  // Fetch no-show report
  const noShowQuery = useQuery({
    queryKey: ['room-no-shows', reportStartDate, reportEndDate],
    queryFn: async () => {
      if (!token) return null
      return await getNoShowReport(token, reportStartDate, reportEndDate)
    },
    enabled: !!token && enabled && !!reportStartDate && !!reportEndDate,
  })

  // Calculate quick stats from local data
  const quickStats = useMemo((): RoomStats => {
    const activeRooms = rooms.filter((r) => r.is_active).length
    const todayReservations = allReservations.filter((r) => {
      const date = new Date(r.start_time).toDateString()
      return date === new Date().toDateString()
    }).length

    return {
      totalRooms: rooms.length,
      activeRooms,
      pendingApprovals: pendingReservations.length,
      todayReservations,
    }
  }, [rooms, allReservations, pendingReservations])

  return {
    // Quick stats (calculated from current data)
    quickStats,

    // Utilization data
    utilizationReport: utilizationQuery.data || [],
    isLoadingUtilization: utilizationQuery.isLoading,

    // Popular times data
    popularTimesReport: popularTimesQuery.data || null,
    isLoadingPopularTimes: popularTimesQuery.isLoading,

    // No-show data
    noShowReport: noShowQuery.data || null,
    isLoadingNoShow: noShowQuery.isLoading,

    // Refetch functions
    refetchUtilization: utilizationQuery.refetch,
    refetchPopularTimes: popularTimesQuery.refetch,
    refetchNoShow: noShowQuery.refetch,
  }
}
