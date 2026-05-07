/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useId } from 'react'
import { Sparkles, Clock, Mail, BarChart3, AlertCircle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import AIContentGenerator from '@/components/marketing/AIContentGenerator'
import { useTranslation } from '@/i18n'
import { StaffLayout } from '@/components/staff/StaffLayout'
import StatsHeader from '@/components/marketing-hub/StatsHeader'
import { HistoryTab } from '@/components/marketing-hub/HistoryTab'
import { CampaignsTab } from '@/components/marketing-hub/CampaignsTab'
import { AnalyticsTab } from '@/components/marketing-hub/AnalyticsTab'

type TabId = 'create' | 'history' | 'campaigns' | 'analytics'

interface Tab {
  id: TabId
  label: string
  icon: React.ElementType
}

const tabs: Tab[] = [
  { id: 'create', label: 'Create', icon: Sparkles },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'campaigns', label: 'Campaigns', icon: Mail },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
]

export default function MarketingHubPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, token } = useAuth()
  const [activeTab, setActiveTab] = useState<TabId>('create')
  const tablistId = useId()

  if (!user || !token || !['admin', 'super_admin', 'staff'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <AlertCircle aria-hidden="true" className="w-16 h-16 text-lsc-dark/70 dark:text-lsc-cream/70 mx-auto mb-4 opacity-90" />
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Staff-Only Area</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
            {t('marketingHub.staffOrAdminAccessRequired')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <StaffLayout title="Marketing Hub">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <StatsHeader token={token} onSelectTab={setActiveTab} />

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Marketing Hub sections"
          id={tablistId}
          className="flex gap-2 mb-6 overflow-x-auto pb-2"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                id={`${tablistId}-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`${tablistId}-${tab.id}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange ${
                  selected
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-earth-700'
                }`}
              >
                <tab.icon aria-hidden="true" className="w-4 h-4" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Tab Panels */}
        <div
          role="tabpanel"
          id={`${tablistId}-${activeTab}-panel`}
          aria-labelledby={`${tablistId}-${activeTab}`}
          tabIndex={0}
          className="focus:outline-none"
        >
          {activeTab === 'create' && (
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <AIContentGenerator />
            </div>
          )}
          {activeTab === 'history' && <HistoryTab token={token} />}
          {activeTab === 'campaigns' && <CampaignsTab token={token} />}
          {activeTab === 'analytics' && <AnalyticsTab token={token} />}
        </div>
      </div>
    </StaffLayout>
  )
}
