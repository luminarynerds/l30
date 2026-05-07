/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import {
  type MarketingCampaign,
  type CampaignCreate,
  type InterestCategory,
} from '@/api/marketing-api'
import { useTranslation } from '@/i18n'

interface CampaignFormProps {
  campaign: MarketingCampaign | null
  interests: InterestCategory[]
  onSubmit: (data: CampaignCreate) => void
  onCancel: () => void
  isLoading: boolean
}

export function CampaignForm({
  campaign,
  interests,
  onSubmit,
  onCancel,
  isLoading,
}: CampaignFormProps): React.ReactElement {
  const { t } = useTranslation()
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
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
          {campaign ? 'Edit Campaign' : 'Create Campaign'}
        </h2>
        <button
          onClick={onCancel}
          className="p-2 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors"
        >
          <X className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
              Campaign Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
              placeholder={t('placeholder.marketingCampaigns.januaryNewsletter')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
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
              className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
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
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            Description
          </label>
          <input
            type="text"
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            placeholder={t('marketingCampaigns.briefDescriptionOfThisCampaign')}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            Email Subject *
          </label>
          <input
            type="text"
            required
            value={formData.subject}
            onChange={(e) => setFormData((prev) => ({ ...prev, subject: e.target.value }))}
            className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            placeholder={t('marketingCampaigns.whatSNewAtYour')}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            Email Content *
          </label>
          <textarea
            required
            rows={8}
            value={formData.content}
            onChange={(e) => setFormData((prev) => ({ ...prev, content: e.target.value }))}
            className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent resize-none"
            placeholder={t('marketingCampaigns.enterEmailContentHtmlSupported')}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            Target Interests
          </label>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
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
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/20'
                }`}
              >
                {interest.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
            Schedule Send Time
          </label>
          <input
            type="datetime-local"
            value={formData.scheduled_at}
            onChange={(e) => setFormData((prev) => ({ ...prev, scheduled_at: e.target.value }))}
            className="w-full px-4 py-2 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
          />
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            Leave empty to save as draft
          </p>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-xl transition-colors flex items-center justify-center gap-2"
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
