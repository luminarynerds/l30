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
  Filter,
  ChevronDown,
  Calendar,
  RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'

import { useAuth } from '../contexts/AuthContext'
import {
  getDashboard,
  getSubscriptions,
  getDatabaseVendors,
  getProxyConfigs,
  deleteSubscription,
  getCategoryDisplayName,
  getStatusColor,
  type DatabaseSubscription,
  type SubscriptionDashboard,
  type SubscriptionStatus,
  type DatabaseCategory,
} from '../api/databases-api'
import { useTranslation } from '@/i18n'

type TabType = 'dashboard' | 'subscriptions' | 'vendors' | 'proxy'

export default function AdminDatabasesPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<SubscriptionStatus | ''>('')
  const [categoryFilter, setCategoryFilter] = useState<DatabaseCategory | ''>('')

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin'

  // Fetch dashboard data
  const { data: dashboard, isLoading: dashboardLoading } = useQuery({
    queryKey: ['database-dashboard'],
    queryFn: getDashboard,
    enabled: activeTab === 'dashboard',
  })

  // Fetch subscriptions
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

  // Fetch vendors
  const { data: vendors, isLoading: vendorsLoading } = useQuery({
    queryKey: ['database-vendors'],
    queryFn: getVendors,
    enabled: activeTab === 'vendors',
  })

  // Fetch proxy configs
  const { data: proxyConfigs, isLoading: proxyLoading } = useQuery({
    queryKey: ['proxy-configs'],
    queryFn: getProxyConfigs,
    enabled: activeTab === 'proxy',
  })

  // Delete subscription mutation
  const deleteMutation = useMutation({
    mutationFn: deleteSubscription,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['database-subscriptions'] })
      queryClient.invalidateQueries({ queryKey: ['database-dashboard'] })
      toast.success('Subscription deleted')
    },
    onError: () => {
      toast.error(t('admin.adminDatabases.failedToDeleteSubscription'))
    },
  })

  // Filter subscriptions by search
  const filteredSubscriptions = subscriptions?.filter((sub) =>
    sub.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const tabs = [
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: BarChart3 },
    { id: 'subscriptions' as TabType, label: 'Subscriptions', icon: Database },
    { id: 'vendors' as TabType, label: 'Vendors', icon: Building2 },
    { id: 'proxy' as TabType, label: 'Proxy Config', icon: Settings },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-earth-900 dark:text-white flex items-center gap-3">
          <Database className="h-8 w-8 text-brand-accent dark:text-brand-accent-light" />
          Database Management
        </h1>
        <p className="mt-2 text-earth-600 dark:text-earth-300">
          Manage database subscriptions, vendors, and proxy configuration.
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-earth-200 dark:border-earth-700 mb-6">
        <nav className="flex gap-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-brand-accent text-brand-accent dark:text-brand-accent-light'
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
      {activeTab === 'dashboard' && (
        <DashboardTab dashboard={dashboard} isLoading={dashboardLoading} />
      )}

      {/* Subscriptions Tab */}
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
        />
      )}

      {/* Vendors Tab */}
      {activeTab === 'vendors' && (
        <VendorsTab vendors={vendors} isLoading={vendorsLoading} isAdmin={isAdmin} />
      )}

      {/* Proxy Config Tab */}
      {activeTab === 'proxy' && (
        <ProxyConfigTab
          configs={proxyConfigs}
          isLoading={proxyLoading}
          isAdmin={isAdmin}
        />
      )}
    </div>
  )
}

// ============ DASHBOARD TAB ============

interface DashboardTabProps {
  dashboard: SubscriptionDashboard | undefined
  isLoading: boolean
}

function DashboardTab({ dashboard, isLoading }: DashboardTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw className="h-8 w-8 text-brand-accent dark:text-brand-accent-light motion-safe:animate-spin" />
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
          title="Active Subscriptions"
          value={dashboard.total_active}
          icon={CheckCircle}
          color="green"
        />
        <StatCard
          title="Expiring Soon"
          value={dashboard.total_expiring_soon}
          icon={AlertTriangle}
          color="yellow"
        />
        <StatCard
          title="Expired"
          value={dashboard.total_expired}
          icon={Clock}
          color="red"
        />
        <StatCard
          title="Total Annual Cost"
          value={`$${parseFloat(dashboard.total_annual_cost).toLocaleString()}`}
          icon={DollarSign}
          color="blue"
        />
      </div>

      {/* Expiration Alerts */}
      {dashboard.expiring_alerts.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-yellow-800 dark:text-yellow-200 flex items-center gap-2 mb-4">
            <AlertTriangle className="h-5 w-5" />
            Subscriptions Requiring Attention ({dashboard.expiring_alerts.length})
          </h3>
          <div className="space-y-3">
            {dashboard.expiring_alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between bg-white dark:bg-earth-800 rounded-lg p-4 border border-yellow-100 dark:border-yellow-900"
              >
                <div>
                  <h4 className="font-medium text-earth-900 dark:text-white">
                    {alert.name}
                  </h4>
                  <p className="text-sm text-earth-600 dark:text-earth-300">
                    {alert.vendor_name && `${alert.vendor_name} • `}
                    Expires: {new Date(alert.subscription_end).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-2 py-1 text-xs font-medium rounded ${
                      alert.days_until_expiry <= 7
                        ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                        : alert.days_until_expiry <= 30
                        ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                        : 'bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-brand-accent-light'
                    }`}
                  >
                    {alert.days_until_expiry} days left
                  </span>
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

interface StatCardProps {
  title: string
  value: number | string
  icon: React.ElementType
  color: 'green' | 'yellow' | 'red' | 'blue'
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps): React.ReactElement {
  const colorClasses = {
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
    yellow: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400',
    red: 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400',
    blue: 'bg-earth-50 dark:bg-earth-800/20 text-brand-accent dark:text-brand-accent-light',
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

// ============ SUBSCRIPTIONS TAB ============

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
}: SubscriptionsTabProps): React.ReactElement {
  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-earth-500 dark:text-earth-300" />
          <input
            type="text"
            placeholder="Search subscriptions..."
            aria-label="Search subscriptions"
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
          <option value="general_reference">General Reference</option>
          <option value="academic">Academic</option>
          <option value="newspapers">Newspapers</option>
          <option value="health">Health</option>
          <option value="business">Business</option>
        </select>
        <button className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white font-medium rounded-lg flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Subscription
        </button>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <RefreshCw className="h-8 w-8 text-brand-accent dark:text-brand-accent-light motion-safe:animate-spin" />
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700 overflow-hidden">
          <table className="w-full">
            <thead className="bg-earth-50 dark:bg-earth-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
                  Database
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
                  Expiration
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
                  Cost
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-earth-600 dark:text-earth-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
              {subscriptions?.map((sub) => (
                <tr key={sub.id} className="hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-700/50">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <Database className="h-5 w-5 text-earth-500 dark:text-earth-300" />
                      <div>
                        <p className="font-medium text-earth-900 dark:text-white">
                          {sub.name}
                        </p>
                        <p className="text-sm text-earth-600 dark:text-earth-300">
                          {sub.vendor?.name || 'No vendor'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-sm text-earth-600 dark:text-earth-300">
                    {getCategoryDisplayName(sub.category)}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-block px-2 py-1 text-xs font-medium rounded ${getStatusColor(
                        sub.status
                      )}`}
                    >
                      {sub.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-earth-500 dark:text-earth-300" />
                      <span className="text-earth-900 dark:text-white">
                        {new Date(sub.subscription_end).toLocaleDateString()}
                      </span>
                    </div>
                    {sub.days_until_expiry <= 60 && sub.days_until_expiry >= 0 && (
                      <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
                        {sub.days_until_expiry} days left
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4 text-sm text-earth-900 dark:text-white">
                    {sub.annual_cost
                      ? `$${parseFloat(sub.annual_cost).toLocaleString()}/yr`
                      : '-'}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <a
                        href={sub.access_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-earth-500 hover:text-earth-600 dark:text-earth-300 dark:hover:text-earth-200"
                        title="Open database"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                      <button
                        className="p-2 text-earth-500 dark:text-earth-300 hover:text-brand-accent"
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      {isAdmin && (
                        <button
                          onClick={() => {
                            if (confirm('Delete this subscription?')) {
                              onDelete(sub.id)
                            }
                          }}
                          className="p-2 text-earth-500 dark:text-earth-300 hover:text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {subscriptions?.length === 0 && (
            <div className="text-center py-12 text-earth-600 dark:text-earth-300">
              No subscriptions found.
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ============ VENDORS TAB ============

interface VendorsTabProps {
  vendors: DatabaseSubscription['vendor'][] | undefined
  isLoading: boolean
  isAdmin: boolean
}

function VendorsTab({ vendors, isLoading, isAdmin }: VendorsTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw className="h-8 w-8 text-brand-accent dark:text-brand-accent-light motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white font-medium rounded-lg flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Vendor
        </button>
      </div>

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
                    <Building2 className="h-5 w-5 text-brand-accent dark:text-brand-accent-light" />
                  </div>
                  <div>
                    <h3 className="font-medium text-earth-900 dark:text-white">
                      {vendor.name}
                    </h3>
                    {vendor.short_name && (
                      <p className="text-sm text-earth-600 dark:text-earth-300">
                        {vendor.short_name}
                      </p>
                    )}
                  </div>
                </div>
                <button className="p-1 text-earth-500 hover:text-earth-600 dark:text-earth-300 dark:hover:text-earth-300">
                  <Edit className="h-4 w-4" />
                </button>
              </div>
              {vendor.support_email && (
                <p className="mt-3 text-sm text-earth-600 dark:text-earth-300">
                  {vendor.support_email}
                </p>
              )}
            </div>
          ) : null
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

// ============ PROXY CONFIG TAB ============

interface ProxyConfigTabProps {
  configs: unknown[] | undefined
  isLoading: boolean
  isAdmin: boolean
}

function ProxyConfigTab({
  configs,
  isLoading,
  isAdmin,
}: ProxyConfigTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw className="h-8 w-8 text-brand-accent dark:text-brand-accent-light motion-safe:animate-spin" />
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
          <button className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white font-medium rounded-lg flex items-center gap-2">
            <Plus className="h-4 w-4" />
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
                  <Settings className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h3 className="font-medium text-earth-900 dark:text-white flex items-center gap-2">
                    {config.name}
                    {config.is_default && (
                      <span className="text-xs bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light px-2 py-0.5 rounded">
                        Default
                      </span>
                    )}
                  </h3>
                  <p className="text-sm text-earth-600 dark:text-earth-300 capitalize">
                    {config.proxy_type.replace('_', ' ')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    config.is_active ? 'bg-green-500' : 'bg-earth-400'
                  }`}
                />
                <span className="text-xs text-earth-600 dark:text-earth-300">
                  {config.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>

            {config.ezproxy_base_url && (
              <div className="bg-earth-50 dark:bg-earth-700 rounded p-3 font-mono text-sm text-earth-600 dark:text-earth-300">
                {config.ezproxy_base_url}
              </div>
            )}

            {isAdmin && (
              <div className="mt-4 flex gap-2">
                <button className="text-sm text-brand-accent dark:text-brand-accent-light hover:text-brand-accent dark:text-brand-accent-light">
                  Edit
                </button>
                <button className="text-sm text-red-600 hover:text-red-700 dark:text-red-300">
                  Delete
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {(!proxyConfigs || proxyConfigs.length === 0) && (
        <div className="text-center py-12">
          <Settings className="h-12 w-12 text-earth-300 dark:text-earth-300 mx-auto mb-4" />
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
