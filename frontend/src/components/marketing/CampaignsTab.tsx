/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Mail,
  Plus,
  Edit2,
  Trash2,
  Send,
  Calendar,
  Eye,
  Search,
  Loader2,
  FileText,
  Megaphone,
  Bell,
  ClipboardList,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getCampaigns,
  getInterestCategories,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  sendCampaign,
  type MarketingCampaign,
  type CampaignCreate,
  type CampaignUpdate,
  getCampaignStatusLabel,
  getCampaignStatusColor,
  getCampaignTypeLabel,
} from '@/api/marketing-api'
import { useTranslation, getCurrentLocale } from '@/i18n'
import { clean } from '@/lib/utils'
import { CampaignForm } from './CampaignForm'
import { CampaignViewModal } from './CampaignViewModal'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

export function CampaignsTab({ token }: { token: string }): React.ReactElement {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [editingCampaign, setEditingCampaign] = useState<MarketingCampaign | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<MarketingCampaign | null>(null)
  const [viewCampaign, setViewCampaign] = useState<MarketingCampaign | null>(null)
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const { data: campaignData, isLoading } = useQuery({
    queryKey: ['marketing-campaigns', filterStatus],
    queryFn: () => getCampaigns(token, clean({
      status: filterStatus !== 'all' ? filterStatus as MarketingCampaign['status'] : undefined,
    })),
  })

  const { data: interests = [] } = useQuery({
    queryKey: ['interest-categories'],
    queryFn: () => getInterestCategories(),
  })

  const createMutation = useMutation({
    mutationFn: (data: CampaignCreate) => createCampaign(token, data),
    onSuccess: () => {
      toast.success(t('toast.marketingCampaigns.campaignCreatedSuccessfully'))
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] })
      setShowForm(false)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: CampaignUpdate }) => updateCampaign(token, id, data),
    onSuccess: () => {
      toast.success(t('toast.marketingCampaigns.campaignUpdatedSuccessfully'))
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] })
      setShowForm(false)
      setEditingCampaign(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteCampaign(token, id),
    onSuccess: () => {
      toast.success(t('toast.marketingCampaigns.campaignDeletedSuccessfully'))
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] })
      setDeleteConfirm(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const sendMutation = useMutation({
    mutationFn: (id: number) => sendCampaign(token, id),
    onSuccess: (data) => {
      toast.success(t('toast.marketingCampaigns.campaignSentToRecipientsRecipients', { recipients: data.recipients }))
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
      case 'newsletter': return Mail
      case 'promotion': return Megaphone
      case 'announcement': return Bell
      case 'event': return Calendar
      case 'survey': return ClipboardList
      default: return FileText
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
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="flex flex-1 gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
            <input
              type="text"
              placeholder={t('placeholder.marketingCampaigns.searchCampaigns')}
              aria-label={t('aria.marketingCampaigns.searchCampaigns')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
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
          className="px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl flex items-center gap-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Create Campaign
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 text-center">
          <Mail className="w-12 h-12 text-lsc-dark/30 dark:text-lsc-cream/60 mx-auto mb-4" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            {searchQuery ? 'No campaigns found matching your search' : 'No campaigns yet. Create your first campaign!'}
          </p>
        </div>
      ) : (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl overflow-hidden border border-lsc-border dark:border-earth-700">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-lsc-cream dark:bg-lsc-brown">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Campaign</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Type</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Scheduled</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Open Rate</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                {filteredCampaigns.map((campaign) => {
                  const TypeIcon = getCampaignTypeIcon(campaign.campaign_type)
                  return (
                    <tr key={campaign.id} className="hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/30 transition-colors">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">{campaign.name}</p>
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-1" title={campaign.subject}>{campaign.subject}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          <TypeIcon className="w-4 h-4" />
                          {getCampaignTypeLabel(campaign.campaign_type)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCampaignStatusColor(campaign.status)}`}>
                          {getCampaignStatusLabel(campaign.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {campaign.scheduled_at
                          ? new Date(campaign.scheduled_at).toLocaleDateString(getCurrentLocale(), {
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
                          <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                            {campaign.stats.open_rate.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setViewCampaign(campaign)}
                            className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-lg transition-colors"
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
                                className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-lg transition-colors"
                                title="Edit campaign"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => sendMutation.mutate(campaign.id)}
                                disabled={sendMutation.isPending}
                                className="p-2 text-status-success-600 dark:text-status-success-400 hover:bg-status-success-100 dark:bg-status-success-900/30 dark:hover:bg-status-success-900/30 rounded-lg transition-colors disabled:opacity-50"
                                title="Send campaign"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setDeleteConfirm(campaign)}
                            className="p-2 text-status-danger-600 dark:text-status-danger-400 hover:bg-status-danger-100 dark:bg-status-danger-900/30 dark:hover:bg-status-danger-900/30 rounded-lg transition-colors"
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

      {viewCampaign && (
        <CampaignViewModal
          campaign={viewCampaign}
          onClose={() => setViewCampaign(null)}
        />
      )}

      {deleteConfirm && (
        <ModalBackdrop onClose={() => setDeleteConfirm(null)} title="Delete Campaign?" role="alertdialog">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-6">
            <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Delete Campaign?</h2>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              Are you sure you want to delete "{deleteConfirm.name}"? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deleteConfirm.id)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2 bg-status-danger-600 hover:bg-status-danger-700 disabled:bg-status-danger-400 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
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
        </ModalBackdrop>
      )}
    </div>
  )
}
