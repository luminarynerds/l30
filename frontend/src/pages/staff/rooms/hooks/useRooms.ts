import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import toast from "react-hot-toast"
import {
  getStaffRooms, createStaffRoom, updateStaffRoom,
  deactivateStaffRoom, activateStaffRoom,
  type StaffRoom, type StaffRoomCreate, type StaffRoomUpdate,
} from "../../../../api/staff-rooms-api"

interface UseRoomsOptions {
  token: string | null
  roomTypeFilter: string
  includeInactive: boolean
  enabled: boolean
}

/**
 * Hook for managing staff rooms - fetching, creating, and updating
 */
export function useRooms({ token, roomTypeFilter, includeInactive, enabled }: UseRoomsOptions) {
  const queryClient = useQueryClient()

  // Fetch rooms
  const { data: roomsData, isLoading: roomsLoading, refetch: refetchRooms } = useQuery({
    queryKey: ["staff-rooms", roomTypeFilter, includeInactive],
    queryFn: async () => {
      if (!token) return { items: [], total: 0 }
      return await getStaffRooms(token, {
        include_inactive: includeInactive,
        ...(roomTypeFilter ? { room_type: roomTypeFilter } : {}),
      })
    },
    enabled: !!token && enabled,
  })

  // Create mutation
  const createRoomMutation = useMutation({
    mutationFn: (data: StaffRoomCreate) => createStaffRoom(token!, data),
    onSuccess: () => {
      toast.success("Room created successfully")
      queryClient.invalidateQueries({ queryKey: ["staff-rooms"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Update mutation
  const updateRoomMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: StaffRoomUpdate }) =>
      updateStaffRoom(token!, id, data),
    onSuccess: () => {
      toast.success("Room updated successfully")
      queryClient.invalidateQueries({ queryKey: ["staff-rooms"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Deactivate mutation
  const deactivateRoomMutation = useMutation({
    mutationFn: (roomId: number) => deactivateStaffRoom(token!, roomId),
    onSuccess: () => {
      toast.success("Room deactivated")
      queryClient.invalidateQueries({ queryKey: ["staff-rooms"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Activate mutation
  const activateRoomMutation = useMutation({
    mutationFn: (roomId: number) => activateStaffRoom(token!, roomId),
    onSuccess: () => {
      toast.success("Room activated")
      queryClient.invalidateQueries({ queryKey: ["staff-rooms"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  return {
    roomsData,
    roomsLoading,
    refetchRooms,
    createRoomMutation,
    updateRoomMutation,
    deactivateRoomMutation,
    activateRoomMutation,
  }
}
