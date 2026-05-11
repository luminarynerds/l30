/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { useRoomBookings } from './useRoomBookings'

export function RoomList() {
  const { rooms, loading, fetchRooms } = useRoomBookings()

  useEffect(() => { fetchRooms() }, [fetchRooms])

  if (loading) return <div className="motion-safe:animate-pulse h-48 bg-earth-100 dark:bg-earth-800 rounded-lg" />

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {rooms.map((room) => (
        <Card key={room.id}>
          <CardHeader>
            <CardTitle>{room.name}</CardTitle>
          </CardHeader>
          <CardContent>
            {room.image_url && <img src={room.image_url} alt={room.name} className="w-full h-40 object-cover rounded-lg mb-3" />}
            <div className="space-y-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <div>Capacity: {room.capacity} people</div>
              <div>Type: {room.room_type.replace('_', ' ')}</div>
              {room.floor && <div>Floor: {room.floor}</div>}
              {room.amenities.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {room.amenities.map((a) => (
                    <span key={a} className="px-2 py-0.5 bg-earth-100 dark:bg-earth-700 rounded text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{a}</span>
                  ))}
                </div>
              )}
              {room.requires_approval && (
                <div className="text-status-warning-600 dark:text-status-warning-400 text-xs mt-1">Requires staff approval</div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
