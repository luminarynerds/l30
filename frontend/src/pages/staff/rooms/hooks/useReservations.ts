/**
 * Hook for managing reservation data and operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  getPendingReservations,
  getAllReservations,
  getReservationDetails,
  approveReservation,
  cancelReservation,
  checkInReservation,
  type StaffReservationDetail,
} from '../../../../api/staff-rooms-api'
import { ReservationFilterOptions } from '../types'

interface UseReservationsOptions {
  token: string | null
  enabled?: boolean
  filters?: ReservationFilterOptions
}

export function useReservations(options: UseReservationsOptions) {
  const { token, enabled = true, filters = { status: '', dateFrom: '', dateTo: '' } } = options
  const queryClient = useQueryClient()

  // Fetch pending reservations
  const pendingQuery = useQuery({
    queryKey: ['staff-pending-reservations'],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, page: 1, per_page: 100 }
      return await getPendingReservations(token)
    },
    enabled: !!token && enabled,
  })

  // Fetch all reservations
  const allReservationsQuery = useQuery({
    queryKey: ['staff-reservations', filters.status, filters.dateFrom, filters.dateTo],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, page: 1, per_page: 100 }
      return await getAllReservations(token, {
        ...(filters.status ? { status_filter: filters.status } : {}),
        ...(filters.dateFrom ? { start_date: filters.dateFrom } : {}),
        ...(filters.dateTo ? { end_date: filters.dateTo } : {}),
      })
    },
    enabled: !!token && enabled,
  })


  // Approve/Reject reservation mutation
  const approveMutation = useMutation({
    mutationFn: ({
      reservationId,
      approved,
      rejectionReason,
    }: {
      reservationId: number
      approved: boolean
      rejectionReason?: string
    }) => {
      if (!token) throw new Error('Token required')
      return approveReservation(token, reservationId, {
        approved,
        ...(approved ? {} : { rejection_reason: rejectionReason || 'Request denied by staff' }),
      })
    },
    onSuccess: () => {
      toast.success('Reservation updated')
      queryClient.invalidateQueries({ queryKey: ['staff-reservations'] })
      queryClient.invalidateQueries({ queryKey: ['staff-pending-reservations'] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Cancel reservation mutation
  const cancelMutation = useMutation({
    mutationFn: ({ reservationId, reason }: { reservationId: number; reason: string }) => {
      if (!token) throw new Error('Token required')
      return cancelReservation(token, reservationId, reason)
    },
    onSuccess: () => {
      toast.success('Reservation cancelled')
      queryClient.invalidateQueries({ queryKey: ['staff-reservations'] })
      queryClient.invalidateQueries({ queryKey: ['staff-pending-reservations'] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Check-in reservation mutation
  const checkInMutation = useMutation({
    mutationFn: (reservationId: number) => {
      if (!token) throw new Error('Token required')
      return checkInReservation(token, reservationId)
    },
    onSuccess: () => {
      toast.success('Patron checked in')
      queryClient.invalidateQueries({ queryKey: ['staff-reservations'] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Fetch details for a specific reservation
  const fetchDetails = async (reservationId: number): Promise<StaffReservationDetail | null> => {
    if (!token) return null
    try {
      return await getReservationDetails(token, reservationId)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load reservation details')
      return null
    }
  }

  return {
    // Query data
    pendingReservations: pendingQuery.data?.items || [],
    allReservations: allReservationsQuery.data?.items || [],
    pendingTotal: pendingQuery.data?.total || 0,
    allReservationsTotal: allReservationsQuery.data?.total || 0,
    isLoadingPending: pendingQuery.isLoading,
    isLoadingAll: allReservationsQuery.isLoading,
    refetchPending: pendingQuery.refetch,
    refetchAll: allReservationsQuery.refetch,

    // Mutations
    approveMutation,
    cancelMutation,
    checkInMutation,

    // Handlers
    fetchDetails,
  }
}
