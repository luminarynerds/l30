import { useState, useMemo, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { useLanguage } from "../i18n/I18nContext"
import { getLocale } from "../i18n/localization"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  DoorOpen, Loader2, Plus, Clock, Calendar, Users,
  AlertTriangle, Settings, BarChart3, RefreshCw,
  Monitor, CalendarDays,
} from "lucide-react"
import toast from "react-hot-toast"

import { useRooms } from "./staff/rooms/hooks/useRooms"
import { useReservations } from "./staff/rooms/hooks/useReservations"
import { useRoomStats } from "./staff/rooms/hooks/useRoomStats"

import { RoomList } from "./staff/rooms/components/RoomList"
import { RoomDetail } from "./staff/rooms/components/RoomDetail"
import { ReservationList } from "./staff/rooms/components/ReservationList"
import { ReservationDetailModal } from "./staff/rooms/components/ReservationDetailModal"
import { ReservationCalendar } from "./staff/rooms/components/ReservationCalendar"
import { RoomStatsPanel } from "./staff/rooms/components/RoomStatsPanel"
import { EquipmentModal } from "./staff/rooms/components/EquipmentModal"

import { type StaffRoom, type StaffRoomCreate, type StaffRoomUpdate, type StaffEquipment, type StaffEquipmentCreate } from "../api/staff-rooms-api"
import { ROOM_TYPES } from "./staff/rooms/constants"

type TabId = "rooms" | "reservations" | "equipment" | "schedule" | "reports" | "settings"
type StatsTab = "utilization" | "popular-times" | "no-shows"

export default function StaffRoomsPage(): React.ReactElement {
  const { user, token, isLoading: authLoading } = useAuth()
  const { language } = useLanguage()
  const locale = getLocale(language)
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<TabId>("rooms")
  const [statsTab, setStatsTab] = useState<StatsTab>("utilization")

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
  const [reportStartDate, setReportStartDate] = useState<string>(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 1)
    return d.toISOString().split("T")[0]
  })
  const [reportEndDate, setReportEndDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0]
  })

  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, user, navigate])

  // Custom hooks
  const rooms = useRooms({
    token,
    roomTypeFilter,
    includeInactive,
    enabled: activeTab === "rooms",
  })

  const reservations = useReservations({
    token,
    reservationStatus,
    reservationDateFrom,
    reservationDateTo,
    enabled: activeTab === "reservations",
  })

  const stats = useRoomStats({
    token,
    reportStartDate,
    reportEndDate,
    enabled: activeTab === "reports",
  })

  // Calculate dashboard stats
  const dashboardStats = useMemo(() => {
    const roomItems = rooms.roomsData?.items || []
    const reservationItems = reservations.reservationsData?.items || []
    const pending = reservations.pendingData?.items || []

    const activeRooms = roomItems.filter(r => r.is_active).length
    const todayReservations = reservationItems.filter(r => {
      const date = new Date(r.start_time).toDateString()
      return date === new Date().toDateString()
    }).length

    return {
      totalRooms: roomItems.length,
      activeRooms,
      pendingApprovals: pending.length,
      todayReservations,
    }
  }, [rooms.roomsData, reservations.reservationsData, reservations.pendingData])

  // Handle room mutations
  const handleSaveRoom = (data: StaffRoomCreate | StaffRoomUpdate) => {
    if (editingRoom) {
      rooms.updateRoomMutation.mutate({ id: editingRoom.id, data: data as StaffRoomUpdate })
    } else {
      rooms.createRoomMutation.mutate(data as StaffRoomCreate)
    }
    setShowRoomModal(false)
    setEditingRoom(null)
  }

  // Handle equipment mutations
  const handleSaveEquipment = (data: StaffEquipmentCreate) => {
    if (editingEquipment) {
      // TODO: updateEquipmentMutation
    } else {
      // TODO: createEquipmentMutation
    }
    setShowEquipmentModal(false)
    setEditingEquipment(null)
  }

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: "rooms", label: "Rooms", icon: <DoorOpen className="w-4 h-4" /> },
    { id: "reservations", label: "Reservations", icon: <Calendar className="w-4 h-4" /> },
    { id: "equipment", label: "Equipment", icon: <Monitor className="w-4 h-4" /> },
    { id: "schedule", label: "Schedule", icon: <CalendarDays className="w-4 h-4" /> },
    { id: "reports", label: "Reports", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "settings", label: "Settings", icon: <Settings className="w-4 h-4" /> },
  ]

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (!user || user.role === "PATRON") return <></>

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
                if (activeTab === "rooms") rooms.refetchRooms()
                else if (activeTab === "reservations") reservations.refetchReservations()
                else if (activeTab === "equipment") stats.refetchEquipment()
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
              <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{dashboardStats.totalRooms}</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <Users className="w-4 h-4" />
                <span className="text-sm">Active Rooms</span>
              </div>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{dashboardStats.activeRooms}</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <Clock className="w-4 h-4" />
                <span className="text-sm">Pending Approvals</span>
              </div>
              <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{dashboardStats.pendingApprovals}</p>
            </div>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                <Calendar className="w-4 h-4" />
                <span className="text-sm">Today's Bookings</span>
              </div>
              <p className="text-2xl font-bold text-lsc-orange dark:text-lsc-orange-light">{dashboardStats.todayReservations}</p>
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

              <RoomList
                rooms={rooms.roomsData?.items}
                isLoading={rooms.roomsLoading}
                onAddRoom={() => { setEditingRoom(null); setShowRoomModal(true) }}
                onEditRoom={(room) => { setEditingRoom(room); setShowRoomModal(true) }}
                onDeactivateRoom={(id) => rooms.deactivateRoomMutation.mutate(id)}
                onActivateRoom={(id) => rooms.activateRoomMutation.mutate(id)}
                isDeactivating={rooms.deactivateRoomMutation.isPending}
                isActivating={rooms.activateRoomMutation.isPending}
              />
            </div>
          )}

          {/* RESERVATIONS TAB */}
          {activeTab === "reservations" && (
            <div className="space-y-6">
              {reservations.pendingData?.items && reservations.pendingData.items.length > 0 && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-4 border border-yellow-200 dark:border-yellow-800">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                    <h3 className="font-semibold text-yellow-800 dark:text-yellow-300">
                      Pending Approvals ({reservations.pendingData.items.length})
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {reservations.pendingData.items.slice(0, 5).map((reservation) => (
                      <div key={reservation.id} className="flex items-center justify-between p-3 bg-white dark:bg-earth-800 rounded-lg">
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {reservation.room_name || `Room #{reservation.room_id}`}
                          </p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            Review and approve pending reservations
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
                />

                <input
                  type="date"
                  value={reservationDateTo}
                  onChange={e => setReservationDateTo(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream text-sm"
                />
              </div>

              <ReservationList
                reservations={reservations.reservationsData?.items}
                isLoading={reservations.reservationsLoading || reservations.pendingLoading}
                locale={locale}
                onViewReservation={(id) => setSelectedReservationId(id)}
              />
            </div>
          )}

          {/* SCHEDULE TAB */}
          {activeTab === "schedule" && <ReservationCalendar />}

          {/* REPORTS TAB */}
          {activeTab === "reports" && (
            <div className="space-y-6">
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

              <div className="flex gap-2">
                {(["utilization", "popular-times", "no-shows"] as StatsTab[]).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setStatsTab(tab)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      statsTab === tab
                        ? "bg-lsc-orange text-white"
                        : "bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border"
                    }`}
                  >
                    {tab === "utilization" ? "Utilization" : tab === "popular-times" ? "Popular Times" : "No-Shows"}
                  </button>
                ))}
              </div>

              <RoomStatsPanel
                tab={statsTab}
                utilizationReport={stats.utilizationReport}
                utilizationLoading={stats.utilizationLoading}
                popularTimesReport={stats.popularTimesReport}
                noShowReport={stats.noShowReport}
              />
            </div>
          )}

          {/* EQUIPMENT & SETTINGS tabs remain minimal for now */}
          {activeTab === "equipment" && (
            <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
              <Monitor className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Equipment management coming soon</p>
            </div>
          )}

          {activeTab === "settings" && (
            <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
              <Settings className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Settings management coming soon</p>
            </div>
          )}
        </section>
      </div>

      {/* Modals */}
      {showRoomModal && (
        <RoomDetail
          room={editingRoom}
          onClose={() => { setShowRoomModal(false); setEditingRoom(null) }}
          onSave={handleSaveRoom}
          isLoading={rooms.createRoomMutation.isPending || rooms.updateRoomMutation.isPending}
        />
      )}

      {selectedReservationId && token && (
        <ReservationDetailModal
          reservationId={selectedReservationId}
          token={token}
          locale={locale}
          onClose={() => setSelectedReservationId(null)}
          onAction={() => setSelectedReservationId(null)}
          onApprove={(approved) => {
            reservations.approveMutation.mutate({ reservationId: selectedReservationId, approved })
          }}
          onCancel={() => {
            reservations.cancelMutation.mutate(selectedReservationId)
          }}
          onCheckIn={() => {
            reservations.checkInMutation.mutate(selectedReservationId)
          }}
          approvePending={reservations.approveMutation.isPending}
          cancelPending={reservations.cancelMutation.isPending}
          checkInPending={reservations.checkInMutation.isPending}
        />
      )}
    </div>
  )
}
