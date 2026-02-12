import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import { Patron } from "../api/api"
import { useBulkSelection, type BulkAction } from "../components/staff"
import { PatronStatisticsDashboard, PatronFinesTab, PatronHistoryTab } from "../components/staff/patrons"
import { CardScanModal } from "../components/staff/patrons/CardScanModal"
import { Barcode } from "lucide-react"
import toast from "react-hot-toast"

// Import all hooks
import {
  usePatronSearch,
  usePatronDetail,
  useFinesManagement,
  useCommunication,
  usePatronMerge,
  useActivityHistory,
  usePatronDeletion,
  useLibraryCardPrinting,
  useEstateManagement,
  usePatronAccountSettings,
  useBulkOperations,
} from "./staff/patrons/hooks"

// Import all components
import {
  PatronSearchPanel,
  PatronListTable,
  PatronProfileTab,
  PatronCheckoutsTab,
  PatronHoldsTab,
  PatronCommunicationTab,
  PatronMergeDialogs,
  LibraryCardPrintModal,
  EstateManagementPanel,
  DeletionManagementPanel,
  PatronAccountSettingsModal,
} from "./staff/patrons/components"

// Import types
import type { PatronDetail, StatusFilter } from "./staff/patrons/types"

export default function StaffPatronsPage(): React.ReactElement {
  const { user, token, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  // Card scan modal state
  const [isCardScanOpen, setIsCardScanOpen] = useState(false)

  // Detail tabs
  const [activeTab, setActiveTab] = useState<"profile" | "checkouts" | "holds" | "fines" | "history" | "communication">(
    "profile"
  )

  // Bulk operations state
  const [isBulkMode, setIsBulkMode] = useState(false)
  const {
    selectedIds: bulkSelectedIds,
    setSelectedIds: setBulkSelectedIds,
    toggleSelection: toggleBulkSelection,
    toggleSelectionWithRange: toggleBulkSelectionWithRange,
    isSelected: isBulkSelected,
    clearSelection: clearBulkSelection,
  } = useBulkSelection()

  // Use custom hooks
  const {
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    patrons,
    totalPatrons,
    currentPage,
    setCurrentPage,
    isSearching,
    handleSearch,
    statistics,
    isLoadingStats,
    isDashboardExpanded,
    setIsDashboardExpanded,
    activeAlertFilter,
    setActiveAlertFilter,
  } = usePatronSearch({ token, isAuthenticated })

  const {
    selectedPatron,
    isLoadingPatron,
    familyData,
    isLoadingFamily,
    selectPatron,
  } = usePatronDetail({ token })

  const { bulkOperationResult, setBulkOperationResult, handleBulkBlock, handleBulkUnblock, handleBulkWaiveFines, handleBulkExport } =
    useBulkOperations({
      token,
      onOperationComplete: () => {
        handleSearch({ preventDefault: () => {} } as React.FormEvent)
      },
    })

  const {
    showDuplicatesModal,
    setShowDuplicatesModal,
    showMergePreviewModal,
    showMergeHistoryModal,
  } = usePatronMerge({ token, patronId: selectedPatron?.id })

  const {
    showCardPreviewModal,
    setShowCardPreviewModal,
  } = useLibraryCardPrinting({ token, patronId: selectedPatron?.id })

  const {
    showEstatePanel,
  } = useEstateManagement({ token, patronId: selectedPatron?.id })

  const {
    showDeletionSection,
    initiateDeletion,
  } = usePatronDeletion({ token, patronId: selectedPatron?.id })

  const {
    showSettingsPanel,
    setShowSettingsPanel,
  } = usePatronAccountSettings({ token, patronId: selectedPatron?.id })

  useEffect(() => {
    if (!authLoading && (!user || user.role === "PATRON")) {
      toast.error("Staff access required")
      navigate("/account")
    }
  }, [authLoading, isAuthenticated, user, navigate])

  // Filter patrons based on alert filter
  const filteredPatrons = patrons.filter((patron: Patron) => {
    if (activeAlertFilter === "none") return true
    // Apply additional filters as needed
    return true
  })

  // Bulk actions configuration
  const bulkActions: BulkAction[] = [
    {
      id: "block",
      label: "Block Selected",
      icon: "ban",
      variant: "danger",
      handler: async (ids: number[]) => await handleBulkBlock(ids),
    },
    {
      id: "unblock",
      label: "Unblock Selected",
      icon: "check",
      variant: "success",
      handler: async (ids: number[]) => await handleBulkUnblock(ids),
    },
    {
      id: "waive_fines",
      label: "Waive Fines",
      icon: "dollar",
      variant: "warning",
      handler: async (ids: number[]) => await handleBulkWaiveFines(ids),
    },
    {
      id: "export",
      label: "Export Selected",
      icon: "download",
      variant: "primary",
      handler: async (ids: number[]) => await handleBulkExport(ids),
    },
  ]

  const handleAlertClick = (filter: "none" | "overdue" | "fines" | "inactive") => {
    setActiveAlertFilter(filter)
    setCurrentPage(1)
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString()
  }

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="patrons" />

        <section className="flex-1 min-w-0 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Patron Management</h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Search and manage library patrons</p>
            </div>
            <button
              onClick={() => setIsCardScanOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-lsc-orange hover:bg-lsc-orange text-white rounded-lg font-medium transition-colors"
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

          {/* Search Panel */}
          <PatronSearchPanel
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onSearch={handleSearch}
            isSearching={isSearching}
            onPageChange={setCurrentPage}
          />

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Patron List */}
            <div className="xl:col-span-1 space-y-4">
              <PatronListTable
                patrons={patrons}
                totalPatrons={totalPatrons}
                filteredPatrons={filteredPatrons}
                selectedPatron={selectedPatron}
                isSearching={isSearching}
                isBulkMode={isBulkMode}
                onBulkModeToggle={() => setIsBulkMode(!isBulkMode)}
                bulkSelectedIds={bulkSelectedIds}
                onSelectPatron={selectPatron}
                onBulkSelectionToggle={toggleBulkSelectionWithRange}
                isBulkSelected={isBulkSelected}
                bulkActions={bulkActions}
                bulkOperationResult={bulkOperationResult}
                onBulkResultDismiss={() => setBulkOperationResult(null)}
                onBulkSelectedIdsChange={setBulkSelectedIds}
                clearBulkSelection={clearBulkSelection}
                activeAlertFilter={activeAlertFilter}
                onClearAlertFilter={() => setActiveAlertFilter("none")}
              />
            </div>

            {/* Patron Detail */}
            <div className="xl:col-span-2">
              {selectedPatron ? (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm">
                  <div className="p-6 border-b border-lsc-border dark:border-earth-700">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                          {selectedPatron.first_name} {selectedPatron.last_name}
                        </h2>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{selectedPatron.email}</p>
                      </div>
                    </div>

                    {/* Tab Navigation */}
                    <div className="flex gap-2 mt-6 border-b border-lsc-border dark:border-earth-700">
                      {[
                        { id: "profile", label: "Profile" },
                        { id: "checkouts", label: "Checkouts" },
                        { id: "holds", label: "Holds" },
                        { id: "fines", label: "Fines" },
                        { id: "history", label: "History" },
                        { id: "communication", label: "Communication" },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id as typeof activeTab)}
                          className={`px-4 py-2 font-medium transition-colors ${
                            activeTab === tab.id
                              ? "text-lsc-orange dark:text-lsc-orange-light border-b-2 border-lsc-orange dark:border-lsc-orange-light"
                              : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tab Content */}
                  <div className="p-6">
                    {activeTab === "profile" && (
                      <PatronProfileTab
                        patron={selectedPatron}
                        isLoadingFamily={isLoadingFamily}
                        familyData={familyData}
                      />
                    )}

                    {activeTab === "checkouts" && (
                      <PatronCheckoutsTab checkouts={selectedPatron.checkouts || []} />
                    )}

                    {activeTab === "holds" && <PatronHoldsTab holds={selectedPatron.holds || []} />}

                    {activeTab === "fines" && <PatronFinesTab patronId={selectedPatron.id} token={token} />}

                    {activeTab === "history" && <PatronHistoryTab patronId={selectedPatron.id} token={token} />}

                    {activeTab === "communication" && (
                      <PatronCommunicationTab patronId={selectedPatron.id} />
                    )}
                  </div>

                  {/* Estate Management Panel */}
                  {showEstatePanel && (
                    <div className="p-6 border-t border-lsc-border dark:border-earth-700">
                      <EstateManagementPanel
                        patronId={selectedPatron.id}
                        isDeceased={selectedPatron.is_deceased || false}
                      />
                    </div>
                  )}

                  {/* Deletion Management Panel */}
                  {showDeletionSection && (
                    <div className="p-6 border-t border-lsc-border dark:border-earth-700">
                      <DeletionManagementPanel
                        patronId={selectedPatron.id}
                        onInitiateDeletion={initiateDeletion}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-12 text-center">
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Select a patron to view details</p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Modals */}
      <CardScanModal
        isOpen={isCardScanOpen}
        onClose={() => setIsCardScanOpen(false)}
        onPatronFound={selectPatron}
        token={token}
      />

      <PatronMergeDialogs
        showDuplicatesModal={showDuplicatesModal}
        onClose={() => setShowDuplicatesModal(false)}
      />

      <LibraryCardPrintModal
        isOpen={showCardPreviewModal}
        onClose={() => setShowCardPreviewModal(false)}
        patronName={selectedPatron ? `${selectedPatron.first_name} ${selectedPatron.last_name}` : ""}
      />

      <PatronAccountSettingsModal
        isOpen={showSettingsPanel}
        onClose={() => setShowSettingsPanel(false)}
        patronId={selectedPatron?.id || 0}
      />
    </div>
  )
}
