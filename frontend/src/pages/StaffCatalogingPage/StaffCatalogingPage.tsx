import { StaffLayout } from '../../components/staff/StaffLayout'
import BulkOperationsPanel from "../../components/staff/BulkOperationsPanel"
import WorkflowNextStep from "../../components/WorkflowNextStep"
import { Search, Plus, Loader2, AlertTriangle, Trash2 } from "lucide-react"
import { useStaffCataloging } from "./useStaffCataloging"
import CatalogResultsTable from "./CatalogResultsTable"
import CatalogItemFormModal from "./CatalogItemFormModal"
import BulkActionModal from "./BulkActionModal"

export default function StaffCatalogingPage(): React.ReactElement {
  const cataloging = useStaffCataloging()

  if (cataloging.authLoading) return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" /></div>
  if (!cataloging.user || cataloging.user.role === "PATRON") return <></>

  return (
    <StaffLayout title="Catalog Management" subtitle="Add, edit, and manage library items">
          <div className="flex items-center justify-end">
            <button onClick={cataloging.openAddForm} className="flex items-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium transition-colors">
              <Plus aria-hidden="true" className="w-4 h-4" />Add Item
            </button>
          </div>

          <WorkflowNextStep
            currentStage="Cataloging"
            nextStage="Circulation"
            hint="Cataloged items are ready for the shelves."
            nextPath="/staff/circulation"
            prevStage="Acquisitions"
            prevPath="/staff/acquisition"
          />

          {/* Search */}
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <form onSubmit={cataloging.handleSearchSubmit} className="flex gap-2">
              <input type="text" value={cataloging.searchQuery} onChange={(e) => cataloging.setSearchQuery(e.target.value)}
                placeholder="Search by title, author, ISBN, or barcode..."
                aria-label="Search by title, author, ISBN, or barcode"
                className="flex-1 px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:outline-none" />
              <button type="submit" disabled={cataloging.isSearching}
                className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-brand-accent/50 text-white rounded-xl font-medium flex items-center gap-2 transition-colors">
                {cataloging.isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}
                Search
              </button>
            </form>
          </div>

          {/* Bulk Operations */}
          {cataloging.searchResults && cataloging.searchResults.items.length > 0 && (
            <BulkOperationsPanel
              selectedIds={cataloging.selectedIds}
              totalItems={cataloging.searchResults.total}
              actions={cataloging.bulkActions}
              onSelectionChange={cataloging.setSelectedIds}
              allItemIds={cataloging.searchResults.items.map(item => item.id)}
              pageItemIds={cataloging.searchResults.items.map(item => item.id)}
              itemLabel="items"
              showSelectionBadge={true}
            />
          )}

          {/* Results Table */}
          <CatalogResultsTable
            searchResults={cataloging.searchResults}
            currentPage={cataloging.currentPage}
            isSearching={cataloging.isSearching}
            selectedCount={cataloging.selectedCount}
            isSelected={cataloging.isSelected}
            toggleSelection={cataloging.toggleSelection}
            setSelectedIds={cataloging.setSelectedIds}
            onEdit={cataloging.openEditForm}
            onDelete={cataloging.setDeleteConfirm}
            onPageChange={(page) => cataloging.handleSearch(page)}
          />

      {/* Add/Edit Form Modal */}
      <CatalogItemFormModal
        isOpen={cataloging.showAddForm}
        editingItem={cataloging.editingItem}
        formData={cataloging.formData}
        setFormData={cataloging.setFormData}
        onFormChange={cataloging.handleFormChange}
        onSubmit={cataloging.handleSubmit}
        onClose={cataloging.closeForm}
        isSaving={cataloging.isSaving}
        onGenerateBarcode={cataloging.handleGenerateBarcode}
        duplicates={cataloging.duplicates}
        isCheckingDuplicates={cataloging.isCheckingDuplicates}
        showDuplicateWarning={cataloging.showDuplicateWarning}
        draftRestored={cataloging.draftRestored}
        setDraftRestored={cataloging.setDraftRestored}
        showZ3950Search={cataloging.showZ3950Search}
        setShowZ3950Search={cataloging.setShowZ3950Search}
        z3950Results={cataloging.z3950Results}
        isSearchingZ3950={cataloging.isSearchingZ3950}
        onZ3950Search={cataloging.handleZ3950Search}
        onZ3950Import={cataloging.importZ3950Record}
        isFetchingCover={cataloging.isFetchingCover}
        onFetchCover={cataloging.handleFetchCover}
        catalogImages={cataloging.catalogImages}
        onImagesChanged={cataloging.handleImagesChanged}
      />

      {/* Delete Confirmation */}
      {cataloging.deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg w-full max-w-md p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <AlertTriangle aria-hidden="true" className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Delete Item</h3>
                <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">Delete "{cataloging.deleteConfirm.title}"? This cannot be undone.</p>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => cataloging.setDeleteConfirm(null)}
                className="px-4 py-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-xl font-medium transition-colors">
                Cancel
              </button>
              <button onClick={cataloging.handleDelete} disabled={cataloging.isDeleting}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl font-medium flex items-center gap-2 transition-colors">
                {cataloging.isDeleting ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Trash2 className="w-4 h-4" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Action Modal */}
      {cataloging.bulkModal && (
        <BulkActionModal
          modal={cataloging.bulkModal}
          value={cataloging.bulkModalValue}
          onChange={cataloging.setBulkModalValue}
          onSubmit={cataloging.handleBulkModalSubmit}
          onCancel={() => { cataloging.setBulkModal(null); cataloging.setBulkModalValue("") }}
          isUpdating={cataloging.isBulkUpdating}
        />
      )}
    </StaffLayout>
  )
}
