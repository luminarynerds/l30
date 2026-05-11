/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { X } from 'lucide-react'
import DOMPurify from 'dompurify'
import {
  type MarketingCampaign,
  getCampaignStatusLabel,
  getCampaignStatusColor,
  getCampaignTypeLabel,
} from '@/api/marketing-api'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

export default function CampaignViewModal({
  campaign,
  onClose,
}: {
  campaign: MarketingCampaign
  onClose: () => void
}): React.ReactElement {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-3xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
          <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            {campaign.name}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 120px)' }}>
          {/* Campaign Info */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Type</p>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                {getCampaignTypeLabel(campaign.campaign_type)}
              </p>
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Status</p>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCampaignStatusColor(campaign.status)}`}>
                {getCampaignStatusLabel(campaign.status)}
              </span>
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Created</p>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                {new Date(campaign.created_at).toLocaleDateString()}
              </p>
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                {campaign.sent_at ? 'Sent' : 'Scheduled'}
              </p>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">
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
            <div className="bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl p-4 mb-6">
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">Campaign Performance</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">
                    {campaign.stats.total_recipients.toLocaleString()}
                  </p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Recipients</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-status-success-600 dark:text-status-success-400">
                    {campaign.stats.open_rate.toFixed(1)}%
                  </p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Open Rate</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-lsc-rose dark:text-lsc-rose-light">
                    {campaign.stats.click_rate.toFixed(1)}%
                  </p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Click Rate</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-status-danger-600 dark:text-status-danger-400">
                    {campaign.stats.unsubscribe_rate.toFixed(2)}%
                  </p>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Unsubscribe</p>
                </div>
              </div>
            </div>
          )}

          {/* Subject & Content */}
          <div className="space-y-4">
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Subject</p>
              <p className="font-medium text-lsc-dark dark:text-lsc-cream">{campaign.subject}</p>
            </div>
            <div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Content Preview</p>
              <div
                className="bg-lsc-white dark:bg-earth-700 border border-lsc-border dark:border-earth-700 rounded-lg p-4 prose dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(campaign.content) }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
