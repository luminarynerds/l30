import React, { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Clock, CheckCircle, AlertCircle, LogOut, Plus } from 'lucide-react';
import { walkInRoomsApi } from '../../api/walk-in-rooms-api';
import { useTranslation } from '@/i18n'

interface ActiveBooking {
  id: number;
  room_name: string;
  room_id: number;
  start_time: string;
  end_time: string;
  extended_until?: string;
  is_walkin: boolean;
}

interface ActiveBookingManagerProps {
  booking: ActiveBooking;
  onBookingUpdated?: () => void;
}

export default function ActiveBookingManager({ booking, onBookingUpdated }: ActiveBookingManagerProps) {
  const { t } = useTranslation()
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const [canExtend, setCanExtend] = useState(true);
  const [releaseConfirm, setReleaseConfirm] = useState(false);
  const [extendMinutes, setExtendMinutes] = useState(15);

  const endTime = new Date(booking.extended_until || booking.end_time);

  // Update time remaining countdown
  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      const diff = endTime.getTime() - now.getTime();

      if (diff <= 0) {
        setTimeRemaining('Time expired');
        return;
      }

      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);

      setTimeRemaining(`${minutes}m ${seconds}s`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [endTime]);

  // Release room early
  const releaseRoom = useMutation({
    mutationFn: () => walkInRoomsApi.releaseRoomEarly(booking.id),
    onSuccess: () => {
      setReleaseConfirm(false);
      onBookingUpdated?.();
    },
  });

  // Extend booking
  const extendBooking = useMutation({
    mutationFn: () => walkInRoomsApi.extendReservation(booking.id, extendMinutes),
    onSuccess: () => {
      onBookingUpdated?.();
    },
  });

  return (
    <div className="space-y-4">
      {/* Active Booking Card */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-earth-200 dark:border-earth-700 rounded-lg p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-1">{booking.room_name}</h3>
            <p className="text-sm text-earth-600 dark:text-earth-300">Walk-in Booking</p>
          </div>
          <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-4 py-2 rounded-full font-semibold text-sm flex items-center gap-1">
            <CheckCircle className="w-5 h-5" />
            Active
          </span>
        </div>

        {/* Time Countdown */}
        <div className="bg-white dark:bg-earth-800 rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-earth-600 dark:text-earth-300 mb-1">Time Remaining</p>
              <p className="text-4xl font-bold text-brand-accent dark:text-brand-accent-light font-mono">{timeRemaining}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-earth-600 dark:text-earth-300 mb-1">Check-out Time</p>
              <p className="text-2xl font-bold text-earth-900 dark:text-earth-50">
                {endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        </div>

        {/* Booking Info */}
        <div className="grid grid-cols-2 gap-4 text-sm mb-6">
          <div className="bg-white dark:bg-earth-800 rounded p-3">
            <p className="text-earth-600 dark:text-earth-300 mb-1">Check-in</p>
            <p className="font-semibold text-earth-900 dark:text-earth-50">
              {new Date(booking.start_time).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
          <div className="bg-white dark:bg-earth-800 rounded p-3">
            <p className="text-earth-600 dark:text-earth-300 mb-1">Duration</p>
            <p className="font-semibold text-earth-900 dark:text-earth-50">
              {Math.round(
                (endTime.getTime() - new Date(booking.start_time).getTime()) / 60000
              )}{' '}
              min
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          {!releaseConfirm ? (
            <div className="flex gap-3">
              <button
                onClick={() => extendBooking.mutate()}
                disabled={!canExtend || extendBooking.isPending}
                className="flex-1 flex items-center justify-center gap-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-earth-400 text-white font-semibold py-3 px-4 rounded-lg transition"
              >
                <Plus className="w-5 h-5" />
                Extend {extendMinutes} min
              </button>
              <button
                onClick={() => setReleaseConfirm(true)}
                className="flex-1 flex items-center justify-center gap-2 bg-earth-200 dark:bg-earth-600 hover:bg-earth-300 dark:hover:bg-earth-500 text-earth-900 dark:text-earth-50 font-semibold py-3 px-4 rounded-lg transition"
              >
                <LogOut className="w-5 h-5" />
                I'm Done Early
              </button>
            </div>
          ) : (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
              <p className="text-amber-900 dark:text-amber-100 font-semibold mb-3">
                Release {booking.room_name} early?
              </p>
              <p className="text-sm text-amber-800 dark:text-amber-200 mb-4">
                This will free up the room for others and help reduce wasted study space.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => releaseRoom.mutate()}
                  disabled={releaseRoom.isPending}
                  className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-earth-400 text-white font-semibold py-2 px-4 rounded transition"
                >
                  {releaseRoom.isPending ? 'Releasing...' : 'Yes, Release Room'}
                </button>
                <button
                  onClick={() => setReleaseConfirm(false)}
                  className="flex-1 bg-earth-200 dark:bg-earth-600 hover:bg-earth-300 dark:hover:bg-earth-500 text-earth-900 dark:text-earth-50 font-semibold py-2 px-4 rounded transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Extension Options */}
        {canExtend && !releaseConfirm && (
          <div className="mt-4 p-3 bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
            <label className="text-sm font-medium text-earth-700 dark:text-earth-200">Extend by:</label>
            <div className="flex gap-2 mt-2">
              {[15, 30, 45, 60].map((mins) => (
                <button
                  key={mins}
                  onClick={() => setExtendMinutes(mins)}
                  className={`px-3 py-1 rounded text-sm font-medium transition ${
                    extendMinutes === mins
                      ? 'bg-brand-accent text-white'
                      : 'bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200 hover:bg-earth-200 dark:hover:bg-earth-600'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error Messages */}
        {releaseRoom.isError && (
          <div className="mt-4 flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <span className="text-red-700 dark:text-red-300 text-sm">{t('components.walkIn.activeBookingManager.failedToReleaseRoomPlease')}</span>
          </div>
        )}

        {extendBooking.isError && (
          <div className="mt-4 flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <span className="text-red-700 dark:text-red-300 text-sm">{t('components.walkIn.activeBookingManager.cannotExtendNextTimeSlot')}</span>
          </div>
        )}
      </div>

      {/* Tips Section */}
      <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4">
        <h4 className="font-semibold text-earth-900 dark:text-earth-200 mb-2 flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Tips for Your Booking
        </h4>
        <ul className="text-sm text-earth-800 dark:text-brand-accent-light space-y-1">
          <li>✓ Releasing early helps others find available rooms</li>
          <li>✓ You can extend booking if the next slot is free</li>
          <li>✓ The room auto-releases if you don't extend</li>
          <li>✓ Check out on time to avoid blocking others</li>
        </ul>
      </div>
    </div>
  );
}
