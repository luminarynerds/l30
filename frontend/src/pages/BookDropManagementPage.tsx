/**
 * Book Drop Management Page
 *
 * Refactored main page that orchestrates book drop operations.
 * Delegates functionality to specialized hooks and components.
 *
 * Components used:
 * - BookDropList: Manage book drop locations
 * - BookDropDetail: Modal for creating/editing book drops
 * - BookDropProcessingPanel: Real-time check-in processing
 * - BookDropItemsPanel: Display recent check-in results
 * - BookDropStatsPanel: Analytics and statistics
 * - BookDropExceptionsPanel: Exception management
 *
 * Hooks used:
 * - useBookDrops: Book drop CRUD operations
 * - useBookDropProcessing: Session and check-in management
 * - useBookDropStats: Statistics fetching
 * - useBookDropExceptions: Exception handling
 */

import { useEffect, useState, useCallback, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import {
  Package,
  Loader2,
  RefreshCw,
  Plus,
  Play,
  Zap,
  MapPin,
  History,
  AlertTriangle,
  BarChart3,
  AlertCircle,
  Activity,
  Inbox,
  CheckCircle,
  X,
} from "lucide-react"
import toast from "react-hot-toast"

// Hooks
import { useBookDrops } from "./staff/book-drops/hooks/useBookDrops"
import { useBookDropProcessing } from "./staff/book-drops/hooks/useBookDropProcessing"
import { useBookDropStats } from "./staff/book-drops/hooks/useBookDropStats"
import { useBookDropExceptions } from "./staff/book-drops/hooks/useBookDropExceptions"

// Components
import { BookDropList } from "./staff/book-drops/components/BookDropList"
import { BookDropDetail } from "./staff/book-drops/components/BookDropDetail"
import { BookDropProcessingPanel } from "./staff/book-drops/components/BookDropProcessingPanel"
import { BookDropItemsPanel } from "./staff/book-drops/components/BookDropItemsPanel"
import { BookDropStatsPanel } from "./staff/book-drops/components/BookDropStatsPanel"
import { BookDropExceptionsPanel } from "./staff/book-drops/components/BookDropExceptionsPanel"

// Modal components
import { SessionModal } from "./staff/book-drops/components/SessionModal"
import { ResolveExceptionModal } from "./staff/book-drops/components/ResolveExceptionModal"
import { DeleteConfirmModal } from "./staff/book-drops/components/DeleteConfirmModal"
import { useTranslation } from '@/i18n'

type ViewMode = "locations" | "sessions" | "process" | "exceptions" | "statistics"
type ModalType = "bookdrop" | "session" | "resolve" | null

export default function BookDropManagementPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>("locations")

  // Modal state
  const [modalType, setModalType] = useState<ModalType>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deletingItem, setDeletingItem] = useState<any>(null)

  // Custom hooks
  const bookDropsHook = useBookDrops()
  const processingHook = useBookDropProcessing()
  const statsHook = useBookDropStats()
  const exceptionsHook = useBookDropExceptions()

  // Auth check
  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Load data based on view
  useEffect(() => {
    if (!token || !isAuthenticated) return

    switch (viewMode) {
      case "locations":
        bookDropsHook.fetchBookDrops(token)
        break
      case "sessions":
      case "process":
        processingHook.fetchSessions(token)
        bookDropsHook.fetchBookDrops(token)
        break
      case "exceptions":
        exceptionsHook.fetchExceptions(token)
        break
      case "statistics":
        statsHook.fetchStatistics(token)
        break
    }
  }, [token, isAuthenticated, viewMode])

  // Handlers
  const handleSaveBookDrop = useCallback(async () => {
    if (!token) return
    const success = await bookDropsHook.handleSaveBookDrop(token)
    if (success) {
      setModalType(null)
    }
  }, [token, bookDropsHook])

  const handleDeleteBookDrop = useCallback(async () => {
    if (!token || !deletingItem) return
    const success = await bookDropsHook.handleDeleteBookDrop(token, deletingItem)
    if (success) {
      setShowDeleteConfirm(false)
      setDeletingItem(null)
    }
  }, [token, deletingItem, bookDropsHook])

  const handleStartSession = useCallback(async () => {
    if (!token) return
    const success = await processingHook.handleStartSession(token)
    if (success) {
      setModalType(null)
      setViewMode("process")
    }
  }, [token, processingHook])

  const handleEndSession = useCallback(
    async (sessionId: number) => {
      if (!token) return
      await processingHook.handleEndSession(token, sessionId)
    },
    [token, processingHook]
  )

  const handleSelectSession = useCallback(
    async (session: any) => {
      if (!token) return
      await processingHook.handleSelectSession(token, session)
    },
    [token, processingHook]
  )

  const handleCheckIn = useCallback(
    async (e: React.FormEvent) => {
      if (!token) return
      await processingHook.handleCheckIn(e, token)
    },
    [token, processingHook]
  )

  const handleResolveException = useCallback(
    async (action: string) => {
      if (!token || !bookDropsHook.selectedItem) return
      const success = await exceptionsHook.handleResolveException(
        token,
        bookDropsHook.selectedItem.id,
        action
      )
      if (success) {
        setModalType(null)
        bookDropsHook.setSelectedItem(null)
      }
    },
    [token, bookDropsHook, exceptionsHook]
  )

  // Pending exceptions count
  const pendingExceptionsCount = useMemo(() => exceptionsHook.exceptions.length, [exceptionsHook.exceptions])

  // View toggle options
  const viewOptions = [
    { id: "locations" as ViewMode, label: "Locations", icon: MapPin },
    { id: "sessions" as ViewMode, label: "Sessions", icon: History },
    { id: "process" as ViewMode, label: "Process Returns", icon: Package },
    { id: "exceptions" as ViewMode, label: "Exceptions", icon: AlertTriangle },
    { id: "statistics" as ViewMode, label: "Statistics", icon: BarChart3 },
  ]

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
      </div>
    )
  }

  if (!user || user.role === "PATRON") {
    return <></>
  }

  return (
    <StaffLayout title="Book Drop Operations">
      <div>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                Book Drop Operations
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/80">
                Manage book drops, process returns, and handle exceptions
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  switch (viewMode) {
                    case "locations":
                      bookDropsHook.fetchBookDrops(token!)
                      break
                    case "sessions":
                    case "process":
                      processingHook.fetchSessions(token!)
                      break
                    case "exceptions":
                      exceptionsHook.fetchExceptions(token!)
                      break
                    case "statistics":
                      statsHook.fetchStatistics(token!)
                      break
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 text-brand-accent dark:text-brand-accent-light hover:bg-brand-cream dark:hover:bg-brand-surface/20 rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              {viewMode === "locations" && (
                <button
                  onClick={() => {
                    bookDropsHook.resetForm()
                    setModalType("bookdrop")
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  New Book Drop
                </button>
              )}
              {(viewMode === "sessions" || viewMode === "process") && (
                <button
                  onClick={() => setModalType("session")}
                  className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 transition-colors"
                >
                  <Play className="w-4 h-4" />
                  Start Session
                </button>
              )}
              <button
                onClick={() => navigate("/staff/book-drop/fast-process")}
                className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-xl hover:bg-amber-700 transition-colors"
                title={t('bookDropManagement.fastContinuousScanningItemsIn')}
              >
                <Zap className="w-4 h-4" />
                Fast Process
              </button>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                <Inbox className="w-4 h-4" />
                <span className="text-xs uppercase">Book Drops</span>
              </div>
              <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                {bookDropsHook.bookDrops.filter((d) => d.status === "active").length}
              </p>
              <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Active locations</p>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                <Activity className="w-4 h-4" />
                <span className="text-xs uppercase">Active Sessions</span>
              </div>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                {processingHook.activeSessions.length}
              </p>
              <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Currently processing</p>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                <AlertCircle className="w-4 h-4" />
                <span className="text-xs uppercase">Exceptions</span>
              </div>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {pendingExceptionsCount}
              </p>
              <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Pending resolution</p>
            </div>
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 shadow-sm">
              <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                <CheckCircle className="w-4 h-4" />
                <span className="text-xs uppercase">Today's Check-ins</span>
              </div>
              <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                {processingHook.currentSession?.total_items ?? "-"}
              </p>
              <p className="text-xs text-brand-dark/60 dark:text-brand-cream/70">Current session</p>
            </div>
          </div>

          {/* View Toggle */}
          <div className="flex flex-wrap items-center gap-2 p-1 bg-brand-cream dark:bg-earth-800 rounded-xl w-fit">
            {viewOptions.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setViewMode(id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                  viewMode === id
                    ? "bg-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream shadow-sm"
                    : "text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Content Views */}
          {viewMode === "locations" && (
            <BookDropList
              bookDrops={bookDropsHook.bookDrops}
              isLoading={bookDropsHook.isLoading}
              filter={bookDropsHook.bookDropFilter}
              onFilterChange={bookDropsHook.setBookDropFilter}
              onProcess={(drop) => {
                bookDropsHook.setSelectedItem(drop)
                setViewMode("process")
              }}
              onEdit={bookDropsHook.openEditBookDrop}
              onDelete={(drop) => {
                setDeletingItem(drop)
                setShowDeleteConfirm(true)
              }}
              onAddNew={() => {
                bookDropsHook.resetForm()
                setModalType("bookdrop")
              }}
            />
          )}

          {viewMode === "sessions" && (
            <>
              {/* Active Sessions */}
              {processingHook.activeSessions.length > 0 && (
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4">
                  <h3 className="font-semibold text-green-700 dark:text-green-400 mb-3 flex items-center gap-2">
                    <Activity className="w-5 h-5" />
                    Active Sessions
                  </h3>
                  <div className="grid gap-3">
                    {processingHook.activeSessions.map((session) => (
                      <div
                        key={session.id}
                        className="bg-white dark:bg-earth-800 rounded-lg p-3 flex items-center justify-between"
                      >
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">
                            {session.session_code}
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                            {session.branch_location} | {session.total_items} items
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              handleSelectSession(session)
                              setViewMode("process")
                            }}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm text-green-600 dark:text-green-400 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/30 rounded-lg transition-colors"
                          >
                            <Play className="w-4 h-4" />
                            Continue
                          </button>
                          <button
                            onClick={() => handleEndSession(session.id)}
                            className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                          >
                            <AlertTriangle className="w-4 h-4" />
                            End
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sessions Table Component */}
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                <div className="px-4 py-3 border-b border-brand-border dark:border-earth-700">
                  <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                    Recent Sessions
                  </h3>
                </div>
                {processingHook.isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
                  </div>
                ) : processingHook.sessions.length === 0 ? (
                  <div className="p-8 text-center">
                    <History className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                    <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
                      No Sessions Found
                    </h3>
                    <p className="text-brand-dark/70 dark:text-brand-cream/80">
                      Start a new check-in session to begin processing returns
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-brand-cream dark:bg-earth-700">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase">
                            Session
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase">
                            Branch
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase">
                            Items
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                        {processingHook.sessions.map((session) => (
                          <tr
                            key={session.id}
                            className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/20 transition-colors"
                          >
                            <td className="px-4 py-3 whitespace-nowrap font-medium text-brand-dark dark:text-brand-cream">
                              {session.session_code}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-brand-dark dark:text-brand-cream">
                              {session.branch_location}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-brand-dark dark:text-brand-cream">
                              {session.total_items}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="px-2 py-1 text-xs font-medium rounded-full bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light">
                                {session.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
      </div>
            </>
          )}

          {viewMode === "process" && (
            <>
              <BookDropProcessingPanel
                currentSession={processingHook.currentSession}
                activeSessions={processingHook.activeSessions}
                barcodeInput={processingHook.barcodeInput}
                isProcessing={processingHook.isProcessing}
                onBarcodeChange={processingHook.setBarcodeInput}
                onSubmit={handleCheckIn}
                onEndSession={() => {
                  if (processingHook.currentSession) {
                    handleEndSession(processingHook.currentSession.id)
                  }
                }}
                onSelectSession={() => setViewMode("sessions")}
                onStartSession={() => setModalType("session")}
              />
              <BookDropItemsPanel results={processingHook.recentResults} />
            </>
          )}

          {viewMode === "exceptions" && (
            <BookDropExceptionsPanel
              exceptions={exceptionsHook.exceptions}
              isLoading={exceptionsHook.isLoading}
              filter={exceptionsHook.filter}
              onFilterChange={exceptionsHook.setFilter}
              onResolve={(exception) => {
                bookDropsHook.setSelectedItem(exception)
                setModalType("resolve")
              }}
            />
          )}

          {viewMode === "statistics" && (
            <BookDropStatsPanel
              summary={statsHook.statisticsSummary}
              isLoading={statsHook.isLoading}
              dateRange={statsHook.statsDateRange}
              onDateRangeChange={statsHook.setStatsDateRange}
              onUpdate={() => statsHook.fetchStatistics(token!)}
            />
          )}

      {/* Modals */}
      {modalType === "bookdrop" && (
        <BookDropDetail
          form={bookDropsHook.bookDropForm}
          isEditing={bookDropsHook.isEditing}
          isSaving={bookDropsHook.isSaving}
          onFormChange={bookDropsHook.setBookDropForm}
          onSave={handleSaveBookDrop}
          onCancel={() => {
            setModalType(null)
            bookDropsHook.resetForm()
          }}
        />
      )}

      {modalType === "session" && token && (
        <SessionModal
          form={processingHook.sessionForm}
          isSaving={processingHook.isSaving}
          bookDrops={bookDropsHook.bookDrops}
          onFormChange={processingHook.setSessionForm}
          onSubmit={handleStartSession}
          onCancel={() => setModalType(null)}
        />
      )}

      {modalType === "resolve" && bookDropsHook.selectedItem && "exception_type" in bookDropsHook.selectedItem && (
        <ResolveExceptionModal
          exception={bookDropsHook.selectedItem}
          isSaving={bookDropsHook.isSaving}
          onSubmit={handleResolveException}
          onCancel={() => {
            setModalType(null)
            bookDropsHook.setSelectedItem(null)
          }}
        />
      )}

      {showDeleteConfirm && deletingItem && (
        <DeleteConfirmModal
          itemName={deletingItem.name}
          isDeleting={bookDropsHook.isDeleting}
          onConfirm={handleDeleteBookDrop}
          onCancel={() => {
            setShowDeleteConfirm(false)
            setDeletingItem(null)
          }}
        />
      )}
      </div>
    </StaffLayout>
  )
}
