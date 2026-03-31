import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  Shield,
  Users,
  Calendar,
  Vote,
  FileText,
  Archive,
  Loader2,
  ClipboardList,
} from 'lucide-react'
import BoardMembersSection from '../components/board/BoardMembersSection'
import MeetingsSection from '../components/board/MeetingsSection'
import VotingSection from '../components/board/VotingSection'
import MinutesSection from '../components/board/MinutesSection'
import DocumentsSection from '../components/board/DocumentsSection'
import { StaffLayout } from '../components/staff/StaffLayout'

type TabType = 'members' | 'meetings' | 'voting' | 'minutes' | 'documents' | 'prep'

export default function BoardManagementPage(): React.ReactElement {
  const { user, token } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('members')
  const [isLoading] = useState(false)

  // Check admin access
  if (!user || !['ADMIN', 'SUPER_ADMIN', 'BOARD_MEMBER'].includes(user.role)) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-lsc-dark py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Shield className="w-16 h-16 text-lsc-dark/70 dark:text-lsc-cream/70 mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
            Staff-Only Area
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
            Board member or admin access required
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
    { id: 'members', label: 'Board Members', icon: Users },
    { id: 'meetings', label: 'Meetings', icon: Calendar },
    { id: 'voting', label: 'Voting', icon: Vote },
    { id: 'minutes', label: 'Minutes', icon: FileText },
    { id: 'documents', label: 'Documents', icon: Archive },
    { id: 'prep', label: 'Meeting Prep', icon: ClipboardList },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-lsc-dark">
      {/* Header */}
      <div className="bg-white dark:bg-earth-800 shadow-sm border-b border-earth-200 dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-lsc-orange/10 rounded-lg">
              <Shield className="w-8 h-8 text-lsc-orange" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
                Board Management
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                Manage board members, meetings, voting, and documents
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="flex flex-wrap gap-2 bg-white dark:bg-earth-800 rounded-lg p-1 shadow-sm border border-earth-200 dark:border-earth-700">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (

    <StaffLayout title="Board Management">              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                  isActive
                    ? 'bg-lsc-orange text-white'
                    : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            </StaffLayout>
  )
          })}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-lsc-orange motion-safe:animate-spin" />
          </div>
        )}

        {!isLoading && activeTab === 'members' && (
          <BoardMembersSection token={token} userRole={user.role} />
        )}
        {!isLoading && activeTab === 'meetings' && (
          <MeetingsSection token={token} userRole={user.role} />
        )}
        {!isLoading && activeTab === 'voting' && (
          <VotingSection token={token} userRole={user.role} />
        )}
        {!isLoading && activeTab === 'minutes' && (
          <MinutesSection token={token} userRole={user.role} />
        )}
        {!isLoading && activeTab === 'documents' && (
          <DocumentsSection token={token} userRole={user.role} />
        )}
        {!isLoading && activeTab === 'prep' && (
          <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-earth-200 dark:border-earth-700">
            <div className="flex items-center gap-3 mb-4">
              <ClipboardList className="w-6 h-6 text-lsc-orange" />
              <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Meeting Prep Packets</h2>
            </div>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              Auto-compile all materials for an upcoming meeting into a single, downloadable prep packet.
            </p>
            <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/70">
              Select a meeting from the Meetings tab, then click "Prep Packet" to generate a comprehensive briefing document including the agenda, pending motions, financial snapshot, compliance status, and open action items.
            </p>
            <a
              href="/board/meetings"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-xl font-medium text-sm hover:bg-lsc-orange/90 transition-colors"
            >
              <Calendar className="w-4 h-4" />
              View Meetings
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
