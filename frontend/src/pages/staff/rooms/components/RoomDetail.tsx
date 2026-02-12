/**
 * RoomDetail Component - Room form modal for creating/editing
 */

import React, { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { StaffRoom, StaffRoomCreate, StaffRoomUpdate } from '../../../../api/staff-rooms-api'
import { ROOM_TYPES, AMENITIES } from '../constants'

interface RoomDetailProps {
  room?: StaffRoom | null
  onClose: () => void
  onSave: (data: StaffRoomCreate | StaffRoomUpdate) => void
  isLoading: boolean
}

export function RoomDetail({ room, onClose, onSave, isLoading }: RoomDetailProps): React.ReactElement {
  const [formData, setFormData] = useState<StaffRoomCreate>({
    name: room?.name || '',
    room_type: room?.room_type || 'study_room',
    capacity: room?.capacity || 4,
    description: room?.description || '',
    location: room?.location || '',
    floor: room?.floor || '',
    building: room?.building || '',
    amenities: room?.amenities || [],
    photos: room?.photos || [],
    is_active: room?.is_active ?? true,
    requires_approval: room?.requires_approval ?? false,
    max_booking_hours: room?.max_booking_hours || 2,
    advance_booking_days: room?.advance_booking_days || 14,
    min_notice_hours: room?.min_notice_hours || 1,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  const toggleAmenity = (amenityId: string) => {
    setFormData((prev: StaffRoomCreate) => ({
      ...prev,
      amenities: prev.amenities?.includes(amenityId)
        ? prev.amenities.filter((a: string) => a !== amenityId)
        : [...(prev.amenities || []), amenityId],
    }))
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-lsc-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
            {room ? 'Edit Room' : 'Add New Room'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Room Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData((prev: StaffRoomCreate) => ({ ...prev, name: e.target.value }))}
                required
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder="e.g., Study Room A"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Room Type *
              </label>
              <select
                value={formData.room_type}
                onChange={(e) => setFormData((prev: StaffRoomCreate) => ({ ...prev, room_type: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
              >
                {ROOM_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Capacity *
              </label>
              <input
                type="number"
                value={formData.capacity}
                onChange={(e) =>
                  setFormData((prev: StaffRoomCreate) => ({ ...prev, capacity: parseInt(e.target.value) || 1 }))
                }
                min={1}
                max={500}
                required
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData((prev: StaffRoomCreate) => ({ ...prev, location: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder="e.g., Main Floor, West Wing"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Building
              </label>
              <input
                type="text"
                value={formData.building}
                onChange={(e) => setFormData((prev: StaffRoomCreate) => ({ ...prev, building: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder="e.g., Main Library"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Floor
              </label>
              <input
                type="text"
                value={formData.floor}
                onChange={(e) => setFormData((prev: StaffRoomCreate) => ({ ...prev, floor: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder="e.g., 2nd Floor"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData((prev: StaffRoomCreate) => ({ ...prev, description: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
              placeholder="Describe the room and its features..."
            />
          </div>

          {/* Amenities */}
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Amenities
            </label>
            <div className="flex flex-wrap gap-2">
              {AMENITIES.map((amenity) => {
                const isSelected = formData.amenities?.includes(amenity.id)
                const Icon = amenity.icon
                return (
                  <button
                    key={amenity.id}
                    type="button"
                    onClick={() => toggleAmenity(amenity.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      isSelected
                        ? 'bg-lsc-orange text-white'
                        : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-earth-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {amenity.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Booking Settings */}
          <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Booking Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Max Booking Hours
                </label>
                <input
                  type="number"
                  value={formData.max_booking_hours}
                  onChange={(e) =>
                    setFormData((prev: StaffRoomCreate) => ({ ...prev, max_booking_hours: parseInt(e.target.value) || 2 }))
                  }
                  min={1}
                  max={24}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Advance Booking Days
                </label>
                <input
                  type="number"
                  value={formData.advance_booking_days}
                  onChange={(e) =>
                    setFormData((prev: StaffRoomCreate) => ({
                      ...prev,
                      advance_booking_days: parseInt(e.target.value) || 14,
                    }))
                  }
                  min={1}
                  max={365}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Min Notice Hours
                </label>
                <input
                  type="number"
                  value={formData.min_notice_hours}
                  onChange={(e) =>
                    setFormData((prev: StaffRoomCreate) => ({
                      ...prev,
                      min_notice_hours: parseInt(e.target.value) || 1,
                    }))
                  }
                  min={0}
                  max={168}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.requires_approval}
                onChange={(e) =>
                  setFormData((prev: StaffRoomCreate) => ({ ...prev, requires_approval: e.target.checked }))
                }
                className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
              />
              <span className="text-sm text-lsc-dark dark:text-lsc-cream">Requires Staff Approval</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData((prev: StaffRoomCreate) => ({ ...prev, is_active: e.target.checked }))}
                className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
              />
              <span className="text-sm text-lsc-dark dark:text-lsc-cream">Active</span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg disabled:opacity-50"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              {room ? 'Update Room' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
