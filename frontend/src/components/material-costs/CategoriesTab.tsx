/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { FolderOpen, Plus, Edit, Trash2, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getMaterialCostCategories,
  createMaterialCostCategory,
  updateMaterialCostCategory,
  deleteMaterialCostCategory,
  type MaterialCostCategory,
} from '../../api/material-cost-admin-api'
import { useTranslation } from '@/i18n'
import ConfirmDialog from '@/components/ConfirmDialog'

interface CategoriesTabProps {
  isAdmin: boolean
}

export function CategoriesTab({ isAdmin }: CategoriesTabProps): React.ReactElement {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [editingCategory, setEditingCategory] = useState<MaterialCostCategory | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryDescription, setNewCategoryDescription] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)

  const { data: categories, isLoading } = useQuery({
    queryKey: ['material-cost-categories'],
    queryFn: getMaterialCostCategories,
  })

  const createMutation = useMutation({
    mutationFn: createMaterialCostCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material-cost-categories'] })
      toast.success(t('toast.adminMaterialCosts.categoryCreated'))
      setShowCreateForm(false)
      setNewCategoryName('')
      setNewCategoryDescription('')
    },
    onError: () => {
      toast.error(t('admin.adminMaterialCosts.failedToCreateCategory'))
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<{ name: string; description: string }> }) =>
      updateMaterialCostCategory(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material-cost-categories'] })
      toast.success(t('toast.adminMaterialCosts.categoryUpdated'))
      setEditingCategory(null)
    },
    onError: () => {
      toast.error(t('admin.adminMaterialCosts.failedToUpdateCategory'))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteMaterialCostCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material-cost-categories'] })
      toast.success(t('toast.adminMaterialCosts.categoryDeleted'))
    },
    onError: () => {
      toast.error(t('admin.adminMaterialCosts.failedToDeleteCategoryMay'))
    },
  })

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw className="h-8 w-8 text-status-warning-600 motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Manage material cost categories displayed on the public transparency page.
        </p>
        <button
          onClick={() => setShowCreateForm(true)}
          className="px-4 py-2 bg-status-warning-600 hover:bg-status-warning-700 text-white font-medium rounded-lg flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      {showCreateForm && (
        <div className="bg-status-warning-50 dark:bg-status-warning-900/20 rounded-lg p-4 border border-status-warning-200 dark:border-status-warning-800">
          <h3 className="font-medium text-status-warning-800 dark:text-status-warning-200 mb-3">New Category</h3>
          <div className="flex flex-col md:flex-row gap-4">
            <input
              type="text"
              placeholder={t('placeholder.adminMaterialCosts.categoryName')}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="flex-1 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
            />
            <input
              type="text"
              placeholder={t('placeholder.adminMaterialCosts.description')}
              value={newCategoryDescription}
              onChange={(e) => setNewCategoryDescription(e.target.value)}
              className="flex-1 px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
            />
            <div className="flex gap-2">
              <button
                onClick={() =>
                  createMutation.mutate({
                    name: newCategoryName,
                    description: newCategoryDescription,
                  })
                }
                disabled={!newCategoryName}
                className="px-4 py-2 bg-status-warning-600 hover:bg-status-warning-700 text-white rounded-lg disabled:opacity-50"
              >
                Create
              </button>
              <button
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories?.map((category) => (
          <div
            key={category.id}
            className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-4"
          >
            {editingCategory?.id === category.id ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={editingCategory.name}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
                <input
                  type="text"
                  value={editingCategory.description}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, description: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      updateMutation.mutate({
                        id: editingCategory.id,
                        data: {
                          name: editingCategory.name,
                          description: editingCategory.description,
                        },
                      })
                    }
                    className="px-3 py-1 bg-status-success-600 hover:bg-status-success-700 text-white text-sm rounded"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingCategory(null)}
                    className="px-3 py-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 text-sm rounded"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-status-warning-100 dark:bg-status-warning-900/30 rounded-lg">
                      <FolderOpen className="h-5 w-5 text-status-warning-600 dark:text-status-warning-400" />
                    </div>
                    <div>
                      <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                        {category.name}
                      </h3>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {category.format_count} formats
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setEditingCategory(category)}
                      className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-rose"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    {isAdmin && category.format_count === 0 && (
                      <button
                        onClick={() => {
                          setPendingAction(() => () => deleteMutation.mutate(category.id))
                          setConfirmOpen(true)
                        }}
                        className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-status-danger-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {category.description}
                </p>
              </>
            )}
          </div>
        ))}
      </div>

      {(!categories || categories.length === 0) && (
        <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
          No categories configured.
        </div>
      )}
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete this category?"
        message="This cannot be undone."
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={() => { pendingAction?.(); setConfirmOpen(false); setPendingAction(null) }}
        onCancel={() => { setConfirmOpen(false); setPendingAction(null) }}
      />
    </div>
  )
}
