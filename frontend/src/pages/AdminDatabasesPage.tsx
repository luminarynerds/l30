/**
 * Admin Database Subscriptions Management Page
 *
 * Allows staff/admin to:
 * - View subscription dashboard with alerts
 * - Manage database subscriptions
 * - Configure proxy settings
 * - Manage vendors
 * - View usage statistics
 */

import { useState } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Database,
  Plus,
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  Building2,
  Settings,
  BarChart3,
  Edit,
  Trash2,
  ExternalLink,
  Search,
  Calendar,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'

import { useAuth } from '../contexts/AuthContext'
import { AdminShell } from '../components/shells'
import {
  getDashboard,
  getSubscriptions,
  getDatabaseVendors,
  getProxyConfigs,
  deleteSubscription,
  createSubscription,
  updateSubscription,
  getCategoryDisplayName,
  type DatabaseSubscription,
  type SubscriptionDashboard,
  type SubscriptionStatus,
  type DatabaseCategory,
  type CreateSubscriptionRequest,
  type DatabaseVendor,
} from '../api/databases-api'
import { useTranslation } from '@/i18n'
import Modal from '../components/ui/Modal'
import {
  AdminTabs,
  StatCard,
  StatGrid,
  StatusBadge,
  CrudTable,
  type StatusTone,
  type CrudTableColumn,
  type CrudTableAction,
} from '@/components/admin'

type TabType = 'dashboard' | 'subscriptions' | 'vendors' | 'proxy'

const subscriptionStatusTone = (status: SubscriptionStatus): StatusTone => {
  switch (status) {
    case 'active':
      return 'success'
    case 'expiring_soon':
    case 'trial':
      return 'warning'
    case 'expired':
      return 'danger'
    default:
      return 'neutral'
  }
}

const CATEGORY_OPTIONS: { value: DatabaseCategory; label: string }[] = [
  { value: 'general_reference', label: 'General Reference' },
  { value: 'academic', label: 'Academic' },
  { value: 'newspapers', label: 'Newspapers' },
  { value: 'magazines', label: 'Magazines' },
  { value: 'ebooks', label: 'E-Books' },
  { value: 'audiobooks', label: 'Audiobooks' },
  { value: 'genealogy', label: 'Genealogy' },
  { value: 'business', label: 'Business' },
  { value: 'legal', label: 'Legal' },
  { value: 'health', label: 'Health & Wellness' },
  { value: 'children', label: 'Children' },
  { value: 'teen', label: 'Teen' },
  { value: 'language_learning', label: 'Language Learning' },
  { value: 'test_prep', label: 'Test Preparation' },
  { value: 'streaming_video', label: 'Streaming Video' },
  { value: 'streaming_music', label: 'Streaming Music' },
  { value: 'diy_crafts', label: 'DIY & Crafts' },
  { value: 'automotive', label: 'Automotive' },
  { value: 'other', label: 'Other' },
]

const inputClasses =
  'w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white'
const labelClasses = 'block text-sm font-medium text-earth-700 dark:text-earth-300 mb-1'

export default function AdminDatabasesPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<SubscriptionStatus | ''>('')
  const [categoryFilter, setCategoryFilter] = useState<DatabaseCategory | ''>('')
  const [editingSub, setEditingSub] = useState<DatabaseSubscription | null>(null)
  const [showSubModal, setShowSubModal] = useState(false)

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'

  const { data: dashboard, isLoading: dashboardLoading } = useQuery({
    queryKey: ['database-dashboard'],
    queryFn: getDashboard,
    enabled: activeTab === 'dashboard',
  })

  const { data: subscriptions, isLoading: subscriptionsLoading } = useQuery({
    queryKey: ['database-subscriptions', statusFilter, categoryFilter],
    queryFn: () =>
      getSubscriptions({
        ...(statusFilter ? { status_filter: statusFilter } : {}),
        ...(categoryFilter ? { category: categoryFilter } : {}),
        include_inactive: true,
      }),
    enabled: activeTab === 'subscriptions',
  })

  const { data: vendors, isLoading: vendorsLoading } = useQuery({
    queryKey: ['database-vendors'],
    queryFn: getDatabaseVendors,
    enabled: activeTab === 'vendors' || activeTab === 'subscriptions',
  })

  const { data: proxyConfigs, isLoading: proxyLoading } = useQuery({
    queryKey: ['proxy-configs'],
    queryFn: getProxyConfigs,
    enabled: activeTab === 'proxy',
  })

  const deleteMutation = useMutation({
    mutationFn: deleteSubscription,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['database-subscriptions'] })
      queryClient.invalidateQueries({ queryKey: ['database-dashboard'] })
      toast.success(t('toast.adminDatabases.subscriptionDeleted'))
    },
    onError: () => {
      toast.error(t('admin.adminDatabases.failedToDeleteSubscription'))
    },
  })

  const filteredSubscriptions = subscriptions?.filter((sub) =>
    sub.name.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const tabs = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: BarChart3 },
    { id: 'subscriptions' as const, label: 'Subscriptions', icon: Database },
    { id: 'vendors' as const, label: 'Vendors', icon: Building2 },
    { id: 'proxy' as const, label: 'Proxy Config', icon: Settings },
  ]

  const handleOpenEdit = (sub: DatabaseSubscription) => {
    setEditingSub(sub)
    setShowSubModal(true)
  }

  const handleOpenCreate = () => {
    setEditingSub(null)
    setShowSubModal(true)
  }

  const handleCloseModal = () => {
    setShowSubModal(false)
    setEditingSub(null)
  }

  return (
    <AdminShell
      title="Database Management"
      subtitle="Manage database subscriptions, vendors, and proxy configuration."
      icon={<Database className="h-8 w-8 text-lsc-orange dark:text-lsc-orange-light" />}
    >
      <div className="mb-6">
        <AdminTabs tabs={tabs} active={activeTab} onChange={setActiveTab} ariaLabel="Database views" />
      </div>

      {activeTab === 'dashboard' && (
        <DashboardTab dashboard={dashboard} isLoading={dashboardLoading} />
      )}

      {activeTab === 'subscriptions' && (
        <SubscriptionsTab
          subscriptions={filteredSubscriptions}
          isLoading={subscriptionsLoading}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          isAdmin={isAdmin}
          onDelete={(id) => deleteMutation.mutate(id)}
          onEdit={handleOpenEdit}
          onCreate={handleOpenCreate}
        />
      )}

      {activeTab === 'vendors' && (
        <VendorsTab vendors={vendors} isLoading={vendorsLoading} isAdmin={isAdmin} />
      )}

      {activeTab === 'proxy' && (
        <ProxyConfigTab configs={proxyConfigs} isLoading={proxyLoading} isAdmin={isAdmin} />
      )}

      <EditSubscriptionModal
        isOpen={showSubModal}
        onClose={handleCloseModal}
        subscription={editingSub}
        vendors={vendors}
      />
    </AdminShell>
  )
}

interface DashboardTabProps {
  dashboard: SubscriptionDashboard | undefined
  isLoading: boolean
}

function DashboardTab({ dashboard, isLoading }: DashboardTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw
          className="h-8 w-8 text-lsc-orange dark:text-lsc-orange-light motion-safe:animate-spin"
          aria-hidden="true"
        />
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
      <StatGrid columns={4}>
        <StatCard
          title="Active Subscriptions"
          value={dashboard.total_active}
          icon={CheckCircle}
          color="green"
        />
        <StatCard
          title="Expiring Soon"
          value={dashboard.total_expiring_soon}
          icon={AlertTriangle}
          color="amber"
        />
        <StatCard title="Expired" value={dashboard.total_expired} icon={Clock} color="red" />
        <StatCard
          title="Total Annual Cost"
          value={`$${parseFloat(dashboard.total_annual_cost).toLocaleString()}`}
          icon={DollarSign}
          color="blue"
        />
      </StatGrid>

      {dashboard.expiring_alerts.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-2 mb-4">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            Subscriptions Requiring Attention ({dashboard.expiring_alerts.length})
          </h3>
          <div className="space-y-3">
            {dashboard.expiring_alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between bg-white dark:bg-earth-800 rounded-lg p-4 border border-amber-100 dark:border-amber-900"
              >
                <div>
                  <h4 className="font-medium text-earth-900 dark:text-white">{alert.name}</h4>
                  <p className="text-sm text-earth-600 dark:text-earth-300">
                    {alert.vendor_name && `${alert.vendor_name} • `}
                    Expires: {new Date(alert.subscription_end).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <StatusBadge
                    label={`${alert.days_until_expiry} days left`}
                    tone={
                      alert.days_until_expiry <= 7
                        ? 'danger'
                        : alert.days_until_expiry <= 30
                          ? 'warning'
                          : 'neutral'
                    }
                    size="sm"
                  />
                  {alert.annual_cost && (
                    <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                      ${parseFloat(alert.annual_cost).toLocaleString()}/year
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

interface SubscriptionsTabProps {
  subscriptions: DatabaseSubscription[] | undefined
  isLoading: boolean
  searchQuery: string
  setSearchQuery: (value: string) => void
  statusFilter: SubscriptionStatus | ''
  setStatusFilter: (value: SubscriptionStatus | '') => void
  categoryFilter: DatabaseCategory | ''
  setCategoryFilter: (value: DatabaseCategory | '') => void
  isAdmin: boolean
  onDelete: (id: number) => void
  onEdit: (sub: DatabaseSubscription) => void
  onCreate: () => void
}

function SubscriptionsTab({
  subscriptions,
  isLoading,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  categoryFilter,
  setCategoryFilter,
  isAdmin,
  onDelete,
  onEdit,
  onCreate,
}: SubscriptionsTabProps): React.ReactElement {
  const { t } = useTranslation()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null)
  const [pendingDeleteName, setPendingDeleteName] = useState('')
  const columns: CrudTableColumn<DatabaseSubscription>[] = [
    {
      key: 'database',
      header: 'Database',
      render: (sub) => (
        <div className="flex items-center gap-3">
          <Database className="h-5 w-5 text-earth-600 dark:text-earth-300" aria-hidden="true" />
          <div>
            <p className="font-medium text-earth-900 dark:text-white">{sub.name}</p>
            <p className="text-sm text-earth-600 dark:text-earth-300">
              {sub.vendor?.name || 'No vendor'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (sub) => (
        <span className="text-earth-600 dark:text-earth-300">
          {getCategoryDisplayName(sub.category)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (sub) => (
        <StatusBadge
          label={sub.status.replace('_', ' ')}
          tone={subscriptionStatusTone(sub.status)}
          size="sm"
        />
      ),
    },
    {
      key: 'expiration',
      header: 'Expiration',
      render: (sub) => (
        <>
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-earth-600 dark:text-earth-300" aria-hidden="true" />
            <span className="text-earth-900 dark:text-white">
              {new Date(sub.subscription_end).toLocaleDateString()}
            </span>
          </div>
          {sub.days_until_expiry <= 60 && sub.days_until_expiry >= 0 && (
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
              {sub.days_until_expiry} days left
            </p>
          )}
        </>
      ),
    },
    {
      key: 'cost',
      header: 'Cost',
      render: (sub) => (
        <span className="text-earth-900 dark:text-white">
          {sub.annual_cost ? `$${parseFloat(sub.annual_cost).toLocaleString()}/yr` : '-'}
        </span>
      ),
    },
  ]

  const actions: CrudTableAction<DatabaseSubscription>[] = [
    {
      label: 'Open',
      icon: ExternalLink as LucideIcon,
      onClick: (sub) => window.open(sub.access_url, '_blank', 'noopener,noreferrer'),
      ariaLabel: (sub) => `Open ${sub.name} in new tab`,
    },
    {
      label: 'Edit',
      icon: Edit as LucideIcon,
      onClick: (sub) => onEdit(sub),
      tone: 'primary',
      ariaLabel: (sub) => `Edit ${sub.name}`,
    },
    ...(isAdmin
      ? [
          {
            label: 'Delete',
            icon: Trash2 as LucideIcon,
            onClick: (sub: DatabaseSubscription) => {
              setPendingDeleteId(sub.id)
              setPendingDeleteName(sub.name)
              setConfirmOpen(true)
            },
            tone: 'danger' as const,
            ariaLabel: (sub: DatabaseSubscription) => `Delete ${sub.name}`,
          },
        ]
      : []),
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-earth-600 dark:text-earth-300"
            aria-hidden="true"
          />
          <input
            type="text"
            placeholder={t('placeholder.adminDatabases.searchSubscriptions')}
            aria-label={t('aria.adminDatabases.searchSubscriptions')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as SubscriptionStatus | '')}
          className="px-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="expiring_soon">Expiring Soon</option>
          <option value="expired">Expired</option>
          <option value="trial">Trial</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as DatabaseCategory | '')}
          className="px-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
        >
          <option value="">All Categories</option>
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onCreate}
          className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-lg flex items-center gap-2"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Subscription
        </button>
      </div>

      <CrudTable
        rows={subscriptions}
        columns={columns}
        actions={actions}
        getRowKey={(sub) => sub.id}
        loading={isLoading}
        emptyLabel="No subscriptions found."
        emptyIcon={Database}
        ariaLabel="Database subscriptions"
      />

      <ConfirmDialog
        isOpen={confirmOpen}
        title={`Delete ${pendingDeleteName}?`}
        message="This subscription will be permanently removed."
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={() => { if (pendingDeleteId !== null) onDelete(pendingDeleteId); setConfirmOpen(false); setPendingDeleteId(null); setPendingDeleteName('') }}
        onCancel={() => { setConfirmOpen(false); setPendingDeleteId(null); setPendingDeleteName('') }}
      />
    </div>
  )
}

// ============ Edit/Create Subscription Modal ============

interface EditSubscriptionModalProps {
  isOpen: boolean
  onClose: () => void
  subscription: DatabaseSubscription | null
  vendors: DatabaseVendor[] | undefined
}

interface SubFormState {
  name: string
  category: DatabaseCategory
  vendor_id: string
  access_url: string
  subscription_start: string
  subscription_end: string
  annual_cost: string
  is_active: boolean
  is_featured: boolean
  notes: string
}

function getInitialFormState(sub: DatabaseSubscription | null): SubFormState {
  if (sub) {
    return {
      name: sub.name,
      category: sub.category,
      vendor_id: sub.vendor_id != null ? String(sub.vendor_id) : '',
      access_url: sub.access_url,
      subscription_start: sub.subscription_start.slice(0, 10),
      subscription_end: sub.subscription_end.slice(0, 10),
      annual_cost: sub.annual_cost ?? '',
      is_active: sub.is_active,
      is_featured: sub.is_featured,
      notes: sub.notes ?? '',
    }
  }
  return {
    name: '',
    category: 'general_reference',
    vendor_id: '',
    access_url: '',
    subscription_start: new Date().toISOString().slice(0, 10),
    subscription_end: '',
    annual_cost: '',
    is_active: true,
    is_featured: false,
    notes: '',
  }
}

function EditSubscriptionModal({
  isOpen,
  onClose,
  subscription,
  vendors,
}: EditSubscriptionModalProps): React.ReactElement | null {
  const queryClient = useQueryClient()
  const isEditMode = subscription !== null
  const [form, setForm] = useState<SubFormState>(() => getInitialFormState(subscription))

  // Reset form when subscription changes
  const [prevSub, setPrevSub] = useState<DatabaseSubscription | null>(subscription)
  if (subscription !== prevSub) {
    setPrevSub(subscription)
    setForm(getInitialFormState(subscription))
  }

  const saveMutation = useMutation({
    mutationFn: (data: Partial<CreateSubscriptionRequest>) => {
      if (isEditMode) {
        return updateSubscription(subscription.id, data)
      }
      return createSubscription(data as CreateSubscriptionRequest)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['database-subscriptions'] })
      queryClient.invalidateQueries({ queryKey: ['database-dashboard'] })
      toast.success(isEditMode ? 'Subscription updated' : 'Subscription created')
      onClose()
    },
    onError: () => {
      toast.error(isEditMode ? 'Failed to update subscription' : 'Failed to create subscription')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: Partial<CreateSubscriptionRequest> = {
      name: form.name,
      category: form.category,
      access_url: form.access_url,
      subscription_start: form.subscription_start,
      subscription_end: form.subscription_end,
      is_active: form.is_active,
      is_featured: form.is_featured,
      ...(form.vendor_id ? { vendor_id: Number(form.vendor_id) } : {}),
      ...(form.annual_cost ? { annual_cost: form.annual_cost } : {}),
      ...(form.notes ? { notes: form.notes } : {}),
    }
    saveMutation.mutate(data)
  }

  const update = (field: keyof SubFormState, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? `Edit ${subscription.name}` : 'Add Subscription'}
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-earth-300 dark:border-earth-500 rounded-lg text-earth-700 dark:text-earth-300 hover:bg-earth-50 dark:hover:bg-earth-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="sub-form"
            disabled={saveMutation.isPending}
            className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-lg disabled:opacity-50"
          >
            {saveMutation.isPending ? 'Saving...' : isEditMode ? 'Save Changes' : 'Create'}
          </button>
        </>
      }
    >
      <form id="sub-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="sub-name" className={labelClasses}>
            Name *
          </label>
          <input
            id="sub-name"
            type="text"
            required
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            className={inputClasses}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sub-category" className={labelClasses}>
              Category
            </label>
            <select
              id="sub-category"
              value={form.category}
              onChange={(e) => update('category', e.target.value)}
              className={inputClasses}
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sub-vendor" className={labelClasses}>
              Vendor
            </label>
            <select
              id="sub-vendor"
              value={form.vendor_id}
              onChange={(e) => update('vendor_id', e.target.value)}
              className={inputClasses}
            >
              <option value="">No vendor</option>
              {vendors?.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="sub-url" className={labelClasses}>
            Access URL *
          </label>
          <input
            id="sub-url"
            type="url"
            required
            value={form.access_url}
            onChange={(e) => update('access_url', e.target.value)}
            className={inputClasses}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sub-start" className={labelClasses}>
              Subscription Start *
            </label>
            <input
              id="sub-start"
              type="date"
              required
              value={form.subscription_start}
              onChange={(e) => update('subscription_start', e.target.value)}
              className={inputClasses}
            />
          </div>

          <div>
            <label htmlFor="sub-end" className={labelClasses}>
              Subscription End *
            </label>
            <input
              id="sub-end"
              type="date"
              required
              value={form.subscription_end}
              onChange={(e) => update('subscription_end', e.target.value)}
              className={inputClasses}
            />
          </div>
        </div>

        <div>
          <label htmlFor="sub-cost" className={labelClasses}>
            Annual Cost
          </label>
          <input
            id="sub-cost"
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={form.annual_cost}
            onChange={(e) => update('annual_cost', e.target.value)}
            className={inputClasses}
          />
        </div>

        <div className="flex gap-6">
          <label className="flex items-center gap-2 text-sm text-earth-700 dark:text-earth-300">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => update('is_active', e.target.checked)}
              className="rounded border-earth-300 dark:border-earth-500"
            />
            Active
          </label>
          <label className="flex items-center gap-2 text-sm text-earth-700 dark:text-earth-300">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => update('is_featured', e.target.checked)}
              className="rounded border-earth-300 dark:border-earth-500"
            />
            Featured
          </label>
        </div>

        <div>
          <label htmlFor="sub-notes" className={labelClasses}>
            Notes
          </label>
          <textarea
            id="sub-notes"
            rows={3}
            value={form.notes}
            onChange={(e) => update('notes', e.target.value)}
            className={inputClasses}
          />
        </div>
      </form>
    </Modal>
  )
}

// ============ Vendors Tab ============

interface VendorsTabProps {
  vendors: DatabaseVendor[] | undefined
  isLoading: boolean
  isAdmin: boolean
}

function VendorsTab({ vendors, isLoading, isAdmin }: VendorsTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw
          className="h-8 w-8 text-lsc-orange dark:text-lsc-orange-light motion-safe:animate-spin"
          aria-hidden="true"
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {isAdmin && (
      <div className="flex justify-end">
        <button
          type="button"
          className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-lg flex items-center gap-2"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Vendor
        </button>
      </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {vendors?.map((vendor) =>
          vendor ? (
            <div
              key={vendor.id}
              className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-earth-100 dark:bg-earth-800 rounded-lg">
                    <Building2
                      className="h-5 w-5 text-lsc-orange dark:text-lsc-orange-light"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <h3 className="font-medium text-earth-900 dark:text-white">{vendor.name}</h3>
                    {vendor.short_name && (
                      <p className="text-sm text-earth-600 dark:text-earth-300">
                        {vendor.short_name}
                      </p>
                    )}
                  </div>
                </div>
                {isAdmin && (
                <button
                  type="button"
                  className="p-1 text-earth-600 hover:text-earth-600 dark:text-earth-300 dark:hover:text-earth-300"
                  aria-label="Edit vendor"
                >
                  <Edit className="h-4 w-4" aria-hidden="true" />
                </button>
                )}
              </div>
              {vendor.support_email && (
                <p className="mt-3 text-sm text-earth-600 dark:text-earth-300">
                  {vendor.support_email}
                </p>
              )}
            </div>
          ) : null,
        )}
      </div>

      {(!vendors || vendors.length === 0) && (
        <div className="text-center py-12 text-earth-600 dark:text-earth-300">
          No vendors configured.
        </div>
      )}
    </div>
  )
}

// ============ Proxy Config Tab ============

interface ProxyConfigTabProps {
  configs: unknown[] | undefined
  isLoading: boolean
  isAdmin: boolean
}

function ProxyConfigTab({ configs, isLoading, isAdmin }: ProxyConfigTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw
          className="h-8 w-8 text-lsc-orange dark:text-lsc-orange-light motion-safe:animate-spin"
          aria-hidden="true"
        />
      </div>
    )
  }

  const proxyConfigs = configs as Array<{
    id: number
    name: string
    proxy_type: string
    ezproxy_base_url?: string
    is_active: boolean
    is_default: boolean
  }>

  return (
    <div className="space-y-4">
      {isAdmin && (
        <div className="flex justify-end">
          <button
            type="button"
            className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium rounded-lg flex items-center gap-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Proxy Configuration
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {proxyConfigs?.map((config) => (
          <div
            key={config.id}
            className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                  <Settings
                    className="h-5 w-5 text-purple-600 dark:text-purple-400"
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <h3 className="font-medium text-earth-900 dark:text-white flex items-center gap-2">
                    {config.name}
                    {config.is_default && (
                      <StatusBadge label="Default" tone="info" size="sm" />
                    )}
                  </h3>
                  <p className="text-sm text-earth-600 dark:text-earth-300 capitalize">
                    {config.proxy_type.replace('_', ' ')}
                  </p>
                </div>
              </div>
              <StatusBadge
                label={config.is_active ? 'Active' : 'Inactive'}
                tone={config.is_active ? 'success' : 'muted'}
                size="sm"
              />
            </div>

            {config.ezproxy_base_url && (
              <div className="bg-earth-50 dark:bg-earth-700 rounded p-3 font-mono text-sm text-earth-600 dark:text-earth-300">
                {config.ezproxy_base_url}
              </div>
            )}

            {isAdmin && (
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:text-lsc-orange-light"
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="text-sm text-red-600 hover:text-red-700 dark:text-red-300"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {(!proxyConfigs || proxyConfigs.length === 0) && (
        <div className="text-center py-12">
          <Settings
            className="h-12 w-12 text-earth-300 dark:text-earth-300 mx-auto mb-4"
            aria-hidden="true"
          />
          <h3 className="text-lg font-medium text-earth-900 dark:text-white">
            No Proxy Configuration
          </h3>
          <p className="mt-2 text-earth-600 dark:text-earth-300">
            Configure EZproxy or OpenAthens to enable remote database access.
          </p>
        </div>
      )}
    </div>
  )
}
