import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Clock, Users, AlertCircle } from 'lucide-react';
import { walkInRoomsApi } from '../../api/walk-in-rooms-api';
import { DASHBOARD_REFRESH_INTERVAL_MS } from '@/constants/timeouts';
import { useTranslation } from '@/i18n'

/**
 * Queue display showing wait times for busy rooms
 * Appears on entrance displays and room detail pages
 */
export default function QueueDisplay() {
  const { t } = useTranslation()
  const { data: queueDisplay = [], isLoading, error } = useQuery({
    queryKey: ['queue-display'],
    queryFn: () => walkInRoomsApi.getEntranceDisplay(),
    refetchInterval: DASHBOARD_REFRESH_INTERVAL_MS, // Refresh every 30 seconds
  });

  if (error) {
    return (
      <div className="flex items-center gap-2 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <AlertCircle className="w-5 h-5 text-red-600" />
        <span className="text-red-700 dark:text-red-300">{t('components.walkIn.queueDisplay.failedToLoadQueueInformation')}</span>
      </div>
    );
  }

  // Filter rooms with queues
  const busyRooms = queueDisplay.filter((room) => room.queue_length > 0);

  if (busyRooms.length === 0) {
    return null; // Don't show if no queues
  }

  return (
    <div className="bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 rounded-lg overflow-hidden shadow">
      <div className="bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800 px-6 py-4">
        <h3 className="font-bold text-earth-900 dark:text-earth-50 flex items-center gap-2">
          <Clock className="w-5 h-5 text-amber-600" />
          Wait Times for Busy Rooms
        </h3>
      </div>

      {isLoading ? (
        <div className="p-6 text-center text-earth-600 dark:text-earth-300">
          <div className="animate-pulse">Loading queue information...</div>
        </div>
      ) : (
        <div className="divide-y divide-earth-200 dark:divide-earth-700">
          {busyRooms.map((room) => (
            <div key={room.room_id} className="p-4 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-earth-900 dark:text-earth-50">{room.room_name}</h4>
                <span className="bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1">
                  <Users className="w-4 h-4" />
                  {room.queue_length} waiting
                </span>
              </div>

              {room.first_in_queue_wait_minutes !== null &&
                room.first_in_queue_wait_minutes !== undefined && (
                  <div className="text-sm text-earth-600 dark:text-earth-300">
                    Estimated wait: <strong>~{Math.max(0, room.first_in_queue_wait_minutes)} minutes</strong>
                  </div>
                )}

              {/* Visual Queue Indicator */}
              <div className="mt-2 flex items-center gap-2">
                {[...Array(Math.min(room.queue_length, 5))].map((_, i) => (
                  <div
                    key={i}
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      i === 0
                        ? 'bg-amber-500 text-white'
                        : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {i + 1}
                  </div>
                ))}
                {room.queue_length > 5 && (
                  <span className="text-xs text-earth-600 dark:text-earth-300">+{room.queue_length - 5} more</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
