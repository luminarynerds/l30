/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import { Mail, ExternalLink, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getCurrentLocale } from '@/i18n'
import {
  getCampaigns,
  getCampaignStatusLabel,
  getCampaignStatusColor,
  type MarketingCampaign,
} from '@/api/marketing-api'

function formatDate(value: string | null): string {
  if (!value) return '—'
  return new Date(value).toLocaleDateString(getCurrentLocale(), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getRelevantDate(campaign: MarketingCampaign): {
  label: string
  value: string
} {
  if (campaign.sent_at) {
    return { label: 'Sent', value: formatDate(campaign.sent_at) }
  }
  if (campaign.scheduled_at) {
    return { label: 'Scheduled', value: formatDate(campaign.scheduled_at) }
  }
  return { label: 'Created', value: formatDate(campaign.created_at) }
}

export function CampaignsTab({ token }: { token: string }): React.ReactElement {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['marketing-hub-campaigns', { per_page: 10 }],
    queryFn: () => getCampaigns(token, { per_page: 10 }),
  })

  const campaigns = data?.campaigns ?? []

  return (
    <section
      aria-labelledby="campaigns-heading"
      className="space-y-4"
    >
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2
            id="campaigns-heading"
            className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream"
          >
            Recent campaigns
          </h2>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            Showing the 10 most recent campaigns.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div
          role="status"
          aria-live="polite"
          className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 flex items-center justify-center min-h-[12rem]"
        >
          <Loader2
            aria-hidden="true"
            className="w-6 h-6 motion-safe:animate-spin text-lsc-rose"
          />
          <span className="sr-only">Loading campaigns…</span>
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center"
        >
          <p className="text-lsc-dark dark:text-lsc-cream font-medium mb-1">
            Could not load campaigns.
          </p>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Please try again in a moment.
          </p>
        </div>
      ) : campaigns.length === 0 ? (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
          <Mail
            aria-hidden="true"
            className="w-12 h-12 text-lsc-rose mx-auto mb-4 opacity-50"
          />
          <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
            No campaigns yet
          </h3>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            Create one in Campaign Manager.
          </p>
        </div>
      ) : (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <caption className="sr-only">
                Ten most recent marketing campaigns with status, date and open
                rate.
              </caption>
              <thead className="bg-lsc-cream dark:bg-earth-900">
                <tr>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream"
                  >
                    Campaign
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-left text-sm font-semibold text-lsc-dark dark:text-lsc-cream"
                  >
                    Date
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-sm font-semibold text-lsc-dark dark:text-lsc-cream"
                  >
                    Open rate
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lsc-border dark:divide-earth-700">
                {campaigns.map((campaign) => {
                  const dateInfo = getRelevantDate(campaign)
                  const openRate = campaign.stats?.open_rate
                  return (
                    <tr key={campaign.id}>
                      <th
                        scope="row"
                        className="px-4 py-3 text-left font-normal align-top"
                      >
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                          {campaign.name}
                        </p>
                        <p
                          className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-1"
                          title={campaign.subject}
                        >
                          {campaign.subject}
                        </p>
                      </th>
                      <td className="px-4 py-3 align-top">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${getCampaignStatusColor(campaign.status)}`}
                        >
                          {getCampaignStatusLabel(campaign.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        <span className="block text-xs uppercase tracking-wide text-lsc-dark/60 dark:text-lsc-cream/60">
                          {dateInfo.label}
                        </span>
                        <span className="text-lsc-dark dark:text-lsc-cream">
                          {dateInfo.value}
                        </span>
                      </td>
                      <td className="px-4 py-3 align-top text-right text-sm">
                        {openRate !== undefined ? (
                          <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                            {openRate.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-lsc-dark/60 dark:text-lsc-cream/60">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <Link
          to="/staff/marketing"
          className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-rose"
        >
          <Mail aria-hidden="true" className="w-4 h-4" />
          Open Campaign Manager
          <ExternalLink aria-hidden="true" className="w-4 h-4" />
        </Link>
      </div>
    </section>
  )
}
