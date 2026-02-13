import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"
import {
  getStaffEquipment,
  getRoomUtilizationReport,
  getPopularTimesReport,
  getNoShowReport,
} from "../../../../api/staff-rooms-api"

interface UseRoomStatsOptions {
  token: string | null
  reportStartDate: string
  reportEndDate: string
  enabled: boolean
}

/**
 * Hook for room statistics and reporting data
 */
export function useRoomStats({
  token,
  reportStartDate,
  reportEndDate,
  enabled,
}: UseRoomStatsOptions) {
  // Fetch equipment
  const { data: equipmentData, isLoading: equipmentLoading, refetch: refetchEquipment } = useQuery({
    queryKey: ["staff-equipment"],
    queryFn: async () => {
      if (!token) return []
      return await getStaffEquipment(token, false)
    },
    enabled: !!token,
  })

  // Fetch utilization report
  const { data: utilizationReport, isLoading: utilizationLoading } = useQuery({
    queryKey: ["room-utilization", reportStartDate, reportEndDate],
    queryFn: async () => {
      if (!token) return []
      return await getRoomUtilizationReport(token, reportStartDate, reportEndDate)
    },
    enabled: !!token && enabled,
  })

  // Fetch popular times report
  const { data: popularTimesReport } = useQuery({
    queryKey: ["room-popular-times", reportStartDate, reportEndDate],
    queryFn: async () => {
      if (!token) return null
      return await getPopularTimesReport(token, reportStartDate, reportEndDate)
    },
    enabled: !!token && enabled,
  })

  // Fetch no-show report
  const { data: noShowReport } = useQuery({
    queryKey: ["room-no-shows", reportStartDate, reportEndDate],
    queryFn: async () => {
      if (!token) return null
      return await getNoShowReport(token, reportStartDate, reportEndDate)
    },
    enabled: !!token && enabled,
  })

  return {
    equipmentData,
    equipmentLoading,
    refetchEquipment,
    utilizationReport,
    utilizationLoading,
    popularTimesReport,
    noShowReport,
  }
}
