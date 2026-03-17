/**
 * Admin Seed Library (Cannabis) Management Page
 *
 * Allows staff/admin to:
 * - Manage cannabis strain catalog
 * - Create/edit strain entries
 * - Moderate reviews and discussions
 * - View analytics
 * - Manage educational content
 * - Manage cannabis events
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Leaf,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  RefreshCw,
  BarChart3,
  Shield,
  CheckCircle,
  XCircle,
  Eye,
  AlertTriangle,
  BookOpen,
  Users,
  Calendar,
  Star,
  ChevronDown,
  MessageSquare,
  GraduationCap,
  FileText,
  Activity,
} from 'lucide-react'
import toast from 'react-hot-toast'

import { useAuth } from '../contexts/AuthContext'
import {
  searchStrains,
  getStrain,
  createStrain,
  updateStrain,
  deleteStrain,
  verifyStrain,
  getModerationQueue,
  moderateReview,
  getPopularStrainsAnalytics,
  getEducationResources,
  getCannabisEvents,
  type CannabisStrainSummary,
  type CannabisStrain,
  type CannabisStrainCreate,
  type CannabisStrainUpdate,
  type StrainType,
  type ModerationQueueItem,
  type PopularStrainStats,
  type EducationResource,
  type CannabisEvent,
} from '../api/cannabis-api'
import { useTranslation } from '@/i18n'

type TabType = 'dashboard' | 'strains' | 'moderation' | 'education' | 'events'

const STRAIN_TYPES: { value: StrainType; label: string }[] = [
  { value: 'indica', label: 'Indica' },
  { value: 'sativa', label: 'Sativa' },
  { value: 'hybrid', label: 'Hybrid' },
]

export default function AdminSeedLibraryPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [searchQuery, setSearchQuery] = useState('')
  const [strainTypeFilter, setStrainTypeFilter] = useState<StrainType | ''>('')
  const [showStrainForm, setShowStrainForm] = useState(false)
  const [editingStrain, setEditingStrain] = useState<CannabisStrain | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'
  const isStaff = isAdmin || user?.role === 'STAFF'

  // Fetch strains
  const { data: strainsData, isLoading: strainsLoading } = useQuery({
    queryKey: ['admin-strains', searchQuery, strainTypeFilter],
    queryFn: () =>
      searchStrains({
        ...(searchQuery ? { query: searchQuery } : {}),
        ...(strainTypeFilter ? { strain_type: strainTypeFilter } : {}),
        per_page: 50,
        sort_by: 'name',
        sort_order: 'asc',
      }),
    enabled: activeTab === 'strains',
  })

  // Fetch analytics
  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ['cannabis-analytics'],
    queryFn: () => getPopularStrainsAnalytics(30, 10),
    enabled: activeTab === 'dashboard',
  })

  // Fetch moderation queue
  const { data: moderationQueue, isLoading: moderationLoading } = useQuery({
    queryKey: ['cannabis-moderation-queue'],
    queryFn: () => getModerationQueue(),
    enabled: activeTab === 'moderation',
  })

  // Fetch education resources
  const { data: educationData, isLoading: educationLoading } = useQuery({
    queryKey: ['cannabis-education-admin'],
    queryFn: () => getEducationResources(undefined, undefined, 1, 50),
    enabled: activeTab === 'education',
  })

  // Fetch events
  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['cannabis-events-admin'],
    queryFn: () => getCannabisEvents(),
    enabled: activeTab === 'events',
  })

  // Create strain mutation
  const createMutation = useMutation({
    mutationFn: createStrain,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-strains'] })
      toast.success('Strain created successfully')
      setShowStrainForm(false)
    },
    onError: () => {
      toast.error(t('admin.adminSeedLibrary.failedToCreateStrain'))
    },
  })

  // Update strain mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: CannabisStrainUpdate }) => updateStrain(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-strains'] })
      toast.success('Strain updated successfully')
      setEditingStrain(null)
      setShowStrainForm(false)
    },
    onError: () => {
      toast.error(t('admin.adminSeedLibrary.failedToUpdateStrain'))
    },
  })

  // Delete strain mutation
  const deleteMutation = useMutation({
    mutationFn: deleteStrain,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-strains'] })
      toast.success('Strain deleted')
      setDeleteConfirm(null)
    },
    onError: () => {
      toast.error(t('admin.adminSeedLibrary.failedToDeleteStrain'))
    },
  })

  // Verify strain mutation
  const verifyMutation = useMutation({
    mutationFn: verifyStrain,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-strains'] })
      toast.success('Strain verified')
    },
    onError: () => {
      toast.error(t('admin.adminSeedLibrary.failedToVerifyStrain'))
    },
  })

  // Moderation action mutation
  const moderateMutation = useMutation({
    mutationFn: ({
      reviewId,
      action,
      reason,
    }: {
      reviewId: number
      action: 'approved' | 'rejected' | 'flagged'
      reason?: string
    }) => moderateReview(reviewId, action, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cannabis-moderation-queue'] })
      toast.success('Review moderated')
    },
    onError: () => {
      toast.error(t('admin.adminSeedLibrary.failedToModerateReview'))
    },
  })

  // Check authorization
  if (!isStaff) {
    return (
      <div className="min-h-screen bg-brand-cream dark:bg-brand-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <AlertTriangle className="w-16 h-16 text-brand-dark/70 dark:text-brand-cream/80 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream">Staff-Only Area</h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-2">
            Staff or admin access required
          </p>
        </div>
      </div>
    )
  }

  const tabs = [
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: BarChart3 },
    { id: 'strains' as TabType, label: 'Strains', icon: Leaf },
    { id: 'moderation' as TabType, label: 'Moderation', icon: Shield },
    { id: 'education' as TabType, label: 'Education', icon: GraduationCap },
    { id: 'events' as TabType, label: 'Events', icon: Calendar },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream flex items-center gap-3">
          <Leaf className="h-8 w-8 text-green-600" />
          Seed Library Administration
        </h1>
        <p className="mt-2 text-brand-dark/70 dark:text-brand-cream/80">
          Manage cannabis strain catalog, reviews, education, and events.
        </p>
      </div>

      {/* Tabs */}
      <div className="border-b border-brand-border dark:border-earth-700 mb-6">
        <nav className="flex gap-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 font-medium text-sm border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-green-600 text-green-600 dark:text-green-400'
                  : 'border-transparent text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream'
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
        <DashboardTab
          analytics={analyticsData}
          isLoading={analyticsLoading}
          moderationCount={moderationQueue?.length ?? 0}
        />
      )}

      {/* Strains Tab */}
      {activeTab === 'strains' && (
        <StrainsTab
          strains={strainsData?.items ?? []}
          isLoading={strainsLoading}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          strainTypeFilter={strainTypeFilter}
          setStrainTypeFilter={setStrainTypeFilter}
          isAdmin={isAdmin}
          onAdd={() => {
            setEditingStrain(null)
            setShowStrainForm(true)
          }}
          onEdit={async (strainId) => {
            try {
              const strain = await getStrain(strainId)
              setEditingStrain(strain)
              setShowStrainForm(true)
            } catch {
              toast.error(t('admin.adminSeedLibrary.failedToLoadStrain'))
            }
          }}
          onDelete={(id) => setDeleteConfirm(id)}
          onVerify={(id) => verifyMutation.mutate(id)}
        />
      )}

      {/* Moderation Tab */}
      {activeTab === 'moderation' && (
        <ModerationTab
          queue={moderationQueue ?? []}
          isLoading={moderationLoading}
          onApprove={(id) => moderateMutation.mutate({ reviewId: id, action: 'approved' })}
          onReject={(id, reason) =>
            moderateMutation.mutate({ reviewId: id, action: 'rejected', reason })
          }
        />
      )}

      {/* Education Tab */}
      {activeTab === 'education' && (
        <EducationTab resources={educationData?.items ?? []} isLoading={educationLoading} />
      )}

      {/* Events Tab */}
      {activeTab === 'events' && (
        <EventsTab events={eventsData ?? []} isLoading={eventsLoading} />
      )}

      {/* Strain Form Modal */}
      {showStrainForm && (
        <StrainFormModal
          strain={editingStrain}
          isLoading={createMutation.isPending || updateMutation.isPending}
          onSave={(data) => {
            if (editingStrain) {
              updateMutation.mutate({ id: editingStrain.id, data })
            } else {
              createMutation.mutate(data as CannabisStrainCreate)
            }
          }}
          onClose={() => {
            setShowStrainForm(false)
            setEditingStrain(null)
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-6">
            <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
              Delete Strain?
            </h2>
            <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
              This action cannot be undone. All associated reviews will also be deleted.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteConfirm)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleteMutation.isPending ? (
                  <>
                    <RefreshCw className="w-4 h-4 motion-safe:animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ============ DASHBOARD TAB ============

interface DashboardTabProps {
  analytics: PopularStrainStats[] | undefined
  isLoading: boolean
  moderationCount: number
}

function DashboardTab({
  analytics,
  isLoading,
  moderationCount,
}: DashboardTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw className="h-8 w-8 text-green-600 motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Strains"
          value={analytics?.length ?? 0}
          icon={Leaf}
          color="green"
        />
        <StatCard
          title="Pending Moderation"
          value={moderationCount}
          icon={Shield}
          color={moderationCount > 0 ? 'yellow' : 'green'}
        />
        <StatCard
          title="Total Views (30d)"
          value={analytics?.reduce((sum, s) => sum + s.view_count, 0) ?? 0}
          icon={Eye}
          color="blue"
        />
        <StatCard
          title="Total Reviews"
          value={analytics?.reduce((sum, s) => sum + s.review_count, 0) ?? 0}
          icon={MessageSquare}
          color="purple"
        />
      </div>

      {/* Popular Strains */}
      {analytics && analytics.length > 0 && (
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-green-600" />
            Most Viewed Strains (Last 30 Days)
          </h3>
          <div className="space-y-3">
            {analytics.slice(0, 5).map((strain, index) => (
              <div
                key={strain.strain_id}
                className="flex items-center justify-between p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-sm font-medium flex items-center justify-center">
                    {index + 1}
                  </span>
                  <span className="font-medium text-brand-dark dark:text-brand-cream">
                    {strain.strain_name}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                  <span className="flex items-center gap-1">
                    <Eye className="h-4 w-4" />
                    {strain.view_count}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-4 w-4" />
                    {strain.review_count}
                  </span>
                  {strain.average_rating && (
                    <span className="flex items-center gap-1">
                      <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                      {strain.average_rating.toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
        <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-4">
          Quick Actions
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <QuickActionCard
            icon={Plus}
            label="Add Strain"
          />
          <QuickActionCard
            icon={Shield}
            label="Review Queue"
          />
          <QuickActionCard
            icon={BookOpen}
            label="Add Education"
          />
          <QuickActionCard
            icon={Calendar}
            label="Create Event"
          />
        </div>
      </div>
    </div>
  )
}

interface StatCardProps {
  title: string
  value: number | string
  icon: React.ElementType
  color: 'green' | 'yellow' | 'blue' | 'purple'
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps): React.ReactElement {
  const colorClasses = {
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
    yellow: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400',
    blue: 'bg-earth-50 dark:bg-earth-800/20 text-brand-accent dark:text-brand-accent-light',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
  }

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{title}</p>
          <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{value}</p>
        </div>
      </div>
    </div>
  )
}

interface QuickActionCardProps {
  icon: React.ElementType
  label: string
}

function QuickActionCard({
  icon: Icon,
  label,
}: QuickActionCardProps): React.ReactElement {
  return (
    <div className="p-4 bg-brand-cream dark:bg-brand-surface/30 rounded-xl text-center">
      <Icon className="h-6 w-6 mx-auto mb-2 text-brand-dark/70 dark:text-brand-cream/70" />
      <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">{label}</span>
    </div>
  )
}

// ============ STRAINS TAB ============

interface StrainsTabProps {
  strains: CannabisStrainSummary[]
  isLoading: boolean
  searchQuery: string
  setSearchQuery: (value: string) => void
  strainTypeFilter: StrainType | ''
  setStrainTypeFilter: (value: StrainType | '') => void
  isAdmin: boolean
  onAdd: () => void
  onEdit: (id: number) => void
  onDelete: (id: number) => void
  onVerify: (id: number) => void
}

function StrainsTab({
  strains,
  isLoading,
  searchQuery,
  setSearchQuery,
  strainTypeFilter,
  setStrainTypeFilter,
  isAdmin,
  onAdd,
  onEdit,
  onDelete,
  onVerify,
}: StrainsTabProps): React.ReactElement {
  const strainTypeColors: Record<string, string> = {
    indica: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
    sativa: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300',
    hybrid: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-brand-dark/50 dark:text-brand-cream/70" />
          <input
            type="text"
            placeholder="Search strains..."
            aria-label="Search strains"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
          />
        </div>
        <select
          value={strainTypeFilter}
          onChange={(e) => setStrainTypeFilter(e.target.value as StrainType | '')}
          className="px-4 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
        >
          <option value="">All Types</option>
          {STRAIN_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
        <button
          onClick={onAdd}
          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl flex items-center gap-2 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Strain
        </button>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <RefreshCw className="h-8 w-8 text-green-600 motion-safe:animate-spin" />
        </div>
      ) : (
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
          <table className="w-full">
            <thead className="bg-brand-cream dark:bg-brand-surface">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                  Strain
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                  THC/CBD
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                  Rating
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border dark:divide-earth-700">
              {strains.map((strain) => (
                <tr
                  key={strain.id}
                  className="hover:bg-brand-cream dark:hover:bg-brand-surface/30 transition-colors"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <Leaf className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium text-brand-dark dark:text-brand-cream">
                          {strain.name}
                        </p>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 line-clamp-1">
                          {strain.short_description || 'No description'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-block px-2 py-1 text-xs font-medium rounded-full capitalize ${
                        strainTypeColors[strain.strain_type] || strainTypeColors.hybrid
                      }`}
                    >
                      {strain.strain_type}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-brand-dark dark:text-brand-cream">
                    <div>
                      THC: {strain.thc_min ?? 0}-{strain.thc_max ?? 0}%
                    </div>
                    {(strain.cbd_max ?? 0) > 0 && (
                      <div className="text-brand-dark/70 dark:text-brand-cream/70">
                        CBD: {strain.cbd_min ?? 0}-{strain.cbd_max ?? 0}%
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    {strain.avg_rating ? (
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                        <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                          {strain.avg_rating.toFixed(1)}
                        </span>
                        <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                          ({strain.review_count})
                        </span>
                      </div>
                    ) : (
                      <span className="text-sm text-brand-dark/50 dark:text-brand-cream/70">
                        No reviews
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${
                          strain.is_verified
                            ? 'bg-green-500'
                            : 'bg-yellow-500'
                        }`}
                      />
                      <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                        {strain.is_verified ? 'Verified' : 'Pending'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {!strain.is_verified && (
                        <button
                          onClick={() => onVerify(strain.id)}
                          className="p-2 text-green-600 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                          title="Verify"
                        >
                          <CheckCircle className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => onEdit(strain.id)}
                        className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      {isAdmin && (
                        <button
                          onClick={() => onDelete(strain.id)}
                          className="p-2 text-red-600 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-lg transition-colors"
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

          {strains.length === 0 && (
            <div className="text-center py-12 text-brand-dark/70 dark:text-brand-cream/70">
              <Leaf className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No strains found.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ============ MODERATION TAB ============

interface ModerationTabProps {
  queue: ModerationQueueItem[]
  isLoading: boolean
  onApprove: (id: number) => void
  onReject: (id: number, reason?: string) => void
}

function ModerationTab({
  queue,
  isLoading,
  onApprove,
  onReject,
}: ModerationTabProps): React.ReactElement {
  const [rejectReason, setRejectReason] = useState('')
  const [rejectingId, setRejectingId] = useState<number | null>(null)

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw className="h-8 w-8 text-green-600 motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {queue.length === 0 ? (
        <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
          <Shield className="h-12 w-12 mx-auto mb-4 text-green-600 opacity-50" />
          <h3 className="text-lg font-medium text-brand-dark dark:text-brand-cream">
            All caught up!
          </h3>
          <p className="text-brand-dark/70 dark:text-brand-cream/70 mt-2">
            No items pending moderation.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((item) => (
            <div
              key={item.id}
              className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light capitalize">
                      {item.content_type}
                    </span>
                    {item.flag_count > 0 && (
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                        {item.flag_count} flag{item.flag_count > 1 ? 's' : ''}
                      </span>
                    )}
                    <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                      by {item.author_name || 'Anonymous'}
                    </span>
                  </div>
                  <p className="text-brand-dark dark:text-brand-cream">
                    {item.content_preview || 'No preview available'}
                  </p>
                  {item.flag_reasons.length > 0 && (
                    <div className="mt-2 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                      <strong>Flag reasons:</strong> {item.flag_reasons.join(', ')}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onApprove(item.content_id)}
                    className="p-2 text-green-600 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                    title="Approve"
                  >
                    <CheckCircle className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setRejectingId(item.content_id)}
                    className="p-2 text-red-600 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    title="Reject"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Reject reason form */}
              {rejectingId === item.content_id && (
                <div className="mt-4 pt-4 border-t border-brand-border dark:border-earth-700">
                  <textarea
                    placeholder={t('admin.adminSeedLibrary.reasonForRejectionOptional')}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    className="w-full p-3 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream resize-none"
                    rows={2}
                  />
                  <div className="flex justify-end gap-2 mt-2">
                    <button
                      onClick={() => {
                        setRejectingId(null)
                        setRejectReason('')
                      }}
                      className="px-3 py-1 text-sm text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        onReject(item.content_id, rejectReason)
                        setRejectingId(null)
                        setRejectReason('')
                      }}
                      className="px-3 py-1 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============ EDUCATION TAB ============

interface EducationTabProps {
  resources: EducationResource[]
  isLoading: boolean
}

function EducationTab({ resources, isLoading }: EducationTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw className="h-8 w-8 text-green-600 motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl flex items-center gap-2 transition-colors">
          <Plus className="h-4 w-4" />
          Add Resource
        </button>
      </div>

      <div className="grid gap-4">
        {resources.map((resource) => (
          <div
            key={resource.id}
            className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                  {resource.resource_type === 'video' ? (
                    <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
                  ) : (
                    <BookOpen className="h-5 w-5 text-green-600 dark:text-green-400" />
                  )}
                </div>
                <div>
                  <h3 className="font-medium text-brand-dark dark:text-brand-cream">
                    {resource.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light capitalize">
                      {resource.topic.replace('_', ' ')}
                    </span>
                    <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-earth-100 dark:bg-earth-900/30 text-earth-700 dark:text-earth-300 capitalize">
                      {resource.resource_type}
                    </span>
                    {resource.is_youth_appropriate && (
                      <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                        Youth OK
                      </span>
                    )}
                  </div>
                  {resource.summary && (
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-2 line-clamp-2">
                      {resource.summary}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    resource.is_published ? 'bg-green-500' : 'bg-yellow-500'
                  }`}
                />
                <button className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors">
                  <Edit className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {resources.length === 0 && (
        <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
          <BookOpen className="h-12 w-12 mx-auto mb-4 text-green-600 opacity-50" />
          <p className="text-brand-dark/70 dark:text-brand-cream/70">
            No educational resources found.
          </p>
        </div>
      )}
    </div>
  )
}

// ============ EVENTS TAB ============

interface EventsTabProps {
  events: CannabisEvent[]
  isLoading: boolean
}

function EventsTab({ events, isLoading }: EventsTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <RefreshCw className="h-8 w-8 text-green-600 motion-safe:animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl flex items-center gap-2 transition-colors">
          <Plus className="h-4 w-4" />
          Create Event
        </button>
      </div>

      <div className="grid gap-4">
        {events.map((event) => (
          <div
            key={event.id}
            className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                  <Calendar className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h3 className="font-medium text-brand-dark dark:text-brand-cream">
                    {event.title}
                  </h3>
                  <div className="flex items-center gap-2 mt-1 text-sm text-brand-dark/70 dark:text-brand-cream/70">
                    <span>{new Date(event.start_time).toLocaleDateString()}</span>
                    <span>-</span>
                    <span>
                      {new Date(event.start_time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {event.is_virtual && (
                      <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light">
                        Virtual
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <Users className="h-4 w-4 text-brand-dark/50 dark:text-brand-cream/70" />
                    <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                      {event.registration_count} registered
                      {event.max_attendees && ` / ${event.max_attendees} max`}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${
                    event.is_cancelled
                      ? 'bg-red-500'
                      : event.is_published
                      ? 'bg-green-500'
                      : 'bg-yellow-500'
                  }`}
                />
                <button className="p-2 text-brand-dark/70 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors">
                  <Edit className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {events.length === 0 && (
        <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
          <Calendar className="h-12 w-12 mx-auto mb-4 text-green-600 opacity-50" />
          <p className="text-brand-dark/70 dark:text-brand-cream/70">No events scheduled.</p>
        </div>
      )}
    </div>
  )
}

// ============ STRAIN FORM MODAL ============

interface StrainFormModalProps {
  strain: CannabisStrain | null
  isLoading: boolean
  onSave: (data: CannabisStrainCreate | CannabisStrainUpdate) => void
  onClose: () => void
}

function StrainFormModal({
  strain,
  isLoading,
  onSave,
  onClose,
}: StrainFormModalProps): React.ReactElement {
  const [formData, setFormData] = useState<CannabisStrainCreate>({
    name: strain?.name ?? '',
    strain_type: strain?.strain_type ?? 'hybrid',
    thc_min: strain?.thc_min ?? null,
    thc_max: strain?.thc_max ?? null,
    cbd_min: strain?.cbd_min ?? null,
    cbd_max: strain?.cbd_max ?? null,
    short_description: strain?.short_description ?? '',
    description: strain?.description ?? '',
    effects: (strain?.effects ?? []) as any,
    medical_uses: (strain?.medical_uses ?? []) as any,
    flavor_profiles: (strain?.flavor_profiles ?? []) as any,
    breeder: strain?.breeder ?? '',
    origin: strain?.origin ?? '',
    grow_difficulty: strain?.grow_difficulty ?? null,
    flowering_time_min: strain?.flowering_time_min ?? null,
    flowering_time_max: strain?.flowering_time_max ?? null,
    is_published: strain?.is_published ?? true,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave(formData)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg max-w-2xl w-full my-8">
        <div className="p-6 border-b border-brand-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
            <Leaf className="h-5 w-5 text-green-600" />
            {strain ? 'Edit Strain' : 'Add New Strain'}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Basic Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Strain Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Strain Type *
              </label>
              <select
                value={formData.strain_type}
                onChange={(e) =>
                  setFormData({ ...formData, strain_type: e.target.value as StrainType })
                }
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
              >
                {STRAIN_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Cannabinoid Content */}
          <div>
            <h3 className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              Cannabinoid Content
            </h3>
            <div className="grid gap-4 md:grid-cols-4">
              <div>
                <label className="block text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  THC Min %
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.thc_min ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      thc_min: e.target.value ? parseFloat(e.target.value) : null,
                    })
                  }
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                />
              </div>
              <div>
                <label className="block text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  THC Max %
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.thc_max ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      thc_max: e.target.value ? parseFloat(e.target.value) : null,
                    })
                  }
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                />
              </div>
              <div>
                <label className="block text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  CBD Min %
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.cbd_min ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cbd_min: e.target.value ? parseFloat(e.target.value) : null,
                    })
                  }
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                />
              </div>
              <div>
                <label className="block text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                  CBD Max %
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.cbd_max ?? ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      cbd_max: e.target.value ? parseFloat(e.target.value) : null,
                    })
                  }
                  className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                />
              </div>
            </div>
          </div>

          {/* Descriptions */}
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Short Description
            </label>
            <input
              type="text"
              maxLength={500}
              value={formData.short_description ?? ''}
              onChange={(e) => setFormData({ ...formData, short_description: e.target.value })}
              placeholder={t('admin.adminSeedLibrary.briefDescriptionForListViews')}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Full Description
            </label>
            <textarea
              rows={4}
              value={formData.description ?? ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder={t('admin.adminSeedLibrary.detailedDescriptionIncludingEffectsTaste')}
              className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream resize-none"
            />
          </div>

          {/* Genetics */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Breeder
              </label>
              <input
                type="text"
                value={formData.breeder ?? ''}
                onChange={(e) => setFormData({ ...formData, breeder: e.target.value })}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Origin
              </label>
              <input
                type="text"
                value={formData.origin ?? ''}
                onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
              />
            </div>
          </div>

          {/* Cultivation */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Grow Difficulty
              </label>
              <select
                value={formData.grow_difficulty ?? ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    grow_difficulty: e.target.value as any || null,
                  })
                }
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
              >
                <option value="">Not specified</option>
                <option value="easy">Easy</option>
                <option value="moderate">Moderate</option>
                <option value="difficult">Difficult</option>
                <option value="expert">Expert</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Flowering Min (days)
              </label>
              <input
                type="number"
                min="0"
                value={formData.flowering_time_min ?? ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    flowering_time_min: e.target.value ? parseInt(e.target.value) : null,
                  })
                }
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Flowering Max (days)
              </label>
              <input
                type="number"
                min="0"
                value={formData.flowering_time_max ?? ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    flowering_time_max: e.target.value ? parseInt(e.target.value) : null,
                  })
                }
                className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
              />
            </div>
          </div>

          {/* Publishing */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="is_published"
              checked={formData.is_published}
              onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
              className="rounded border-brand-border dark:border-earth-700 text-green-600 focus:ring-green-500"
            />
            <label
              htmlFor="is_published"
              className="text-sm text-brand-dark dark:text-brand-cream"
            >
              Publish strain (make visible to patrons)
            </label>
          </div>
        </form>

        <div className="p-6 border-t border-brand-border dark:border-earth-700 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading || !formData.name}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 motion-safe:animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                {strain ? 'Update' : 'Create'} Strain
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
