/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  Mail,
  Users,
  BarChart3,
  Tag,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { CampaignsTab } from '@/components/marketing/CampaignsTab'
import { SubscribersTab } from '@/components/marketing/SubscribersTab'
import { AnalyticsTab } from '@/components/marketing/AnalyticsTab'
import { InterestsTab } from '@/components/marketing/InterestsTab'
import { SectionShell } from '../ai-settings/SectionShell'

interface CampaignsSectionProps {
  onBack: () => void
}

export function CampaignsSection({ onBack }: CampaignsSectionProps) {
  const { token } = useAuth()

  return (
    <SectionShell
      title="Marketing Campaigns"
      description="Create and manage email campaigns, track subscribers, and measure what resonates."
      tabs={[
        { id: 'campaigns', label: 'Campaigns', icon: Mail },
        { id: 'subscribers', label: 'Subscribers', icon: Users },
        { id: 'analytics', label: 'Analytics', icon: BarChart3 },
        { id: 'interests', label: 'Interest Categories', icon: Tag },
      ]}
      defaultTab="campaigns"
      backLabel="Back to Outreach Dashboard"
      onBack={onBack}
    >
      {(activeTab) => (
        <>
          {activeTab === 'campaigns' && token && <CampaignsTab token={token} />}
          {activeTab === 'subscribers' && token && <SubscribersTab token={token} />}
          {activeTab === 'analytics' && token && <AnalyticsTab token={token} />}
          {activeTab === 'interests' && token && <InterestsTab token={token} />}
        </>
      )}
    </SectionShell>
  )
}
