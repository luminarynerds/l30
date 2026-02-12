import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import toast from "react-hot-toast"
import {
  getPendingReservations, getAllReservations, getReservationDetails,
  approveReservation, cancelReservation, checkInReservation,
} from "../../../../api/staff-rooms-api"

interface UseReservationsOptions {
  token: string | null
  reservationStatus: string
  reservationDateFrom: string
  reservationDateTo: string
  enabled: boolean
}

/**
 * Hook for managing room reservations - fetching and updating reservation statuses
 */
export function useReservations({
  token,
  reservationStatus,
  reservationDateFrom,
  reservationDateTo,
  enabled,
}: UseReservationsOptions) {
  const queryClient = useQueryClient()

  // Fetch pending reservations
  const { data: pendingData, isLoading: pendingLoading } = useQuery({
    queryKey: ["staff-pending-reservations"],
    queryFn: async () => {
      if (!token) return { items: [], total: 0 }
      return await getPendingReservations(token)
    },
    enabled: !!token && enabled,
  })

  // Fetch all reservations with filters
  const {
    data: reservationsData,
    isLoading: reservationsLoading,
    refetch: refetchReservations,
  } = useQuery({
    queryKey: ["staff-reservations", reservationStatus, reservationDateFrom, reservationDateTo],
    queryFn: async () => {
      if (!token) return { items: [], total: 0 }
      return await getAllReservations(token, {
        ...(reservationStatus ? { status_filter: reservationStatus } : {}),
        ...(reservationDateFrom ? { start_date: reservationDateFrom } : {}),
        ...(reservationDateTo ? { end_date: reservationDateTo } : {}),
      })
    },
    enabled: !!token && enabled,
  })

  // Get reservation details
  const getReservationDetailQuery = (reservationId: number | null) =>
    useQuery({
      queryKey: ["staff-reservation-detail", reservationId],
      queryFn: () => getReservationDetails(token!, reservationId!),
      enabled: !!token && !!reservationId,
    })

  // Approve/Reject mutation
  const approveMutation = useMutation({
    mutationFn: ({ reservationId, approved }: { reservationId: number; approved: boolean }) =>
      approveReservation(token!, reservationId, {
        approved,
        ...(approved ? {} : { rejection_reason: "Request denied by staff" }),
      }),
    onSuccess: () => {
      toast.success("Reservation updated")
      queryClient.invalidateQueries({ queryKey: ["staff-reservations"] })
      queryClient.invalidateQueries({ queryKey: ["staff-pending-reservations"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Cancel mutation
  const cancelMutation = useMutation({
    mutationFn: (reservationId: number) =>
      cancelReservation(token!, reservationId, "Cancelled by staff"),
    onSuccess: () => {
      toast.success("Reservation cancelled")
      queryClient.invalidateQueries({ queryKey: ["staff-reservations"] })
      queryClient.invalidateQueries({ queryKey: ["staff-pending-reservations"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Check-in mutation
  const checkInMutation = useMutation({
    mutationFn: (reservationId: number) => checkInReservation(token!, reservationId),
    onSuccess: () => {
      toast.success("Patron checked in")
      queryClient.invalidateQueries({ queryKey: ["staff-reservations"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  return {
    pendingData,
    pendingLoading,
    reservationsData,
    reservationsLoading,
    refetchReservations,
    getReservationDetailQuery,
    approveMutation,
    cancelMutation,
    checkInMutation,
  }
}
