import { useState, useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "../contexts/AuthContext"
import { useLanguage } from "../i18n/I18nContext"
import { getLocale } from "../i18n/localization"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  DoorOpen, Loader2, Plus, Clock, Calendar, Users,
  AlertTriangle, Settings, BarChart3, MapPin, Check,
  X, RefreshCw, Edit2, Eye,
  LogIn, XCircle, CalendarDays,
  Wifi, Monitor, Coffee, Accessibility, Projector,
  Phone, FileText, TrendingUp, Activity
} from "lucide-react"
import toast from "react-hot-toast"
import {
  getStaffRooms, createStaffRoom, updateStaffRoom,
  deactivateStaffRoom, activateStaffRoom, getPendingReservations,
  getAllReservations, getReservationDetails, approveReservation,
  cancelReservation, checkInReservation,
  getStaffEquipment, createStaffEquipment, updateStaffEquipment,
  getRoomUtilizationReport, getPopularTimesReport, getNoShowReport,
  type StaffRoom, type StaffRoomCreate, type StaffRoomUpdate,
  type StaffEquipment, type StaffEquipmentCreate
} from "../services/staff-rooms-api"

type TabId = "rooms" | "reservations" | "equipment" | "schedule" | "reports" | "settings"

// Room type options
const ROOM_TYPES = [
  { value: "study_room", label: "Study Room" },
  { value: "meeting_room", label: "Meeting Room" },
  { value: "computer_lab", label: "Computer Lab" },
  { value: "event_space", label: "Event Space" },
  { value: "quiet_room", label: "Quiet Room" },
  { value: "group_study", label: "Group Study" },
  { value: "recording_studio", label: "Recording Studio" },
  { value: "makerspace", label: "Makerspace" },
]

// Amenity options
const AMENITIES = [
  { id: "wifi", label: "WiFi", icon: Wifi },
  { id: "projector", label: "Projector", icon: Projector },
  { id: "whiteboard", label: "Whiteboard", icon: Monitor },
  { id: "monitor", label: "Display Monitor", icon: Monitor },
  { id: "phone", label: "Conference Phone", icon: Phone },
  { id: "coffee", label: "Coffee/Refreshments", icon: Coffee },
  { id: "accessible", label: "Wheelchair Accessible", icon: Accessibility },
]

// Reservation status colors
const getStatusColor = (status: string) => {
  switch (status) {
    case "pending":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
    case "confirmed":
      return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
    case "checked_in":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
    case "completed":
      return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
    case "cancelled":
      return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
    case "no_show":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400"
    case "rejected":
      return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
  }
}

const formatStatus = (status: string) => {
  return status.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())
}

// Format date time with locale support
const formatDateTime = (dateStr: string, locale: string = "en-US") => {
  const date = new Date(dateStr)
  return date.toLocaleString(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

// Room Form Modal
function RoomFormModal({
  room,
  onClose,
  onSave,
  isLoading,
}: {
  room?: StaffRoom | null
  onClose: () => void
  onSave: (data: StaffRoomCreate | StaffRoomUpdate) => void
  isLoading: boolean
}) {
  const [formData, setFormData] = useState<StaffRoomCreate>({
    name: room?.name || "",
    room_type: room?.room_type || "study_room",
    capacity: room?.capacity || 4,
    description: room?.description || "",
    location: room?.location || "",
    floor: room?.floor || "",
    building: room?.building || "",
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
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities?.includes(amenityId)
        ? prev.amenities.filter(a => a !== amenityId)
        : [...(prev.amenities || []), amenityId]
    }))
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-lsc-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
            {room ? "Edit Room" : "Add New Room"}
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
                onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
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
                onChange={e => setFormData(prev => ({ ...prev, room_type: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
              >
                {ROOM_TYPES.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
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
                onChange={e => setFormData(prev => ({ ...prev, capacity: parseInt(e.target.value) || 1 }))}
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
                onChange={e => setFormData(prev => ({ ...prev, location: e.target.value }))}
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
                onChange={e => setFormData(prev => ({ ...prev, building: e.target.value }))}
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
                onChange={e => setFormData(prev => ({ ...prev, floor: e.target.value }))}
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
              onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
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
              {AMENITIES.map(amenity => {
                const Icon = amenity.icon
                const isSelected = formData.amenities?.includes(amenity.id)
                return (
                  <button
                    key={amenity.id}
                    type="button"
                    onClick={() => toggleAmenity(amenity.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      isSelected
                        ? "bg-lsc-orange text-white"
                        : "bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-earth-600"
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
                  onChange={e => setFormData(prev => ({ ...prev, max_booking_hours: parseInt(e.target.value) || 2 }))}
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
                  onChange={e => setFormData(prev => ({ ...prev, advance_booking_days: parseInt(e.target.value) || 14 }))}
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
                  onChange={e => setFormData(prev => ({ ...prev, min_notice_hours: parseInt(e.target.value) || 1 }))}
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
                onChange={e => setFormData(prev => ({ ...prev, requires_approval: e.target.checked }))}
                className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
              />
              <span className="text-sm text-lsc-dark dark:text-lsc-cream">Requires Staff Approval</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={e => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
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
              {room ? "Update Room" : "Create Room"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Reservation Detail Modal
function ReservationDetailModal({
  reservationId,
  token,
  onClose,
  onAction,
}: {
  reservationId: number
  token: string
  onClose: () => void
  onAction: () => void
}) {
  const { language } = useLanguage()
  const locale = getLocale(language)
  const { data: reservation, isLoading } = useQuery({
    queryKey: ["staff-reservation-detail", reservationId],
    queryFn: () => getReservationDetails(token, reservationId),
    enabled: !!token,
  })

  const queryClient = useQueryClient()

  const approveMutation = useMutation({
    mutationFn: (approved: boolean) => approveReservation(token, reservationId, {
      approved,
      ...(approved ? {} : { rejection_reason: "Request denied by staff" }),
    }),
    onSuccess: () => {
      toast.success("Reservation updated")
      queryClient.invalidateQueries({ queryKey: ["staff-reservations"] })
      queryClient.invalidateQueries({ queryKey: ["staff-pending-reservations"] })
      onAction()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const cancelMutation = useMutation({
    mutationFn: () => cancelReservation(token, reservationId, "Cancelled by staff"),
    onSuccess: () => {
      toast.success("Reservation cancelled")
      queryClient.invalidateQueries({ queryKey: ["staff-reservations"] })
      queryClient.invalidateQueries({ queryKey: ["staff-pending-reservations"] })
      onAction()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const checkInMutation = useMutation({
    mutationFn: () => checkInReservation(token, reservationId),
    onSuccess: () => {
      toast.success("Patron checked in")
      queryClient.invalidateQueries({ queryKey: ["staff-reservations"] })
      onAction()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8">
          <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
        </div>
      </div>
    )
  }

  if (!reservation) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-lsc-border dark:border-earth-700 flex justify-between items-start">
          <div>
            <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
              Reservation Details
            </h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              #{reservation.id}
            </p>
          </div>
          <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(reservation.status)}`}>
            {formatStatus(reservation.status)}
          </span>
        </div>

        <div className="p-6 space-y-4">
          {/* Room Info */}
          <div className="flex items-start gap-3">
            <DoorOpen className="w-5 h-5 text-lsc-orange mt-0.5" />
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                {reservation.room_name || `Room #${reservation.room_id}`}
              </p>
            </div>
          </div>

          {/* Time */}
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-lsc-orange mt-0.5" />
            <div>
              <p className="text-lsc-dark dark:text-lsc-cream">
                {formatDateTime(reservation.start_time, locale)}
              </p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                to {formatDateTime(reservation.end_time, locale)}
              </p>
            </div>
          </div>

          {/* Contact */}
          <div className="flex items-start gap-3">
            <Users className="w-5 h-5 text-lsc-orange mt-0.5" />
            <div>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                {reservation.patron_name || reservation.contact_name || "Unknown"}
              </p>
              {reservation.contact_email && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {reservation.contact_email}
                </p>
              )}
              {reservation.attendee_count && (
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {reservation.attendee_count} attendees
                </p>
              )}
            </div>
          </div>

          {/* Purpose */}
          {reservation.purpose && (
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-lsc-orange mt-0.5" />
              <div>
                <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Purpose</p>
                <p className="text-lsc-dark dark:text-lsc-cream">{reservation.purpose}</p>
              </div>
            </div>
          )}

          {/* Internal Notes */}
          {reservation.internal_notes && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-3">
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-400 mb-1">
                Internal Notes
              </p>
              <p className="text-sm text-yellow-700 dark:text-yellow-300">
                {reservation.internal_notes}
              </p>
            </div>
          )}

          {/* Actions based on status */}
          <div className="pt-4 border-t border-lsc-border dark:border-earth-700 flex flex-wrap gap-2">
            {reservation.status === "pending" && (
              <>
                <button
                  onClick={() => approveMutation.mutate(true)}
                  disabled={approveMutation.isPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm"
                >
                  <Check className="w-4 h-4" /> Approve
                </button>
                <button
                  onClick={() => approveMutation.mutate(false)}
                  disabled={approveMutation.isPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
                >
                  <X className="w-4 h-4" /> Reject
                </button>
              </>
            )}

            {reservation.status === "confirmed" && (
              <>
                <button
                  onClick={() => checkInMutation.mutate()}
                  disabled={checkInMutation.isPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
                >
                  <LogIn className="w-4 h-4" /> Check In
                </button>
                <button
                  onClick={() => cancelMutation.mutate()}
                  disabled={cancelMutation.isPending}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm"
                >
                  <XCircle className="w-4 h-4" /> Cancel
                </button>
              </>
            )}

            {!["cancelled", "completed", "no_show", "rejected"].includes(reservation.status) && (
              <button
                onClick={() => cancelMutation.mutate()}
                disabled={cancelMutation.isPending}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm"
              >
                <XCircle className="w-4 h-4" /> Cancel Reservation
              </button>
            )}

            <button
              onClick={onClose}
              className="ml-auto px-3 py-1.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg text-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Equipment Form Modal
function EquipmentFormModal({
  equipment,
  onClose,
  onSave,
  isLoading,
}: {
  equipment?: StaffEquipment | null
  onClose: () => void
  onSave: (data: StaffEquipmentCreate) => void
  isLoading: boolean
}) {
  const [formData, setFormData] = useState<StaffEquipmentCreate>(() => ({
    name: equipment?.name || "",
    equipment_code: equipment?.equipment_code || "",
    description: equipment?.description || "",
    category: equipment?.category || "",
    ...(equipment?.room_id ? { room_id: equipment.room_id } : {}),
    is_active: equipment?.is_active ?? true,
    requires_checkout: equipment?.requires_checkout ?? false,
  }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-md w-full">
        <div className="p-6 border-b border-lsc-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream">
            {equipment ? "Edit Equipment" : "Add Equipment"}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Equipment Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
              required
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
              placeholder="e.g., Projector, Whiteboard"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Equipment Code *
            </label>
            <input
              type="text"
              value={formData.equipment_code}
              onChange={e => setFormData(prev => ({ ...prev, equipment_code: e.target.value }))}
              required
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
              placeholder="e.g., PROJ-001"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Category
            </label>
            <input
              type="text"
              value={formData.category}
              onChange={e => setFormData(prev => ({ ...prev, category: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
              placeholder="e.g., AV Equipment"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.requires_checkout}
                onChange={e => setFormData(prev => ({ ...prev, requires_checkout: e.target.checked }))}
                className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
              />
              <span className="text-sm text-lsc-dark dark:text-lsc-cream">Requires Checkout</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={e => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
              />
              <span className="text-sm text-lsc-dark dark:text-lsc-cream">Active</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg disabled:opacity-50"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              {equipment ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function StaffRoomsPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const { language } = useLanguage()
  const locale = getLocale(language)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabId>("rooms")

  // Modals
  const [showRoomModal, setShowRoomModal] = useState(false)
  const [editingRoom, setEditingRoom] = useState<StaffRoom | null>(null)
  const [showEquipmentModal, setShowEquipmentModal] = useState(false)
  const [editingEquipment, setEditingEquipment] = useState<StaffEquipment | null>(null)
  const [selectedReservationId, setSelectedReservationId] = useState<number | null>(null)

  // Filters
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>("")
  const [includeInactive, setIncludeInactive] = useState(false)
  const [reservationStatus, setReservationStatus] = useState<string>("")
  const [reservationDateFrom, setReservationDateFrom] = useState<string>("")
  const [reservationDateTo, setReservationDateTo] = useState<string>("")

  // Report dates
  const [reportStartDate, setReportStartDate] = useState<string>(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return d.toISOString().split("T")[0] ?? ""
  })
  const [reportEndDate, setReportEndDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0] ?? ""
  })

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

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
    enabled: !!token && activeTab === "rooms",
  })

  // Fetch pending reservations
  const { data: pendingData, isLoading: pendingLoading } = useQuery({
    queryKey: ["staff-pending-reservations"],
    queryFn: async () => {
      if (!token) return { items: [], total: 0 }
      return await getPendingReservations(token)
    },
    enabled: !!token && activeTab === "reservations",
  })

  // Fetch all reservations
  const { data: reservationsData, isLoading: reservationsLoading, refetch: refetchReservations } = useQuery({
    queryKey: ["staff-reservations", reservationStatus, reservationDateFrom, reservationDateTo],
    queryFn: async () => {
      if (!token) return { items: [], total: 0 }
      return await getAllReservations(token, {
        ...(reservationStatus ? { status_filter: reservationStatus } : {}),
        ...(reservationDateFrom ? { start_date: reservationDateFrom } : {}),
        ...(reservationDateTo ? { end_date: reservationDateTo } : {}),
      })
    },
    enabled: !!token && activeTab === "reservations",
  })

  // Fetch equipment
  const { data: equipmentData, isLoading: equipmentLoading, refetch: refetchEquipment } = useQuery({
    queryKey: ["staff-equipment", includeInactive],
    queryFn: async () => {
      if (!token) return []
      return await getStaffEquipment(token, includeInactive)
    },
    enabled: !!token && activeTab === "equipment",
  })

  // Fetch utilization report
  const { data: utilizationReport, isLoading: utilizationLoading } = useQuery({
    queryKey: ["room-utilization", reportStartDate, reportEndDate],
    queryFn: async () => {
      if (!token) return []
      return await getRoomUtilizationReport(token, reportStartDate, reportEndDate)
    },
    enabled: !!token && activeTab === "reports",
  })

  // Fetch popular times
  const { data: popularTimesReport } = useQuery({
    queryKey: ["room-popular-times", reportStartDate, reportEndDate],
    queryFn: async () => {
      if (!token) return null
      return await getPopularTimesReport(token, reportStartDate, reportEndDate)
    },
    enabled: !!token && activeTab === "reports",
  })

  // Fetch no-show report
  const { data: noShowReport } = useQuery({
    queryKey: ["room-no-shows", reportStartDate, reportEndDate],
    queryFn: async () => {
      if (!token) return null
      return await getNoShowReport(token, reportStartDate, reportEndDate)
    },
    enabled: !!token && activeTab === "reports",
  })

  // Mutations
  const createRoomMutation = useMutation({
    mutationFn: (data: StaffRoomCreate) => createStaffRoom(token!, data),
    onSuccess: () => {
      toast.success("Room created successfully")
      queryClient.invalidateQueries({ queryKey: ["staff-rooms"] })
      setShowRoomModal(false)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const updateRoomMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: StaffRoomUpdate }) => updateStaffRoom(token!, id, data),
    onSuccess: () => {
      toast.success("Room updated successfully")
      queryClient.invalidateQueries({ queryKey: ["staff-rooms"] })
      setShowRoomModal(false)
      setEditingRoom(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const deactivateRoomMutation = useMutation({
    mutationFn: (roomId: number) => deactivateStaffRoom(token!, roomId),
    onSuccess: () => {
      toast.success("Room deactivated")
      queryClient.invalidateQueries({ queryKey: ["staff-rooms"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const activateRoomMutation = useMutation({
    mutationFn: (roomId: number) => activateStaffRoom(token!, roomId),
    onSuccess: () => {
      toast.success("Room activated")
      queryClient.invalidateQueries({ queryKey: ["staff-rooms"] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const createEquipmentMutation = useMutation({
    mutationFn: (data: StaffEquipmentCreate) => createStaffEquipment(token!, data),
    onSuccess: () => {
      toast.success("Equipment created successfully")
      queryClient.invalidateQueries({ queryKey: ["staff-equipment"] })
      setShowEquipmentModal(false)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const updateEquipmentMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: StaffEquipmentCreate }) => updateStaffEquipment(token!, id, data),
    onSuccess: () => {
      toast.success("Equipment updated successfully")
      queryClient.invalidateQueries({ queryKey: ["staff-equipment"] })
      setShowEquipmentModal(false)
      setEditingEquipment(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const handleSaveRoom = (data: StaffRoomCreate | StaffRoomUpdate) => {
    if (editingRoom) {
      updateRoomMutation.mutate({ id: editingRoom.id, data: data as StaffRoomUpdate })
    } else {
      createRoomMutation.mutate(data as StaffRoomCreate)
    }
  }

  const handleSaveEquipment = (data: StaffEquipmentCreate) => {
    if (editingEquipment) {
      updateEquipmentMutation.mutate({ id: editingEquipment.id, data })
    } else {
      createEquipmentMutation.mutate(data)
    }
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "rooms", label: "Rooms", icon: <DoorOpen className="w-4 h-4" /> },
    { id: "reservations", label: "Reservations", icon: <Calendar className="w-4 h-4" /> },
    { id: "equipment", label: "Equipment", icon: <Monitor className="w-4 h-4" /> },
    { id: "schedule", label: "Schedule", icon: <CalendarDays className="w-4 h-4" /> },
    { id: "reports", label: "Reports", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "settings", label: "Settings", icon: <Settings className="w-4 h-4" /> },
  ]

  // Calculate stats for dashboard
  const stats = useMemo(() => {
    const rooms = roomsData?.items || []
    const reservations = reservationsData?.items || []
    const pending = pendingData?.items || []

    const activeRooms = rooms.filter(r => r.is_active).length
    const todayReservations = reservations.filter(r => {
      const date = new Date(r.start_time).toDateString()
      return date === new Date().toDateString()
    }).length

    return {
      totalRooms: rooms.length,
      activeRooms,
      pendingApprovals: pending.length,
      todayReservations,
    }
  }, [roomsData, reservationsData, pendingData])

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (!isAuthenticated || !user || user.role === "PATRON") return <></>

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="rooms" />

        <section className="flex-1 min-w-0 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
                <DoorOpen className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Room Management
              </h1>
            </div>
            <button
              onClick={() => {
                if (activeTab === "rooms") refetchRooms()
                else if (activeTab === "reservations") refetchReservations()
                else if (activeTab === "equipment") refetchEquipment()
              }}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-border dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <DoorOpen className="w-4 h-4" />
                <span className="text-sm">Total Rooms</span>
              </div>
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{stats.totalRooms}</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <Check className="w-4 h-4" />
                <span className="text-sm">Active Rooms</span>
              </div>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.activeRooms}</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <Clock className="w-4 h-4" />
                <span className="text-sm">Pending Approvals</span>
              </div>
              <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.pendingApprovals}</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <Calendar className="w-4 h-4" />
                <span className="text-sm">Today's Bookings</span>
              </div>
              <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">{stats.todayReservations}</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-lsc-border dark:border-earth-700">
            <nav className="flex gap-4 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 pb-3 px-1 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? "border-lsc-orange text-lsc-orange dark:text-lsc-orange-light"
                      : "border-transparent text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream"
                  }`}
                >
                  {tab.icon}
                  <span className="font-medium">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}

          {/* ROOMS TAB */}
          {activeTab === "rooms" && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <select
                    value={roomTypeFilter}
                    onChange={e => setRoomTypeFilter(e.target.value)}
                    aria-label="Filter by room type"
                    className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
                  >
                    <option value="">All Room Types</option>
                    {ROOM_TYPES.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>

                  <label className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                    <input
                      type="checkbox"
                      checked={includeInactive}
                      onChange={e => setIncludeInactive(e.target.checked)}
                      className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
                    />
                    Show Inactive
                  </label>
                </div>

                <button
                  onClick={() => { setEditingRoom(null); setShowRoomModal(true) }}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg text-sm"
                >
                  <Plus className="w-4 h-4" /> Add Room
                </button>
              </div>

              {/* Rooms Grid */}
              {roomsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
                </div>
              ) : roomsData?.items && roomsData.items.length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {roomsData.items.map((room) => (
                    <div
                      key={room.id}
                      className={`bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border transition-colors ${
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
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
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

                      {/* Amenities */}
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

                      {/* Actions */}
                      <div className="flex gap-2 mt-4 pt-3 border-t border-lsc-border dark:border-earth-700">
                        <button
                          onClick={() => { setEditingRoom(room); setShowRoomModal(true) }}
                          className="flex items-center gap-1 px-2 py-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded"
                        >
                          <Edit2 className="w-3 h-3" /> Edit
                        </button>
                        {room.is_active ? (
                          <button
                            onClick={() => deactivateRoomMutation.mutate(room.id)}
                            disabled={deactivateRoomMutation.isPending}
                            className="flex items-center gap-1 px-2 py-1 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                          >
                            <XCircle className="w-3 h-3" /> Deactivate
                          </button>
                        ) : (
                          <button
                            onClick={() => activateRoomMutation.mutate(room.id)}
                            disabled={activateRoomMutation.isPending}
                            className="flex items-center gap-1 px-2 py-1 text-sm text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"
                          >
                            <Check className="w-3 h-3" /> Activate
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
                  <DoorOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No rooms found</p>
                  <button
                    onClick={() => setShowRoomModal(true)}
                    className="mt-3 text-lsc-orange hover:underline"
                  >
                    Add your first room
                  </button>
                </div>
              )}
            </div>
          )}

          {/* RESERVATIONS TAB */}
          {activeTab === "reservations" && (
            <div className="space-y-6">
              {/* Pending Approvals Section */}
              {pendingData?.items && pendingData.items.length > 0 && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-4 border border-yellow-200 dark:border-yellow-800">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                    <h3 className="font-semibold text-yellow-800 dark:text-yellow-300">
                      Pending Approvals ({pendingData.items.length})
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {pendingData.items.slice(0, 5).map((reservation) => (
                      <div
                        key={reservation.id}
                        className="flex items-center justify-between p-3 bg-white dark:bg-earth-800 rounded-lg"
                      >
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {reservation.room_name || `Room #${reservation.room_id}`}
                          </p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            {reservation.patron_name || reservation.contact_name} - {formatDateTime(reservation.start_time, locale)}
                          </p>
                        </div>
                        <button
                          onClick={() => setSelectedReservationId(reservation.id)}
                          className="px-3 py-1.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg text-sm"
                        >
                          Review
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={reservationStatus}
                  onChange={e => setReservationStatus(e.target.value)}
                  aria-label="Filter by reservation status"
                  className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="checked_in">Checked In</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="no_show">No Show</option>
                </select>

                <input
                  type="date"
                  value={reservationDateFrom}
                  onChange={e => setReservationDateFrom(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
                  placeholder="From Date"
                />

                <input
                  type="date"
                  value={reservationDateTo}
                  onChange={e => setReservationDateTo(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
                  placeholder="To Date"
                />
              </div>

              {/* Reservations Table */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
                {reservationsLoading || pendingLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
                  </div>
                ) : reservationsData?.items && reservationsData.items.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/80 border-b border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-700/50">
                          <th className="py-3 px-4 font-medium">Room</th>
                          <th className="py-3 px-4 font-medium">Patron</th>
                          <th className="py-3 px-4 font-medium">Date/Time</th>
                          <th className="py-3 px-4 font-medium">Status</th>
                          <th className="py-3 px-4 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {reservationsData.items.map((reservation) => (
                          <tr
                            key={reservation.id}
                            className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
                          >
                            <td className="py-3 px-4 text-lsc-dark dark:text-lsc-cream">
                              {reservation.room_name || `Room #${reservation.room_id}`}
                            </td>
                            <td className="py-3 px-4 text-lsc-dark/80 dark:text-lsc-cream/80">
                              {reservation.patron_name || reservation.contact_name || "Unknown"}
                            </td>
                            <td className="py-3 px-4 text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                              {formatDateTime(reservation.start_time, locale)}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${getStatusColor(reservation.status)}`}>
                                {formatStatus(reservation.status)}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <button
                                onClick={() => setSelectedReservationId(reservation.id)}
                                className="flex items-center gap-1 text-sm text-lsc-orange hover:underline"
                              >
                                <Eye className="w-3 h-3" /> View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
                    <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No reservations found</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* EQUIPMENT TAB */}
          {activeTab === "equipment" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                  <input
                    type="checkbox"
                    checked={includeInactive}
                    onChange={e => setIncludeInactive(e.target.checked)}
                    className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
                  />
                  Show Inactive
                </label>

                <button
                  onClick={() => { setEditingEquipment(null); setShowEquipmentModal(true) }}
                  className="flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg text-sm"
                >
                  <Plus className="w-4 h-4" /> Add Equipment
                </button>
              </div>

              {equipmentLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
                </div>
              ) : equipmentData && equipmentData.length > 0 ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {equipmentData.map((item) => (
                    <div
                      key={item.id}
                      className={`bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border ${
                        item.is_active
                          ? "border-lsc-border dark:border-earth-700"
                          : "border-red-200 dark:border-red-900/50 opacity-60"
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                            {item.name}
                          </h3>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 font-mono">
                            {item.equipment_code}
                          </p>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          item.is_active
                            ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
                        }`}>
                          {item.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>

                      {item.category && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                          {item.category}
                        </p>
                      )}

                      {item.description && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          {item.description}
                        </p>
                      )}

                      {item.requires_checkout && (
                        <div className="mt-2">
                          <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 rounded">
                            Requires Checkout
                          </span>
                        </div>
                      )}

                      <div className="flex gap-2 mt-4 pt-3 border-t border-lsc-border dark:border-earth-700">
                        <button
                          onClick={() => { setEditingEquipment(item); setShowEquipmentModal(true) }}
                          className="flex items-center gap-1 px-2 py-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded"
                        >
                          <Edit2 className="w-3 h-3" /> Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
                  <Monitor className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No equipment found</p>
                  <button
                    onClick={() => setShowEquipmentModal(true)}
                    className="mt-3 text-lsc-orange hover:underline"
                  >
                    Add your first equipment
                  </button>
                </div>
              )}
            </div>
          )}

          {/* SCHEDULE TAB */}
          {activeTab === "schedule" && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                Room Schedule Calendar
              </h3>
              <div className="aspect-video bg-lsc-cream dark:bg-earth-700/50 rounded-lg flex items-center justify-center">
                <div className="text-center text-lsc-dark/70 dark:text-lsc-cream/70">
                  <CalendarDays className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p className="font-medium">Calendar View</p>
                  <p className="text-sm">Visual calendar showing all room bookings</p>
                  <p className="text-xs mt-2 text-lsc-dark/40 dark:text-lsc-cream/70">
                    Coming soon - Integration with FullCalendar
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* REPORTS TAB */}
          {activeTab === "reports" && (
            <div className="space-y-6">
              {/* Date Range Selector */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm text-lsc-dark dark:text-lsc-cream">Report Period:</span>
                <input
                  type="date"
                  value={reportStartDate}
                  onChange={e => setReportStartDate(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
                />
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">to</span>
                <input
                  type="date"
                  value={reportEndDate}
                  onChange={e => setReportEndDate(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
                />
              </div>

              {/* Utilization Report */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-lsc-orange" />
                  Room Utilization
                </h3>

                {utilizationLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-lsc-orange" />
                  </div>
                ) : utilizationReport && utilizationReport.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-sm text-lsc-dark/70 dark:text-lsc-cream/70 border-b border-lsc-border dark:border-earth-700">
                          <th className="py-2 font-medium">Room</th>
                          <th className="py-2 font-medium text-right">Reservations</th>
                          <th className="py-2 font-medium text-right">Hours Used</th>
                          <th className="py-2 font-medium text-right">Utilization</th>
                          <th className="py-2 font-medium text-right">No-Show Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                        {utilizationReport.map((report) => (
                          <tr key={report.room_id}>
                            <td className="py-3 text-lsc-dark dark:text-lsc-cream">{report.room_name}</td>
                            <td className="py-3 text-right text-lsc-dark dark:text-lsc-cream">{report.total_reservations}</td>
                            <td className="py-3 text-right text-lsc-dark dark:text-lsc-cream">{report.total_hours_booked.toFixed(1)}h</td>
                            <td className="py-3 text-right">
                              <span className={`font-medium ${
                                report.utilization_rate > 70 ? "text-green-600" :
                                report.utilization_rate > 40 ? "text-yellow-600" :
                                "text-red-600"
                              }`}>
                                {report.utilization_rate.toFixed(1)}%
                              </span>
                            </td>
                            <td className="py-3 text-right text-lsc-dark/70 dark:text-lsc-cream/70">
                              {report.no_show_rate.toFixed(1)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-center text-lsc-dark/70 dark:text-lsc-cream/70 py-8">
                    No utilization data available for the selected period
                  </p>
                )}
              </div>

              {/* Popular Times */}
              {popularTimesReport && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-lsc-orange" />
                    Popular Booking Times
                  </h3>

                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Peak Info */}
                    <div className="space-y-3">
                      <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Peak Hour</p>
                        <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {popularTimesReport.peak_hour ? `${popularTimesReport.peak_hour}:00` : "N/A"}
                        </p>
                      </div>
                      <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4">
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Busiest Day</p>
                        <p className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">
                          {popularTimesReport.peak_day || "N/A"}
                        </p>
                      </div>
                    </div>

                    {/* Day Distribution */}
                    <div>
                      <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                        Bookings by Day
                      </p>
                      <div className="space-y-2">
                        {Object.entries(popularTimesReport.day_of_week || {}).map(([day, count]) => (
                          <div key={day} className="flex items-center gap-2">
                            <span className="w-24 text-sm text-lsc-dark dark:text-lsc-cream">{day}</span>
                            <div className="flex-1 h-4 bg-lsc-cream dark:bg-earth-700 rounded overflow-hidden">
                              <div
                                className="h-full bg-lsc-orange"
                                style={{
                                  width: `${Math.min(100, (count / Math.max(...Object.values(popularTimesReport.day_of_week || {}))) * 100)}%`
                                }}
                              />
                            </div>
                            <span className="w-8 text-right text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                              {count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* No-Show Report */}
              {noShowReport && (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                  <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-orange-500" />
                    No-Show Analysis
                  </h3>

                  <div className="grid md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4 text-center">
                      <p className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {noShowReport.total_reservations}
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Total Reservations</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4 text-center">
                      <p className="text-3xl font-bold text-orange-600 dark:text-orange-400">
                        {noShowReport.no_show_count}
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No-Shows</p>
                    </div>
                    <div className="bg-lsc-cream dark:bg-earth-700/50 rounded-lg p-4 text-center">
                      <p className="text-3xl font-bold text-red-600 dark:text-red-400">
                        {noShowReport.no_show_rate.toFixed(1)}%
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No-Show Rate</p>
                    </div>
                  </div>

                  {/* Repeat Offenders */}
                  {noShowReport.repeat_no_show_patrons && noShowReport.repeat_no_show_patrons.length > 0 && (
                    <div>
                      <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                        Repeat No-Show Patrons
                      </h4>
                      <div className="space-y-2">
                        {noShowReport.repeat_no_show_patrons.slice(0, 5).map((patron, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-2 bg-red-50 dark:bg-red-900/20 rounded-lg"
                          >
                            <div>
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{patron.name}</p>
                              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{patron.email}</p>
                            </div>
                            <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400 rounded text-sm font-medium">
                              {patron.no_show_count} no-shows
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === "settings" && (
            <div className="space-y-6">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                  Default Booking Rules
                </h3>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                      Maximum Booking Duration (hours)
                    </label>
                    <input
                      type="number"
                      defaultValue={2}
                      min={1}
                      max={24}
                      className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                    />
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      Can be overridden per room
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                      Advance Booking Window (days)
                    </label>
                    <input
                      type="number"
                      defaultValue={14}
                      min={1}
                      max={365}
                      className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                    />
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      How far in advance patrons can book
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                      Minimum Notice (hours)
                    </label>
                    <input
                      type="number"
                      defaultValue={1}
                      min={0}
                      max={168}
                      className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                    />
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      Minimum time before reservation start
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                      Cancellation Window (hours)
                    </label>
                    <input
                      type="number"
                      defaultValue={2}
                      min={0}
                      max={168}
                      className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                    />
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                      Time before start when cancellation is allowed
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-lsc-border dark:border-earth-700">
                  <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                    No-Show Policy
                  </h4>
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        defaultChecked
                        className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
                      />
                      <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                        Mark as no-show if not checked in within 15 minutes
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        defaultChecked
                        className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
                      />
                      <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                        Send reminder email 1 hour before reservation
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
                      />
                      <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                        Require phone number for reservations
                      </span>
                    </label>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-lsc-border dark:border-earth-700 flex justify-end">
                  <button
                    className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg"
                  >
                    Save Settings
                  </button>
                </div>
              </div>

              {/* Operating Hours */}
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                  Default Operating Hours
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                  Set default hours when rooms are available for booking. Individual rooms can override these settings.
                </p>

                <div className="space-y-3">
                  {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(day => (
                    <div key={day} className="flex items-center gap-4">
                      <span className="w-24 text-sm text-lsc-dark dark:text-lsc-cream">{day}</span>
                      <input
                        type="time"
                        defaultValue="09:00"
                        className="px-2 py-1 rounded border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
                      />
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/70">to</span>
                      <input
                        type="time"
                        defaultValue="21:00"
                        className="px-2 py-1 rounded border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
                      />
                      <label className="flex items-center gap-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        <input type="checkbox" defaultChecked className="w-4 h-4 rounded" />
                        Open
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Modals */}
      {showRoomModal && (
        <RoomFormModal
          room={editingRoom}
          onClose={() => { setShowRoomModal(false); setEditingRoom(null) }}
          onSave={handleSaveRoom}
          isLoading={createRoomMutation.isPending || updateRoomMutation.isPending}
        />
      )}

      {showEquipmentModal && (
        <EquipmentFormModal
          equipment={editingEquipment}
          onClose={() => { setShowEquipmentModal(false); setEditingEquipment(null) }}
          onSave={handleSaveEquipment}
          isLoading={createEquipmentMutation.isPending || updateEquipmentMutation.isPending}
        />
      )}

      {selectedReservationId && token && (
        <ReservationDetailModal
          reservationId={selectedReservationId}
          token={token}
          onClose={() => setSelectedReservationId(null)}
          onAction={() => setSelectedReservationId(null)}
        />
      )}
    </div>
  )
}
