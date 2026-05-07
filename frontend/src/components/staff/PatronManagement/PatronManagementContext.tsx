/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, ReactNode } from "react"
import {
  Patron,
  PatronCheckout,
  Hold,
  PatronStatistics,
} from "../../../api/api"
import {
  Fine,
  PaymentPlan,
  FineHistoryResponse,
  FineAnalyticsResponse,
  ReceiptData,
  PaymentMethod,
  PaymentPlanFrequency,
  DuplicatePatron,
  MergePreview,
  MergeHistoryResponse,
  MergeAuditDetails,
  LibraryCardData,
  AccountSettings,
  AccountSettingsUpdate,
  EstateOutstandingResponse,
  MarkDeceasedRequest,
} from "../../../api/staff-api"
import {
  PatronNote,
  PatronMessage,
  MessageTemplate,
  NoteCategory,
  MessageType,
  MessageChannel,
} from "../../../api/patron-communication-api"
import { PatronActivity, PatronActivityListResponse } from "../../../api/staff-api"
import { PatronFamilyResponse } from "../../../api/staff-api"
import { StaffDeletionEligibility } from "../../../api/privacy-api"

interface PatronDetail extends Patron {
  checkouts?: PatronCheckout[]
  holds?: Hold[]
  fines?: Fine[]
  reading_history?: ReadingHistoryItem[]
  is_blocked_until?: string | null
}

interface ReadingHistoryItem {
  id: number
  item_id: number
  item_title: string
  item_author: string | null
  checked_out_at: string
  returned_at: string
}

type StatusFilter = "all" | "active" | "blocked"
type FinesSubTab = "unpaid" | "history" | "payments" | "plan" | "analytics"
type CommunicationSubTab = "notes" | "messages" | "compose"

export interface PatronManagementContextType {
  // Auth
  token: string | null
  isAuthenticated: boolean

  // Search & Filtering
  searchQuery: string
  setSearchQuery: (query: string) => void
  statusFilter: StatusFilter
  setStatusFilter: (filter: StatusFilter) => void
  isSearching: boolean
  patrons: Patron[]
  totalPatrons: number
  currentPage: number
  setCurrentPage: (page: number) => void
  perPage: number

  // Selected Patron
  selectedPatron: PatronDetail | null
  setSelectedPatron: (patron: PatronDetail | null) => void
  isLoadingPatron: boolean
  setIsLoadingPatron: (loading: boolean) => void
  activeTab: "profile" | "checkouts" | "holds" | "fines" | "history" | "communication"
  setActiveTab: (tab: "profile" | "checkouts" | "holds" | "fines" | "history" | "communication") => void

  // Patron Editing
  isEditing: boolean
  setIsEditing: (editing: boolean) => void
  editForm: Partial<Patron>
  setEditForm: (form: Partial<Patron>) => void
  isSaving: boolean
  setIsSaving: (saving: boolean) => void
  isTogglingBlock: boolean
  setIsTogglingBlock: (toggling: boolean) => void

  // Statistics
  statistics: PatronStatistics | null
  setStatistics: (stats: PatronStatistics | null) => void
  isLoadingStats: boolean
  setIsLoadingStats: (loading: boolean) => void
  isDashboardExpanded: boolean
  setIsDashboardExpanded: (expanded: boolean) => void
  activeAlertFilter: "none" | "overdue" | "fines" | "inactive"
  setActiveAlertFilter: (filter: "none" | "overdue" | "fines" | "inactive") => void

  // Fines Management
  finesSubTab: FinesSubTab
  setFinesSubTab: (tab: FinesSubTab) => void
  fineHistory: FineHistoryResponse | null
  setFineHistory: (history: FineHistoryResponse | null) => void
  fineAnalytics: FineAnalyticsResponse | null
  setFineAnalytics: (analytics: FineAnalyticsResponse | null) => void
  paymentPlan: PaymentPlan | null
  setPaymentPlan: (plan: PaymentPlan | null) => void
  isLoadingFines: boolean
  setIsLoadingFines: (loading: boolean) => void
  selectedFineForPayment: Fine | null
  setSelectedFineForPayment: (fine: Fine | null) => void
  paymentAmount: string
  setPaymentAmount: (amount: string) => void
  paymentMethod: PaymentMethod
  setPaymentMethod: (method: PaymentMethod) => void
  paymentNotes: string
  setPaymentNotes: (notes: string) => void
  isProcessingPayment: boolean
  setIsProcessingPayment: (processing: boolean) => void
  lastReceipt: ReceiptData | null
  setLastReceipt: (receipt: ReceiptData | null) => void
  showReceiptModal: boolean
  setShowReceiptModal: (show: boolean) => void
  showPaymentPlanModal: boolean
  setShowPaymentPlanModal: (show: boolean) => void
  planAmount: string
  setPlanAmount: (amount: string) => void
  planInstallment: string
  setPlanInstallment: (installment: string) => void
  planFrequency: PaymentPlanFrequency
  setPlanFrequency: (frequency: PaymentPlanFrequency) => void
  planReminders: boolean
  setPlanReminders: (reminders: boolean) => void
  planNotes: string
  setPlanNotes: (notes: string) => void
  isCreatingPlan: boolean
  setIsCreatingPlan: (creating: boolean) => void

  // Communication
  communicationSubTab: CommunicationSubTab
  setCommunicationSubTab: (tab: CommunicationSubTab) => void
  patronNotes: PatronNote[]
  setPatronNotes: (notes: PatronNote[]) => void
  patronMessages: PatronMessage[]
  setPatronMessages: (messages: PatronMessage[]) => void
  messageTemplates: MessageTemplate[]
  setMessageTemplates: (templates: MessageTemplate[]) => void
  isLoadingCommunication: boolean
  setIsLoadingCommunication: (loading: boolean) => void
  isSendingMessage: boolean
  setIsSendingMessage: (sending: boolean) => void
  isSavingNote: boolean
  setIsSavingNote: (saving: boolean) => void
  showNoteForm: boolean
  setShowNoteForm: (show: boolean) => void
  editingNote: PatronNote | null
  setEditingNote: (note: PatronNote | null) => void
  noteContent: string
  setNoteContent: (content: string) => void
  noteCategory: NoteCategory
  setNoteCategory: (category: NoteCategory) => void
  selectedTemplate: MessageTemplate | null
  setSelectedTemplate: (template: MessageTemplate | null) => void
  messageSubject: string
  setMessageSubject: (subject: string) => void
  messageBody: string
  setMessageBody: (body: string) => void
  messageChannel: MessageChannel
  setMessageChannel: (channel: MessageChannel) => void
  messageType: MessageType
  setMessageType: (type: MessageType) => void
  viewingMessage: PatronMessage | null
  setViewingMessage: (message: PatronMessage | null) => void

  // Patron Merge
  showDuplicatesModal: boolean
  setShowDuplicatesModal: (show: boolean) => void
  duplicates: DuplicatePatron[]
  setDuplicates: (duplicates: DuplicatePatron[]) => void
  isLoadingDuplicates: boolean
  setIsLoadingDuplicates: (loading: boolean) => void
  selectedDuplicate: DuplicatePatron | null
  setSelectedDuplicate: (duplicate: DuplicatePatron | null) => void
  showMergePreviewModal: boolean
  setShowMergePreviewModal: (show: boolean) => void
  mergePreview: MergePreview | null
  setMergePreview: (preview: MergePreview | null) => void
  isLoadingMergePreview: boolean
  setIsLoadingMergePreview: (loading: boolean) => void
  isMerging: boolean
  setIsMerging: (merging: boolean) => void
  mergeOptions: {
    merge_checkouts: boolean
    merge_holds: boolean
    merge_fines: boolean
    merge_history: boolean
  }
  setMergeOptions: (options: {
    merge_checkouts: boolean
    merge_holds: boolean
    merge_fines: boolean
    merge_history: boolean
  }) => void
  showMergeHistoryModal: boolean
  setShowMergeHistoryModal: (show: boolean) => void
  mergeHistory: MergeHistoryResponse | null
  setMergeHistory: (history: MergeHistoryResponse | null) => void
  isLoadingMergeHistory: boolean
  setIsLoadingMergeHistory: (loading: boolean) => void
  selectedMergeAudit: MergeAuditDetails | null
  setSelectedMergeAudit: (audit: MergeAuditDetails | null) => void
  isLoadingAuditDetails: boolean
  setIsLoadingAuditDetails: (loading: boolean) => void

  // Estate Management
  showDeceasedModal: boolean
  setShowDeceasedModal: (show: boolean) => void
  isMarkingDeceased: boolean
  setIsMarkingDeceased: (marking: boolean) => void
  deceasedForm: MarkDeceasedRequest
  setDeceasedForm: (form: MarkDeceasedRequest) => void
  showEstatePanel: boolean
  setShowEstatePanel: (show: boolean) => void
  estateData: EstateOutstandingResponse | null
  setEstateData: (data: EstateOutstandingResponse | null) => void
  isLoadingEstateData: boolean
  setIsLoadingEstateData: (loading: boolean) => void
  estateContactForm: {
    estate_contact_name: string
    estate_contact_email: string
    estate_contact_phone: string
    notes: string
  }
  setEstateContactForm: (form: {
    estate_contact_name: string
    estate_contact_email: string
    estate_contact_phone: string
    notes: string
  }) => void
  isUpdatingEstateContact: boolean
  setIsUpdatingEstateContact: (updating: boolean) => void
  estateResolutionNotes: string
  setEstateResolutionNotes: (notes: string) => void
  isResolvingEstate: boolean
  setIsResolvingEstate: (resolving: boolean) => void

  // Activity History
  activityData: PatronActivityListResponse | null
  setActivityData: (data: PatronActivityListResponse | null) => void
  isLoadingActivity: boolean
  setIsLoadingActivity: (loading: boolean) => void
  activityPage: number
  setActivityPage: (page: number) => void
  activityPerPage: number
  activityTypeFilter: PatronActivity["type"] | ""
  setActivityTypeFilter: (filter: PatronActivity["type"] | "") => void

  // Family / Linked Accounts
  familyData: PatronFamilyResponse | null
  setFamilyData: (data: PatronFamilyResponse | null) => void
  isLoadingFamily: boolean
  setIsLoadingFamily: (loading: boolean) => void

  // Photos
  isUploadingPhoto: boolean
  setIsUploadingPhoto: (uploading: boolean) => void
  photoUploadError: string | null
  setPhotoUploadError: (error: string | null) => void

  // Library Card Printing
  showCardPreviewModal: boolean
  setShowCardPreviewModal: (show: boolean) => void
  libraryCardData: LibraryCardData | null
  setLibraryCardData: (data: LibraryCardData | null) => void
  isLoadingCardData: boolean
  setIsLoadingCardData: (loading: boolean) => void
  selectedCardType: "standard" | "youth" | "senior"
  setSelectedCardType: (type: "standard" | "youth" | "senior") => void
  isPrintingCard: boolean
  setIsPrintingCard: (printing: boolean) => void
  cardPrintReason: string
  setCardPrintReason: (reason: string) => void
  isReplacementCard: boolean
  setIsReplacementCard: (replacement: boolean) => void

  // Account Settings
  showSettingsPanel: boolean
  setShowSettingsPanel: (show: boolean) => void
  accountSettings: AccountSettings | null
  setAccountSettings: (settings: AccountSettings | null) => void
  isLoadingSettings: boolean
  setIsLoadingSettings: (loading: boolean) => void
  isSavingSettings: boolean
  setIsSavingSettings: (saving: boolean) => void
  settingsForm: AccountSettingsUpdate
  setSettingsForm: (form: AccountSettingsUpdate) => void

  // Deletion Management
  showDeletionSection: boolean
  setShowDeletionSection: (show: boolean) => void
  deletionEligibility: StaffDeletionEligibility | null
  setDeletionEligibility: (eligibility: StaffDeletionEligibility | null) => void
  deletionEligibilityLoading: boolean
  setDeletionEligibilityLoading: (loading: boolean) => void
  identityVerified: boolean
  setIdentityVerified: (verified: boolean) => void
  deletionNotes: string
  setDeletionNotes: (notes: string) => void
  isInitiatingDeletion: boolean
  setIsInitiatingDeletion: (initiating: boolean) => void
  isCancellingDeletion: boolean
  setIsCancellingDeletion: (cancelling: boolean) => void

  // Card Scan Modal
  isCardScanOpen: boolean
  setIsCardScanOpen: (open: boolean) => void
}

export const PatronManagementContext = createContext<PatronManagementContextType | undefined>(undefined)

export const usePatronManagement = (): PatronManagementContextType => {
  const context = useContext(PatronManagementContext)
  if (!context) {
    throw new Error("usePatronManagement must be used within PatronManagementProvider")
  }
  return context
}

export const PatronManagementProvider = ({
  children,
  value,
}: {
  children: ReactNode
  value: PatronManagementContextType
}) => {
  return (
    <PatronManagementContext.Provider value={value}>
      {children}
    </PatronManagementContext.Provider>
  )
}
