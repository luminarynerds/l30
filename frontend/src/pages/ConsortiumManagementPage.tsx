import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  Shield,
  Building2,
  Users,
  Share2,
  DollarSign,
  Palette,
} from 'lucide-react'
import {
  ConsortiumsTab,
  MembersTab,
  SharedResourcesTab,
  BillingTab,
  WhiteLabelTab,
} from '../components/admin/consortium'
import type { ConsortiumDetail } from '../services/consortium-api'

type TabType = 'consortiums' | 'members' | 'resources' | 'billing' | 'whitelabel'

// ==================== Main Page Component ====================

export default function ConsortiumManagementPage(): React.ReactElement {
  const { user, token, isAuthenticated } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('consortiums')
  const [selectedConsortium, setSelectedConsortium] = useState<ConsortiumDetail | null>(null)

  const handleSelectConsortium = (consortium: ConsortiumDetail) => {
    setSelectedConsortium(consortium)
    setActiveTab('members')
  }

  // Check admin access
  if (!isAuthenticated || !user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-lsc-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Shield className="w-16 h-16 text-lsc-dark/70 dark:text-lsc-cream/70 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">Access Denied</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
            Admin access required to manage consortiums
          </p>
        </div>
      </div>
    )
  }

  const tabs: Array<{
    id: TabType
    label: string
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  }> = [
    { id: 'consortiums', label: 'Consortiums', icon: Building2 },
    { id: 'members', label: 'Members', icon: Users },
    { id: 'resources', label: 'Shared Resources', icon: Share2 },
    { id: 'billing', label: 'Billing', icon: DollarSign },
    { id: 'whitelabel', label: 'White Label', icon: Palette },
  ]

  const handleSelectConsortium = (consortium: ConsortiumDetail) => {
    setSelectedConsortium(consortium)
    setActiveTab('members')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-lsc-dark">
      {/* Header */}
      <div className="bg-white dark:bg-earth-800 shadow-sm border-b border-lsc-200 dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-lsc-orange/10 rounded-lg">
              <Building2 className="w-8 h-8 text-lsc-orange" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                Consortium Management
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                {selectedConsortium ? (
                  <>
                    Managing:{' '}
                    <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {selectedConsortium.name}
                    </span>
                    <button
                      onClick={() => setSelectedConsortium(null)}
                      className="ml-2 text-lsc-orange hover:underline text-sm"
                    >
                      (change)
                    </button>
                  </>
                ) : (
                  'Manage library consortiums, members, and shared resources'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="flex flex-wrap gap-2 bg-white dark:bg-earth-800 rounded-lg p-1 shadow-sm border border-lsc-200 dark:border-earth-700">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium transition-colors ${
                  isActive
                    ? 'bg-lsc-orange text-white'
                    : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'consortiums' && (
          <ConsortiumsTab token={token} onSelectConsortium={handleSelectConsortium} />
        )}
        {activeTab === 'members' && (
          <MembersTab token={token} selectedConsortium={selectedConsortium} />
        )}
        {activeTab === 'resources' && (
          <SharedResourcesTab token={token} selectedConsortium={selectedConsortium} />
        )}
        {activeTab === 'billing' && (
          <BillingTab token={token} selectedConsortium={selectedConsortium} />
        )}
        {activeTab === 'whitelabel' && (
          <WhiteLabelTab token={token} selectedConsortium={selectedConsortium} />
        )}
      </div>
    </div>
  )
}
