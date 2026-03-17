/**
 * Admin Cannabis Information Resource Management Page
 *
 * Staff/Admin page for managing the library's cannabis educational resource.
 * Features:
 * - Strain management (create, edit, verify, publish, delete)
 * - Content moderation queue (reviews, discussions, replies)
 * - Analytics/statistics (popular strains, view counts, review stats)
 * - Review moderation with approve/reject workflow
 * - Education resource management
 * - Events management
 * - Staff training resources
 */

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Leaf,
  Plus,
  Edit,
  Trash2,
  Search,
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
  MessageSquare,
  GraduationCap,
  FileText,
  Activity,
  TrendingUp,
  Award,
  HelpCircle,
  ChevronDown,
  ChevronUp,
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
  getStaffTrainingResources,
  getFAQ,
  type CannabisStrainSummary,
  type CannabisStrain,
  type CannabisStrainCreate,
  type CannabisStrainUpdate,
  type StrainType,
  type ModerationQueueItem,
  type PopularStrainStats,
  type EducationResource,
  type CannabisEvent,
  type StaffQAResponse,
} from '../api/cannabis-api'
import { useTranslation } from '@/i18n'

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

type TabType = 'dashboard' | 'strains' | 'moderation' | 'education' | 'events' | 'training' | 'faq'

const STRAIN_TYPES: { value: StrainType; label: string }[] = [
  { value: 'indica', label: 'Indica' },
  { value: 'sativa', label: 'Sativa' },
  { value: 'hybrid', label: 'Hybrid' },
]

const STRAIN_TYPE_COLORS: Record<string, string> = {
  indica: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
  sativa: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300',
  hybrid: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300',
}

// ============================================================================
// STAT CARD COMPONENT
// ============================================================================

interface StatCardProps {
  title: string
  value: number | string
  icon: React.ElementType
  color: 'green' | 'yellow' | 'blue' | 'purple' | 'red'
  description?: string
}

function StatCard({ title, value, icon: Icon, color, description }: StatCardProps): React.ReactElement {
  const { t } = useTranslation()
  const colorClasses: Record<string, string> = {
    green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400',
    yellow: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400',
    blue: 'bg-earth-50 dark:bg-earth-800/20 text-brand-accent dark:text-brand-accent-light',
    purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400',
    red: 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400',
  }

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5">
      <div className="flex items-start gap-4">
        <div className={`p-3 rounded-xl ${colorClasses[color]}`}>
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">{title}</p>
          <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream mt-0.5">{value}</p>
          {description && (
            <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-1">{description}</p>
          )}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// DASHBOARD TAB
// ============================================================================

interface DashboardTabProps {
  analytics: PopularStrainStats[] | undefined
  isLoading: boolean
  moderationCount: number
  educationCount: number
  eventsCount: number
  onSwitchTab: (tab: TabType) => void
}

function DashboardTab({ analytics, isLoading, moderationCount, educationCount, eventsCount, onSwitchTab }: DashboardTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <RefreshCw className="h-8 w-8 text-green-600 dark:text-green-400 motion-safe:animate-spin" aria-hidden="true" />
      </div>
    )
  }

  const totalViews = analytics?.reduce((sum, s) => sum + s.view_count, 0) ?? 0
  const totalReviews = analytics?.reduce((sum, s) => sum + s.review_count, 0) ?? 0
  const totalStrains = analytics?.length ?? 0

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Tracked Strains"
          value={totalStrains}
          icon={Leaf}
          color="green"
          description="In analytics data"
        />
        <StatCard
          title="Pending Moderation"
          value={moderationCount}
          icon={Shield}
          color={moderationCount > 0 ? 'yellow' : 'green'}
          description={moderationCount > 0 ? 'Requires attention' : 'All clear'}
        />
        <StatCard
          title="Total Views (30d)"
          value={totalViews.toLocaleString()}
          icon={Eye}
          color="blue"
          description="Anonymized aggregate"
        />
        <StatCard
          title="Total Reviews"
          value={totalReviews}
          icon={MessageSquare}
          color="purple"
          description="Across all strains"
        />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title="Education Resources"
          value={educationCount}
          icon={BookOpen}
          color="blue"
          description="Published articles & guides"
        />
        <StatCard
          title="Upcoming Events"
          value={eventsCount}
          icon={Calendar}
          color="purple"
          description="Scheduled events"
        />
        <StatCard
          title="Avg Rating"
          value={analytics && totalReviews > 0
            ? (analytics.reduce((sum, s) => sum + (s.average_rating ?? 0) * s.review_count, 0) / totalReviews).toFixed(1)
            : 'N/A'
          }
          icon={Star}
          color="yellow"
          description="Weighted across all strains"
        />
      </div>

      {/* Popular strains */}
      {analytics && analytics.length > 0 && (
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
          <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" aria-hidden="true" />
            Most Viewed Strains (Last 30 Days)
          </h3>
          <div className="space-y-3">
            {analytics.slice(0, 8).map((strain, index) => (
              <div
                key={strain.strain_id}
                className="flex items-center gap-3 p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-xl"
              >
                <span className="w-7 h-7 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-sm font-bold flex items-center justify-center flex-shrink-0">
                  {index + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-brand-dark dark:text-brand-cream truncate">{strain.strain_name}</p>
                </div>
                <div className="flex items-center gap-4 text-sm text-brand-dark/60 dark:text-brand-cream/70 flex-shrink-0">
                  <span className="flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    {strain.view_count.toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    {strain.review_count}
                  </span>
                  {strain.average_rating != null && (
                    <span className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500" aria-hidden="true" />
                      {strain.average_rating.toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Moderation alert */}
      {moderationCount > 0 && (
        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold text-amber-800 dark:text-amber-200">
                  {moderationCount} item{moderationCount !== 1 ? 's' : ''} pending moderation
                </p>
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  Reviews and discussions need staff review before publication.
                </p>
              </div>
            </div>
            <button
              onClick={() => onSwitchTab('moderation')}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium rounded-xl transition-colors flex-shrink-0"
            >
              Review Now
            </button>
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-6">
        <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: Plus, label: 'Add Strain', tab: 'strains' as TabType },
            { icon: Shield, label: 'Review Queue', tab: 'moderation' as TabType },
            { icon: BookOpen, label: 'Add Education', tab: 'education' as TabType },
            { icon: Calendar, label: 'Create Event', tab: 'events' as TabType },
          ].map((action) => (
            <button
              key={action.label}
              onClick={() => onSwitchTab(action.tab)}
              className="p-4 bg-brand-cream dark:bg-brand-surface/30 rounded-xl text-center hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors group"
            >
              <action.icon className="h-6 w-6 mx-auto mb-2 text-brand-dark/60 dark:text-brand-cream/70 group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors" aria-hidden="true" />
              <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">{action.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// STRAINS TAB
// ============================================================================

interface StrainsTabProps {
  strains: CannabisStrainSummary[]
  isLoading: boolean
  searchQuery: string
  setSearchQuery: (v: string) => void
  strainTypeFilter: StrainType | ''
  setStrainTypeFilter: (v: StrainType | '') => void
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
  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-brand-dark/40 dark:text-brand-cream/70" aria-hidden="true" />
          <input
            type="text"
            placeholder={t('admin.adminCannabis.searchStrainsByNameOr')}
            aria-label={t('admin.adminCannabis.searchStrainsByNameOr2')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
          />
        </div>
        <select
          value={strainTypeFilter}
          onChange={(e) => setStrainTypeFilter(e.target.value as StrainType | '')}
          className="px-4 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
          aria-label={t('admin.adminCannabis.filterByStrainType')}
        >
          <option value="">All Types</option>
          {STRAIN_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <button
          onClick={onAdd}
          className="px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl flex items-center gap-2 transition-colors"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Strain
        </button>
      </div>

      {/* Count */}
      {!isLoading && (
        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
          {strains.length} strain{strains.length !== 1 ? 's' : ''} found
        </p>
      )}

      {/* Table */}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <RefreshCw className="h-8 w-8 text-green-600 dark:text-green-400 motion-safe:animate-spin" aria-hidden="true" />
        </div>
      ) : (
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]" aria-label="Cannabis strains inventory">
              <thead className="bg-brand-cream dark:bg-brand-surface">
                <tr>
                  {['Strain', 'Type', 'THC/CBD', 'Rating', 'Status', 'Actions'].map((heading) => (
                    <th
                      key={heading}
                      className="px-4 py-3 text-left text-xs font-semibold text-brand-dark/60 dark:text-brand-cream/70 uppercase tracking-wider"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                {strains.map((strain) => (
                  <tr key={strain.id} className="hover:bg-brand-cream dark:hover:bg-brand-surface/30 transition-colors">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0">
                          <Leaf className="h-4 w-4 text-green-600 dark:text-green-400" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-brand-dark dark:text-brand-cream truncate max-w-[180px]">{strain.name}</p>
                          <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 line-clamp-1">
                            {strain.short_description ?? 'No description'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full capitalize ${STRAIN_TYPE_COLORS[strain.strain_type] ?? STRAIN_TYPE_COLORS.hybrid}`}>
                        {strain.strain_type}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-brand-dark dark:text-brand-cream">
                      <div>THC: {strain.thc_min ?? 0}–{strain.thc_max ?? 0}%</div>
                      {(strain.cbd_max ?? 0) > 0 && (
                        <div className="text-brand-dark/60 dark:text-brand-cream/70 text-xs">
                          CBD: {strain.cbd_min ?? 0}–{strain.cbd_max ?? 0}%
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {strain.avg_rating != null ? (
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" aria-hidden="true" />
                          <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">{strain.avg_rating.toFixed(1)}</span>
                          <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70">({strain.review_count})</span>
                        </div>
                      ) : (
                        <span className="text-sm text-brand-dark/40 dark:text-brand-cream/70">No reviews</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <span className={`inline-block w-2 h-2 rounded-full ${'is_verified' in strain && (strain as any).is_verified ? 'bg-green-500' : 'bg-yellow-500'}`} />
                        <span className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
                          {'is_verified' in strain && (strain as any).is_verified ? 'Verified' : 'Pending'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-1">
                        {!('is_verified' in strain && (strain as any).is_verified) && (
                          <button
                            onClick={() => onVerify(strain.id)}
                            className="p-2 text-green-600 dark:text-green-400 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                            title="Verify strain"
                          >
                            <CheckCircle className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          onClick={() => onEdit(strain.id)}
                          className="p-2 text-brand-dark/60 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors"
                          title="Edit strain"
                        >
                          <Edit className="h-4 w-4" aria-hidden="true" />
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => onDelete(strain.id)}
                            className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                            title="Delete strain"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {strains.length === 0 && (
            <div className="text-center py-12 text-brand-dark/60 dark:text-brand-cream/70">
              <Leaf className="h-12 w-12 mx-auto mb-4 opacity-30" aria-hidden="true" />
              <p className="font-medium">No strains found.</p>
              <p className="text-sm mt-1">{t('admin.adminCannabis.tryAdjustingYourSearchOr')}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// MODERATION TAB
// ============================================================================

interface ModerationTabProps {
  queue: ModerationQueueItem[]
  isLoading: boolean
  onApprove: (id: number) => void
  onReject: (id: number, reason?: string) => void
}

function ModerationTab({ queue, isLoading, onApprove, onReject }: ModerationTabProps): React.ReactElement {
  const { t } = useTranslation();
  const [rejectingId, setRejectingId] = useState<number | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <RefreshCw className="h-8 w-8 text-green-600 dark:text-green-400 motion-safe:animate-spin" aria-hidden="true" />
      </div>
    )
  }

  if (queue.length === 0) {
    return (
      <div className="text-center py-16 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
        <Shield className="h-16 w-16 mx-auto mb-4 text-green-600 dark:text-green-400 opacity-40" aria-hidden="true" />
        <h3 className="text-xl font-semibold text-brand-dark dark:text-brand-cream">All Caught Up!</h3>
        <p className="text-brand-dark/60 dark:text-brand-cream/70 mt-2">{t('admin.adminCannabis.noItemsPendingModerationGreat')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
          {queue.length} item{queue.length !== 1 ? 's' : ''} pending review
        </p>
        <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 text-xs rounded-full font-medium">
          Needs Attention
        </span>
      </div>

      {queue.map((item) => (
        <div
          key={item.id}
          className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              {/* Meta */}
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light capitalize">
                  {item.content_type}
                </span>
                {item.flag_count > 0 && (
                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300">
                    {item.flag_count} flag{item.flag_count !== 1 ? 's' : ''}
                  </span>
                )}
                {item.author_name && (
                  <span className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
                    by {item.author_name}
                  </span>
                )}
              </div>

              {/* Content preview */}
              <p className="text-brand-dark dark:text-brand-cream mb-2">
                {item.content_preview ?? 'No preview available'}
              </p>

              {/* Flag reasons */}
              {item.flag_reasons.length > 0 && (
                <div className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
                  <span className="font-medium">Flag reasons: </span>
                  {item.flag_reasons.join(', ')}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => onApprove(item.content_id)}
                className="p-2 text-green-600 dark:text-green-400 hover:bg-green-50 dark:bg-green-900/20 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                title="Approve"
              >
                <CheckCircle className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                onClick={() => setRejectingId(item.content_id)}
                className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:bg-red-900/20 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                title="Reject"
              >
                <XCircle className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Reject reason form */}
          {rejectingId === item.content_id && (
            <div className="mt-4 pt-4 border-t border-brand-border dark:border-earth-700">
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
                Reason for rejection (optional)
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t('admin.adminCannabis.explainWhyThisContentWas')}
                className="w-full p-3 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream resize-none text-sm"
                rows={2}
              />
              <div className="flex justify-end gap-2 mt-2">
                <button
                  onClick={() => { setRejectingId(null); setRejectReason('') }}
                  className="px-3 py-1.5 text-sm text-brand-dark/60 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onReject(item.content_id, rejectReason)
                    setRejectingId(null)
                    setRejectReason('')
                  }}
                  className="px-3 py-1.5 text-sm bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors"
                >
                  Confirm Rejection
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// EDUCATION TAB
// ============================================================================

interface EducationTabProps {
  resources: EducationResource[]
  isLoading: boolean
}

function EducationTab({ resources, isLoading }: EducationTabProps): React.ReactElement {
  const { t } = useTranslation();
  const topicLabels: Record<string, string> = {
    endocannabinoid_system: 'ECS',
    cannabinoids: 'Cannabinoids',
    terpenes: 'Terpenes',
    consumption_methods: 'Consumption',
    dosing: 'Dosing',
    safety: 'Safety',
    legal_status: 'Legal',
    medical_research: 'Medical Research',
    history: 'History',
    cultivation_basics: 'Cultivation',
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <RefreshCw className="h-8 w-8 text-green-600 dark:text-green-400 motion-safe:animate-spin" aria-hidden="true" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header actions */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
          {resources.length} resource{resources.length !== 1 ? 's' : ''}
        </p>
        <button className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl flex items-center gap-2 transition-colors text-sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Resource
        </button>
      </div>

      {resources.length === 0 ? (
        <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
          <BookOpen className="h-12 w-12 mx-auto mb-4 text-green-600 dark:text-green-400 opacity-40" aria-hidden="true" />
          <p className="text-brand-dark/60 dark:text-brand-cream/70">{t('admin.adminCannabis.noEducationalResourcesFound')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {resources.map((resource) => (
            <div
              key={resource.id}
              className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="p-2 bg-earth-100 dark:bg-earth-800/30 rounded-lg flex-shrink-0">
                    {resource.resource_type === 'video' ? (
                      <Activity className="h-5 w-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                    ) : (
                      <FileText className="h-5 w-5 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-brand-dark dark:text-brand-cream">{resource.title}</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-earth-50 dark:bg-earth-800/20 text-brand-accent dark:text-brand-accent-light">
                        {topicLabels[resource.topic] ?? resource.topic}
                      </span>
                      <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-brand-cream dark:bg-brand-surface text-brand-dark/60 dark:text-brand-cream/70 capitalize">
                        {resource.resource_type}
                      </span>
                      {resource.is_youth_appropriate && (
                        <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300">
                          Youth OK
                        </span>
                      )}
                    </div>
                    {resource.summary && (
                      <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mt-1 line-clamp-2">{resource.summary}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={`inline-block w-2 h-2 rounded-full ${resource.is_published ? 'bg-green-500' : 'bg-yellow-500'}`} />
                  <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
                    {resource.is_published ? 'Live' : 'Draft'}
                  </span>
                  <button
                    className="p-2 text-brand-dark/60 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors"
                    title="Edit resource"
                  >
                    <Edit className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// EVENTS TAB
// ============================================================================

interface EventsTabProps {
  events: CannabisEvent[]
  isLoading: boolean
}

function EventsTab({ events, isLoading }: EventsTabProps): React.ReactElement {
  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <RefreshCw className="h-8 w-8 text-green-600 dark:text-green-400 motion-safe:animate-spin" aria-hidden="true" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
          {events.length} event{events.length !== 1 ? 's' : ''}
        </p>
        <button className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl flex items-center gap-2 transition-colors text-sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Event
        </button>
      </div>

      {events.length === 0 ? (
        <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
          <Calendar className="h-12 w-12 mx-auto mb-4 text-green-600 dark:text-green-400 opacity-40" aria-hidden="true" />
          <p className="text-brand-dark/60 dark:text-brand-cream/70">No events scheduled.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event) => {
            const startDate = new Date(event.start_time)
            return (
              <div
                key={event.id}
                className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex-shrink-0">
                      <Calendar className="h-5 w-5 text-purple-600 dark:text-purple-400" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-brand-dark dark:text-brand-cream">{event.title}</h3>
                      <div className="flex items-center gap-3 mt-1 text-sm text-brand-dark/60 dark:text-brand-cream/70 flex-wrap">
                        <span>{startDate.toLocaleDateString()}</span>
                        <span>{startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {event.is_virtual && (
                          <span className="px-2 py-0.5 text-xs rounded-full bg-earth-50 dark:bg-earth-800/20 text-brand-accent dark:text-brand-accent-light">
                            Virtual
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-sm text-brand-dark/60 dark:text-brand-cream/70">
                        <Users className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {event.registration_count} registered
                          {event.max_attendees != null && ` / ${event.max_attendees} max`}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`inline-block w-2 h-2 rounded-full ${
                      event.is_cancelled ? 'bg-red-500' : event.is_published ? 'bg-green-500' : 'bg-yellow-500'
                    }`} />
                    <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
                      {event.is_cancelled ? 'Cancelled' : event.is_published ? 'Live' : 'Draft'}
                    </span>
                    <button
                      className="p-2 text-brand-dark/60 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors"
                      title="Edit event"
                    >
                      <Edit className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// TRAINING TAB
// ============================================================================

interface TrainingResource {
  id: number
  title: string
  description: string
  category: string
  difficulty_level: string
  is_required: boolean
  video_url: string | null
}

function TrainingTab(): React.ReactElement {
  const { t } = useTranslation();
  const { data: resources, isLoading } = useQuery({
    queryKey: ['cannabis-staff-training'],
    queryFn: () => getStaffTrainingResources(),
  })

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <RefreshCw className="h-8 w-8 text-green-600 dark:text-green-400 motion-safe:animate-spin" aria-hidden="true" />
      </div>
    )
  }

  const trainingList = (resources ?? []) as TrainingResource[]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">Staff Training Resources</h2>
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
          Training materials for library staff to provide accurate, helpful cannabis educational support to patrons.
        </p>
      </div>

      {trainingList.length === 0 ? (
        <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
          <GraduationCap className="h-12 w-12 mx-auto mb-4 text-green-600 dark:text-green-400 opacity-40" aria-hidden="true" />
          <p className="text-brand-dark/60 dark:text-brand-cream/70">{t('admin.adminCannabis.noTrainingResourcesAvailableYet')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {trainingList.map((resource) => (
            <div
              key={resource.id}
              className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg flex-shrink-0">
                    <Award className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium text-brand-dark dark:text-brand-cream">{resource.title}</h3>
                      {resource.is_required && (
                        <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300">
                          Required
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-brand-dark/60 dark:text-brand-cream/70">
                      <span className="capitalize">{resource.category}</span>
                      <span>•</span>
                      <span className="capitalize">{resource.difficulty_level}</span>
                    </div>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">{resource.description}</p>
                  </div>
                </div>
                {resource.video_url && (
                  <a
                    href={resource.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex-shrink-0"
                  >
                    Watch
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// FAQ TAB (Admin view)
// ============================================================================

function FAQAdminTab(): React.ReactElement {
  const { t } = useTranslation();
  const { data: faqItems, isLoading } = useQuery({
    queryKey: ['cannabis-faq-admin'],
    queryFn: () => getFAQ(1, 50),
  })
  const [expandedFaq, setExpandedFaq] = useState<Set<number>>(new Set())

  const toggleFaq = (id: number) => {
    setExpandedFaq((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <RefreshCw className="h-8 w-8 text-green-600 dark:text-green-400 motion-safe:animate-spin" aria-hidden="true" />
      </div>
    )
  }

  const faqList = faqItems ?? []

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream">FAQ Management</h2>
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mt-1">
            Published Q&A that patrons can view. Answer patron questions from the moderation queue.
          </p>
        </div>
      </div>

      {faqList.length === 0 ? (
        <div className="text-center py-12 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700">
          <HelpCircle className="h-12 w-12 mx-auto mb-4 text-green-600 dark:text-green-400 opacity-40" aria-hidden="true" />
          <p className="text-brand-dark/60 dark:text-brand-cream/70">{t('admin.adminCannabis.noPublishedQAYet')}</p>
          <p className="text-sm text-brand-dark/50 dark:text-brand-cream/70 mt-1">
            Answer patron questions and mark them as published to add them here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {faqList.map((item: StaffQAResponse) => (
            <div key={item.id} className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
              <button
                onClick={() => toggleFaq(item.id)}
                className="w-full p-4 flex items-start gap-3 text-left"
                aria-expanded={expandedFaq.has(item.id)}
              >
                <HelpCircle className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span className="flex-1 font-medium text-brand-dark dark:text-brand-cream text-sm">{item.question}</span>
                <div className="flex items-center gap-2">
                  <span className={`inline-block w-1.5 h-1.5 rounded-full ${item.is_published ? 'bg-green-500' : 'bg-yellow-500'}`} />
                  {expandedFaq.has(item.id) ? (
                    <ChevronUp className="w-4 h-4 text-brand-dark/40 dark:text-brand-cream/70" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-brand-dark/40 dark:text-brand-cream/70" aria-hidden="true" />
                  )}
                </div>
              </button>
              {expandedFaq.has(item.id) && item.answer && (
                <div className="px-4 pb-4 pt-0 border-t border-brand-border dark:border-earth-700">
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 pt-3">{item.answer}</p>
                  <p className="text-xs text-brand-dark/40 dark:text-brand-cream/70 mt-2">
                    Answered: {item.answered_at ? new Date(item.answered_at).toLocaleDateString() : 'Unknown'}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================================================
// STRAIN FORM MODAL
// ============================================================================

interface StrainFormModalProps {
  strain: CannabisStrain | null
  isLoading: boolean
  onSave: (data: CannabisStrainCreate | CannabisStrainUpdate) => void
  onClose: () => void
}

function StrainFormModal({ strain, isLoading, onSave, onClose }: StrainFormModalProps): React.ReactElement {
  const { t } = useTranslation();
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
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label={strain ? 'Edit Strain' : 'Add New Strain'}>
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl max-w-2xl w-full my-8">
        {/* Header */}
        <div className="p-6 border-b border-brand-border dark:border-earth-700">
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
            <Leaf className="h-5 w-5 text-green-600 dark:text-green-400" aria-hidden="true" />
            {strain ? 'Edit Strain' : 'Add New Strain'}
          </h2>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
          {/* Basic */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Strain Name <span className="text-red-500" aria-hidden="true">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Strain Type <span className="text-red-500" aria-hidden="true">*</span>
              </label>
              <select
                value={formData.strain_type}
                onChange={(e) => setFormData({ ...formData, strain_type: e.target.value as StrainType })}
                className="w-full px-3 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-green-500"
              >
                {STRAIN_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Cannabinoids */}
          <fieldset>
            <legend className="text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">Cannabinoid Content (%)</legend>
            <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
              {[
                { label: 'THC Min', field: 'thc_min' as const },
                { label: 'THC Max', field: 'thc_max' as const },
                { label: 'CBD Min', field: 'cbd_min' as const },
                { label: 'CBD Max', field: 'cbd_max' as const },
              ].map(({ label, field }) => (
                <div key={field}>
                  <label className="block text-xs text-brand-dark/60 dark:text-brand-cream/70 mb-1">{label}</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={formData[field] ?? ''}
                    onChange={(e) => setFormData({ ...formData, [field]: e.target.value ? parseFloat(e.target.value) : null })}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream text-sm focus:ring-2 focus:ring-green-500"
                    placeholder="—"
                  />
                </div>
              ))}
            </div>
          </fieldset>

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
              placeholder={t('admin.adminCannabis.briefDescriptionForCatalogViews')}
              className="w-full px-3 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-green-500"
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
              placeholder="Detailed educational description..."
              className="w-full px-3 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream resize-none focus:ring-2 focus:ring-green-500"
            />
          </div>

          {/* Genetics */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Breeder</label>
              <input
                type="text"
                value={formData.breeder ?? ''}
                onChange={(e) => setFormData({ ...formData, breeder: e.target.value })}
                className="w-full px-3 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Origin/Region</label>
              <input
                type="text"
                value={formData.origin ?? ''}
                onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                className="w-full px-3 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>

          {/* Cultivation */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Grow Difficulty</label>
              <select
                value={formData.grow_difficulty ?? ''}
                onChange={(e) => setFormData({ ...formData, grow_difficulty: e.target.value as any || null })}
                className="w-full px-3 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-green-500"
              >
                <option value="">Not specified</option>
                <option value="easy">Easy</option>
                <option value="moderate">Moderate</option>
                <option value="difficult">Difficult</option>
                <option value="expert">Expert Only</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Flowering Min (days)</label>
              <input
                type="number"
                min="0"
                value={formData.flowering_time_min ?? ''}
                onChange={(e) => setFormData({ ...formData, flowering_time_min: e.target.value ? parseInt(e.target.value) : null })}
                className="w-full px-3 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-green-500"
                placeholder="—"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">Flowering Max (days)</label>
              <input
                type="number"
                min="0"
                value={formData.flowering_time_max ?? ''}
                onChange={(e) => setFormData({ ...formData, flowering_time_max: e.target.value ? parseInt(e.target.value) : null })}
                className="w-full px-3 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-green-500"
                placeholder="—"
              />
            </div>
          </div>

          {/* Published */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="form-is-published"
              checked={formData.is_published ?? true}
              onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
              className="rounded border-brand-border dark:border-earth-700 text-green-600 focus:ring-green-500"
            />
            <label htmlFor="form-is-published" className="text-sm text-brand-dark dark:text-brand-cream">
              Publish strain (visible to verified patrons)
            </label>
          </div>
        </form>

        {/* Footer */}
        <div className="p-6 border-t border-brand-border dark:border-earth-700 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2.5 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading || !formData.name}
            className="px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" aria-hidden="true" />
                {strain ? 'Update Strain' : 'Create Strain'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// MAIN ADMIN PAGE
// ============================================================================

export default function AdminCannabisPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [searchQuery, setSearchQuery] = useState('')
  const [strainTypeFilter, setStrainTypeFilter] = useState<StrainType | ''>('')
  const [showStrainForm, setShowStrainForm] = useState(false)
  const [editingStrain, setEditingStrain] = useState<CannabisStrain | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null)

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'
  const isStaff = isAdmin || user?.role === 'STAFF' || user?.role === 'DIRECTOR'

  // Queries
  const { data: strainsData, isLoading: strainsLoading } = useQuery({
    queryKey: ['admin-cannabis-strains', searchQuery, strainTypeFilter],
    queryFn: () => searchStrains({
      ...(searchQuery ? { query: searchQuery } : {}),
      ...(strainTypeFilter ? { strain_type: strainTypeFilter } : {}),
      per_page: 50,
      sort_by: 'name',
      sort_order: 'asc',
    }),
    enabled: activeTab === 'strains',
  })

  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ['cannabis-admin-analytics'],
    queryFn: () => getPopularStrainsAnalytics(30, 15),
    enabled: activeTab === 'dashboard',
  })

  const { data: moderationQueue, isLoading: moderationLoading } = useQuery({
    queryKey: ['cannabis-moderation-queue'],
    queryFn: () => getModerationQueue(),
    enabled: activeTab === 'moderation' || activeTab === 'dashboard',
  })

  const { data: educationData, isLoading: educationLoading } = useQuery({
    queryKey: ['cannabis-education-admin'],
    queryFn: () => getEducationResources(undefined, undefined, 1, 50),
    enabled: activeTab === 'education' || activeTab === 'dashboard',
  })

  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['cannabis-events-admin'],
    queryFn: () => getCannabisEvents(undefined, 1, 50),
    enabled: activeTab === 'events' || activeTab === 'dashboard',
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: createStrain,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-cannabis-strains'] })
      toast.success('Strain created successfully')
      setShowStrainForm(false)
    },
    onError: () => toast.error(t('admin.adminCannabis.failedToCreateStrain')),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: CannabisStrainUpdate }) => updateStrain(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-cannabis-strains'] })
      toast.success('Strain updated successfully')
      setEditingStrain(null)
      setShowStrainForm(false)
    },
    onError: () => toast.error(t('admin.adminCannabis.failedToUpdateStrain')),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteStrain,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-cannabis-strains'] })
      toast.success('Strain deleted')
      setDeleteConfirmId(null)
    },
    onError: () => toast.error(t('admin.adminCannabis.failedToDeleteStrain')),
  })

  const verifyMutation = useMutation({
    mutationFn: verifyStrain,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-cannabis-strains'] })
      toast.success('Strain verified')
    },
    onError: () => toast.error(t('admin.adminCannabis.failedToVerifyStrain')),
  })

  const moderateMutation = useMutation({
    mutationFn: ({ reviewId, action, reason }: { reviewId: number; action: 'approved' | 'rejected' | 'flagged'; reason?: string }) =>
      moderateReview(reviewId, action, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cannabis-moderation-queue'] })
      toast.success('Content moderated')
    },
    onError: () => toast.error(t('admin.adminCannabis.failedToModerateContent')),
  })

  // Access control
  if (!isStaff) {
    return (
      <div className="min-h-screen bg-brand-cream dark:bg-brand-dark py-20">
        <div className="max-w-md mx-auto px-4 text-center">
          <AlertTriangle className="w-16 h-16 text-brand-dark/40 dark:text-brand-cream/70 mx-auto mb-4" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-brand-dark dark:text-brand-cream">Staff-Only Area</h1>
          <p className="text-brand-dark/60 dark:text-brand-cream/70 mt-2">
            Staff or administrator access is required to view this page.
          </p>
        </div>
      </div>
    )
  }

  const tabs: { id: TabType; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'strains', label: 'Strains', icon: Leaf },
    {
      id: 'moderation',
      label: 'Moderation',
      icon: Shield,
      badge: moderationQueue?.length ?? 0,
    },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'events', label: 'Events', icon: Calendar },
    { id: 'training', label: 'Staff Training', icon: Award },
    { id: 'faq', label: 'FAQ', icon: HelpCircle },
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page header */}
      <header className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
            <Leaf className="h-7 w-7 text-green-600 dark:text-green-400" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-brand-dark dark:text-brand-cream">
              Cannabis Resource Administration
            </h1>
            <p className="text-brand-dark/60 dark:text-brand-cream/70 text-sm mt-0.5">
              Manage strain catalog, moderate content, track analytics, and maintain educational resources.
            </p>
          </div>
        </div>

        {/* Legal reminder */}
        <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0" aria-hidden="true" />
            <p className="text-xs text-amber-800 dark:text-amber-200">
              Reminder: All content must be educational in nature. The library does not sell, distribute, or
              facilitate the acquisition of cannabis products. Consult the legal compliance team with questions.
            </p>
          </div>
        </div>
      </header>

      {/* Tab navigation */}
      <div className="border-b border-brand-border dark:border-earth-700 mb-6 overflow-x-auto">
        <nav className="flex gap-1" aria-label="Admin section tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-green-600 dark:border-green-400 text-green-600 dark:text-green-400'
                  : 'border-transparent text-brand-dark/60 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream'
              }`}
              aria-current={activeTab === tab.id ? 'page' : undefined}
            >
              <tab.icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
              {tab.badge != null && tab.badge > 0 && (
                <span className="inline-flex items-center justify-center w-4 h-4 text-xs font-bold bg-amber-500 text-white rounded-full">
                  {tab.badge > 9 ? '9+' : tab.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      {activeTab === 'dashboard' && (
        <DashboardTab
          analytics={analyticsData}
          isLoading={analyticsLoading}
          moderationCount={moderationQueue?.length ?? 0}
          educationCount={educationData?.items.length ?? 0}
          eventsCount={eventsData?.length ?? 0}
          onSwitchTab={setActiveTab}
        />
      )}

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
              toast.error(t('admin.adminCannabis.failedToLoadStrainDetails'))
            }
          }}
          onDelete={(id) => setDeleteConfirmId(id)}
          onVerify={(id) => verifyMutation.mutate(id)}
        />
      )}

      {activeTab === 'moderation' && (
        <ModerationTab
          queue={moderationQueue ?? []}
          isLoading={moderationLoading}
          onApprove={(id) => moderateMutation.mutate({ reviewId: id, action: 'approved' })}
          onReject={(id, reason) => moderateMutation.mutate({ reviewId: id, action: 'rejected', reason })}
        />
      )}

      {activeTab === 'education' && (
        <EducationTab
          resources={educationData?.items ?? []}
          isLoading={educationLoading}
        />
      )}

      {activeTab === 'events' && (
        <EventsTab
          events={eventsData ?? []}
          isLoading={eventsLoading}
        />
      )}

      {activeTab === 'training' && <TrainingTab />}

      {activeTab === 'faq' && <FAQAdminTab />}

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
      {deleteConfirmId != null && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-label="Delete strain confirmation" onKeyDown={(e) => { if (e.key === 'Escape') setDeleteConfirmId(null) }}>
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-xl max-w-sm w-full p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <Trash2 className="h-5 w-5 text-red-600 dark:text-red-400" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">Delete Strain?</h2>
            </div>
            <p className="text-brand-dark/70 dark:text-brand-cream/80 text-sm mb-5">
              This action cannot be undone. The strain and all associated reviews, terpene profiles, and dispensary links will be permanently removed.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2.5 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteConfirmId)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleteMutation.isPending ? (
                  <>
                    <RefreshCw className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    Delete Permanently
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
