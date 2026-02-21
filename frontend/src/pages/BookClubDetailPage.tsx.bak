import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Users, BookOpen, Calendar, MessageCircle, MapPin,
  ArrowLeft, Clock, UserPlus, UserMinus
} from 'lucide-react'
import { EmptyState } from '../components/ui/EmptyState'

type DetailTab = 'about' | 'discussions' | 'meetings'

export default function BookClubDetailPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>()
  const [activeTab, setActiveTab] = useState<DetailTab>('about')

  const tabs = [
    { id: 'about' as const, label: 'About', icon: BookOpen },
    { id: 'discussions' as const, label: 'Discussions', icon: MessageCircle },
    { id: 'meetings' as const, label: 'Meetings', icon: Calendar },
  ]

  return (
    <div className="space-y-6">
      {/* Back Link */}
      <Link
        to="/book-clubs"
        className="inline-flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-orange transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Book Clubs
      </Link>

      {/* Club Header */}
      <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
              Book Club #{id}
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
              This book club's details will load when clubs are populated.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/80 rounded-full text-sm">
                <Users className="w-4 h-4" />
                0 members
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/80 rounded-full text-sm">
                <Calendar className="w-4 h-4" />
                Monthly meetings
              </span>
            </div>
          </div>
          <button
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange text-white rounded-xl font-medium hover:bg-lsc-orange/90 transition-colors"
          >
            <UserPlus className="w-5 h-5" />
            Join Club
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-white dark:bg-earth-800 rounded-xl p-1.5 shadow-sm border border-lsc-border dark:border-earth-700">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-lsc-orange text-white'
                  : 'text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-earth-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      <div className="bg-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
        {activeTab === 'about' && (
          <EmptyState
            icon={BookOpen}
            title="Club details coming soon"
            description="This club's information, current book, and member list will appear here."
            size="md"
          />
        )}
        {activeTab === 'discussions' && (
          <EmptyState
            icon={MessageCircle}
            title="No discussions yet"
            description="Start a conversation about the current book or share your reading thoughts."
            size="md"
          />
        )}
        {activeTab === 'meetings' && (
          <EmptyState
            icon={Calendar}
            title="No upcoming meetings"
            description="Meeting schedules will appear here once they're set up."
            size="md"
          />
        )}
      </div>
    </div>
  )
}
