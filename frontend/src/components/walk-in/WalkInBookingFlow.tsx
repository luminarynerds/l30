import React, { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle, Clock, QrCode, AlertCircle, Share2 } from 'lucide-react';
import { walkInRoomsApi } from '../../api/walk-in-rooms-api';
import QRCodeGenerator from './QRCodeGenerator';
import { useTranslation } from '@/i18n'

interface Room {
  id: number;
  name: string;
  description?: string;
  capacity: number;
  walk_in_duration_minutes: number;
  amenities: string[];
}

interface WalkInBookingFlowProps {
  room: Room;
  onBack: () => void;
}

type BookingStep = 'confirm' | 'booking' | 'confirmed' | 'queued';

export default function WalkInBookingFlow({ room, onBack }: WalkInBookingFlowProps) {
  const { t } = useTranslation()
  const [step, setStep] = useState<BookingStep>('confirm');
  const [endTime, setEndTime] = useState<string>('');
  const [showQR, setShowQR] = useState(false);
  const [reservationId, setReservationId] = useState<number | null>(null);
  const [queuePosition, setQueuePosition] = useState<number | null>(null);
  const [estimatedWait, setEstimatedWait] = useState<number | null>(null);

  // Calculate default end time
  useEffect(() => {
    const now = new Date();
    const end = new Date(now.getTime() + room.walk_in_duration_minutes * 60000);
    setEndTime(end.toLocaleTimeString());
  }, [room]);

  // Create reservation mutation
  const createReservation = useMutation({
    mutationFn: () => walkInRoomsApi.createWalkInReservation(room.id),
    onSuccess: (data) => {
      if (data.status === 'confirmed') {
        setReservationId(data.reservation_id || null);
        setStep('confirmed');
      } else {
        setQueuePosition(data.queue_position || null);
        setEstimatedWait(data.estimated_ready_minutes || null);
        setStep('queued');
      }
    },
  });

  const handleBooking = async () => {
    setStep('booking');
    createReservation.mutate();
  };

  if (step === 'confirmed' && reservationId) {
    return (
      <div className="space-y-6">
        {/* Success Banner */}
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6">
          <div className="flex gap-4">
            <CheckCircle className="w-8 h-8 text-green-600 flex-shrink-0 mt-1" />
            <div>
              <h2 className="text-2xl font-bold text-green-900 dark:text-green-200 mb-2">Room Booked!</h2>
              <p className="text-green-700 dark:text-green-300">
                {room.name} is now reserved for you until {endTime}
              </p>
            </div>
          </div>
        </div>

        {/* Confirmation Details */}
        <div className="bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 rounded-lg p-6 space-y-4">
          <div>
            <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-4">Booking Confirmation</h3>
            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b border-earth-100 dark:border-earth-700">
                <span className="text-earth-600 dark:text-earth-300">Room</span>
                <span className="font-semibold text-earth-900 dark:text-earth-50">{room.name}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-earth-100 dark:border-earth-700">
                <span className="text-earth-600 dark:text-earth-300">Duration</span>
                <span className="font-semibold text-earth-900 dark:text-earth-50">{room.walk_in_duration_minutes} minutes</span>
              </div>
              <div className="flex justify-between py-2 border-b border-earth-100 dark:border-earth-700">
                <span className="text-earth-600 dark:text-earth-300">Check-in</span>
                <span className="font-semibold text-earth-900 dark:text-earth-50">Now</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-earth-600 dark:text-earth-300">Check-out</span>
                <span className="font-semibold text-earth-900 dark:text-earth-50">{endTime}</span>
              </div>
            </div>
          </div>

          {/* QR Code Section */}
          <div className="border-t border-earth-200 dark:border-earth-700 pt-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-semibold text-earth-900 dark:text-earth-50 flex items-center gap-2">
                <QrCode className="w-5 h-5" />
                Booking QR Code
              </h4>
              <button
                onClick={() => setShowQR(!showQR)}
                className="text-sm text-brand-accent dark:text-brand-accent-light hover:text-brand-accent dark:text-brand-accent-light font-medium"
              >
                {showQR ? 'Hide' : 'Show'}
              </button>
            </div>

            {showQR && <QRCodeGenerator reservationId={reservationId} roomName={room.name} />}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              onClick={() => setShowQR(!showQR)}
              className="flex-1 bg-brand-accent hover:bg-brand-accent/90 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition"
            >
              <QrCode className="w-5 h-5" />
              {showQR ? 'Hide QR Code' : 'Show QR Code'}
            </button>
            <button
              onClick={() => {
                // Share functionality - could integrate with native share API
                alert('Booking details copied to clipboard');
              }}
              className="flex-1 bg-earth-100 dark:bg-earth-700 hover:bg-earth-200 dark:hover:bg-earth-600 text-earth-900 dark:text-earth-50 font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition"
            >
              <Share2 className="w-5 h-5" />
              Share
            </button>
          </div>

          {/* Tips */}
          <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4 mt-6">
            <h4 className="font-semibold text-earth-900 dark:text-earth-200 mb-2">Quick Tips</h4>
            <ul className="text-sm text-earth-800 dark:text-brand-accent-light space-y-1">
              <li>✓ Release early if you're done to help others</li>
              <li>✓ Extend your booking if the next slot is free</li>
              <li>✓ Show this QR code at the room entrance to check in</li>
            </ul>
          </div>
        </div>

        {/* Back Button */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-earth-600 dark:text-earth-300 hover:text-earth-900 dark:hover:text-earth-100 font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Room List
        </button>
      </div>
    );
  }

  if (step === 'queued') {
    return (
      <div className="space-y-6">
        {/* Queued Banner */}
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-6">
          <div className="flex gap-4">
            <Clock className="w-8 h-8 text-amber-600 flex-shrink-0 mt-1" />
            <div>
              <h2 className="text-2xl font-bold text-amber-900 dark:text-amber-200 mb-2">Added to Queue</h2>
              <p className="text-amber-700 dark:text-amber-300">
                {room.name} is currently booked. You're #{queuePosition} in queue.
              </p>
            </div>
          </div>
        </div>

        {/* Queue Information */}
        <div className="bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 rounded-lg p-6 space-y-4">
          <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-4">Queue Status</h3>

          <div className="space-y-3">
            <div className="flex justify-between py-2 border-b border-earth-100 dark:border-earth-700">
              <span className="text-earth-600 dark:text-earth-300">Position in Queue</span>
              <span className="font-bold text-brand-accent dark:text-brand-accent-light text-lg">#{queuePosition}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-earth-100 dark:border-earth-700">
              <span className="text-earth-600 dark:text-earth-300">Estimated Wait</span>
              <span className="font-semibold text-earth-900 dark:text-earth-50">
                {estimatedWait ? `~${estimatedWait} minutes` : 'Calculating...'}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-earth-600 dark:text-earth-300">Room</span>
              <span className="font-semibold text-earth-900 dark:text-earth-50">{room.name}</span>
            </div>
          </div>

          {/* Notification Setup */}
          <div className="border-t border-earth-200 dark:border-earth-700 pt-6 bg-earth-50 dark:bg-earth-800/20 rounded p-4">
            <p className="text-sm text-earth-900 dark:text-brand-accent-light/80">
              <strong>{t('components.walkIn.walkInBookingFlow.youLlBeNotifiedBy')}</strong> when {room.name} is ready for you.
              You'll have 5 minutes to check in.
            </p>
          </div>

          {/* Progress Indicator */}
          <div className="mt-6">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-earth-700 dark:text-earth-200">Estimated Progress</span>
              <span className="text-sm text-earth-600 dark:text-earth-300">{Math.min(queuePosition || 1, 100)}%</span>
            </div>
            <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-3">
              <div
                className="bg-brand-accent h-3 rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(queuePosition || 1, 100) * 10}%`,
                }}
              ></div>
            </div>
          </div>
        </div>

        {/* Back Button */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-earth-600 dark:text-earth-300 hover:text-earth-900 dark:hover:text-earth-100 font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Room List
        </button>
      </div>
    );
  }

  // Confirmation Step
  return (
    <div className="space-y-6 max-w-2xl">
      {/* Room Details */}
      <div className="bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 rounded-lg p-6 space-y-4">
        <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50">Confirm Your Booking</h2>

        <div className="space-y-4">
          <div className="p-4 bg-earth-50 dark:bg-earth-900 rounded-lg">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-bold text-lg text-earth-900 dark:text-earth-50">{room.name}</h3>
                {room.description && <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">{room.description}</p>}
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex gap-2">
                <Clock className="w-4 h-4 text-earth-600 dark:text-earth-300 mt-0.5" />
                <span>
                  <strong>{room.walk_in_duration_minutes} minutes</strong> - expires at {endTime}
                </span>
              </div>
              {room.amenities.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {room.amenities.map((amenity) => (
                    <span key={amenity} className="bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light px-3 py-1 rounded text-xs">
                      {amenity}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Features */}
          <div className="border-t border-earth-200 dark:border-earth-700 pt-4">
            <h4 className="font-semibold text-earth-900 dark:text-earth-50 mb-3">Quick Features</h4>
            <div className="space-y-2 text-sm text-earth-700 dark:text-earth-200">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-600" />
                Release early if done - helps others
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-600" />
                Extend booking by 15 min if room after is free
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-600" />
                Get QR code to share or bookmark
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-600" />
                Auto-releases after time expires
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="flex-1 bg-earth-100 dark:bg-earth-700 hover:bg-earth-200 dark:hover:bg-earth-600 text-earth-900 dark:text-earth-50 font-semibold py-3 px-4 rounded-lg transition"
        >
          Cancel
        </button>
        <button
          onClick={handleBooking}
          disabled={createReservation.isPending}
          className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-earth-400 text-white font-semibold py-3 px-4 rounded-lg transition"
        >
          {createReservation.isPending ? 'Booking...' : 'Confirm Booking'}
        </button>
      </div>

      {createReservation.isError && (
        <div className="flex items-center gap-2 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <span className="text-red-700 dark:text-red-300">{t('components.walkIn.walkInBookingFlow.failedToCreateBookingPlease')}</span>
        </div>
      )}
    </div>
  );
}
