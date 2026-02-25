import { Loader2, Plus, Edit2, XCircle, Check, DoorOpen, Users, MapPin } from "lucide-react"
import type { StaffRoom } from "../../../../api/staff-rooms-api"
import { ROOM_TYPES, AMENITIES } from "../constants"

interface RoomListProps {
  rooms: StaffRoom[] | undefined
  isLoading: boolean
  onAddRoom: () => void
  onEditRoom: (room: StaffRoom) => void
  onDeactivateRoom: (id: number) => void
  onActivateRoom: (id: number) => void
  isDeactivating: boolean
  isActivating: boolean
}

export function RoomList({
  rooms,
  isLoading,
  onAddRoom,
  onEditRoom,
  onDeactivateRoom,
  onActivateRoom,
  isDeactivating,
  isActivating,
}: RoomListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!rooms || rooms.length === 0) {
    return (
      <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
        <DoorOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No rooms found</p>
        <button
          onClick={onAddRoom}
          className="mt-3 text-lsc-orange hover:underline"
        >
          Add your first room
        </button>
      </div>
    )
  }

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
      {rooms.map((room) => (
        <div
          key={room.id}
          className={`bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border transition-colors \${
            room.is_active
              ? "border-lsc-border dark:border-earth-700"
              : "border-red-200 dark:border-red-900/50 bg-red-50/50 dark:bg-red-900/10"
          }`}
        >
          <div className="flex justify-between items-start mb-2">
            <div>
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                {room.name}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                {ROOM_TYPES.find(t => t.value === room.room_type)?.label || room.room_type}
              </p>
            </div>
            <span className={`px-2 py-0.5 rounded text-xs font-medium \${
              room.is_active
                ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
            }`}>
              {room.is_active ? "Active" : "Inactive"}
            </span>
          </div>

          <div className="space-y-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span>Capacity: {room.capacity}</span>
            </div>
            {room.location && (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>{room.location}</span>
              </div>
            )}
          </div>

          {room.amenities && room.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-3">
              {room.amenities.slice(0, 3).map(amenityId => {
                const amenity = AMENITIES.find(a => a.id === amenityId)
                if (!amenity) return null
                const Icon = amenity.icon
                return (
                  <span
                    key={amenityId}
                    className="flex items-center gap-1 px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs text-lsc-dark/70 dark:text-lsc-cream/70"
                  >
                    <Icon className="w-3 h-3" />
                    {amenity.label}
                  </span>
                )
              })}
              {room.amenities.length > 3 && (
                <span className="px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                  +{room.amenities.length - 3} more
                </span>
              )}
            </div>
          )}

          <div className="flex gap-2 mt-4 pt-3 border-t border-lsc-border dark:border-earth-700">
            <button
              onClick={() => onEditRoom(room)}
              className="flex items-center gap-1 px-2 py-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded"
            >
              <Edit2 className="w-3 h-3" /> Edit
            </button>
            {room.is_active ? (
              <button
                onClick={() => onDeactivateRoom(room.id)}
                disabled={isDeactivating}
                className="flex items-center gap-1 px-2 py-1 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded"
              >
                <XCircle className="w-3 h-3" /> Deactivate
              </button>
            ) : (
              <button
                onClick={() => onActivateRoom(room.id)}
                disabled={isActivating}
                className="flex items-center gap-1 px-2 py-1 text-sm text-green-600 dark:text-green-400 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/20 rounded"
              >
                <Check className="w-3 h-3" /> Activate
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
