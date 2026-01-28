import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import {
  searchPatrons,
  getPatron,
  getPatronCheckouts,
  getPatronHolds,
  updatePatron,
  togglePatronBlock,
  Patron,
  PatronCheckout,
  Hold,
} from "../services/api"
import {
  Search,
  User,
  Mail,
  Phone,
  CreditCard,
  MapPin,
  Calendar,
  Book,
  Clock,
  DollarSign,
  AlertTriangle,
  Ban,
  CheckCircle,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Save,
  XCircle,
  Filter,
  Users,
  BookOpen,
  Bookmark,
} from "lucide-react"
import toast from "react-hot-toast"

type StatusFilter = "all" | "active" | "blocked"

interface PatronDetail extends Patron {
  checkouts?: PatronCheckout[]
  holds?: Hold[]
  fines?: Fine[]
  reading_history?: ReadingHistoryItem[]
}

interface Fine {
  id: number
  amount: string
  reason: string
  created_at: string
  paid_at: string | null
  waived_at: string | null
  item_title?: string
}

interface ReadingHistoryItem {
  id: number
  item_id: number
  item_title: string
  item_author: string | null
  checked_out_at: string
  returned_at: string
}

export default function StaffPatronsPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // Search state
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [isSearching, setIsSearching] = useState(false)

  // Patron list state
  const [patrons, setPatrons] = useState<Patron[]>([])
  const [totalPatrons, setTotalPatrons] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage] = useState(10)

  // Selected patron state
  const [selectedPatron, setSelectedPatron] = useState<PatronDetail | null>(null)
  const [isLoadingPatron, setIsLoadingPatron] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState<Partial<Patron>>({})
  const [isSaving, setIsSaving] = useState(false)
  const [isTogglingBlock, setIsTogglingBlock] = useState(false)

  // Detail tabs
  const [activeTab, setActiveTab] = useState<"profile" | "checkouts" | "holds" | "fines" | "history">("profile")

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Load initial patrons
  useEffect(() => {
    if (token && isAuthenticated) {
      fetchPatrons()
    }
  }, [token, isAuthenticated, currentPage, statusFilter])

  const fetchPatrons = useCallback(async () => {
    if (!token) return
    setIsSearching(true)
    try {
      const result = await searchPatrons(token, searchQuery, currentPage)
      let filteredPatrons = result.patrons
      if (statusFilter === "active") {
        filteredPatrons = filteredPatrons.filter((p) => p.is_active)
      } else if (statusFilter === "blocked") {
        filteredPatrons = filteredPatrons.filter((p) => !p.is_active)
      }
      setPatrons(filteredPatrons)
      setTotalPatrons(result.total)
    } catch {
      toast.error("Failed to load patrons")
    } finally {
      setIsSearching(false)
    }
  }, [token, searchQuery, currentPage, statusFilter])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setCurrentPage(1)
    fetchPatrons()
  }

  const selectPatron = async (patron: Patron) => {
    if (!token) return
    setIsLoadingPatron(true)
    setSelectedPatron(null)
    setActiveTab("profile")
    setIsEditing(false)

    try {
      const [patronData, checkouts, holds] = await Promise.all([
        getPatron(token, patron.id),
        getPatronCheckouts(token, patron.id),
        getPatronHolds(token, patron.id),
      ])

      setSelectedPatron({
        ...patronData,
        checkouts,
        holds,
        fines: [],
        reading_history: [],
      })
      setEditForm({
        first_name: patronData.first_name,
        last_name: patronData.last_name,
        email: patronData.email,
        phone: patronData.phone,
        address: patronData.address,
      })
    } catch {
      toast.error("Failed to load patron details")
    } finally {
      setIsLoadingPatron(false)
    }
  }

  const handleSaveProfile = async () => {
    if (!token || !selectedPatron) return
    setIsSaving(true)
    try {
      const updated = await updatePatron(token, selectedPatron.id, editForm)
      setSelectedPatron((prev) => (prev ? { ...prev, ...updated } : null))
      setIsEditing(false)
      toast.success("Profile updated")
      fetchPatrons()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update")
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleBlock = async () => {
    if (!token || !selectedPatron) return
    setIsTogglingBlock(true)
    try {
      const updated = await togglePatronBlock(token, selectedPatron.id, selectedPatron.is_active)
      setSelectedPatron((prev) => (prev ? { ...prev, is_active: updated.is_active } : null))
      toast.success(updated.is_active ? "Patron unblocked" : "Patron blocked")
      fetchPatrons()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed")
    } finally {
      setIsTogglingBlock(false)
    }
  }

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

  const isOverdue = (d: string) => new Date(d) < new Date()

  const totalPages = Math.ceil(totalPatrons / perPage)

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
        <StaffSidebar activeTab="patrons" />

        <section className="flex-1 min-w-0 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Patron Management
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Search and manage library patrons
              </p>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, email, or library card number..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                />
              </div>
              <div className="flex gap-2">
                <div className="relative">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as StatusFilter)
                      setCurrentPage(1)
                    }}
                    className="pl-9 pr-8 py-2.5 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent appearance-none cursor-pointer"
                  >
                    <option value="all">All Patrons</option>
                    <option value="active">Active Only</option>
                    <option value="blocked">Blocked Only</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="px-6 py-2.5 bg-lsc-orange hover:bg-lsc-orange disabled:bg-lsc-orange text-white rounded-2xl font-medium flex items-center gap-2 transition-colors"
                >
                  {isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}
                  Search
                </button>
              </div>
            </form>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Patron List */}
            <div className="xl:col-span-1 space-y-4">
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                      Patrons
                    </h2>
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {totalPatrons} total
                    </span>
                  </div>
                </div>

                {isSearching && patrons.length === 0 ? (
                  <div className="p-8 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                  </div>
                ) : patrons.length === 0 ? (
                  <div className="p-8 text-center">
                    <Users aria-hidden="true" className="w-12 h-12 text-lsc-border dark:text-lsc-cream/70 mx-auto mb-3" />
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No patrons found</p>
                  </div>
                ) : (
                  <div className="divide-y divide-lsc-border dark:divide-earth-700">
                    {patrons.map((patron) => (
                      <button
                        key={patron.id}
                        onClick={() => selectPatron(patron)}
                        className={`w-full flex items-center gap-3 p-4 text-left transition-colors ${
                          selectedPatron?.id === patron.id
                            ? "bg-lsc-cream dark:bg-lsc-brown/30"
                            : "hover:bg-lsc-cream dark:hover:bg-lsc-brown/50"
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                            patron.is_active
                              ? "bg-lsc-cream dark:bg-lsc-brown/30"
                              : "bg-red-100 dark:bg-red-900/30"
                          }`}
                        >
                          <User
                            className={`w-5 h-5 ${
                              patron.is_active
                                ? "text-lsc-orange dark:text-lsc-orange-light"
                                : "text-red-600 dark:text-red-400"
                            }`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">
                              {patron.first_name} {patron.last_name}
                            </p>
                            {!patron.is_active && (
                              <Ban aria-hidden="true" className="w-4 h-4 text-red-500 dark:text-red-400 flex-shrink-0" />
                            )}
                          </div>
                          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 truncate">
                            {patron.email}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="flex items-center gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                            <span className="flex items-center gap-1">
                              <BookOpen aria-hidden="true" className="w-3.5 h-3.5" />
                              {patron.current_checkouts || 0}
                            </span>
                            <span className="flex items-center gap-1">
                              <Bookmark aria-hidden="true" className="w-3.5 h-3.5" />
                              {patron.current_holds || 0}
                            </span>
                          </div>
                          {patron.fines_balance > 0 && (
                            <span className="text-xs font-medium text-lsc-orange dark:text-lsc-orange-light">
                              ${patron.fines_balance.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="p-4 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/60 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft aria-hidden="true" className="w-4 h-4" />
                      Prev
                    </button>
                    <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/60 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-cream disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                      <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Patron Detail Panel */}
            <div className="xl:col-span-2">
              {isLoadingPatron ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 shadow-sm flex items-center justify-center min-h-[400px]">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                </div>
              ) : selectedPatron ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
                  {/* Patron Header */}
                  <div className="p-6 bg-gradient-to-r from-lsc-orange to-lsc-orange dark:from-earth-700 dark:to-earth-800">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-16 h-16 rounded-full flex items-center justify-center ${
                            selectedPatron.is_active
                              ? "bg-white/20"
                              : "bg-red-500/30"
                          }`}
                        >
                          <User aria-hidden="true" className="w-8 h-8 text-white" />
                        </div>
                        <div>
                          <h2 className="text-xl font-semibold text-white">
                            {selectedPatron.first_name} {selectedPatron.last_name}
                          </h2>
                          <div className="flex items-center gap-3 mt-1">
                            {selectedPatron.library_card && (
                              <span className="text-sm text-lsc-cream font-mono">
                                {selectedPatron.library_card}
                              </span>
                            )}
                            {!selectedPatron.is_active ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-red-500/30 text-white rounded">
                                <Ban aria-hidden="true" className="w-3 h-3" />
                                Blocked
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-lsc-cream0/30 text-white rounded">
                                <CheckCircle aria-hidden="true" className="w-3 h-3" />
                                Active
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedPatron(null)}
                        className="text-white/70 hover:text-white transition-colors"
                      >
                        <X aria-hidden="true" className="w-6 h-6" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-4 divide-x divide-lsc-border dark:divide-earth-700 border-b border-lsc-border dark:border-earth-700">
                    <div className="p-4 text-center">
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {selectedPatron.checkouts?.filter((c) => c.status === "active").length || 0}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Items Out</p>
                    </div>
                    <div className="p-4 text-center">
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {selectedPatron.holds?.length || 0}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Active Holds</p>
                    </div>
                    <div className="p-4 text-center">
                      <p
                        className={`text-2xl font-bold ${
                          selectedPatron.fines_balance > 0
                            ? "text-lsc-orange dark:text-lsc-orange-light"
                            : "text-lsc-dark dark:text-lsc-cream"
                        }`}
                      >
                        ${selectedPatron.fines_balance?.toFixed(2) || "0.00"}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Fines Balance</p>
                    </div>
                    <div className="p-4 text-center">
                      <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                        {selectedPatron.total_checkouts || 0}
                      </p>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Total Checkouts</p>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="flex border-b border-lsc-border dark:border-earth-700">
                    {(
                      [
                        { id: "profile", label: "Profile", icon: User },
                        { id: "checkouts", label: "Checkouts", icon: Book },
                        { id: "holds", label: "Holds", icon: Clock },
                        { id: "fines", label: "Fines", icon: DollarSign },
                        { id: "history", label: "History", icon: BookOpen },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
                          activeTab === tab.id
                            ? "text-lsc-orange dark:text-lsc-orange-light border-b-2 border-lsc-600 dark:border-lsc-400"
                            : "text-lsc-dark/60 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-border"
                        }`}
                      >
                        <tab.icon className="w-4 h-4" />
                        <span className="hidden sm:inline">{tab.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Tab Content */}
                  <div className="p-6">
                    {activeTab === "profile" && (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                            Profile Information
                          </h3>
                          {!isEditing ? (
                            <button
                              onClick={() => setIsEditing(true)}
                              className="flex items-center gap-2 px-3 py-1.5 text-sm text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-cream dark:hover:bg-lsc-brown/20 rounded-2xl transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                              Edit
                            </button>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setIsEditing(false)}
                                className="flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/60 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl transition-colors"
                              >
                                <XCircle aria-hidden="true" className="w-4 h-4" />
                                Cancel
                              </button>
                              <button
                                onClick={handleSaveProfile}
                                disabled={isSaving}
                                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-lsc-orange hover:bg-lsc-orange disabled:bg-lsc-orange text-white rounded-2xl transition-colors"
                              >
                                {isSaving ? (
                                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                                ) : (
                                  <Save aria-hidden="true" className="w-4 h-4" />
                                )}
                                Save
                              </button>
                            </div>
                          )}
                        </div>

                        {isEditing ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                                First Name
                              </label>
                              <input
                                type="text"
                                value={editForm.first_name || ""}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, first_name: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                                Last Name
                              </label>
                              <input
                                type="text"
                                value={editForm.last_name || ""}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, last_name: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                                Email
                              </label>
                              <input
                                type="email"
                                value={editForm.email || ""}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, email: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                                Phone
                              </label>
                              <input
                                type="tel"
                                value={editForm.phone || ""}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, phone: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1">
                                Address
                              </label>
                              <input
                                type="text"
                                value={editForm.address || ""}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, address: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="flex items-center gap-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                              <Mail aria-hidden="true" className="w-5 h-5" />
                              <span>{selectedPatron.email}</span>
                            </div>
                            {selectedPatron.phone && (
                              <div className="flex items-center gap-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                                <Phone aria-hidden="true" className="w-5 h-5" />
                                <span>{selectedPatron.phone}</span>
                              </div>
                            )}
                            {selectedPatron.address && (
                              <div className="flex items-center gap-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                                <MapPin aria-hidden="true" className="w-5 h-5" />
                                <span>{selectedPatron.address}</span>
                              </div>
                            )}
                            {selectedPatron.library_card && (
                              <div className="flex items-center gap-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                                <CreditCard aria-hidden="true" className="w-5 h-5" />
                                <span className="font-mono">{selectedPatron.library_card}</span>
                              </div>
                            )}
                            <div className="flex items-center gap-3 text-lsc-dark/70 dark:text-lsc-cream/70">
                              <Calendar aria-hidden="true" className="w-5 h-5" />
                              <span>Member since {formatDate(selectedPatron.created_at)}</span>
                            </div>
                          </div>
                        )}

                        {/* Block/Unblock Toggle */}
                        <div className="pt-6 border-t border-lsc-border dark:border-earth-700">
                          <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">
                            Account Status
                          </h4>
                          <div className="flex items-center justify-between p-4 bg-lsc-cream dark:bg-lsc-brown/50 rounded-2xl">
                            <div>
                              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                {selectedPatron.is_active ? "Account is Active" : "Account is Blocked"}
                              </p>
                              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                {selectedPatron.is_active
                                  ? "Patron can check out items and place holds"
                                  : "Patron cannot check out items or place holds"}
                              </p>
                            </div>
                            <button
                              onClick={handleToggleBlock}
                              disabled={isTogglingBlock}
                              className={`px-4 py-2 rounded-2xl font-medium flex items-center gap-2 transition-colors ${
                                selectedPatron.is_active
                                  ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50"
                                  : "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light hover:bg-lsc-border dark:hover:bg-lsc-brown/50"
                              }`}
                            >
                              {isTogglingBlock ? (
                                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                              ) : selectedPatron.is_active ? (
                                <>
                                  <Ban aria-hidden="true" className="w-4 h-4" />
                                  Block Patron
                                </>
                              ) : (
                                <>
                                  <CheckCircle aria-hidden="true" className="w-4 h-4" />
                                  Unblock Patron
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === "checkouts" && (
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                          Current Checkouts ({selectedPatron.checkouts?.filter((c) => c.status === "active").length || 0})
                        </h3>
                        {!selectedPatron.checkouts || selectedPatron.checkouts.filter((c) => c.status === "active").length === 0 ? (
                          <div className="text-center py-8">
                            <Book aria-hidden="true" className="w-12 h-12 text-lsc-border dark:text-lsc-cream/70 mx-auto mb-3" />
                            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No items checked out</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {selectedPatron.checkouts
                              .filter((c) => c.status === "active")
                              .map((checkout) => (
                                <div
                                  key={checkout.id}
                                  className={`flex items-start gap-3 p-4 rounded-2xl ${
                                    isOverdue(checkout.due_date)
                                      ? "bg-lsc-cream dark:bg-lsc-dark/20"
                                      : "bg-lsc-cream dark:bg-lsc-brown/50"
                                  }`}
                                >
                                  <Book
                                    className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                                      isOverdue(checkout.due_date)
                                        ? "text-lsc-orange"
                                        : "text-lsc-dark/70 dark:text-lsc-cream/70"
                                    }`}
                                  />
                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                      {checkout.item_title || "Unknown Item"}
                                    </p>
                                    {checkout.item_author && (
                                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                        by {checkout.item_author}
                                      </p>
                                    )}
                                    <div className="flex items-center gap-2 mt-2">
                                      {isOverdue(checkout.due_date) ? (
                                        <span className="flex items-center gap-1 text-xs font-medium text-lsc-orange dark:text-lsc-orange-light">
                                          <AlertTriangle aria-hidden="true" className="w-3 h-3" />
                                          Overdue - was due {formatDate(checkout.due_date)}
                                        </span>
                                      ) : (
                                        <span className="flex items-center gap-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                                          <Calendar aria-hidden="true" className="w-3 h-3" />
                                          Due {formatDate(checkout.due_date)}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === "holds" && (
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                          Active Holds ({selectedPatron.holds?.length || 0})
                        </h3>
                        {!selectedPatron.holds || selectedPatron.holds.length === 0 ? (
                          <div className="text-center py-8">
                            <Clock aria-hidden="true" className="w-12 h-12 text-lsc-border dark:text-lsc-cream/70 mx-auto mb-3" />
                            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No active holds</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {selectedPatron.holds.map((hold) => (
                              <div
                                key={hold.id}
                                className={`flex items-start gap-3 p-4 rounded-2xl ${
                                  hold.status === "ready"
                                    ? "bg-lsc-cream dark:bg-lsc-brown/20"
                                    : "bg-lsc-cream dark:bg-lsc-brown/50"
                                }`}
                              >
                                <Clock
                                  className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                                    hold.status === "ready"
                                      ? "text-lsc-orange dark:text-lsc-orange-light"
                                      : "text-lsc-dark/70 dark:text-lsc-cream/70"
                                  }`}
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                    {hold.item_title || "Unknown Item"}
                                  </p>
                                  {hold.item_author && (
                                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                      by {hold.item_author}
                                    </p>
                                  )}
                                  <div className="flex items-center gap-3 mt-2">
                                    <span
                                      className={`text-xs font-medium px-2 py-0.5 rounded ${
                                        hold.status === "ready"
                                          ? "bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light"
                                          : hold.status === "pending"
                                          ? "bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light"
                                          : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream/80"
                                      }`}
                                    >
                                      {hold.status === "ready"
                                        ? "Ready for Pickup"
                                        : hold.status === "pending"
                                        ? `Position ${hold.position} in queue`
                                        : hold.status}
                                    </span>
                                    {hold.expires_at && (
                                      <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                                        Expires {formatDate(hold.expires_at)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === "fines" && (
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                            Fines & Fees
                          </h3>
                          <div className="text-right">
                            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Balance</p>
                            <p
                              className={`text-xl font-bold ${
                                selectedPatron.fines_balance > 0
                                  ? "text-lsc-orange dark:text-lsc-orange-light"
                                  : "text-lsc-orange dark:text-lsc-orange-light"
                              }`}
                            >
                              ${selectedPatron.fines_balance?.toFixed(2) || "0.00"}
                            </p>
                          </div>
                        </div>
                        {selectedPatron.fines_balance === 0 ? (
                          <div className="text-center py-8">
                            <DollarSign aria-hidden="true" className="w-12 h-12 text-lsc-dark/50 dark:text-lsc-orange-light mx-auto mb-3" />
                            <p className="text-lsc-orange dark:text-lsc-orange-light">No outstanding fines</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="p-4 bg-lsc-cream dark:bg-lsc-dark/20 rounded-2xl">
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                                    Outstanding Balance
                                  </p>
                                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                                    Overdue fines
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-lsc-orange dark:text-lsc-orange-light">
                                    ${selectedPatron.fines_balance?.toFixed(2)}
                                  </span>
                                  <button className="px-3 py-1.5 text-sm bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl transition-colors">
                                    Pay
                                  </button>
                                  <button className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-700 text-lsc-dark/60 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-2xl transition-colors">
                                    Waive
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === "history" && (
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
                          Reading History
                        </h3>
                        <div className="text-center py-8">
                          <BookOpen aria-hidden="true" className="w-12 h-12 text-lsc-border dark:text-lsc-cream/70 mx-auto mb-3" />
                          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                            Reading history not available
                          </p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                            Privacy settings may limit history visibility
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 shadow-sm flex flex-col items-center justify-center min-h-[400px]">
                  <Users aria-hidden="true" className="w-16 h-16 text-lsc-border dark:text-lsc-cream/70 mb-4" />
                  <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Select a Patron
                  </h3>
                  <p className="text-lsc-dark/60 dark:text-lsc-cream/80 text-center max-w-sm">
                    Search for a patron and click on their name to view their profile, checkouts, holds, and fines.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
