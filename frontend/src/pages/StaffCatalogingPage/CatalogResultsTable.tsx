import React from "react"
import { CatalogItem, CatalogSearchResult } from "../../api/catalog-api"
import { Edit, Trash2, Loader2, ChevronLeft, ChevronRight, Package } from "lucide-react"
import { ITEM_TYPES, ITEM_STATUSES } from "./constants"

interface CatalogResultsTableProps {
  searchResults: CatalogSearchResult | null
  currentPage: number
  isSearching: boolean
  selectedCount: number
  isSelected: (id: number) => boolean
  toggleSelection: (id: number) => void
  setSelectedIds: (ids: number[]) => void
  onEdit: (item: CatalogItem) => void
  onDelete: (item: CatalogItem) => void
  onPageChange: (page: number) => void
}

const getTypeIcon = (type: string) => {
  const f = ITEM_TYPES.find((t) => t.value === type)
  const I = f?.icon || Package
  return <I aria-hidden="true" className="w-4 h-4" />
}

const getStatusBadge = (status: string) => {
  const f = ITEM_STATUSES.find((s) => s.value === status)
  const label = f?.label || status
  const group = f?.group || "Available"
  const c = group === "Available" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
    : group === "Circulation" ? "bg-earth-100 text-brand-accent dark:bg-earth-800/30 dark:text-brand-accent-light"
    : group === "Acquisitions" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
    : group === "Lost" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
    : group === "Collection" ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400"
    : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
  return <span className={`px-2 py-0.5 text-xs font-medium rounded ${c}`}>{label}</span>
}

const CatalogResultsTable: React.FC<CatalogResultsTableProps> = ({
  searchResults,
  currentPage,
  isSearching,
  selectedCount,
  isSelected,
  toggleSelection,
  setSelectedIds,
  onEdit,
  onDelete,
  onPageChange,
}) => {
  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-brand-cream dark:bg-brand-surface/50">
            <tr>
              <th className="px-4 py-3 text-left w-10">
                <input type="checkbox"
                  checked={searchResults?.items.length === selectedCount && selectedCount > 0}
                  onChange={(e) => {
                    if (e.target.checked && searchResults) {
                      setSelectedIds(searchResults.items.map(i => i.id))
                    } else {
                      setSelectedIds([])
                    }
                  }}
                  className="rounded border-brand-border dark:border-earth-700"
                />
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Title</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Author</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Type</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">ISBN/Barcode</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-brand-dark/70 dark:text-brand-cream/80 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border dark:divide-earth-700">
            {isSearching ? (
              <tr><td colSpan={7} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent mx-auto" /></td></tr>
            ) : !searchResults || searchResults.items.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-brand-dark/70 dark:text-brand-cream/70">No items found</td></tr>
            ) : searchResults.items.map((item) => (
              <tr key={item.id} className={`hover:bg-brand-cream dark:hover:bg-brand-surface/30 ${isSelected(item.id) ? 'bg-brand-accent/5 dark:bg-brand-accent/10' : ''}`}>
                <td className="px-4 py-3">
                  <input type="checkbox" checked={isSelected(item.id)} onChange={() => toggleSelection(item.id)}
                    className="rounded border-brand-border dark:border-earth-700" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {item.cover_url && (
                      <img src={item.cover_url} alt={`Cover of ${item.title}`} className="w-8 h-10 object-cover rounded shadow-sm" />
                    )}
                    <div>
                      <p className="font-medium text-brand-dark dark:text-brand-cream truncate max-w-xs">{item.title}</p>
                      {item.publication_year && <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{item.publication_year}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-brand-dark/70 dark:text-brand-cream/80 truncate max-w-xs">{item.author || "-"}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 text-brand-dark/70 dark:text-brand-cream/80">
                    {getTypeIcon(item.item_type)}
                    <span className="text-sm">{ITEM_TYPES.find((t) => t.value === item.item_type)?.label || item.item_type}</span>
                  </div>
                </td>
                <td className="px-4 py-3">{getStatusBadge(item.status)}</td>
                <td className="px-4 py-3 font-mono text-sm text-brand-dark/70 dark:text-brand-cream/70">{item.isbn || item.barcode || "-"}</td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => onEdit(item)} className="p-2 text-brand-dark/70 hover:text-brand-accent dark:text-brand-cream/70 dark:hover:text-brand-accent hover:bg-brand-cream dark:hover:bg-brand-dark/20 rounded-xl" title="Edit">
                      <Edit aria-hidden="true" className="w-4 h-4" />
                    </button>
                    <button onClick={() => onDelete(item)} className="p-2 text-brand-dark/70 hover:text-red-600 dark:text-brand-cream/70 dark:hover:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-xl" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {searchResults && searchResults.pages > 1 && (
        <div className="px-4 py-3 border-t border-brand-border dark:border-earth-700 flex items-center justify-between">
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Page {currentPage} of {searchResults.pages} ({searchResults.total} items)</p>
          <div className="flex items-center gap-2">
            <button onClick={() => onPageChange(currentPage - 1)} disabled={currentPage <= 1} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 disabled:opacity-50 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg">
              <ChevronLeft aria-hidden="true" className="w-5 h-5" />
            </button>
            <button onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= searchResults.pages} className="p-2 text-brand-dark/70 dark:text-brand-cream/70 disabled:opacity-50 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg">
              <ChevronRight aria-hidden="true" className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default CatalogResultsTable
