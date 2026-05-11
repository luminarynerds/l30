/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  DollarSign,
  Plus,
  Search,
  RefreshCw,
  Eye,
  EyeOff,
  Edit,
  Trash2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getAdminMaterialCosts,
  getMaterialCostCategories,
  deleteMaterialCostEntry,
  toggleMaterialCostStatus,
  formatCostRange,
  calculateTotalCost,
  type MaterialCostEntry,
} from '../../api/material-cost-admin-api'
import { useTranslation } from '@/i18n'
import ConfirmDialog from '@/components/ConfirmDialog'
import { clean } from '@/lib/utils'
import { CostEntryForm } from './CostEntryForm'

interface CostEntriesTabProps {
  searchQuery: string
  setSearchQuery: (value: string) => void
  categoryFilter: number | ''
  setCategoryFilter: (value: number | '') => void
  showInactive: boolean
  setShowInactive: (value: boolean) => void
  isAdmin: boolean
}

export function CostEntriesTab({
  searchQuery,
  setSearchQuery,
  categoryFilter,
  setCategoryFilter,
  showInactive,
  setShowInactive,
  isAdmin,
}: CostEntriesTabProps): React.ReactElement {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [editingEntry, setEditingEntry] = useState<MaterialCostEntry | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)

  const { data: categories } = useQuery({
    queryKey: ['material-cost-categories'],
    queryFn: getMaterialCostCategories,
  })

  const { data: costsData, isLoading } = useQuery({
    queryKey: ['admin-material-costs', categoryFilter, showInactive, searchQuery],
    queryFn: () =>
      getAdminMaterialCosts(clean({
        ...(categoryFilter ? { category_id: categoryFilter } : {}),
        is_active: showInactive ? undefined : true,
        ...(searchQuery ? { search: searchQuery } : {}),
      })),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteMaterialCostEntry,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-material-costs'] })
      queryClient.invalidateQueries({ queryKey: ['material-cost-dashboard'] })
      toast.success(t('toast.adminMaterialCosts.costEntryDeleted'))
    },
    onError: () => {
      toast.error(t('admin.adminMaterialCosts.failedToDeleteCostEntry'))
    },
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      toggleMaterialCostStatus(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-material-costs'] })
      toast.success(t('toast.adminMaterialCosts.statusUpdated'))
    },
    onError: () => {
      toast.error(t('admin.adminMaterialCosts.failedToUpdateStatus'))
    },
  })

  const filteredCosts = costsData?.items.filter((cost) =>
    cost.format_name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          <input
            type="text"
            placeholder={t('placeholder.adminMaterialCosts.searchCostEntries')}
            aria-label={t('aria.adminMaterialCosts.searchCostEntries')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value ? parseInt(e.target.value) : '')}
          className="px-4 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
        >
          <option value="">All Categories</option>
          {categories?.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
            className="rounded border-lsc-border dark:border-earth-700"
          />
          Show Inactive
        </label>
        <button
          onClick={() => setShowCreateForm(true)}
          className="px-4 py-2 bg-status-warning-600 hover:bg-status-warning-700 text-white font-medium rounded-lg flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Entry
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <RefreshCw className="h-8 w-8 text-status-warning-600 motion-safe:animate-spin" />
        </div>
      ) : (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 overflow-hidden">
          <table className="w-full">
            <thead className="bg-earth-50 dark:bg-earth-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                  Format
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                  Acquisition Cost
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                  Total Initial
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
              {filteredCosts?.map((cost) => {
                const totalCost = calculateTotalCost(cost)
                return (
                  <tr key={cost.id} className="hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700/50">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <DollarSign className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {cost.format_name}
                          </p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                            {cost.format_type}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      {cost.category_name}
                    </td>
                    <td className="px-4 py-4 text-sm text-lsc-dark dark:text-lsc-cream">
                      {formatCostRange(cost.acquisition_cost_low, cost.acquisition_cost_high)}
                    </td>
                    <td className="px-4 py-4 text-sm font-medium text-status-warning-600 dark:text-status-warning-400">
                      ${totalCost.low.toFixed(2)} - ${totalCost.high.toFixed(2)}
                    </td>
                    <td className="px-4 py-4">
                      <button
                        onClick={() =>
                          toggleMutation.mutate({ id: cost.id, isActive: !cost.is_active })
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${
                          cost.is_active
                            ? 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-400'
                            : 'bg-earth-100 text-earth-800 dark:bg-earth-700 dark:text-earth-300'
                        }`}
                      >
                        {cost.is_active ? (
                          <>
                            <Eye className="h-3 w-3" /> Active
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" /> Inactive
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setEditingEntry(cost)}
                          className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-rose"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => {
                              setPendingAction(() => () => deleteMutation.mutate(cost.id))
                              setConfirmOpen(true)
                            }}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-status-danger-600"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {filteredCosts?.length === 0 && (
            <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
              No cost entries found.
            </div>
          )}
        </div>
      )}

      {(editingEntry || showCreateForm) && (
        <CostEntryForm
          entry={editingEntry}
          categories={categories || []}
          onClose={() => {
            setEditingEntry(null)
            setShowCreateForm(false)
          }}
        />
      )}
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete this cost entry?"
        message="This cannot be undone."
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={() => { pendingAction?.(); setConfirmOpen(false); setPendingAction(null) }}
        onCancel={() => { setConfirmOpen(false); setPendingAction(null) }}
      />
    </div>
  )
}
