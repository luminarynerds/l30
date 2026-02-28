import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../contexts/AuthContext'
import { useLanguage } from '../../../i18n/I18nContext'
import { getLocale } from '../../../i18n/localization'
import { StaffSidebar } from '../../../pages/StaffDashboardPage'
import {
  DoorOpen, Loader2, Calendar, Monitor, CalendarDays, BarChart3, Settings, RefreshCw, Plus, Edit2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getStaffEquipment,
  createStaffEquipment,
  updateStaffEquipment,
  type StaffEquipment,
  type StaffEquipmentCreate,
} from '../../../api/staff-rooms-api'

// Extracted components
import {
  RoomList,
  RoomDetail,
  ReservationList,
  ReservationCalendar,
  ReservationDetail,
  RoomStatsPanel,
} from './components'

// Extracted hooks
import { useRooms, useReservations, useRoomStats } from './hooks'

import type { TabId } from './types'

// Equipment modal component (kept in page since it's equipment-specific)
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
    name: equipment?.name || '',
    equipment_code: equipment?.equipment_code || '',
    description: equipment?.description || '',
    category: equipment?.category || '',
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
            {equipment ? 'Edit Equipment' : 'Add Equipment'}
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
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              required
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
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
              onChange={(e) => setFormData((prev) => ({ ...prev, equipment_code: e.target.value }))}
              required
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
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
              onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
              placeholder="e.g., AV Equipment"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              rows={2}
              className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-500 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
            />
          </div>

          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.requires_checkout}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, requires_checkout: e.target.checked }))
                }
                className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
              />
              <span className="text-sm text-lsc-dark dark:text-lsc-cream">Requires Checkout</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData((prev) => ({ ...prev, is_active: e.target.checked }))}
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
              {equipment ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function StaffRoomsPage(): React.ReactElement {
  const { user, token, isLoading: authLoading } = useAuth()
  const { language } = useLanguage()
  const locale = getLocale(language)
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<TabId>('rooms')

  // Modals state
  const [showRoomModal, setShowRoomModal] = useState(false)
  const [editingRoom, setEditingRoom] = useState<any>(null)
  const [showEquipmentModal, setShowEquipmentModal] = useState(false)
  const [editingEquipment, setEditingEquipment] = useState<StaffEquipment | null>(null)
  const [selectedReservationId, setSelectedReservationId] = useState<number | null>(null)
  const [selectedReservation, setSelectedReservation] = useState<any>(null)

  // Room filters
  const [roomTypeFilter, setRoomTypeFilter] = useState('')
  const [includeInactive, setIncludeInactive] = useState(false)

  // Reservation filters
  const [reservationStatus, setReservationStatus] = useState('')
  const [reservationDateFrom, setReservationDateFrom] = useState('')
  const [reservationDateTo, setReservationDateTo] = useState('')

  // Report dates
  const [reportStartDate, setReportStartDate] = useState<string>(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return d.toISOString().split('T')[0]!
  })
  const [reportEndDate, setReportEndDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0]!
  })

  // Check auth
  useEffect(() => {
    if (!authLoading && (!user || user.role === 'PATRON')) {
      toast.error('Staff access required')
      navigate('/account')
    }
  }, [authLoading, user, navigate])

  // Use extracted hooks
  const roomsHook = useRooms({
    token,
    enabled: activeTab === 'rooms',
    filters: { roomTypeFilter, includeInactive },
  })

  const reservationsHook = useReservations({
    token,
    enabled: activeTab === 'reservations' || activeTab === 'schedule',
    filters: { status: reservationStatus, dateFrom: reservationDateFrom, dateTo: reservationDateTo },
  })

  const statsHook = useRoomStats({
    token,
    enabled: activeTab === 'reports' || activeTab === 'rooms',
    rooms: roomsHook.rooms,
    allReservations: reservationsHook.allReservations,
    pendingReservations: reservationsHook.pendingReservations,
    reportStartDate,
    reportEndDate,
  })

  // Equipment management (kept separate for now)
  const [equipmentData, setEquipmentData] = useState<StaffEquipment[]>([])
  const [equipmentLoading, setEquipmentLoading] = useState(false)

  const refetchEquipment = useCallback(async () => {
    if (!token || activeTab !== 'equipment') return
    setEquipmentLoading(true)
    try {
      const data = await getStaffEquipment(token, includeInactive)
      setEquipmentData(data)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to load equipment')
    } finally {
      setEquipmentLoading(false)
    }
  }, [token, includeInactive, activeTab])

  // Load equipment when tab changes
  useEffect(() => {
    if (activeTab === 'equipment') {
      refetchEquipment()
    }
  }, [activeTab, refetchEquipment])

  // Equipment mutations
  const handleSaveEquipment = useCallback(
    async (data: StaffEquipmentCreate) => {
      if (!token) return
      try {
        if (editingEquipment) {
          await updateStaffEquipment(token, editingEquipment.id, data)
          toast.success('Equipment updated successfully')
        } else {
          await createStaffEquipment(token, data)
          toast.success('Equipment created successfully')
        }
        setShowEquipmentModal(false)
        setEditingEquipment(null)
        refetchEquipment()
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : 'Failed to save equipment')
      }
    },
    [token, editingEquipment, refetchEquipment]
  )

  // Load reservation details when modal opens
  useEffect(() => {
    if (selectedReservationId) {
      reservationsHook.fetchDetails(selectedReservationId).then((details) => {
        setSelectedReservation(details)
      })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedReservationId])

  // Tab configuration
  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'rooms', label: 'Rooms', icon: <DoorOpen className="w-4 h-4" /> },
    { id: 'reservations', label: 'Reservations', icon: <Calendar className="w-4 h-4" /> },
    { id: 'equipment', label: 'Equipment', icon: <Monitor className="w-4 h-4" /> },
    { id: 'schedule', label: 'Schedule', icon: <CalendarDays className="w-4 h-4" /> },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ]

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (!user || user.role === 'PATRON') return <></>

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
                if (activeTab === 'rooms') roomsHook.refetch()
                else if (activeTab === 'reservations') reservationsHook.refetchAll()
                else if (activeTab === 'equipment') refetchEquipment()
              }}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-lsc-cream dark:bg-earth-800 hover:bg-lsc-border dark:hover:bg-earth-700 text-lsc-dark dark:text-lsc-cream rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          {/* Quick Stats */}
          <RoomStatsPanel
            stats={statsHook.quickStats}
            reportStartDate={reportStartDate}
            reportEndDate={reportEndDate}
            onReportStartDateChange={setReportStartDate}
            onReportEndDateChange={setReportEndDate}
          />

          {/* Tabs */}
          <div className="border-b border-lsc-border dark:border-earth-700">
            <nav className="flex gap-4 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 pb-3 px-1 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light'
                      : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream'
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
          {activeTab === 'rooms' && (
            <RoomList
              rooms={roomsHook.rooms}
              isLoading={roomsHook.isLoading}
              roomTypeFilter={roomTypeFilter}
              includeInactive={includeInactive}
              onRoomTypeFilterChange={setRoomTypeFilter}
              onIncludeInactiveChange={setIncludeInactive}
              onAddRoom={() => {
                setEditingRoom(null)
                setShowRoomModal(true)
              }}
              onEditRoom={(room) => {
                setEditingRoom(room)
                setShowRoomModal(true)
              }}
              onToggleActivation={(room) => {
                if (room.is_active) {
                  roomsHook.deactivateRoomMutation.mutate(room.id)
                } else {
                  roomsHook.activateRoomMutation.mutate(room.id)
                }
              }}
              isDeactivating={roomsHook.deactivateRoomMutation.isPending}
              isActivating={roomsHook.activateRoomMutation.isPending}
            />
          )}

          {/* RESERVATIONS TAB */}
          {activeTab === 'reservations' && (
            <ReservationList
              reservations={reservationsHook.allReservations}
              pendingReservations={reservationsHook.pendingReservations}
              isLoading={reservationsHook.isLoadingAll || reservationsHook.isLoadingPending}
              reservationStatus={reservationStatus}
              reservationDateFrom={reservationDateFrom}
              reservationDateTo={reservationDateTo}
              locale={locale}
              onStatusFilterChange={setReservationStatus}
              onDateFromChange={setReservationDateFrom}
              onDateToChange={setReservationDateTo}
              onViewReservation={(id) => {
                setSelectedReservationId(id)
              }}
            />
          )}

          {/* EQUIPMENT TAB */}
          {activeTab === 'equipment' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream">
                  <input
                    type="checkbox"
                    checked={includeInactive}
                    onChange={(e) => setIncludeInactive(e.target.checked)}
                    className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
                  />
                  Show Inactive
                </label>

                <button
                  onClick={() => {
                    setEditingEquipment(null)
                    setShowEquipmentModal(true)
                  }}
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
                          ? 'border-lsc-border dark:border-earth-700'
                          : 'border-red-200 dark:border-red-900/50 opacity-60'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream">{item.name}</h3>
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 font-mono">
                            {item.equipment_code}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${
                            item.is_active
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                              : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                          }`}
                        >
                          {item.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      {item.category && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                          {item.category}
                        </p>
                      )}

                      {item.description && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{item.description}</p>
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
                          onClick={() => {
                            setEditingEquipment(item)
                            setShowEquipmentModal(true)
                          }}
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
          {activeTab === 'schedule' && (
            <ReservationCalendar
              reservations={reservationsHook.allReservations ?? []}
            />
          )}

          {/* REPORTS TAB */}
          {activeTab === 'reports' && (
            <RoomStatsPanel
              stats={statsHook.quickStats}
              utilizationReport={statsHook.utilizationReport ?? []}
              popularTimesReport={statsHook.popularTimesReport ?? null}
              noShowReport={statsHook.noShowReport ?? null}
              isLoadingUtilization={statsHook.isLoadingUtilization}
              isLoadingPopularTimes={statsHook.isLoadingPopularTimes}
              isLoadingNoShow={statsHook.isLoadingNoShow}
              reportStartDate={reportStartDate}
              reportEndDate={reportEndDate}
              onReportStartDateChange={setReportStartDate}
              onReportEndDateChange={setReportEndDate}
            />
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-lsc-orange" />
                  Room Booking Defaults
                </h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Default Max Booking Duration (hours)
                      </label>
                      <input
                        type="number"
                        defaultValue={2}
                        min={1}
                        max={24}
                        className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Default Advance Booking (days)
                      </label>
                      <input
                        type="number"
                        defaultValue={14}
                        min={1}
                        max={365}
                        className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Minimum Notice (hours)
                      </label>
                      <input
                        type="number"
                        defaultValue={1}
                        min={0}
                        max={168}
                        className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                      />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        No-Show Window (minutes)
                      </label>
                      <input
                        type="number"
                        defaultValue={15}
                        min={5}
                        max={60}
                        className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                      />
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
                        Minutes after start time before marking as no-show
                      </p>
                    </div>
                    <div className="space-y-3 pt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          defaultChecked
                          className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
                        />
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                          Require approval for meeting rooms
                        </span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          defaultChecked
                          className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
                        />
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                          Send confirmation emails
                        </span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          defaultChecked
                          className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
                        />
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                          Send reminder notifications (1 hour before)
                        </span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
                        />
                        <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                          Allow recurring reservations
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
                <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                  Operating Hours
                </h3>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mb-4">
                  Set the default operating hours for room availability. Individual rooms can override these settings.
                </p>
                <div className="space-y-2">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
                    <div key={day} className="flex items-center gap-3">
                      <span className="w-24 text-sm text-lsc-dark dark:text-lsc-cream">{day}</span>
                      <input
                        type="time"
                        defaultValue={day === 'Sunday' ? '13:00' : '09:00'}
                        className="px-2 py-1 rounded border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-sm text-lsc-dark dark:text-lsc-cream"
                      />
                      <span className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">to</span>
                      <input
                        type="time"
                        defaultValue={day === 'Sunday' ? '17:00' : day === 'Saturday' ? '17:00' : '21:00'}
                        className="px-2 py-1 rounded border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-sm text-lsc-dark dark:text-lsc-cream"
                      />
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          defaultChecked
                          className="w-4 h-4 rounded border-lsc-border text-lsc-orange focus:ring-lsc-orange"
                        />
                        <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Open</span>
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
        <RoomDetail
          room={editingRoom}
          onClose={() => {
            setShowRoomModal(false)
            setEditingRoom(null)
          }}
          onSave={(data) => roomsHook.handleSaveRoom(editingRoom, data)}
          isLoading={roomsHook.createRoomMutation.isPending || roomsHook.updateRoomMutation.isPending}
        />
      )}

      {showEquipmentModal && (
        <EquipmentFormModal
          equipment={editingEquipment}
          onClose={() => {
            setShowEquipmentModal(false)
            setEditingEquipment(null)
          }}
          onSave={handleSaveEquipment}
          isLoading={false}
        />
      )}

      {selectedReservationId && token && (
        <ReservationDetail
          reservation={selectedReservation}
          isLoading={false}
          locale={locale}
          onClose={() => {
            setSelectedReservationId(null)
            setSelectedReservation(null)
          }}
          onApprove={() =>
            reservationsHook.approveMutation.mutate({
              reservationId: selectedReservationId,
              approved: true,
            })
          }
          onReject={() =>
            reservationsHook.approveMutation.mutate({
              reservationId: selectedReservationId,
              approved: false,
            })
          }
          onCheckIn={() =>
            reservationsHook.checkInMutation.mutate(selectedReservationId)
          }
          onCancel={() =>
            reservationsHook.cancelMutation.mutate({
              reservationId: selectedReservationId,
              reason: 'Cancelled by staff',
            })
          }
          isApproving={reservationsHook.approveMutation.isPending}
          isCancelling={reservationsHook.cancelMutation.isPending}
          isCheckingIn={reservationsHook.checkInMutation.isPending}
        />
      )}
    </div>
  )
}
