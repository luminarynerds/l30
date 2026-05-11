/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { X, Save } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  createMaterialCostEntry,
  updateMaterialCostEntry,
  type MaterialCostEntry,
  type MaterialCostEntryCreate,
  type MaterialCostCategory,
} from '../../api/material-cost-admin-api'
import { useTranslation } from '@/i18n'
import { CostRangeInput } from './CostRangeInput'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

interface CostEntryFormProps {
  entry: MaterialCostEntry | null
  categories: MaterialCostCategory[]
  onClose: () => void
}

export function CostEntryForm({ entry, categories, onClose }: CostEntryFormProps): React.ReactElement {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState({
    format_type: entry?.format_type || '',
    format_name: entry?.format_name || '',
    category_id: entry?.category_id || (categories[0]?.id || 0),
    acquisition_cost_low: entry?.acquisition_cost_low || '0.00',
    acquisition_cost_high: entry?.acquisition_cost_high || '0.00',
    acquisition_cost_unit: 'per copy',
    acquisition_cost_description: '',
    processing_cost_low: entry?.processing_cost_low || '0.00',
    processing_cost_high: entry?.processing_cost_high || '0.00',
    processing_cost_unit: 'per copy',
    processing_cost_description: '',
    storage_cost_low: entry?.storage_cost_low || '0.00',
    storage_cost_high: entry?.storage_cost_high || '0.00',
    storage_cost_unit: 'per year',
    storage_cost_description: '',
    maintenance_cost_low: entry?.maintenance_cost_low || '0.00',
    maintenance_cost_high: entry?.maintenance_cost_high || '0.00',
    maintenance_cost_unit: 'per year',
    maintenance_cost_description: '',
    typical_lifespan_years: entry?.typical_lifespan_years || null,
    simultaneous_users: entry?.simultaneous_users || '1',
    licensing_model: entry?.licensing_model || '',
    environmental_notes: entry?.environmental_notes || '',
    advantages: [] as string[],
    limitations: [] as string[],
  })

  const createMutation = useMutation({
    mutationFn: createMaterialCostEntry,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-material-costs'] })
      queryClient.invalidateQueries({ queryKey: ['material-cost-dashboard'] })
      toast.success(t('toast.adminMaterialCosts.costEntryCreated'))
      onClose()
    },
    onError: () => {
      toast.error(t('admin.adminMaterialCosts.failedToCreateCostEntry'))
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<MaterialCostEntryCreate> }) =>
      updateMaterialCostEntry(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-material-costs'] })
      toast.success(t('toast.adminMaterialCosts.costEntryUpdated'))
      onClose()
    },
    onError: () => {
      toast.error(t('admin.adminMaterialCosts.failedToUpdateCostEntry'))
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (entry) {
      updateMutation.mutate({ id: entry.id, data: formData })
    } else {
      createMutation.mutate(formData as MaterialCostEntryCreate)
    }
  }

  return (
    <ModalBackdrop onClose={onClose} title="Create Cost Entry">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-lsc-border dark:border-earth-700">
          <h2 className="font-serif text-xl font-bold text-lsc-dark dark:text-lsc-cream">
            {entry ? 'Edit Cost Entry' : 'Create Cost Entry'}
          </h2>
          <button onClick={onClose} className="text-earth-600 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-300">
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Format Type (slug)
              </label>
              <input
                type="text"
                value={formData.format_type}
                onChange={(e) => setFormData({ ...formData, format_type: e.target.value })}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder={t('placeholder.adminMaterialCosts.egPrintbook')}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Format Name (display)
              </label>
              <input
                type="text"
                value={formData.format_name}
                onChange={(e) => setFormData({ ...formData, format_name: e.target.value })}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder={t('placeholder.adminMaterialCosts.egPrintBookHardcover')}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Category
              </label>
              <select
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                required
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Simultaneous Users
              </label>
              <input
                type="text"
                value={formData.simultaneous_users}
                onChange={(e) => setFormData({ ...formData, simultaneous_users: e.target.value })}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder={t('placeholder.adminMaterialCosts.eg1OrUnlimited')}
              />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">Cost Ranges</h3>

            <CostRangeInput
              label="Acquisition Cost"
              lowValue={formData.acquisition_cost_low}
              highValue={formData.acquisition_cost_high}
              onLowChange={(v) => setFormData({ ...formData, acquisition_cost_low: v })}
              onHighChange={(v) => setFormData({ ...formData, acquisition_cost_high: v })}
            />

            <CostRangeInput
              label="Processing Cost"
              lowValue={formData.processing_cost_low}
              highValue={formData.processing_cost_high}
              onLowChange={(v) => setFormData({ ...formData, processing_cost_low: v })}
              onHighChange={(v) => setFormData({ ...formData, processing_cost_high: v })}
            />

            <CostRangeInput
              label="Storage Cost (annual)"
              lowValue={formData.storage_cost_low}
              highValue={formData.storage_cost_high}
              onLowChange={(v) => setFormData({ ...formData, storage_cost_low: v })}
              onHighChange={(v) => setFormData({ ...formData, storage_cost_high: v })}
            />

            <CostRangeInput
              label="Maintenance Cost (annual)"
              lowValue={formData.maintenance_cost_low}
              highValue={formData.maintenance_cost_high}
              onLowChange={(v) => setFormData({ ...formData, maintenance_cost_low: v })}
              onHighChange={(v) => setFormData({ ...formData, maintenance_cost_high: v })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Typical Lifespan (years)
              </label>
              <input
                type="number"
                value={formData.typical_lifespan_years || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    typical_lifespan_years: e.target.value ? parseInt(e.target.value) : null,
                  })
                }
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder={t('admin.adminMaterialCosts.leaveBlankForDigital')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Licensing Model
              </label>
              <input
                type="text"
                value={formData.licensing_model || ''}
                onChange={(e) => setFormData({ ...formData, licensing_model: e.target.value })}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                placeholder={t('placeholder.adminMaterialCosts.egOneCopyoneUser')}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
              Environmental Notes
            </label>
            <textarea
              value={formData.environmental_notes || ''}
              onChange={(e) => setFormData({ ...formData, environmental_notes: e.target.value })}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
              rows={2}
              placeholder={t('admin.adminMaterialCosts.environmentalConsiderationsForThisFormat')}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="px-4 py-2 bg-status-warning-600 hover:bg-status-warning-700 text-white font-medium rounded-lg flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {entry ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  )
}
