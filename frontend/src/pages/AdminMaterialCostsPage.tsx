/**
 * Admin Material Costs Management Page
 *
 * Provides administrative interface for:
 * - Dashboard with cost overview and statistics
 * - Managing material cost entries (CRUD)
 * - Managing cost categories
 * - Cost comparison reports and analytics
 * - Data export functionality
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  DollarSign,
  Plus,
  BarChart3,
  FolderOpen,
  FileText,
  Edit,
  Trash2,
  Search,
  RefreshCw,
  Download,
  Eye,
  EyeOff,
  CheckCircle,
  TrendingUp,
  Layers,
  History,
  ExternalLink,
  X,
  Save,
} from 'lucide-react'
import toast from 'react-hot-toast'

import { AdminShell } from '../components/shells'
import { useAuth } from '../contexts/AuthContext'
import {
  getMaterialCostDashboard,
  getAdminMaterialCosts,
  getMaterialCostCategories,
  createMaterialCostEntry,
  updateMaterialCostEntry,
  deleteMaterialCostEntry,
  toggleMaterialCostStatus,
  createMaterialCostCategory,
  updateMaterialCostCategory,
  deleteMaterialCostCategory,
  generateComparisonReport,
  exportCostData,
  getCostTrends,
  formatCostRange,
  calculateTotalCost,
  VALUE_RATING_COLORS,
  type MaterialCostEntry,
  type MaterialCostEntryCreate,
  type MaterialCostCategory,
} from '../api/material-cost-admin-api'
import { useTranslation} from '@/i18n'
import ConfirmDialog from "@/components/ConfirmDialog"
import { clean } from '@/lib/utils'
import { t } from '@/i18n'

type TabType = 'dashboard' | 'costs' | 'categories' | 'reports'

export default function AdminMaterialCostsPage(): React.ReactElement {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<number | ''>('')
  const [showInactive, setShowInactive] = useState(false)

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'

  const tabs = [
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: BarChart3 },
    { id: 'costs' as TabType, label: 'Cost Entries', icon: DollarSign },
    { id: 'categories' as TabType, label: 'Categories', icon: FolderOpen },
    { id: 'reports' as TabType, label: 'Reports', icon: FileText },
  ]

  return (
    <AdminShell
      title="Material Cost Administration"
      subtitle="Manage material cost data for the public transparency tool."
      icon={<DollarSign className="h-8 w-8 text-amber-600" />}
    >
      {/* Tabs */}
      <div className="border-b border-earth-200 dark:border-earth-700 mb-6">
        <nav className="flex gap-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-amber-600 text-amber-600'
                  : 'border-transparent text-earth-600 hover:text-earth-700 dark:text-earth-300 dark:hover:text-earth-200'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && <DashboardTab />}

      {/* Cost Entries Tab */}
      {activeTab === 'costs' && (
        <CostEntriesTab
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          showInactive={showInactive}
          setShowInactive={setShowInactive}
          isAdmin={isAdmin}
        />
      )}

      {/* Categories Tab */}
      {activeTab === 'categories' && <CategoriesTab isAdmin={isAdmin} />}

      {/* Reports Tab */}
      {activeTab === 'reports' && <ReportsTab />}
    </AdminShell>
  )
}

// ============ DASHBOARD TAB ============

function DashboardTab(): React.ReactElement {
  const { data: dashboard, isLoading } = useQuery({
    queryKey: ['material-cost-dashboard'],
    queryFn: getMaterialCostDashboard,
  })

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw className="h-8 w-8 text-amber-600 motion-safe:animate-spin" />
      </div>
    )
  }

  if (!dashboard) {
    return (
      <div className="text-center py-12 text-earth-600 dark:text-earth-300">
        Unable to load dashboard data.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Categories"
          value={dashboard.total_categories}
          icon={FolderOpen}
          color="blue"
        />
        <StatCard
          title="Total Formats"
          value={dashboard.total_formats}
          icon={Layers}
          color="purple"
        />
        <StatCard
          title="Active Formats"
          value={dashboard.active_formats}
          icon={CheckCircle}
          color="green"
        />
        <StatCard
          title="Avg Initial Cost"
          value={`$${parseFloat(dashboard.avg_total_initial_cost).toFixed(2)}`}
          icon={DollarSign}
          color="amber"
        />
      </div>

      {/* Cost Distribution by Category */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
        <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-amber-600" />
          Cost Distribution by Category
        </h3>
        <div className="space-y-4">
          {dashboard.formats_by_category.map((cat) => (
            <div key={cat.category_name} className="flex items-center gap-4">
              <div className="w-32 text-sm text-earth-600 dark:text-earth-300">
                {cat.category_name}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-earth-200 dark:bg-earth-700 rounded-full h-4">
                    <div
                      className="bg-amber-500 h-4 rounded-full"
                      style={{
                        width: `${Math.min((parseFloat(cat.avg_cost) / 100) * 100, 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-medium text-earth-900 dark:text-white w-20 text-right">
                    ${parseFloat(cat.avg_cost).toFixed(2)}
                  </span>
                </div>
              </div>
              <span className="text-sm text-earth-600 dark:text-earth-300 w-16">
                {cat.format_count} formats
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
        <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4">
          Quick Actions
        </h3>
        <div className="flex flex-wrap gap-3">
          <a
            href="/transparency/material-costs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light rounded-lg hover:bg-earth-100 dark:hover:bg-earth-800/30 transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            View Public Page
          </a>
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors">
            <Download className="h-4 w-4" />
            Export Data
          </button>
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors">
            <History className="h-4 w-4" />
            View Audit Log
          </button>
        </div>
      </div>

      {/* Last Updated */}
      <div className="text-sm text-earth-600 dark:text-earth-300">
        Last updated: {new Date(dashboard.last_updated).toLocaleDateString()}
      </div>
    </div>
  )
}

interface StatCardProps {
  title: string
  value: number | string
  icon: React.ElementType
  color: 'green' | 'blue' | 'amber' | 'purple' | 'red'
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps): React.ReactElement {
  const colorClasses = {
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
    blue: 'bg-earth-50 dark:bg-earth-800/20 text-lsc-orange dark:text-lsc-orange-light',
    amber: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
    red: 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400',
  }

  return (
    <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-earth-600 dark:text-earth-300">{title}</p>
          <p className="text-2xl font-bold text-earth-900 dark:text-white">{value}</p>
        </div>
      </div>
    </div>
  )
}

// ============ COST ENTRIES TAB ============

interface CostEntriesTabProps {
  searchQuery: string
  setSearchQuery: (value: string) => void
  categoryFilter: number | ''
  setCategoryFilter: (value: number | '') => void
  showInactive: boolean
  setShowInactive: (value: boolean) => void
  isAdmin: boolean
}

function CostEntriesTab({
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

  // Fetch categories for filter
  const { data: categories } = useQuery({
    queryKey: ['material-cost-categories'],
    queryFn: getMaterialCostCategories,
  })

  // Fetch cost entries
  const { data: costsData, isLoading } = useQuery({
    queryKey: ['admin-material-costs', categoryFilter, showInactive, searchQuery],
    queryFn: () =>
      getAdminMaterialCosts(clean({
        ...(categoryFilter ? { category_id: categoryFilter } : {}),
        is_active: showInactive ? undefined : true,
        ...(searchQuery ? { search: searchQuery } : {}),
      })),
  })

  // Delete mutation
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

  // Toggle status mutation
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
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-earth-600 dark:text-earth-300" />
          <input
            type="text"
            placeholder={t('placeholder.adminMaterialCosts.searchCostEntries')}
            aria-label={t('aria.adminMaterialCosts.searchCostEntries')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value ? parseInt(e.target.value) : '')}
          className="px-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
        >
          <option value="">All Categories</option>
          {categories?.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-earth-600 dark:text-earth-300">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
            className="rounded border-earth-300 dark:border-earth-500"
          />
          Show Inactive
        </label>
        <button
          onClick={() => setShowCreateForm(true)}
          className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-lg flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Entry
        </button>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <RefreshCw className="h-8 w-8 text-amber-600 motion-safe:animate-spin" />
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 overflow-hidden">
          <table className="w-full">
            <thead className="bg-earth-50 dark:bg-earth-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
                  Format
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
                  Acquisition Cost
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
                  Total Initial
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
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
                        <DollarSign className="h-5 w-5 text-earth-600 dark:text-earth-300" />
                        <div>
                          <p className="font-medium text-earth-900 dark:text-white">
                            {cost.format_name}
                          </p>
                          <p className="text-sm text-earth-600 dark:text-earth-300">
                            {cost.format_type}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm text-earth-600 dark:text-earth-300">
                      {cost.category_name}
                    </td>
                    <td className="px-4 py-4 text-sm text-earth-900 dark:text-white">
                      {formatCostRange(cost.acquisition_cost_low, cost.acquisition_cost_high)}
                    </td>
                    <td className="px-4 py-4 text-sm font-medium text-amber-600 dark:text-amber-400">
                      ${totalCost.low.toFixed(2)} - ${totalCost.high.toFixed(2)}
                    </td>
                    <td className="px-4 py-4">
                      <button
                        onClick={() =>
                          toggleMutation.mutate({ id: cost.id, isActive: !cost.is_active })
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded ${
                          cost.is_active
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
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
                          className="p-2 text-earth-600 dark:text-earth-300 hover:text-lsc-orange"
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
                            className="p-2 text-earth-600 dark:text-earth-300 hover:text-red-600"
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
            <div className="text-center py-12 text-earth-600 dark:text-earth-300">
              No cost entries found.
            </div>
          )}
        </div>
      )}

      {/* Edit/Create Modal */}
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

// ============ COST ENTRY FORM ============

interface CostEntryFormProps {
  entry: MaterialCostEntry | null
  categories: MaterialCostCategory[]
  onClose: () => void
}

function CostEntryForm({ entry, categories, onClose }: CostEntryFormProps): React.ReactElement {
  const { t } = useTranslation();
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
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-earth-200 dark:border-earth-700">
          <h2 className="text-xl font-bold text-earth-900 dark:text-white">
            {entry ? 'Edit Cost Entry' : 'Create Cost Entry'}
          </h2>
          <button onClick={onClose} className="text-earth-600 hover:text-earth-600 dark:text-earth-300 dark:hover:text-earth-300">
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Format Type (slug)
              </label>
              <input
                type="text"
                value={formData.format_type}
                onChange={(e) => setFormData({ ...formData, format_type: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                placeholder={t('placeholder.adminMaterialCosts.egPrintbook')}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Format Name (display)
              </label>
              <input
                type="text"
                value={formData.format_name}
                onChange={(e) => setFormData({ ...formData, format_name: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                placeholder={t('placeholder.adminMaterialCosts.egPrintBookHardcover')}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Category
              </label>
              <select
                value={formData.category_id}
                onChange={(e) => setFormData({ ...formData, category_id: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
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
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Simultaneous Users
              </label>
              <input
                type="text"
                value={formData.simultaneous_users}
                onChange={(e) => setFormData({ ...formData, simultaneous_users: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                placeholder={t('placeholder.adminMaterialCosts.eg1OrUnlimited')}
              />
            </div>
          </div>

          {/* Cost Ranges */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-earth-900 dark:text-white">Cost Ranges</h3>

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

          {/* Additional Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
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
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                placeholder={t('admin.adminMaterialCosts.leaveBlankForDigital')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
                Licensing Model
              </label>
              <input
                type="text"
                value={formData.licensing_model || ''}
                onChange={(e) => setFormData({ ...formData, licensing_model: e.target.value })}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                placeholder={t('placeholder.adminMaterialCosts.egOneCopyoneUser')}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1">
              Environmental Notes
            </label>
            <textarea
              value={formData.environmental_notes || ''}
              onChange={(e) => setFormData({ ...formData, environmental_notes: e.target.value })}
              className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
              rows={2}
              placeholder={t('admin.adminMaterialCosts.environmentalConsiderationsForThisFormat')}
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-earth-200 dark:border-earth-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-earth-700 dark:text-earth-300 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-lg flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {entry ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface CostRangeInputProps {
  label: string
  lowValue: string
  highValue: string
  onLowChange: (value: string) => void
  onHighChange: (value: string) => void
}

function CostRangeInput({
  label,
  lowValue,
  highValue,
  onLowChange,
  onHighChange,
}: CostRangeInputProps): React.ReactElement {
  return (
    <div className="flex items-center gap-4">
      <label className="w-40 text-sm font-medium text-earth-700 dark:text-earth-300">{label}</label>
      <div className="flex items-center gap-2 flex-1">
        <span className="text-earth-600 dark:text-earth-300">$</span>
        <input
          type="number"
          step="0.01"
          min="0"
          value={lowValue}
          onChange={(e) => onLowChange(e.target.value)}
          className="w-24 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
        />
        <span className="text-earth-600 dark:text-earth-300">to</span>
        <span className="text-earth-600 dark:text-earth-300">$</span>
        <input
          type="number"
          step="0.01"
          min="0"
          value={highValue}
          onChange={(e) => onHighChange(e.target.value)}
          className="w-24 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
        />
      </div>
    </div>
  )
}

// ============ CATEGORIES TAB ============

interface CategoriesTabProps {
  isAdmin: boolean
}

function CategoriesTab({ isAdmin }: CategoriesTabProps): React.ReactElement {
  const { t } = useTranslation();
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
        <RefreshCw className="h-8 w-8 text-amber-600 motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <p className="text-earth-600 dark:text-earth-300">
          Manage material cost categories displayed on the public transparency page.
        </p>
        <button
          onClick={() => setShowCreateForm(true)}
          className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-medium rounded-lg flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      {/* Create Form */}
      {showCreateForm && (
        <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
          <h3 className="font-medium text-amber-800 dark:text-amber-200 mb-3">New Category</h3>
          <div className="flex flex-col md:flex-row gap-4">
            <input
              type="text"
              placeholder={t('placeholder.adminMaterialCosts.categoryName')}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="flex-1 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
            />
            <input
              type="text"
              placeholder={t('placeholder.adminMaterialCosts.description')}
              value={newCategoryDescription}
              onChange={(e) => setNewCategoryDescription(e.target.value)}
              className="flex-1 px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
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
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg disabled:opacity-50"
              >
                Create
              </button>
              <button
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-earth-600 dark:text-earth-300 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories?.map((category) => (
          <div
            key={category.id}
            className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4"
          >
            {editingCategory?.id === category.id ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={editingCategory.name}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
                />
                <input
                  type="text"
                  value={editingCategory.description}
                  onChange={(e) =>
                    setEditingCategory({ ...editingCategory, description: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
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
                    className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-sm rounded"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingCategory(null)}
                    className="px-3 py-1 text-earth-600 dark:text-earth-300 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 text-sm rounded"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                      <FolderOpen className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <h3 className="font-medium text-earth-900 dark:text-white">
                        {category.name}
                      </h3>
                      <p className="text-sm text-earth-600 dark:text-earth-300">
                        {category.format_count} formats
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setEditingCategory(category)}
                      className="p-1 text-earth-600 dark:text-earth-300 hover:text-lsc-orange"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    {isAdmin && category.format_count === 0 && (
                      <button
                        onClick={() => {
                          setPendingAction(() => () => deleteMutation.mutate(category.id))
                          setConfirmOpen(true)
                        }}
                        className="p-1 text-earth-600 dark:text-earth-300 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-sm text-earth-600 dark:text-earth-300">
                  {category.description}
                </p>
              </>
            )}
          </div>
        ))}
      </div>

      {(!categories || categories.length === 0) && (
        <div className="text-center py-12 text-earth-600 dark:text-earth-300">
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

// ============ REPORTS TAB ============

function ReportsTab(): React.ReactElement {
  const [selectedReport, setSelectedReport] = useState<'comparison' | 'trends' | null>(null)

  const { data: comparisonReport, isLoading: comparisonLoading } = useQuery({
    queryKey: ['material-cost-comparison-report'],
    queryFn: () => generateComparisonReport(),
    enabled: selectedReport === 'comparison',
  })

  const { data: trendsData, isLoading: trendsLoading } = useQuery({
    queryKey: ['material-cost-trends'],
    queryFn: () => getCostTrends(),
    enabled: selectedReport === 'trends',
  })

  const handleExport = async (format: 'csv' | 'xlsx' | 'json') => {
    try {
      const blob = await exportCostData(format)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `material-costs.${format}`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(t('toast.adminMaterialCosts.exportedAsTouppercase', { toUpperCase: format.toUpperCase() }))
    } catch {
      toast.error(t('toast.adminMaterialCosts.exportFailed'))
    }
  }

  return (
    <div className="space-y-6">
      {/* Export Options */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
        <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
          <Download className="h-5 w-5 text-amber-600" />
          Export Data
        </h3>
        <p className="text-earth-600 dark:text-earth-300 mb-4">
          Download material cost data in various formats for external analysis or backup.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => handleExport('csv')}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={() => handleExport('xlsx')}
            className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export Excel
          </button>
          <button
            onClick={() => handleExport('json')}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Report Selection */}
      <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
        <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-amber-600" />
          Generate Reports
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => setSelectedReport('comparison')}
            className={`p-4 rounded-lg border-2 text-left transition-colors ${
              selectedReport === 'comparison'
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20'
                : 'border-earth-200 dark:border-earth-700 hover:border-amber-300 dark:hover:border-amber-700'
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <FileText className="h-5 w-5 text-amber-600" />
              <h4 className="font-medium text-earth-900 dark:text-white">
                Cost Comparison Report
              </h4>
            </div>
            <p className="text-sm text-earth-600 dark:text-earth-300">
              Compare costs across all formats with value ratings and cost-per-use estimates.
            </p>
          </button>

          <button
            onClick={() => setSelectedReport('trends')}
            className={`p-4 rounded-lg border-2 text-left transition-colors ${
              selectedReport === 'trends'
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20'
                : 'border-earth-200 dark:border-earth-700 hover:border-amber-300 dark:hover:border-amber-700'
            }`}
          >
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="h-5 w-5 text-amber-600" />
              <h4 className="font-medium text-earth-900 dark:text-white">Cost Trends</h4>
            </div>
            <p className="text-sm text-earth-600 dark:text-earth-300">
              Track cost changes over time by category and format type.
            </p>
          </button>
        </div>
      </div>

      {/* Comparison Report */}
      {selectedReport === 'comparison' && (
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 overflow-hidden">
          <div className="p-4 border-b border-earth-200 dark:border-earth-700">
            <h3 className="font-semibold text-earth-900 dark:text-white">
              Cost Comparison Report
            </h3>
            {comparisonReport && (
              <p className="text-sm text-earth-600 dark:text-earth-300">
                Generated: {new Date(comparisonReport.generated_at).toLocaleString()}
              </p>
            )}
          </div>

          {comparisonLoading ? (
            <div className="flex justify-center py-12">
              <RefreshCw className="h-8 w-8 text-amber-600 motion-safe:animate-spin" />
            </div>
          ) : comparisonReport ? (
            <table className="w-full">
              <thead className="bg-earth-50 dark:bg-earth-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">
                    Format
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">
                    Category
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">
                    Total Cost Range
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">
                    Cost/Use Est.
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase">
                    Value Rating
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                {comparisonReport.data.map((item, idx) => (
                  <tr key={idx} className="hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700/50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-earth-900 dark:text-white">
                        {item.format_name}
                      </p>
                      <p className="text-xs text-earth-600 dark:text-earth-300">
                        {item.format_type}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-sm text-earth-600 dark:text-earth-300">
                      {item.category}
                    </td>
                    <td className="px-4 py-3 text-sm text-earth-900 dark:text-white">
                      {formatCostRange(item.total_cost_low, item.total_cost_high)}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-amber-600 dark:text-amber-400">
                      ${parseFloat(item.cost_per_use_estimate).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-1 text-xs font-medium rounded ${
                          VALUE_RATING_COLORS[item.value_rating]
                        }`}
                      >
                        {item.value_rating.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-12 text-earth-600 dark:text-earth-300">No data available</div>
          )}
        </div>
      )}

      {/* Trends Report */}
      {selectedReport === 'trends' && (
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6">
          <h3 className="font-semibold text-earth-900 dark:text-white mb-4">
            Cost Trends Over Time
          </h3>

          {trendsLoading ? (
            <div className="flex justify-center py-12">
              <RefreshCw className="h-8 w-8 text-amber-600 motion-safe:animate-spin" />
            </div>
          ) : trendsData && trendsData.length > 0 ? (
            <div className="space-y-4">
              {trendsData.map((trend, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-4 bg-earth-50 dark:bg-earth-700 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-earth-900 dark:text-white">{trend.category}</p>
                    <p className="text-sm text-earth-600 dark:text-earth-300">{trend.period}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-amber-600 dark:text-amber-400">
                      Avg: ${parseFloat(trend.avg_acquisition_cost).toFixed(2)}
                    </p>
                    <p className="text-sm text-earth-600 dark:text-earth-300">
                      {trend.format_count} formats
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-earth-600 dark:text-earth-300">
              No trend data available. Cost data history will appear here once tracked over time.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
