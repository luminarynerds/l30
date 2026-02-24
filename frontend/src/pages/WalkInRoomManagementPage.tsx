import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Clock, MapPin, Users, QrCode } from 'lucide-react';
import { walkInRoomsApi } from '../api/walk-in-rooms-api';
import WalkInRoomAvailabilityDisplay from '../components/walk-in/WalkInRoomAvailabilityDisplay';
import WalkInBookingFlow from '../components/walk-in/WalkInBookingFlow';
import QueueDisplay from '../components/walk-in/QueueDisplay';
import { DASHBOARD_REFRESH_INTERVAL_MS } from '@/constants/timeouts';

interface WalkInRoom {
  id: number;
  name: string;
  description?: string;
  room_type: string;
  capacity: number;
  floor?: string;
  room_number?: string;
  amenities: string[];
  walk_in_duration_minutes: number;
  image_url?: string;
}

export default function WalkInRoomManagementPage() {
  const [selectedRoom, setSelectedRoom] = useState<WalkInRoom | null>(null);
  const [showBookingFlow, setShowBookingFlow] = useState(false);

  // Fetch available rooms
  const { data: availableRooms = [], isLoading, error } = useQuery({
    queryKey: ['walk-in-rooms-available'],
    queryFn: () => walkInRoomsApi.getAvailableRooms(),
    refetchInterval: DASHBOARD_REFRESH_INTERVAL_MS, // Refresh every 30 seconds
  });

  if (error) {
    return (
      <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg">
        <AlertCircle className="w-5 h-5 text-red-600" />
        <span className="text-red-700">Failed to load available rooms</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Walk-In Room Booking</h1>
        <p className="text-earth-600">
          Book a study room instantly. No advance planning needed.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-earth-200">
        <button
          onClick={() => setShowBookingFlow(false)}
          className={`px-4 py-2 font-medium border-b-2 transition ${
            !showBookingFlow
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-earth-600'
          }`}
        >
          Available Rooms
        </button>
        <button
          onClick={() => setShowBookingFlow(true)}
          className={`px-4 py-2 font-medium border-b-2 transition ${
            showBookingFlow
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-earth-600'
          }`}
        >
          My Booking
        </button>
      </div>

      {/* Main Content */}
      {!showBookingFlow ? (
        <div className="space-y-6">
          {/* Entrance Display View */}
          <div className="bg-white rounded-lg border border-earth-200 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <MapPin className="w-6 h-6" />
                Rooms Available NOW
              </h2>
              <p className="text-blue-100 text-sm mt-1">
                Click any room below to book instantly
              </p>
            </div>

            {isLoading ? (
              <div className="p-8 flex items-center justify-center">
                <div className="animate-pulse text-earth-500">Loading available rooms...</div>
              </div>
            ) : availableRooms.length === 0 ? (
              <div className="p-8 text-center text-earth-500">
                <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>All rooms currently booked.</p>
                <p className="text-sm mt-1">Join a queue to be notified when one opens.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                {availableRooms.map((room) => (
                  <button
                    key={room.id}
                    onClick={() => {
                      setSelectedRoom(room);
                      setShowBookingFlow(true);
                    }}
                    className="text-left p-4 border border-earth-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-lg text-earth-900">{room.name}</h3>
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-semibold">
                        AVAILABLE
                      </span>
                    </div>

                    {room.description && (
                      <p className="text-sm text-earth-600 mb-3">{room.description}</p>
                    )}

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-earth-700">
                        <Users className="w-4 h-4" />
                        Capacity: {room.capacity} people
                      </div>
                      <div className="flex items-center gap-2 text-earth-700">
                        <Clock className="w-4 h-4" />
                        {room.walk_in_duration_minutes} min booking
                      </div>
                      {room.amenities.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {room.amenities.slice(0, 3).map((amenity) => (
                            <span
                              key={amenity}
                              className="bg-earth-100 text-earth-700 px-2 py-1 rounded text-xs"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <button className="mt-4 w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded flex items-center justify-center gap-2 transition">
                      <QrCode className="w-4 h-4" />
                      Book Now
                    </button>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Queue Information */}
          <QueueDisplay />
        </div>
      ) : (
        <div>
          {selectedRoom ? (
            <WalkInBookingFlow room={selectedRoom} onBack={() => setShowBookingFlow(false)} />
          ) : (
            <div className="text-center py-12 text-earth-500">
              <p>Select a room to book</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
