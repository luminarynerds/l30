/**
 * Hook for managing room data and operations
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  getStaffRooms,
  createStaffRoom,
  updateStaffRoom,
  deactivateStaffRoom,
  activateStaffRoom,
  type StaffRoom,
  type StaffRoomCreate,
  type StaffRoomUpdate,
} from '../../../../api/staff-rooms-api'
import { RoomFilterOptions } from '../types'

interface UseRoomsOptions {
  token: string | null
  enabled?: boolean
  filters?: RoomFilterOptions
}

export function useRooms(options: UseRoomsOptions) {
  const { token, enabled = true, filters = { roomTypeFilter: '', includeInactive: false } } = options
  const queryClient = useQueryClient()

  // Fetch rooms
  const roomsQuery = useQuery({
    queryKey: ['staff-rooms', filters.roomTypeFilter, filters.includeInactive],
    queryFn: async () => {
      if (!token) return { items: [], total: 0, page: 1, per_page: 100 }
      return await getStaffRooms(token, {
        include_inactive: filters.includeInactive,
        ...(filters.roomTypeFilter ? { room_type: filters.roomTypeFilter } : {}),
      })
    },
    enabled: !!token && enabled,
  })

  // Create room mutation
  const createRoomMutation = useMutation({
    mutationFn: (data: StaffRoomCreate) => {
      if (!token) throw new Error('Token required')
      return createStaffRoom(token, data)
    },
    onSuccess: () => {
      toast.success('Room created successfully')
      queryClient.invalidateQueries({ queryKey: ['staff-rooms'] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Update room mutation
  const updateRoomMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: StaffRoomUpdate }) => {
      if (!token) throw new Error('Token required')
      return updateStaffRoom(token, id, data)
    },
    onSuccess: () => {
      toast.success('Room updated successfully')
      queryClient.invalidateQueries({ queryKey: ['staff-rooms'] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Deactivate room mutation
  const deactivateRoomMutation = useMutation({
    mutationFn: (roomId: number) => {
      if (!token) throw new Error('Token required')
      return deactivateStaffRoom(token, roomId)
    },
    onSuccess: () => {
      toast.success('Room deactivated')
      queryClient.invalidateQueries({ queryKey: ['staff-rooms'] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Activate room mutation
  const activateRoomMutation = useMutation({
    mutationFn: (roomId: number) => {
      if (!token) throw new Error('Token required')
      return activateStaffRoom(token, roomId)
    },
    onSuccess: () => {
      toast.success('Room activated')
      queryClient.invalidateQueries({ queryKey: ['staff-rooms'] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Handle save room (create or update)
  const handleSaveRoom = (room: StaffRoom | null, data: StaffRoomCreate | StaffRoomUpdate) => {
    if (room) {
      updateRoomMutation.mutate({ id: room.id, data: data as StaffRoomUpdate })
    } else {
      createRoomMutation.mutate(data as StaffRoomCreate)
    }
  }

  // Handle toggle activation
  const handleToggleActivation = (room: StaffRoom) => {
    if (room.is_active) {
      deactivateRoomMutation.mutate(room.id)
    } else {
      activateRoomMutation.mutate(room.id)
    }
  }

  return {
    // Query data
    rooms: roomsQuery.data?.items || [],
    total: roomsQuery.data?.total || 0,
    isLoading: roomsQuery.isLoading,
    refetch: roomsQuery.refetch,

    // Mutations
    createRoomMutation,
    updateRoomMutation,
    deactivateRoomMutation,
    activateRoomMutation,

    // Handlers
    handleSaveRoom,
    handleToggleActivation,
  }
}
