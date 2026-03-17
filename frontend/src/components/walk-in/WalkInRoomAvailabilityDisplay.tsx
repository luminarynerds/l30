import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Clock, MapPin, RefreshCw } from 'lucide-react';
import { walkInRoomsApi } from '../../api/walk-in-rooms-api';
import { useTranslation } from '@/i18n'

interface EntranceDisplayItem {
  room_id: number;
  room_name: string;
  queue_length: number;
  first_in_queue_wait_minutes?: number;
  rooms_available_now: number;
}

/**
 * "Room available NOW" entrance display component
 * Shows live availability of all walk-in rooms
 */
export default function WalkInRoomAvailabilityDisplay() {
  const { t } = useTranslation()
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const { data: roomsDisplay = [], isLoading, error, refetch } = useQuery({
    queryKey: ['entrance-display'],
    queryFn: () => walkInRoomsApi.getEntranceDisplay(),
    refetchInterval: 20000, // Refresh every 20 seconds
  });

  // Update timestamp when data changes
  useEffect(() => {
    setLastUpdated(new Date());
  }, [roomsDisplay]);

  if (error) {
    return (
      <div className="flex items-center gap-2 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <AlertCircle className="w-5 h-5 text-red-600" />
        <span className="text-red-700 dark:text-red-300">{t('components.walkIn.walkInRoomAvailabilityDisplay.failedToLoadRoomAvailability')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Large Display Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-8 text-white shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-4xl font-bold flex items-center gap-3">
            <MapPin className="w-10 h-10" />
            Study Rooms Available NOW
          </h2>
          <button
            onClick={() => refetch()}
            className="p-2 hover:bg-brand-accent/80 rounded-full transition"
            title="Refresh"
          >
            <RefreshCw className={`w-6 h-6 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <p className="text-earth-100 text-lg">
          No advance booking needed. Walk in and use a room instantly.
        </p>

        {/* Available Count Highlight */}
        {isLoading ? (
          <div className="mt-4 flex items-center gap-2">
            <div className="h-16 w-32 bg-earth-500 rounded animate-pulse"></div>
          </div>
        ) : (
          <div className="mt-6 flex items-end gap-6">
            <div className="text-center">
              <div className="text-6xl font-bold">{roomsDisplay.length}</div>
              <p className="text-earth-100 text-sm mt-2">Rooms Available</p>
            </div>
            {roomsDisplay.some((r) => r.queue_length > 0) && (
              <div className="text-center text-yellow-300">
                <div className="text-3xl font-semibold">
                  {roomsDisplay.reduce((sum, r) => sum + r.queue_length, 0)}
                </div>
                <p className="text-sm mt-1">People Waiting</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Room Grid */}
      {!isLoading && roomsDisplay.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {roomsDisplay.map((room) => (
            <div
              key={room.room_id}
              className="bg-white dark:bg-earth-800 border dark:border-earth-700 rounded-lg p-4 shadow hover:shadow-lg transition"
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-bold text-lg text-earth-900 dark:text-earth-50">{room.room_name}</h3>
                {room.rooms_available_now > 0 ? (
                  <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-3 py-1 rounded-full text-xs font-bold animate-pulse">
                    READY
                  </span>
                ) : (
                  <span className="bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 px-3 py-1 rounded-full text-xs font-bold">
                    QUEUED
                  </span>
                )}
              </div>

              {/* Queue Status */}
              {room.queue_length > 0 ? (
                <div className="text-sm text-earth-600 dark:text-earth-300 mb-2">
                  <p className="font-semibold">{room.queue_length} waiting</p>
                  {room.first_in_queue_wait_minutes !== null &&
                    room.first_in_queue_wait_minutes !== undefined && (
                      <p className="text-xs mt-1">
                        ~{Math.max(0, room.first_in_queue_wait_minutes)} min wait
                      </p>
                    )}
                </div>
              ) : (
                <div className="text-sm font-semibold text-green-600 mb-2">Book Now!</div>
              )}

              {/* Status Bar */}
              <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${
                    room.rooms_available_now > 0 ? 'bg-green-500' : 'bg-orange-500'
                  }`}
                  style={{
                    width: room.rooms_available_now > 0 ? '100%' : `${(room.queue_length * 20) % 100}%`,
                  }}
                ></div>
              </div>

              <p className="text-xs text-earth-600 dark:text-earth-300 mt-2 text-center">
                Last updated {lastUpdated.toLocaleTimeString()}
              </p>
            </div>
          ))}
        </div>
      ) : isLoading ? (
        <div className="text-center py-8 text-earth-600 dark:text-earth-300">
          <div className="animate-pulse">Loading room status...</div>
        </div>
      ) : (
        <div className="text-center py-8 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <AlertCircle className="w-12 h-12 mx-auto mb-2 text-yellow-600" />
          <p className="text-yellow-700 dark:text-yellow-300 font-semibold">{t('components.walkIn.walkInRoomAvailabilityDisplay.noWalkInRoomsAvailable')}</p>
          <p className="text-sm text-yellow-600 dark:text-yellow-400 mt-1">{t('components.walkIn.walkInRoomAvailabilityDisplay.checkBackSoonOrReserve')}</p>
        </div>
      )}
    </div>
  );
}
