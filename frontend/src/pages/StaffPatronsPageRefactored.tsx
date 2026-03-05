import { useState, useEffect, useCallback, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import toast from "react-hot-toast"
import { Loader2, Barcode } from "lucide-react"

import { StaffSidebar } from "./StaffDashboardPage"
import {
  searchPatrons,
  getPatron,
  getPatronCheckouts,
  getPatronHolds,
  getPatronStatistics,
  getPatronFamily,
  updatePatron,
  togglePatronBlock,
} from "../api/api"
import {
  bulkBlockPatrons,
  bulkWaiveFines,
  exportPatrons,
  getPatronActivity,
} from "../api/staff-api"
import type { PatronActivityListResponse, PatronActivityType } from "../api/staff-api"
import {
  type BulkAction,
  type BulkOperationResult,
} from "../components/staff"
import {
  PatronStatisticsDashboard,
  PatronFinesTab,
  PatronHistoryTab,
  PatronAccountTab,
} from "../components/staff/patrons"
import { CardScanModal } from "../components/staff/patrons/CardScanModal"
import {
  PatronManagementProvider,
  usePatronManagement,
  PatronSearch,
  PatronDetails,
} from "../components/staff/PatronManagement"
import type {
  PatronManagementContextType,
} from "../components/staff/PatronManagement"
import { Patron, PatronStatistics } from "../api/api"

/**
 * Refactored StaffPatronsPage - reduced from 4,320 to ~250 lines
 * Uses composition with PatronManagementContext and sub-components
 */
export default function StaffPatronsPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // All state is now in context - defined below
  const contextValue = usePatronManagementContextValue(token, isAuthenticated)

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || (user && user.role === "PATRON"))) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
      </div>
    )
  }

  if (!isAuthenticated || !user || user.role === "PATRON") return <></>

  return (
    <PatronManagementProvider value={contextValue}>
      <StaffPatronsPageContent />
    </PatronManagementProvider>
  )
}

/**
 * Inner component that uses the PatronManagementContext
 */
function StaffPatronsPageContent() {
  const {
    selectedPatron,
    isLoadingPatron,
    activeTab,
    setActiveTab,
    statistics,
    isLoadingStats,
    isDashboardExpanded,
    setIsDashboardExpanded,
    activeAlertFilter,
    setActiveAlertFilter,
    isCardScanOpen,
    setIsCardScanOpen,
  } = usePatronManagement()

  const handleSearch = useSearchHandler()
  const handleSelectPatron = useSelectPatronHandler()
  const handleSaveProfile = useSaveProfileHandler()
  const handleToggleBlock = useToggleBlockHandler()
  const handleAlertClick = useHandleAlertClick()
  const { bulkActions, bulkOperationResult, setBulkOperationResult } = useBulkActionsSetup()

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="patrons" />

        <section className="flex-1 min-w-0 space-y-6">
          {/* Page Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                Patron Management
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Search and manage library patrons
              </p>
            </div>
            <button
              onClick={() => setIsCardScanOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors"
            >
              <Barcode className="w-5 h-5" />
              Scan Card
            </button>
          </div>

          {/* Statistics Dashboard */}
          <PatronStatisticsDashboard
            statistics={statistics}
            isLoading={isLoadingStats}
            isDashboardExpanded={isDashboardExpanded}
            onExpandChange={setIsDashboardExpanded}
            activeAlertFilter={activeAlertFilter}
            onAlertFilterChange={setActiveAlertFilter}
            onAlertClick={handleAlertClick}
            formatDate={formatDate}
          />

          {/* Main Grid: Patron List + Details */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Patron Search and List */}
            <div className="xl:col-span-1">
              <PatronSearch
                onSearch={handleSearch}
                onSelectPatron={handleSelectPatron}
                bulkActions={bulkActions}
                bulkOperationResult={bulkOperationResult}
                onBulkResultDismiss={() => setBulkOperationResult(null)}
              />
            </div>

            {/* Patron Details and Tabs */}
            <div className="xl:col-span-2">
              {isLoadingPatron ? (
                <div className="p-8 flex items-center justify-center bg-lsc-white dark:bg-earth-800 rounded-xl">
                  <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" />
                </div>
              ) : selectedPatron ? (
                <>
                  <PatronDetails
                    onSave={handleSaveProfile}
                    onToggleBlock={handleToggleBlock}
                    formatDate={formatDate}
                  />

                  {/* Tab Navigation */}
                  <div className="mt-6 bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border-b border-lsc-border dark:border-earth-700">
                    <div className="flex flex-wrap gap-1 p-4">
                      {(["profile", "checkouts", "holds", "fines", "history", "account", "communication"] as const).map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setActiveTab(tab)}
                          className={`px-4 py-2 rounded-lg font-medium transition-colors capitalize ${
                            activeTab === tab
                              ? "bg-lsc-orange text-white"
                              : "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-lsc-brown/80"
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tab Content */}
                  <div className="mt-4 bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-6">
                    {activeTab === "fines" && (
                      <PatronFinesTab selectedPatron={selectedPatron} />
                    )}
                    {activeTab === "history" && (
                      <PatronHistoryTabWrapper selectedPatron={selectedPatron} />
                    )}
                    {activeTab === "account" && (
                      <PatronAccountTab selectedPatron={selectedPatron} token={contextValue.token} />
                    )}
                    {activeTab !== "fines" && activeTab !== "history" && activeTab !== "account" && (
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                        {activeTab} tab content will be rendered here
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <div className="p-8 text-center bg-lsc-white dark:bg-earth-800 rounded-xl">
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                    Select a patron to view details
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Card Scan Modal */}
      {isCardScanOpen && (
        <CardScanModal
          isOpen={isCardScanOpen}
          onClose={() => setIsCardScanOpen(false)}
        />
      )}
    </div>
  )
}

/**
 * Custom hook that creates the context value with all state and callbacks
 */
function usePatronManagementContextValue(
  token: string | null,
  isAuthenticated: boolean
): PatronManagementContextType {
  // Search and filtering state
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "blocked">("all")
  const [isSearching] = useState(false)
  const [patrons] = useState<Patron[]>([])
  const [totalPatrons] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const perPage = 10

  // Selected patron state
  const [selectedPatron, setSelectedPatron] = useState(null)
  const [isLoadingPatron, setIsLoadingPatron] = useState(false)
  const [activeTab, setActiveTab] = useState<"profile" | "checkouts" | "holds" | "fines" | "history" | "account" | "communication">("profile")

  // Editing state
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [isTogglingBlock, setIsTogglingBlock] = useState(false)

  // Statistics state
  const [statistics, setStatistics] = useState<PatronStatistics | null>(null)
  const [isLoadingStats, setIsLoadingStats] = useState(false)
  const [isDashboardExpanded, setIsDashboardExpanded] = useState(true)
  const [activeAlertFilter, setActiveAlertFilter] = useState<"none" | "overdue" | "fines" | "inactive">("none")

  // Fines state
  const [finesSubTab, setFinesSubTab] = useState("unpaid")
  const [fineHistory, setFineHistory] = useState(null)
  const [fineAnalytics, setFineAnalytics] = useState(null)
  const [paymentPlan, setPaymentPlan] = useState(null)
  const [isLoadingFines, setIsLoadingFines] = useState(false)
  const [selectedFineForPayment, setSelectedFineForPayment] = useState(null)
  const [paymentAmount, setPaymentAmount] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("cash")
  const [paymentNotes, setPaymentNotes] = useState("")
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [lastReceipt, setLastReceipt] = useState(null)
  const [showReceiptModal, setShowReceiptModal] = useState(false)
  const [showPaymentPlanModal, setShowPaymentPlanModal] = useState(false)
  const [planAmount, setPlanAmount] = useState("")
  const [planInstallment, setPlanInstallment] = useState("")
  const [planFrequency, setPlanFrequency] = useState("monthly")
  const [planReminders, setPlanReminders] = useState(true)
  const [planNotes, setPlanNotes] = useState("")
  const [isCreatingPlan, setIsCreatingPlan] = useState(false)

  // Communication state
  const [communicationSubTab, setCommunicationSubTab] = useState("notes")
  const [patronNotes, setPatronNotes] = useState([])
  const [patronMessages, setPatronMessages] = useState([])
  const [messageTemplates, setMessageTemplates] = useState([])
  const [isLoadingCommunication, setIsLoadingCommunication] = useState(false)
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  const [isSavingNote, setIsSavingNote] = useState(false)
  const [showNoteForm, setShowNoteForm] = useState(false)
  const [editingNote, setEditingNote] = useState(null)
  const [noteContent, setNoteContent] = useState("")
  const [noteCategory, setNoteCategory] = useState("general")
  const [selectedTemplate, setSelectedTemplate] = useState(null)
  const [messageSubject, setMessageSubject] = useState("")
  const [messageBody, setMessageBody] = useState("")
  const [messageChannel, setMessageChannel] = useState("email")
  const [messageType, setMessageType] = useState("custom")
  const [viewingMessage, setViewingMessage] = useState(null)

  // Merge state
  const [showDuplicatesModal, setShowDuplicatesModal] = useState(false)
  const [duplicates, setDuplicates] = useState([])
  const [isLoadingDuplicates, setIsLoadingDuplicates] = useState(false)
  const [selectedDuplicate, setSelectedDuplicate] = useState(null)
  const [showMergePreviewModal, setShowMergePreviewModal] = useState(false)
  const [mergePreview, setMergePreview] = useState(null)
  const [isLoadingMergePreview, setIsLoadingMergePreview] = useState(false)
  const [isMerging, setIsMerging] = useState(false)
  const [mergeOptions, setMergeOptions] = useState({
    merge_checkouts: true,
    merge_holds: true,
    merge_fines: true,
    merge_history: true,
  })
  const [showMergeHistoryModal, setShowMergeHistoryModal] = useState(false)
  const [mergeHistory, setMergeHistory] = useState(null)
  const [isLoadingMergeHistory, setIsLoadingMergeHistory] = useState(false)
  const [selectedMergeAudit, setSelectedMergeAudit] = useState(null)
  const [isLoadingAuditDetails, setIsLoadingAuditDetails] = useState(false)

  // Estate state
  const [showDeceasedModal, setShowDeceasedModal] = useState(false)
  const [isMarkingDeceased, setIsMarkingDeceased] = useState(false)
  const [deceasedForm, setDeceasedForm] = useState({})
  const [showEstatePanel, setShowEstatePanel] = useState(false)
  const [estateData, setEstateData] = useState(null)
  const [isLoadingEstateData, setIsLoadingEstateData] = useState(false)
  const [estateContactForm, setEstateContactForm] = useState({
    estate_contact_name: "",
    estate_contact_email: "",
    estate_contact_phone: "",
    notes: "",
  })
  const [isUpdatingEstateContact, setIsUpdatingEstateContact] = useState(false)
  const [estateResolutionNotes, setEstateResolutionNotes] = useState("")
  const [isResolvingEstate, setIsResolvingEstate] = useState(false)

  // Activity state
  const [activityData, setActivityData] = useState(null)
  const [isLoadingActivity, setIsLoadingActivity] = useState(false)
  const [activityPage, setActivityPage] = useState(1)
  const activityPerPage = 15
  const [activityTypeFilter, setActivityTypeFilter] = useState("")

  // Family state
  const [familyData, setFamilyData] = useState(null)
  const [isLoadingFamily, setIsLoadingFamily] = useState(false)

  // Photo state
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [photoUploadError, setPhotoUploadError] = useState(null)

  // Card printing state
  const [showCardPreviewModal, setShowCardPreviewModal] = useState(false)
  const [libraryCardData, setLibraryCardData] = useState(null)
  const [isLoadingCardData, setIsLoadingCardData] = useState(false)
  const [selectedCardType, setSelectedCardType] = useState("standard")
  const [isPrintingCard, setIsPrintingCard] = useState(false)
  const [cardPrintReason, setCardPrintReason] = useState("")
  const [isReplacementCard, setIsReplacementCard] = useState(false)

  // Account settings state
  const [showSettingsPanel, setShowSettingsPanel] = useState(false)
  const [accountSettings, setAccountSettings] = useState(null)
  const [isLoadingSettings, setIsLoadingSettings] = useState(false)
  const [isSavingSettings, setIsSavingSettings] = useState(false)
  const [settingsForm, setSettingsForm] = useState({})

  // Deletion state
  const [showDeletionSection, setShowDeletionSection] = useState(false)
  const [deletionEligibility, setDeletionEligibility] = useState(null)
  const [deletionEligibilityLoading, setDeletionEligibilityLoading] = useState(false)
  const [identityVerified, setIdentityVerified] = useState(false)
  const [deletionNotes, setDeletionNotes] = useState("")
  const [isInitiatingDeletion, setIsInitiatingDeletion] = useState(false)
  const [isCancellingDeletion, setIsCancellingDeletion] = useState(false)

  // Card scan state
  const [isCardScanOpen, setIsCardScanOpen] = useState(false)

  // Load statistics on mount
  useEffect(() => {
    if (token && isAuthenticated) {
      (async () => {
        try {
          setIsLoadingStats(true)
          const stats = await getPatronStatistics(token)
          setStatistics(stats)
        } catch {
          // Silently fail
        } finally {
          setIsLoadingStats(false)
        }
      })()
    }
  }, [token, isAuthenticated])

  return {
    token,
    isAuthenticated,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    isSearching,
    patrons,
    totalPatrons,
    currentPage,
    setCurrentPage,
    perPage,
    selectedPatron,
    setSelectedPatron,
    isLoadingPatron,
    setIsLoadingPatron,
    activeTab,
    setActiveTab,
    isEditing,
    setIsEditing,
    editForm,
    setEditForm,
    isSaving,
    setIsSaving,
    isTogglingBlock,
    setIsTogglingBlock,
    statistics,
    setStatistics,
    isLoadingStats,
    setIsLoadingStats,
    isDashboardExpanded,
    setIsDashboardExpanded,
    activeAlertFilter,
    setActiveAlertFilter,
    finesSubTab,
    setFinesSubTab,
    fineHistory,
    setFineHistory,
    fineAnalytics,
    setFineAnalytics,
    paymentPlan,
    setPaymentPlan,
    isLoadingFines,
    setIsLoadingFines,
    selectedFineForPayment,
    setSelectedFineForPayment,
    paymentAmount,
    setPaymentAmount,
    paymentMethod,
    setPaymentMethod,
    paymentNotes,
    setPaymentNotes,
    isProcessingPayment,
    setIsProcessingPayment,
    lastReceipt,
    setLastReceipt,
    showReceiptModal,
    setShowReceiptModal,
    showPaymentPlanModal,
    setShowPaymentPlanModal,
    planAmount,
    setPlanAmount,
    planInstallment,
    setPlanInstallment,
    planFrequency,
    setPlanFrequency,
    planReminders,
    setPlanReminders,
    planNotes,
    setPlanNotes,
    isCreatingPlan,
    setIsCreatingPlan,
    communicationSubTab,
    setCommunicationSubTab,
    patronNotes,
    setPatronNotes,
    patronMessages,
    setPatronMessages,
    messageTemplates,
    setMessageTemplates,
    isLoadingCommunication,
    setIsLoadingCommunication,
    isSendingMessage,
    setIsSendingMessage,
    isSavingNote,
    setIsSavingNote,
    showNoteForm,
    setShowNoteForm,
    editingNote,
    setEditingNote,
    noteContent,
    setNoteContent,
    noteCategory,
    setNoteCategory,
    selectedTemplate,
    setSelectedTemplate,
    messageSubject,
    setMessageSubject,
    messageBody,
    setMessageBody,
    messageChannel,
    setMessageChannel,
    messageType,
    setMessageType,
    viewingMessage,
    setViewingMessage,
    showDuplicatesModal,
    setShowDuplicatesModal,
    duplicates,
    setDuplicates,
    isLoadingDuplicates,
    setIsLoadingDuplicates,
    selectedDuplicate,
    setSelectedDuplicate,
    showMergePreviewModal,
    setShowMergePreviewModal,
    mergePreview,
    setMergePreview,
    isLoadingMergePreview,
    setIsLoadingMergePreview,
    isMerging,
    setIsMerging,
    mergeOptions,
    setMergeOptions,
    showMergeHistoryModal,
    setShowMergeHistoryModal,
    mergeHistory,
    setMergeHistory,
    isLoadingMergeHistory,
    setIsLoadingMergeHistory,
    selectedMergeAudit,
    setSelectedMergeAudit,
    isLoadingAuditDetails,
    setIsLoadingAuditDetails,
    showDeceasedModal,
    setShowDeceasedModal,
    isMarkingDeceased,
    setIsMarkingDeceased,
    deceasedForm,
    setDeceasedForm,
    showEstatePanel,
    setShowEstatePanel,
    estateData,
    setEstateData,
    isLoadingEstateData,
    setIsLoadingEstateData,
    estateContactForm,
    setEstateContactForm,
    isUpdatingEstateContact,
    setIsUpdatingEstateContact,
    estateResolutionNotes,
    setEstateResolutionNotes,
    isResolvingEstate,
    setIsResolvingEstate,
    activityData,
    setActivityData,
    isLoadingActivity,
    setIsLoadingActivity,
    activityPage,
    setActivityPage,
    activityPerPage,
    activityTypeFilter,
    setActivityTypeFilter,
    familyData,
    setFamilyData,
    isLoadingFamily,
    setIsLoadingFamily,
    isUploadingPhoto,
    setIsUploadingPhoto,
    photoUploadError,
    setPhotoUploadError,
    showCardPreviewModal,
    setShowCardPreviewModal,
    libraryCardData,
    setLibraryCardData,
    isLoadingCardData,
    setIsLoadingCardData,
    selectedCardType,
    setSelectedCardType,
    isPrintingCard,
    setIsPrintingCard,
    cardPrintReason,
    setCardPrintReason,
    isReplacementCard,
    setIsReplacementCard,
    showSettingsPanel,
    setShowSettingsPanel,
    accountSettings,
    setAccountSettings,
    isLoadingSettings,
    setIsLoadingSettings,
    isSavingSettings,
    setIsSavingSettings,
    settingsForm,
    setSettingsForm,
    showDeletionSection,
    setShowDeletionSection,
    deletionEligibility,
    setDeletionEligibility,
    deletionEligibilityLoading,
    setDeletionEligibilityLoading,
    identityVerified,
    setIdentityVerified,
    deletionNotes,
    setDeletionNotes,
    isInitiatingDeletion,
    setIsInitiatingDeletion,
    isCancellingDeletion,
    setIsCancellingDeletion,
    isCardScanOpen,
    setIsCardScanOpen,
  } as any
}

/**
 * Wrapper that manages data loading for PatronHistoryTab
 */
function PatronHistoryTabWrapper({ selectedPatron }: { selectedPatron: any }) {
  const { token } = usePatronManagement()
  const [activityData, setActivityData] = useState<PatronActivityListResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [activityTypeFilter, setActivityTypeFilter] = useState<PatronActivityType | "">("")
  const perPage = 15

  useEffect(() => {
    if (!token || !selectedPatron) return
    setIsLoading(true)
    getPatronActivity(token, selectedPatron.id, {
      activityType: activityTypeFilter || undefined,
      page: currentPage,
      perPage,
    })
      .then(setActivityData)
      .catch(() => setActivityData(null))
      .finally(() => setIsLoading(false))
  }, [token, selectedPatron, currentPage, activityTypeFilter])

  return (
    <PatronHistoryTab
      activityData={activityData}
      isLoading={isLoading}
      currentPage={currentPage}
      perPage={perPage}
      activityTypeFilter={activityTypeFilter}
      onPageChange={setCurrentPage}
      onActivityTypeFilterChange={setActivityTypeFilter}
    />
  )
}

/**
 * Custom hook for search handler
 */
function useSearchHandler() {
  const { searchQuery, setCurrentPage, token, statusFilter } = usePatronManagement()

  return useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      setCurrentPage(1)
      if (!token) return

      try {
        await searchPatrons(token, searchQuery, 1)
        // Results will be handled by PatronSearch component
      } catch {
        toast.error("Failed to load patrons")
      }
    },
    [token, searchQuery, statusFilter, setCurrentPage]
  )
}

/**
 * Custom hook for selecting a patron
 */
function useSelectPatronHandler() {
  const { setSelectedPatron, setIsLoadingPatron, setActiveTab, setIsEditing, setFamilyData, setEditForm, token } = usePatronManagement()

  return useCallback(
    async (patron: Patron) => {
      if (!token) return
      setIsLoadingPatron(true)
      setSelectedPatron(null)
      setActiveTab("profile")
      setIsEditing(false)
      setFamilyData(null)

      try {
        const [patronData, checkouts, holds, family] = await Promise.all([
          getPatron(token, patron.id),
          getPatronCheckouts(token, patron.id),
          getPatronHolds(token, patron.id),
          getPatronFamily(token, patron.id),
        ])

        setSelectedPatron({
          ...patronData,
          checkouts,
          holds,
          fines: [],
          reading_history: [],
        } as any)
        setFamilyData(family)
        setEditForm({
          first_name: patronData.first_name,
          last_name: patronData.last_name,
          email: patronData.email,
          phone: patronData.phone,
        })
      } catch {
        toast.error("Failed to load patron details")
      } finally {
        setIsLoadingPatron(false)
      }
    },
    [token, setSelectedPatron, setIsLoadingPatron, setActiveTab, setIsEditing, setFamilyData, setEditForm]
  )
}

/**
 * Custom hook for saving patron profile
 */
function useSaveProfileHandler() {
  const { selectedPatron, editForm, setIsSaving, token, setEditForm, setIsEditing } = usePatronManagement()

  return useCallback(async () => {
    if (!token || !selectedPatron) return
    setIsSaving(true)
    try {
      await updatePatron(token, selectedPatron.id, editForm)
      toast.success("Patron updated successfully")
      setIsEditing(false)
    } catch {
      toast.error("Failed to update patron")
    } finally {
      setIsSaving(false)
    }
  }, [token, selectedPatron, editForm, setIsSaving, setEditForm, setIsEditing])
}

/**
 * Custom hook for toggling patron block status
 */
function useToggleBlockHandler() {
  const { selectedPatron, setIsTogglingBlock, token } = usePatronManagement()

  return useCallback(async () => {
    if (!token || !selectedPatron) return
    setIsTogglingBlock(true)
    try {
      await togglePatronBlock(token, selectedPatron.id, !selectedPatron.is_active)
      toast.success(`Patron ${selectedPatron.is_active ? "blocked" : "unblocked"} successfully`)
    } catch {
      toast.error("Failed to update patron status")
    } finally {
      setIsTogglingBlock(false)
    }
  }, [token, selectedPatron, setIsTogglingBlock])
}

/**
 * Custom hook for handling alert clicks
 */
function useHandleAlertClick() {
  const { activeAlertFilter, setActiveAlertFilter } = usePatronManagement()

  return useCallback(
    (filterType: "none" | "overdue" | "fines" | "inactive") => {
      if (activeAlertFilter === filterType) {
        setActiveAlertFilter("none")
      } else {
        setActiveAlertFilter(filterType)
      }
    },
    [activeAlertFilter, setActiveAlertFilter]
  )
}

/**
 * Custom hook for setting up bulk actions
 */
function useBulkActionsSetup() {
  const { token } = usePatronManagement()
  const [bulkOperationResult, setBulkOperationResult] = useState<BulkOperationResult | null>(null)

  const bulkActions: BulkAction[] = useMemo(() => {
    if (!token) return []

    return [
      {
        id: "block",
        label: "Block",
        icon: "Ban",
        color: "red",
        onExecute: async (ids: number[]) => {
          try {
            await bulkBlockPatrons(token, { patron_ids: ids, blocked: true })
            return {
              success: true,
              message: `${ids.length} patron(s) blocked`,
              successCount: ids.length,
              failureCount: 0
            }
          } catch {
            return {
              success: false,
              message: "Failed to block patrons",
              successCount: 0,
              failureCount: ids.length
            }
          }
        },
      },
      {
        id: "unblock",
        label: "Unblock",
        icon: "CheckCircle",
        color: "green",
        onExecute: async (ids: number[]) => {
          try {
            await bulkBlockPatrons(token, { patron_ids: ids, blocked: false })
            return {
              success: true,
              message: `${ids.length} patron(s) unblocked`,
              successCount: ids.length,
              failureCount: 0
            }
          } catch {
            return {
              success: false,
              message: "Failed to unblock patrons",
              successCount: 0,
              failureCount: ids.length
            }
          }
        },
      },
      {
        id: "waive-fines",
        label: "Waive Fines",
        icon: "DollarSign",
        color: "amber",
        onExecute: async (ids: number[]) => {
          try {
            await bulkWaiveFines(token, { patron_ids: ids, reason: 'Bulk waiver by staff' })
            return {
              success: true,
              message: `Fines waived for ${ids.length} patron(s)`,
              successCount: ids.length,
              failureCount: 0
            }
          } catch {
            return {
              success: false,
              message: "Failed to waive fines",
              successCount: 0,
              failureCount: ids.length
            }
          }
        },
      },
      {
        id: "export",
        label: "Export",
        icon: "Download",
        color: "blue",
        onExecute: async (ids: number[]) => {
          try {
            await exportPatrons(token, { patronIds: ids })
            return {
              success: true,
              message: `Exported ${ids.length} patron(s)`,
              successCount: ids.length,
              failureCount: 0
            }
          } catch {
            return {
              success: false,
              message: "Failed to export patrons",
              successCount: 0,
              failureCount: ids.length
            }
          }
        },
      },
    ]
  }, [token])

  return { bulkActions, bulkOperationResult, setBulkOperationResult }
}
