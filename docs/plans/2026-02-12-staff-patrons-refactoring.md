# StaffPatronsPage Refactoring Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Extract all JSX components from StaffPatronsPage.tsx (4,322 lines) into reusable component modules and update main page to use extracted hooks, reducing to ~1,200 lines.

**Architecture:** The refactoring follows a layered approach:
1. **Hooks layer** (already done): usePatronSearch, usePatronDetail, useFinesManagement, useCommunication, usePatronMerge, usePatronDeletion, usePatronAccountSettings, useEstateManagement, useLibraryCardPrinting, useActivityHistory
2. **Components layer** (NEW): Granular UI components for each functional area (tabs, modals, panels)
3. **Main page**: Orchestrates hooks and components, handles navigation and layout

**Tech Stack:** React 18, TypeScript, TailwindCSS, Lucide Icons, React Hot Toast

---

## Task 1: Extract PatronSearchPanel Component

**Files:**
- Create: `/opt/lsc/frontend/src/pages/staff/patrons/components/PatronSearchPanel.tsx`
- Modify: `/opt/lsc/frontend/src/pages/staff/patrons/components/index.ts`
- Reference: StaffPatronsPage lines 1557-2430 (search input, filters, patron list table)

**Step 1: Create component stub**

Create `/opt/lsc/frontend/src/pages/staff/patrons/components/PatronSearchPanel.tsx`:

```typescript
import React from "react"
import { Search, Filter, Users, Loader2, ChevronLeft, ChevronRight } from "lucide-react"
import { Patron } from "../../../../api/api"
import { BulkOperationsPanel, useBulkSelection } from "../../../../components/staff"
import type { BulkAction, BulkOperationResult } from "../../../../components/staff"

interface PatronSearchPanelProps {
  searchQuery: string
  onSearchChange: (query: string) => void
  statusFilter: "all" | "active" | "blocked"
  onStatusFilterChange: (status: "all" | "active" | "blocked") => void
  patrons: Patron[]
  totalPatrons: number
  currentPage: number
  onPageChange: (page: number) => void
  perPage: number
  isSearching: boolean
  onPatronSelect: (patron: Patron) => void
  onBulkOperationApply: (action: BulkAction) => Promise<BulkOperationResult>
  alertPatronIds: number[]
}

export function PatronSearchPanel({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  patrons,
  totalPatrons,
  currentPage,
  onPageChange,
  perPage,
  isSearching,
  onPatronSelect,
  onBulkOperationApply,
  alertPatronIds,
}: PatronSearchPanelProps): React.ReactElement {
  const { selectedIds, isSelected, toggleSelected, toggleSelectAll, clearSelection } = useBulkSelection()

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm space-y-4">
      {/* Search and Filter Section */}
      {/* Status Filter Tabs */}
      {/* Patron List Table */}
      {/* Pagination Controls */}
      {/* Bulk Operations Panel */}
    </div>
  )
}
```

**Step 2: Extract search header JSX**

Copy search input and filter section from StaffPatronsPage lines ~1630-1700 into the component.

**Step 3: Extract patron list table JSX**

Copy patron table rendering from lines ~1800-2400 into the component.

**Step 4: Extract pagination controls**

Copy pagination buttons from lines ~2410-2430.

**Step 5: Commit**

```bash
git add /opt/lsc/frontend/src/pages/staff/patrons/components/PatronSearchPanel.tsx
git commit -m "feat: extract PatronSearchPanel component with search, filters, and table"
```

---

## Task 2: Extract PatronProfileTab Component

**Files:**
- Create: `/opt/lsc/frontend/src/pages/staff/patrons/components/PatronProfileTab.tsx`
- Reference: StaffPatronsPage lines 2446-3200 (profile details, edit form, photo upload)

**Step 1: Create component structure**

Create `/opt/lsc/frontend/src/pages/staff/patrons/components/PatronProfileTab.tsx`:

```typescript
import React, { useState } from "react"
import { Edit3, Save, X, Camera, Upload, Loader2 } from "lucide-react"
import { Patron } from "../../../../api/api"
import { usePatronDetail } from "../hooks"

interface PatronProfileTabProps {
  patron: Patron
  isEditing: boolean
  onEditStart: () => void
  onEditCancel: () => void
  onEditSave: (updates: Partial<Patron>) => Promise<void>
  onPhotoUpload: (file: File) => Promise<void>
  isSaving: boolean
  isUploadingPhoto: boolean
}

export function PatronProfileTab({
  patron,
  isEditing,
  onEditStart,
  onEditCancel,
  onEditSave,
  onPhotoUpload,
  isSaving,
  isUploadingPhoto,
}: PatronProfileTabProps): React.ReactElement {
  const [editForm, setEditForm] = useState<Partial<Patron>>({})

  // Component JSX
  return <div className="space-y-6">{/* Profile content */}</div>
}
```

**Step 2: Extract profile display section**

Copy patron info display from StaffPatronsPage (name, email, phone, address, account status).

**Step 3: Extract edit form section**

Copy edit form fields from StaffPatronsPage.

**Step 4: Extract photo upload section**

Copy photo upload UI including preview.

**Step 5: Commit**

```bash
git add /opt/lsc/frontend/src/pages/staff/patrons/components/PatronProfileTab.tsx
git commit -m "feat: extract PatronProfileTab component with edit and photo upload"
```

---

## Task 3: Extract PatronCheckoutsTab Component

**Files:**
- Create: `/opt/lsc/frontend/src/pages/staff/patrons/components/PatronCheckoutsTab.tsx`
- Reference: StaffPatronsPage lines 3206-3265 (checkout list table)

**Step 1: Create component**

```typescript
import React from "react"
import { Loader2, BookOpen } from "lucide-react"
import { PatronCheckout } from "../../../../api/api"

interface PatronCheckoutsTabProps {
  checkouts: PatronCheckout[]
  isLoading: boolean
  formatDate?: (date: string) => string
}

export function PatronCheckoutsTab({
  checkouts,
  isLoading,
  formatDate = (d) => d,
}: PatronCheckoutsTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!checkouts?.length) {
    return (
      <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">
        <BookOpen className="w-12 h-12 mx-auto opacity-50 mb-3" />
        <p>No active checkouts</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        {/* Table header and rows */}
      </table>
    </div>
  )
}
```

**Step 2: Extract checkout table from main page**

Copy checkout table rendering from StaffPatronsPage lines ~3206-3265.

**Step 3: Commit**

```bash
git add /opt/lsc/frontend/src/pages/staff/patrons/components/PatronCheckoutsTab.tsx
git commit -m "feat: extract PatronCheckoutsTab component"
```

---

## Task 4: Extract PatronHoldsTab Component

**Files:**
- Create: `/opt/lsc/frontend/src/pages/staff/patrons/components/PatronHoldsTab.tsx`
- Reference: StaffPatronsPage lines 3266-3332

**Step 1: Create component following PatronCheckoutsTab pattern**

```typescript
import React from "react"
import { Loader2, Bookmark } from "lucide-react"
import { Hold } from "../../../../api/api"

interface PatronHoldsTabProps {
  holds: Hold[]
  isLoading: boolean
  formatDate?: (date: string) => string
}

export function PatronHoldsTab({
  holds,
  isLoading,
  formatDate = (d) => d,
}: PatronHoldsTabProps): React.ReactElement {
  // Similar structure to PatronCheckoutsTab
  return <div>{/* holds table */}</div>
}
```

**Step 2: Extract holds table from main page**

**Step 3: Commit**

```bash
git add /opt/lsc/frontend/src/pages/staff/patrons/components/PatronHoldsTab.tsx
git commit -m "feat: extract PatronHoldsTab component"
```

---

## Task 5: Extract PatronCommunicationTab Component

**Files:**
- Create: `/opt/lsc/frontend/src/pages/staff/patrons/components/PatronCommunicationTab.tsx`
- Reference: StaffPatronsPage lines 3333-3385 (notes and messages tabs)

**Step 1: Create component with subtabs**

```typescript
import React from "react"
import { Loader2, MessageSquare, StickyNote } from "lucide-react"
import { PatronNote, PatronMessage, MessageTemplate } from "../../../../api/patron-communication-api"

interface PatronCommunicationTabProps {
  subTab: "notes" | "messages" | "compose"
  onSubTabChange: (tab: "notes" | "messages" | "compose") => void
  notes: PatronNote[]
  messages: PatronMessage[]
  templates: MessageTemplate[]
  isLoading: boolean
  // Handlers for note/message operations
  onCreateNote: (content: string, category: string) => Promise<void>
  onDeleteNote: (noteId: number) => Promise<void>
  onSendMessage: (message: Partial<PatronMessage>) => Promise<void>
  isSendingMessage: boolean
  isSavingNote: boolean
}

export function PatronCommunicationTab({
  subTab,
  onSubTabChange,
  notes,
  messages,
  templates,
  isLoading,
  onCreateNote,
  onDeleteNote,
  onSendMessage,
  isSendingMessage,
  isSavingNote,
}: PatronCommunicationTabProps): React.ReactElement {
  return (
    <div className="space-y-4">
      {/* Subtab navigation */}
      {subTab === "notes" && <NotesList notes={notes} onDelete={onDeleteNote} />}
      {subTab === "messages" && <MessagesList messages={messages} />}
      {subTab === "compose" && <ComposeMessage templates={templates} onSend={onSendMessage} />}
    </div>
  )
}
```

**Step 2: Extract notes section**

**Step 3: Extract messages section**

**Step 4: Extract compose form**

**Step 5: Commit**

```bash
git add /opt/lsc/frontend/src/pages/staff/patrons/components/PatronCommunicationTab.tsx
git commit -m "feat: extract PatronCommunicationTab component with subtabs"
```

---

## Task 6: Extract PatronMergeDialogs Component

**Files:**
- Create: `/opt/lsc/frontend/src/pages/staff/patrons/components/PatronMergeDialogs.tsx`
- Reference: StaffPatronsPage (all patron merge related modals)

**Step 1: Create component**

```typescript
import React from "react"
import { GitMerge, Loader2, AlertTriangle } from "lucide-react"
import { DuplicatePatron, MergePreview } from "../../../../api/staff-api"

interface PatronMergeDialogsProps {
  showDuplicatesModal: boolean
  onDuplicatesModalClose: () => void
  duplicates: DuplicatePatron[]
  isLoadingDuplicates: boolean
  selectedDuplicate: DuplicatePatron | null
  onDuplicateSelect: (dup: DuplicatePatron) => void
  onMergeStart: (dup: DuplicatePatron) => Promise<void>

  showMergePreviewModal: boolean
  onMergePreviewModalClose: () => void
  mergePreview: MergePreview | null
  isLoadingMergePreview: boolean
  mergeOptions: Record<string, boolean>
  onMergeOptionsChange: (options: Record<string, boolean>) => void
  onMergeConfirm: () => Promise<void>
  isMerging: boolean
}

export function PatronMergeDialogs({
  showDuplicatesModal,
  onDuplicatesModalClose,
  // ... other props
}: PatronMergeDialogsProps): React.ReactElement {
  return (
    <>
      {/* Duplicates Modal */}
      {/* Merge Preview Modal */}
    </>
  )
}
```

**Step 2: Extract duplicates finder modal**

**Step 3: Extract merge preview modal**

**Step 4: Extract merge history modal**

**Step 5: Commit**

```bash
git add /opt/lsc/frontend/src/pages/staff/patrons/components/PatronMergeDialogs.tsx
git commit -m "feat: extract PatronMergeDialogs component with all merge modals"
```

---

## Task 7: Extract LibraryCardPrintModal Component

**Files:**
- Create: `/opt/lsc/frontend/src/pages/staff/patrons/components/LibraryCardPrintModal.tsx`
- Reference: StaffPatronsPage library card printing section

**Step 1: Create component**

```typescript
import React from "react"
import { Printer, Loader2 } from "lucide-react"
import { LibraryCardData } from "../../../../api/staff-api"

interface LibraryCardPrintModalProps {
  isOpen: boolean
  onClose: () => void
  cardData: LibraryCardData | null
  isLoading: boolean
  selectedCardType: "standard" | "youth" | "senior"
  onCardTypeChange: (type: "standard" | "youth" | "senior") => void
  printReason: string
  onPrintReasonChange: (reason: string) => void
  isReplacementCard: boolean
  onReplacementChange: (isReplacement: boolean) => void
  onPrint: () => Promise<void>
  isPrinting: boolean
}

export function LibraryCardPrintModal(props: LibraryCardPrintModalProps): React.ReactElement {
  // Component implementation
  return <div>{/* Modal content */}</div>
}
```

**Step 2: Extract card preview section**

**Step 3: Extract card type selector and options**

**Step 4: Extract print action button**

**Step 5: Commit**

```bash
git add /opt/lsc/frontend/src/pages/staff/patrons/components/LibraryCardPrintModal.tsx
git commit -m "feat: extract LibraryCardPrintModal component"
```

---

## Task 8: Extract EstateManagementPanel Component

**Files:**
- Create: `/opt/lsc/frontend/src/pages/staff/patrons/components/EstateManagementPanel.tsx`
- Reference: StaffPatronsPage estate/deceased management section

**Step 1: Create component**

```typescript
import React from "react"
import { AlertTriangle, Loader2 } from "lucide-react"
import { EstateOutstandingResponse, MarkDeceasedRequest } from "../../../../api/staff-api"

interface EstateManagementPanelProps {
  showPanel: boolean
  onPanelToggle: (show: boolean) => void
  estateData: EstateOutstandingResponse | null
  isLoadingEstateData: boolean
  isMarkingDeceased: boolean
  onMarkDeceased: (data: MarkDeceasedRequest) => Promise<void>
  deceasedForm: MarkDeceasedRequest
  onDeceasedFormChange: (form: MarkDeceasedRequest) => void
  isUpdatingEstateContact: boolean
  onUpdateEstateContact: (contact: Record<string, string>) => Promise<void>
  estateContactForm: Record<string, string>
  onEstateContactFormChange: (form: Record<string, string>) => void
  isResolvingEstate: boolean
  onResolveEstate: (notes: string) => Promise<void>
  estateResolutionNotes: string
  onResolutionNotesChange: (notes: string) => void
}

export function EstateManagementPanel(props: EstateManagementPanelProps): React.ReactElement {
  return <div>{/* Estate management UI */}</div>
}
```

**Step 2: Extract deceased marking form**

**Step 3: Extract estate contact form**

**Step 4: Extract estate resolution section**

**Step 5: Commit**

```bash
git add /opt/lsc/frontend/src/pages/staff/patrons/components/EstateManagementPanel.tsx
git commit -m "feat: extract EstateManagementPanel component"
```

---

## Task 9: Extract DeletionManagementPanel Component

**Files:**
- Create: `/opt/lsc/frontend/src/pages/staff/patrons/components/DeletionManagementPanel.tsx`
- Reference: StaffPatronsPage patron deletion section

**Step 1: Create component**

```typescript
import React from "react"
import { Trash2, AlertOctagon, Loader2 } from "lucide-react"
import { StaffDeletionEligibility } from "../../../../api/privacy-api"

interface DeletionManagementPanelProps {
  showPanel: boolean
  onPanelToggle: (show: boolean) => void
  eligibility: StaffDeletionEligibility | null
  isLoadingEligibility: boolean
  identityVerified: boolean
  onIdentityVerify: () => Promise<void>
  deletionNotes: string
  onDeletionNotesChange: (notes: string) => void
  isInitiatingDeletion: boolean
  onInitiateDeletion: () => Promise<void>
  isCancellingDeletion: boolean
  onCancelDeletion: () => Promise<void>
}

export function DeletionManagementPanel(props: DeletionManagementPanelProps): React.ReactElement {
  return <div>{/* Deletion management UI */}</div>
}
```

**Step 2: Extract eligibility checker**

**Step 3: Extract deletion initiation form**

**Step 4: Extract cancellation section**

**Step 5: Commit**

```bash
git add /opt/lsc/frontend/src/pages/staff/patrons/components/DeletionManagementPanel.tsx
git commit -m "feat: extract DeletionManagementPanel component"
```

---

## Task 10: Extract PatronAccountSettingsModal Component

**Files:**
- Create: `/opt/lsc/frontend/src/pages/staff/patrons/components/PatronAccountSettingsModal.tsx`
- Reference: StaffPatronsPage account settings modal

**Step 1: Create component**

```typescript
import React from "react"
import { Settings, Loader2, Save } from "lucide-react"
import { AccountSettings, AccountSettingsUpdate } from "../../../../api/staff-api"

interface PatronAccountSettingsModalProps {
  isOpen: boolean
  onClose: () => void
  settings: AccountSettings | null
  isLoading: boolean
  isSaving: boolean
  form: AccountSettingsUpdate
  onFormChange: (form: AccountSettingsUpdate) => void
  onSave: () => Promise<void>
}

export function PatronAccountSettingsModal(props: PatronAccountSettingsModalProps): React.ReactElement {
  return <div>{/* Settings modal content */}</div>
}
```

**Step 2: Extract settings form fields**

**Step 3: Extract save logic**

**Step 4: Commit**

```bash
git add /opt/lsc/frontend/src/pages/staff/patrons/components/PatronAccountSettingsModal.tsx
git commit -m "feat: extract PatronAccountSettingsModal component"
```

---

## Task 11: Create Components Index Export

**Files:**
- Create/Modify: `/opt/lsc/frontend/src/pages/staff/patrons/components/index.ts`

**Step 1: Create index file**

```typescript
export { PatronSearchPanel } from "./PatronSearchPanel"
export { PatronProfileTab } from "./PatronProfileTab"
export { PatronCheckoutsTab } from "./PatronCheckoutsTab"
export { PatronHoldsTab } from "./PatronHoldsTab"
export { PatronCommunicationTab } from "./PatronCommunicationTab"
export { PatronMergeDialogs } from "./PatronMergeDialogs"
export { LibraryCardPrintModal } from "./LibraryCardPrintModal"
export { EstateManagementPanel } from "./EstateManagementPanel"
export { DeletionManagementPanel } from "./DeletionManagementPanel"
export { PatronAccountSettingsModal } from "./PatronAccountSettingsModal"
```

**Step 2: Commit**

```bash
git add /opt/lsc/frontend/src/pages/staff/patrons/components/index.ts
git commit -m "feat: create components index for patron management"
```

---

## Task 12: Update StaffPatronsPage Main Component

**Files:**
- Modify: `/opt/lsc/frontend/src/pages/StaffPatronsPage.tsx`
- Target: Reduce from 4,322 to ~1,200 lines

**Step 1: Replace imports**

Remove all inline imports and replace with:

```typescript
import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffSidebar } from "./StaffDashboardPage"
import toast from "react-hot-toast"
import {
  usePatronSearch,
  usePatronDetail,
  useFinesManagement,
  useCommunication,
  usePatronMerge,
  usePatronDeletion,
  useLibraryCardPrinting,
  useEstateManagement,
  usePatronAccountSettings,
  useActivityHistory,
} from "./staff/patrons/hooks"
import {
  PatronSearchPanel,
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
```

**Step 2: Keep only essential state**

```typescript
const [activeTab, setActiveTab] = useState<"profile" | "checkouts" | "holds" | "fines" | "history" | "communication">("profile")
const [isDashboardExpanded, setIsDashboardExpanded] = useState(false)
const [activeAlertFilter, setActiveAlertFilter] = useState<"none" | "overdue" | "fines" | "inactive">("none")
```

**Step 3: Replace state with hook calls**

```typescript
const patronSearch = usePatronSearch()
const patronDetail = usePatronDetail()
const finesManagement = useFinesManagement()
const communication = useCommunication()
const patronMerge = usePatronMerge()
const patronDeletion = usePatronDeletion()
const libraryCardPrinting = useLibraryCardPrinting()
const estateManagement = useEstateManagement()
const accountSettings = usePatronAccountSettings()
const activityHistory = useActivityHistory()
```

**Step 4: Replace event handlers**

Remove inline handlers and use hook methods.

**Step 5: Simplify return statement**

Replace 3,000+ lines of JSX with component imports:

```typescript
return (
  <div className="min-h-screen">
    <div className="flex flex-col lg:flex-row gap-6">
      <StaffSidebar activeTab="patrons" />
      <section className="flex-1 min-w-0 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-serif font-bold">Patron Management</h1>
            <p className="text-lsc-dark/70">Search and manage library patrons</p>
          </div>
          <button onClick={() => patronDetail.handleCardScan()}>
            Scan Card
          </button>
        </div>

        {/* Search and patron list */}
        <PatronSearchPanel {...patronSearch} />

        {/* Patron detail panel */}
        {patronDetail.selectedPatron && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm">
            {/* Tabs */}
            <div className="flex gap-2 border-b">
              {/* Tab buttons */}
            </div>

            {/* Tab content */}
            {activeTab === "profile" && <PatronProfileTab {...patronDetail} />}
            {activeTab === "checkouts" && <PatronCheckoutsTab {...patronDetail} />}
            {activeTab === "holds" && <PatronHoldsTab {...patronDetail} />}
            {activeTab === "fines" && <FinesTab {...finesManagement} />}
            {activeTab === "communication" && <PatronCommunicationTab {...communication} />}
            {activeTab === "history" && <ActivityTimelineTab {...activityHistory} />}
          </div>
        )}
      </section>
    </div>

    {/* Modals and Dialogs */}
    <PatronMergeDialogs {...patronMerge} />
    <LibraryCardPrintModal {...libraryCardPrinting} />
    <EstateManagementPanel {...estateManagement} />
    <DeletionManagementPanel {...patronDeletion} />
    <PatronAccountSettingsModal {...accountSettings} />
  </div>
)
```

**Step 6: Commit**

```bash
git add /opt/lsc/frontend/src/pages/StaffPatronsPage.tsx
git commit -m "refactor: replace inline JSX with extracted components and hooks"
```

---

## Task 13: Verify TypeScript Compilation

**Step 1: Check TypeScript errors**

```bash
npm run type-check
```

Expected: No errors

**Step 2: Fix any type issues**

If compilation errors occur, update component props to match actual usage.

**Step 3: Commit**

```bash
git add .
git commit -m "fix: resolve TypeScript compilation errors"
```

---

## Task 14: Build and Test

**Step 1: Build the application**

```bash
npm run build
```

Expected: Build succeeds without errors

**Step 2: Run tests (if available)**

```bash
npm test
```

**Step 3: Verify line count reduction**

```bash
wc -l /opt/lsc/frontend/src/pages/StaffPatronsPage.tsx
```

Expected: ~1,200 lines (down from 4,322)

**Step 4: Final commit**

```bash
git add .
git commit -m "build: verify TypeScript compilation and build success"
```

---

## Success Criteria

- [ ] All 11 components created
- [ ] StaffPatronsPage.tsx reduced to ~1,200 lines
- [ ] TypeScript compiles without errors
- [ ] Build succeeds
- [ ] All functionality preserved (same behavior)
- [ ] Atomic commits made for each logical change
