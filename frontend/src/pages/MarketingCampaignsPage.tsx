import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Mail,
  Users,
  BarChart3,
  Tag,
  Plus,
  Edit2,
  Trash2,
  Send,
  Calendar,
  Eye,
  Search,
  Filter,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  AlertCircle,
  X,
  Loader2,
  FileText,
  Megaphone,
  Bell,
  ClipboardList,
} from 'lucide-react'
import DOMPurify from 'dompurify'
import { useAuth } from '@/contexts/AuthContext'
import toast from 'react-hot-toast'
import {
  getCampaigns,
  getMarketingAnalytics,
  getSubscribers,
  getInterestCategories,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  sendCampaign,
  createInterestCategory,
  type MarketingCampaign,
  type CampaignCreate,
  type CampaignUpdate,
  type MarketingAnalytics,
  type NewsletterSubscription,
  type InterestCategory,
  type InterestCategoryCreate,
  getCampaignStatusLabel,
  getCampaignStatusColor,
  getCampaignTypeLabel,
  getStatusLabel,
  getStatusColor,
  getFrequencyLabel,
} from '@/api/marketing-api'
import { useTranslation } from '@/i18n'

type TabId = 'campaigns' | 'subscribers' | 'analytics' | 'interests'

interface Tab {
  id: TabId
  label: string
  icon: React.ElementType
}

const tabs: Tab[] = [
  { id: 'campaigns', label: 'Campaigns', icon: Mail },
  { id: 'subscribers', label: 'Subscribers', icon: Users },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'interests', label: 'Interest Categories', icon: Tag },
]

export default function MarketingCampaignsPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token } = useAuth()
  const [activeTab, setActiveTab] = useState<TabId>('campaigns')

  // Check authorization
  if (!user || !['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-brand-cream via-brand-cream to-earth-50 dark:from-brand-dark dark:via-earth-800 dark:to-brand-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <AlertCircle className="w-16 h-16 text-brand-dark/70 dark:text-brand-cream/80 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream">Staff-Only Area</h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-2">{t('marketingCampaigns.staffOrAdminAccessRequired')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-cream via-brand-cream to-earth-50 dark:from-brand-dark dark:via-earth-800 dark:to-brand-dark py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">
            Marketing Campaigns
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80">
            Manage newsletters, campaigns, subscribers, and marketing analytics
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-brand-accent text-white'
                  : 'bg-white dark:bg-earth-800 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'campaigns' && <CampaignsTab token={token!} />}
        {activeTab === 'subscribers' && <SubscribersTab token={token!} />}
        {activeTab === 'analytics' && <AnalyticsTab token={token!} />}
        {activeTab === 'interests' && <InterestsTab token={token!} />}
      </div>
    </div>
  )
}

// ==================== Campaigns Tab ====================

function CampaignsTab({ token }: { token: string }): React.ReactElement {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<MarketingCampaign | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<MarketingCampaign | null>(null)
  const [viewCampaign, setViewCampaign] = useState<MarketingCampaign | null>(null)
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const { data: campaignData, isLoading } = useQuery({
    queryKey: ['marketing-campaigns', filterStatus],
    queryFn: () => getCampaigns(token, {
      status: filterStatus !== 'all' ? filterStatus as MarketingCampaign['status'] : undefined,
    }),
  })

  const { data: interests = [] } = useQuery({
    queryKey: ['interest-categories'],
    queryFn: () => getInterestCategories(),
  })

  const createMutation = useMutation({
    mutationFn: (data: CampaignCreate) => createCampaign(token, data),
    onSuccess: () => {
      toast.success('Campaign created successfully')
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] })
      setShowForm(false)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: CampaignUpdate }) => updateCampaign(token, id, data),
    onSuccess: () => {
      toast.success('Campaign updated successfully')
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] })
      setShowForm(false)
      setEditingCampaign(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCampaign(token, id),
    onSuccess: () => {
      toast.success('Campaign deleted successfully')
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] })
      setDeleteConfirm(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const sendMutation = useMutation({
    mutationFn: (id: number) => sendCampaign(token, id),
    onSuccess: (data) => {
      toast.success(`Campaign sent to ${data.recipients} recipients`)
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const campaigns = campaignData?.campaigns ?? []
  const filteredCampaigns = campaigns.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.subject.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleSubmit = (data: CampaignCreate) => {
    if (editingCampaign) {
      updateMutation.mutate({ id: editingCampaign.id, data })
    } else {
      createMutation.mutate(data)
    }
  }

  const getCampaignTypeIcon = (type: MarketingCampaign['campaign_type']) => {
    switch (type) {
      case 'newsletter':
        return Mail
      case 'promotion':
        return Megaphone
      case 'announcement':
        return Bell
      case 'event':
        return Calendar
      case 'survey':
        return ClipboardList
      default:
        return FileText
    }
  }

  if (showForm) {
    return (
      <CampaignForm
        campaign={editingCampaign}
        interests={interests}
        onSubmit={handleSubmit}
        onCancel={() => {
          setShowForm(false)
          setEditingCampaign(null)
        }}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Actions Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="flex flex-1 gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/50 dark:text-brand-cream/70" />
            <input
              type="text"
              placeholder="Search campaigns..."
              aria-label="Search campaigns"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
            <option value="sent">Sent</option>
            <option value="paused">Paused</option>
          </select>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl flex items-center gap-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Create Campaign
        </button>
      </div>

      {/* Campaigns List */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-xl p-8 text-center">
          <Mail className="w-12 h-12 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-4" />
          <p className="text-brand-dark/70 dark:text-brand-cream/80">
            {searchQuery ? 'No campaigns found matching your search' : 'No campaigns yet. Create your first campaign!'}
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-xl overflow-hidden border border-brand-border dark:border-earth-700">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-brand-cream dark:bg-brand-surface">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Campaign</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Type</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Scheduled</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-brand-dark dark:text-brand-cream">Open Rate</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-brand-dark dark:text-brand-cream">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                {filteredCampaigns.map((campaign) => {
                  const TypeIcon = getCampaignTypeIcon(campaign.campaign_type)
                  return (
                    <tr key={campaign.id} className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/30 transition-colors">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-brand-dark dark:text-brand-cream">{campaign.name}</p>
                          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 line-clamp-1">{campaign.subject}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                          <TypeIcon className="w-4 h-4" />
                          {getCampaignTypeLabel(campaign.campaign_type)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCampaignStatusColor(campaign.status)}`}>
                          {getCampaignStatusLabel(campaign.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                        {campaign.scheduled_at
                          ? new Date(campaign.scheduled_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            })
                          : '-'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {campaign.stats ? (
                          <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                            {campaign.stats.open_rate.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-sm text-brand-dark/50 dark:text-brand-cream/70">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setViewCampaign(campaign)}
                            className="p-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors"
                            title="View campaign"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {campaign.status === 'draft' && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingCampaign(campaign)
                                  setShowForm(true)
                                }}
                                className="p-2 text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg transition-colors"
                                title="Edit campaign"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => sendMutation.mutate(campaign.id)}
                                disabled={sendMutation.isPending}
                                className="p-2 text-green-600 dark:text-green-400 hover:bg-green-100 dark:bg-green-900/30 dark:hover:bg-green-900/30 rounded-lg transition-colors disabled:opacity-50"
                                title="Send campaign"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setDeleteConfirm(campaign)}
                            className="p-2 text-red-600 dark:text-red-400 hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                            title="Delete campaign"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Campaign Modal */}
      {viewCampaign && (
        <CampaignViewModal
          campaign={viewCampaign}
          onClose={() => setViewCampaign(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-6">
            <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2">Delete Campaign?</h2>
            <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
              Are you sure you want to delete "{deleteConfirm.name}"? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream/80 rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteConfirm.id)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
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

// ==================== Campaign Form ====================

function CampaignForm({
  campaign,
  interests,
  onSubmit,
  onCancel,
  isLoading,
}: {
  campaign: MarketingCampaign | null
  interests: InterestCategory[]
  onSubmit: (data: CampaignCreate) => void
  onCancel: () => void
  isLoading: boolean
}): React.ReactElement {
  const [formData, setFormData] = useState<CampaignCreate>({
    name: campaign?.name ?? '',
    description: campaign?.description ?? '',
    campaign_type: campaign?.campaign_type ?? 'newsletter',
    subject: campaign?.subject ?? '',
    content: campaign?.content ?? '',
    target_interests: campaign?.target_interests ?? [],
    target_segments: campaign?.target_segments ?? [],
    scheduled_at: campaign?.scheduled_at ? campaign.scheduled_at.slice(0, 16) : '',
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      ...formData,
      ...(formData.scheduled_at ? { scheduled_at: formData.scheduled_at } : {}),
    })
  }

  const toggleInterest = (id: number) => {
    setFormData((prev) => ({
      ...prev,
      target_interests: prev.target_interests?.includes(id)
        ? prev.target_interests.filter((i) => i !== id)
        : [...(prev.target_interests ?? []), id],
    }))
  }

  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-serif font-semibold text-brand-dark dark:text-brand-cream">
          {campaign ? 'Edit Campaign' : 'Create Campaign'}
        </h2>
        <button
          onClick={onCancel}
          className="p-2 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-full transition-colors"
        >
          <X className="w-5 h-5 text-brand-dark dark:text-brand-cream" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              Campaign Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
              placeholder="January Newsletter"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
              Campaign Type *
            </label>
            <select
              required
              value={formData.campaign_type}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  campaign_type: e.target.value as MarketingCampaign['campaign_type'],
                }))
              }
              className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
            >
              <option value="newsletter">Newsletter</option>
              <option value="promotion">Promotion</option>
              <option value="announcement">Announcement</option>
              <option value="event">Event</option>
              <option value="survey">Survey</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
            Description
          </label>
          <input
            type="text"
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
            placeholder={t('marketingCampaigns.briefDescriptionOfThisCampaign')}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
            Email Subject *
          </label>
          <input
            type="text"
            required
            value={formData.subject}
            onChange={(e) => setFormData((prev) => ({ ...prev, subject: e.target.value }))}
            className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
            placeholder={t('marketingCampaigns.whatSNewAtYour')}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
            Email Content *
          </label>
          <textarea
            required
            rows={8}
            value={formData.content}
            onChange={(e) => setFormData((prev) => ({ ...prev, content: e.target.value }))}
            className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent resize-none"
            placeholder={t('marketingCampaigns.enterEmailContentHtmlSupported')}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
            Target Interests
          </label>
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mb-3">
            Select which interest categories to target. Leave empty to send to all subscribers.
          </p>
          <div className="flex flex-wrap gap-2">
            {interests.map((interest) => (
              <button
                key={interest.id}
                type="button"
                onClick={() => toggleInterest(interest.id)}
                className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                  formData.target_interests?.includes(interest.id)
                    ? 'bg-brand-accent text-white'
                    : 'bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream hover:bg-brand-accent/20'
                }`}
              >
                {interest.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-2">
            Schedule Send Time
          </label>
          <input
            type="datetime-local"
            value={formData.scheduled_at}
            onChange={(e) => setFormData((prev) => ({ ...prev, scheduled_at: e.target.value }))}
            className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
          />
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mt-1">
            Leave empty to save as draft
          </p>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 px-4 py-2 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream/80 rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-brand-accent/50 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                Saving...
              </>
            ) : campaign ? (
              'Update Campaign'
            ) : (
              'Create Campaign'
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

// ==================== Campaign View Modal ====================

function CampaignViewModal({
  campaign,
  onClose,
}: {
  campaign: MarketingCampaign
  onClose: () => void
}): React.ReactElement {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg max-w-3xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-brand-border dark:border-earth-700">
          <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream">
            {campaign.name}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 120px)' }}>
          {/* Campaign Info */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Type</p>
              <p className="font-medium text-brand-dark dark:text-brand-cream">
                {getCampaignTypeLabel(campaign.campaign_type)}
              </p>
            </div>
            <div>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Status</p>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCampaignStatusColor(campaign.status)}`}>
                {getCampaignStatusLabel(campaign.status)}
              </span>
            </div>
            <div>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Created</p>
              <p className="font-medium text-brand-dark dark:text-brand-cream">
                {new Date(campaign.created_at).toLocaleDateString()}
              </p>
            </div>
            <div>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">
                {campaign.sent_at ? 'Sent' : 'Scheduled'}
              </p>
              <p className="font-medium text-brand-dark dark:text-brand-cream">
                {campaign.sent_at
                  ? new Date(campaign.sent_at).toLocaleDateString()
                  : campaign.scheduled_at
                  ? new Date(campaign.scheduled_at).toLocaleDateString()
                  : '-'}
              </p>
            </div>
          </div>

          {/* Stats */}
          {campaign.stats && (
            <div className="bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl p-4 mb-6">
              <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">Campaign Performance</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                    {campaign.stats.total_recipients.toLocaleString()}
                  </p>
                  <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Recipients</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {campaign.stats.open_rate.toFixed(1)}%
                  </p>
                  <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Open Rate</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">
                    {campaign.stats.click_rate.toFixed(1)}%
                  </p>
                  <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Click Rate</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                    {campaign.stats.unsubscribe_rate.toFixed(2)}%
                  </p>
                  <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Unsubscribe</p>
                </div>
              </div>
            </div>
          )}

          {/* Subject & Content */}
          <div className="space-y-4">
            <div>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mb-1">Subject</p>
              <p className="font-medium text-brand-dark dark:text-brand-cream">{campaign.subject}</p>
            </div>
            <div>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mb-1">Content Preview</p>
              <div
                className="bg-white dark:bg-earth-700 border border-brand-border dark:border-earth-500 rounded-lg p-4 prose dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(campaign.content) }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ==================== Subscribers Tab ====================

function SubscribersTab({ token }: { token: string }): React.ReactElement {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  const { data: subscriberData, isLoading } = useQuery({
    queryKey: ['marketing-subscribers', filterStatus, searchQuery],
    queryFn: () => getSubscribers(token, {
      status: filterStatus !== 'all' ? filterStatus as any : undefined,
      ...(searchQuery ? { search: searchQuery } : {}),
    }),
  })

  const subscribers = subscriberData?.subscribers ?? []

  return (
    <div className="space-y-6">
      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/50 dark:text-brand-cream/70" />
          <input
            type="text"
            placeholder={t('marketingCampaigns.searchByEmailOrName')}
            aria-label={t('marketingCampaigns.searchByEmailOrName2')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="unsubscribed">Unsubscribed</option>
          <option value="bounced">Bounced</option>
        </select>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Total Subscribers</p>
          <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
            {subscriberData?.total.toLocaleString() ?? '-'}
          </p>
        </div>
        <div className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Active</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">
            {subscribers.filter((s) => s.status === 'active').length}
          </p>
        </div>
        <div className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Pending</p>
          <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
            {subscribers.filter((s) => s.status === 'pending').length}
          </p>
        </div>
        <div className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">Unsubscribed</p>
          <p className="text-2xl font-bold text-earth-600 dark:text-earth-300">
            {subscribers.filter((s) => s.status === 'unsubscribed').length}
          </p>
        </div>
      </div>

      {/* Subscribers Table */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : subscribers.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-xl p-8 text-center">
          <Users className="w-12 h-12 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-4" />
          <p className="text-brand-dark/70 dark:text-brand-cream/80">No subscribers found</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-earth-800 rounded-xl overflow-hidden border border-brand-border dark:border-earth-700">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-brand-cream dark:bg-brand-surface">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Subscriber</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Frequency</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Subscribed</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-brand-dark dark:text-brand-cream">Interests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                {subscribers.map((subscriber) => (
                  <tr key={subscriber.id} className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/30 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-brand-dark dark:text-brand-cream">
                          {subscriber.first_name} {subscriber.last_name}
                        </p>
                        <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">{subscriber.email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(subscriber.status)}`}>
                        {getStatusLabel(subscriber.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                      {getFrequencyLabel(subscriber.frequency)}
                    </td>
                    <td className="px-4 py-3 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                      {new Date(subscriber.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {subscriber.interests.slice(0, 3).map((interest) => (
                          <span
                            key={interest.id}
                            className="px-2 py-0.5 bg-brand-cream dark:bg-brand-surface text-xs rounded-full text-brand-dark dark:text-brand-cream"
                          >
                            {interest.name}
                          </span>
                        ))}
                        {subscriber.interests.length > 3 && (
                          <span className="px-2 py-0.5 text-xs text-brand-dark/60 dark:text-brand-cream/70">
                            +{subscriber.interests.length - 3} more
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

// ==================== Analytics Tab ====================

function AnalyticsTab({ token }: { token: string }): React.ReactElement {
  const { t } = useTranslation();
  const [dateRange, setDateRange] = useState<number>(30)

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['marketing-analytics', dateRange],
    queryFn: () => getMarketingAnalytics(token, { days: dateRange }),
  })

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="bg-white dark:bg-earth-800 rounded-xl p-8 text-center">
        <BarChart3 className="w-12 h-12 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-4" />
        <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('marketingCampaigns.noAnalyticsDataAvailable')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <div className="flex justify-end">
        <select
          value={dateRange}
          onChange={(e) => setDateRange(Number(e.target.value))}
          className="px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last year</option>
        </select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Subscribers"
          value={analytics.total_subscribers.toLocaleString()}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Active Subscribers"
          value={analytics.active_subscribers.toLocaleString()}
          icon={CheckCircle}
          color="green"
        />
        <StatCard
          title="New This Month"
          value={`+${analytics.new_subscribers_this_month}`}
          icon={TrendingUp}
          color="orange"
          trend={analytics.subscriber_growth_rate}
        />
        <StatCard
          title="Unsubscribed"
          value={analytics.unsubscribed_this_month}
          icon={TrendingDown}
          color="red"
        />
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
          <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">Email Performance</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-brand-dark/70 dark:text-brand-cream/80">Average Open Rate</span>
              <span className="text-xl font-bold text-green-600 dark:text-green-400">
                {analytics.average_open_rate.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-brand-cream dark:bg-brand-surface rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full"
                style={{ width: `${Math.min(100, analytics.average_open_rate)}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-brand-dark/70 dark:text-brand-cream/80">Average Click Rate</span>
              <span className="text-xl font-bold text-brand-accent dark:text-brand-accent-light">
                {analytics.average_click_rate.toFixed(1)}%
              </span>
            </div>
            <div className="w-full bg-brand-cream dark:bg-brand-surface rounded-full h-2">
              <div
                className="bg-earth-500 h-2 rounded-full"
                style={{ width: `${Math.min(100, analytics.average_click_rate * 5)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
          <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">Subscribers by Frequency</h3>
          <div className="space-y-3">
            {Object.entries(analytics.subscribers_by_frequency).map(([freq, count]) => (
              <div key={freq} className="flex items-center justify-between">
                <span className="text-brand-dark/70 dark:text-brand-cream/80 capitalize">{freq}</span>
                <div className="flex items-center gap-3">
                  <div className="w-24 bg-brand-cream dark:bg-brand-surface rounded-full h-2">
                    <div
                      className="bg-brand-accent h-2 rounded-full"
                      style={{
                        width: `${(count / analytics.active_subscribers) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-medium text-brand-dark dark:text-brand-cream w-12 text-right">
                    {count.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Interest Distribution */}
      <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
        <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">Subscribers by Interest</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {analytics.subscribers_by_interest.map((item, index) => (
            <div key={item.interest} className="text-center p-4 bg-brand-cream/50 dark:bg-brand-surface/30 rounded-xl">
              <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                {item.count.toLocaleString()}
              </p>
              <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">{item.interest}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Subscriber Trend */}
      <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
        <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">Subscriber Growth Trend</h3>
        <div className="h-48 flex items-end gap-1">
          {analytics.subscriber_trend.slice(-30).map((point, index) => {
            const maxCount = Math.max(...analytics.subscriber_trend.map((p) => p.count))
            const minCount = Math.min(...analytics.subscriber_trend.map((p) => p.count))
            const range = maxCount - minCount || 1
            const height = ((point.count - minCount) / range) * 100 + 20
            return (
              <div
                key={point.date}
                className="flex-1 bg-brand-accent/70 hover:bg-brand-accent rounded-t transition-colors"
                style={{ height: `${height}%` }}
                title={`${point.date}: ${point.count.toLocaleString()} subscribers`}
              />
            )
          })}
        </div>
        <div className="flex justify-between mt-2 text-xs text-brand-dark/50 dark:text-brand-cream/70">
          <span>30 days ago</span>
          <span>Today</span>
        </div>
      </div>
    </div>
  )
}

// ==================== Interests Tab ====================

function InterestsTab({ token }: { token: string }): React.ReactElement {
  const { t } = useTranslation();
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState<InterestCategoryCreate>({
    name: '',
    slug: '',
    description: '',
    icon: '',
    color: '',
  })

  const { data: interests = [], isLoading } = useQuery({
    queryKey: ['interest-categories'],
    queryFn: () => getInterestCategories(),
  })

  const createMutation = useMutation({
    mutationFn: (data: InterestCategoryCreate) => createInterestCategory(token, data),
    onSuccess: () => {
      toast.success(t('marketingCampaigns.interestCategoryCreatedSuccessfully'))
      queryClient.invalidateQueries({ queryKey: ['interest-categories'] })
      setShowForm(false)
      setFormData({ name: '', slug: '', description: '', icon: '', color: '' })
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate(formData)
  }

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
  }

  return (
    <div className="space-y-6">
      {/* Actions */}
      <div className="flex justify-between items-center">
        <p className="text-brand-dark/70 dark:text-brand-cream/80">
          Manage interest categories for subscriber segmentation
        </p>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl flex items-center gap-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Category
        </button>
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700">
          <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">New Interest Category</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      name: e.target.value,
                      slug: generateSlug(e.target.value),
                    }))
                  }}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  placeholder="Fiction"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Slug *
                </label>
                <input
                  type="text"
                  required
                  value={formData.slug}
                  onChange={(e) => setFormData((prev) => ({ ...prev, slug: e.target.value }))}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  placeholder="fiction"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                Description
              </label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                placeholder={t('marketingCampaigns.novelsShortStoriesAndLiterary')}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Icon (emoji or icon name)
                </label>
                <input
                  type="text"
                  value={formData.icon}
                  onChange={(e) => setFormData((prev) => ({ ...prev, icon: e.target.value }))}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  placeholder="book"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
                  Color (hex)
                </label>
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData((prev) => ({ ...prev, color: e.target.value }))}
                  className="w-full px-4 py-2 rounded-xl border border-brand-border dark:border-earth-700 bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  placeholder="#3B82F6"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream/80 rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-brand-accent/50 text-white rounded-xl transition-colors flex items-center gap-2"
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Category'
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Categories Grid */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
        </div>
      ) : interests.length === 0 ? (
        <div className="bg-white dark:bg-earth-800 rounded-xl p-8 text-center">
          <Tag className="w-12 h-12 text-brand-dark/30 dark:text-brand-cream/30 mx-auto mb-4" />
          <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('marketingCampaigns.noInterestCategoriesYet')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {interests.map((interest) => (
            <div
              key={interest.id}
              className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    {interest.icon && <span className="text-lg">{interest.icon}</span>}
                    <h4 className="font-medium text-brand-dark dark:text-brand-cream">{interest.name}</h4>
                  </div>
                  <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70 mb-2">
                    {interest.description || 'No description'}
                  </p>
                  <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70">
                    Slug: {interest.slug}
                  </p>
                </div>
                {interest.color && (
                  <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: interest.color }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ==================== Stat Card Component ====================

function StatCard({
  title,
  value,
  icon: Icon,
  color = 'blue',
  trend,
}: {
  title: string
  value: string | number
  icon: React.ElementType
  color?: 'blue' | 'green' | 'orange' | 'red'
  trend?: number
}): React.ReactElement {
  const colorClasses = {
    blue: 'bg-earth-100 text-brand-accent dark:text-brand-accent-light dark:bg-earth-800/30 dark:text-brand-accent-light',
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    orange: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
    red: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
  }

  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-brand-dark/60 dark:text-brand-cream/70">{title}</p>
          <p className="text-2xl font-bold text-brand-dark dark:text-brand-cream mt-1">{value}</p>
          {trend !== undefined && (
            <p className={`text-xs mt-1 ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend >= 0 ? '+' : ''}{trend.toFixed(1)}% from last month
            </p>
          )}
        </div>
        <div className={`p-3 rounded-full ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  )
}
