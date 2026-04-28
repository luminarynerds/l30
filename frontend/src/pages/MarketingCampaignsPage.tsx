import { useState } from 'react'
import {
  Mail,
  Users,
  BarChart3,
  Tag,
  AlertCircle,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useTranslation } from '@/i18n'
import { AdminShell } from '../components/shells/AdminShell'
import { CampaignsTab } from '../components/marketing/CampaignsTab'
import { SubscribersTab } from '../components/marketing/SubscribersTab'
import { AnalyticsTab } from '../components/marketing/AnalyticsTab'
import { InterestsTab } from '../components/marketing/InterestsTab'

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

  if (!user || !token || !['admin', 'super_admin', 'staff'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <AlertCircle className="w-16 h-16 text-lsc-dark/70 dark:text-lsc-cream/80 mx-auto mb-4" />
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">Staff-Only Area</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">{t('marketingCampaigns.staffOrAdminAccessRequired')}</p>
        </div>
      </div>
    )
  }

  return (
    <AdminShell title="Marketing Campaigns">
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-lsc-dark dark:via-earth-800 dark:to-lsc-dark py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="mb-8">
            <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
              Marketing Campaigns
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              Manage newsletters, campaigns, subscribers, and marketing analytics
            </p>
          </div>

          <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'campaigns' && <CampaignsTab token={token!} />}
          {activeTab === 'subscribers' && <SubscribersTab token={token!} />}
          {activeTab === 'analytics' && <AnalyticsTab token={token!} />}
          {activeTab === 'interests' && <InterestsTab token={token!} />}
        </div>
      </div>
    </AdminShell>
  )
}
