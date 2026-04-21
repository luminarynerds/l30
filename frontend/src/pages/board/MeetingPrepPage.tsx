import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft, FileText, Vote, DollarSign, Shield, CheckCircle,
  Download, ChevronDown, ChevronRight, Clock,
  Calendar
} from 'lucide-react'
import { EmptyState } from '../../components/ui/EmptyState'
import { useTranslation } from '@/i18n'

interface CollapsibleSectionProps {
  title: string
  icon: React.ElementType
  count?: number
  badge?: string
  badgeColor?: string
  children: React.ReactNode
  defaultOpen?: boolean
}

function CollapsibleSection({ title, icon: Icon, count, badge, badgeColor, children, defaultOpen = false }: CollapsibleSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div className="bg-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center gap-3 px-6 py-4 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors"
        aria-expanded={isOpen}
      >
        <Icon className="w-5 h-5 text-lsc-orange flex-shrink-0" />
        <span className="flex-1 text-left font-semibold text-lsc-dark dark:text-lsc-cream">{title}</span>
        {count !== undefined && (
          <span className="px-2 py-0.5 bg-lsc-cream dark:bg-earth-700 rounded-full text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/80">
            {count}
          </span>
        )}
        {badge && (
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${badgeColor || 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'}`}>
            {badge}
          </span>
        )}
        {isOpen ? (
          <ChevronDown className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/70" />
        ) : (
          <ChevronRight className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/70" />
        )}
      </button>
      {isOpen && (
        <div className="px-6 pb-6 border-t border-lsc-border dark:border-earth-700">
          <div className="pt-4">
            {children}
          </div>
        </div>
      )}
    </div>
  )
}

export default function MeetingPrepPage(): React.ReactElement {
  const { t } = useTranslation()
  const { meetingId } = useParams<{ meetingId: string }>()

  return (
    <>
    <div className="min-h-screen bg-gradient-to-b from-lsc-cream via-lsc-cream to-earth-50 dark:from-earth-900 dark:via-earth-900 dark:to-lsc-dark">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Link */}
        <Link
          to="/staff/admin/board"
          className="inline-flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-orange transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Board Management
        </Link>

        {/* Coming Soon Banner */}
        <div className="bg-lsc-orange/10 border border-lsc-orange/30 rounded-lg p-4 mb-6">
          <p className="text-sm text-earth-700 dark:text-earth-300">
            Meeting preparation tools are coming soon. Check back for agenda review, document preparation, and board packet generation.
          </p>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream">
              Meeting Prep Packet
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
              Everything you need for meeting #{meetingId}, compiled in one place.
            </p>
            <div className="flex items-center gap-3 mt-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/80 rounded-full text-sm">
                <Calendar className="w-4 h-4" />
                Meeting Date TBD
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/80 rounded-full text-sm">
                <Clock className="w-4 h-4" />
                Generated just now
              </span>
            </div>
          </div>
          <button
            disabled
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange text-white rounded-xl font-medium opacity-50 cursor-not-allowed"
          >
            <Download className="w-5 h-5" />
            Download PDF
          </button>
        </div>

        {/* Prep Sections */}
        <div className="space-y-4">
          {/* Agenda */}
          <CollapsibleSection
            title="Agenda"
            icon={FileText}
            count={0}
            defaultOpen={true}
          >
            <EmptyState
              icon={FileText}
              title={t('meetingPrep.noAgendaItemsYet')}
              description="Agenda items will appear here once they're added to this meeting."
              size="sm"
            />
          </CollapsibleSection>

          {/* Pending Motions */}
          <CollapsibleSection
            title="Pending Motions"
            icon={Vote}
            count={0}
          >
            <EmptyState
              icon={Vote}
              title="No pending motions"
              description="Motions requiring a vote at this meeting will be listed here."
              size="sm"
            />
          </CollapsibleSection>

          {/* Financial Snapshot */}
          <CollapsibleSection
            title="Financial Snapshot"
            icon={DollarSign}
            badge="Current"
            badgeColor="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
          >
            <EmptyState
              icon={DollarSign}
              title="Financial data loading"
              description="Year-to-date revenue, expenses, and budget utilization will appear here."
              size="sm"
            />
          </CollapsibleSection>

          {/* Compliance Status */}
          <CollapsibleSection
            title="Compliance Status"
            icon={Shield}
            badge="All Clear"
            badgeColor="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
          >
            <EmptyState
              icon={Shield}
              title="Compliance items loading"
              description="Open compliance items and their statuses will be summarized here."
              size="sm"
            />
          </CollapsibleSection>

          {/* Open Action Items */}
          <CollapsibleSection
            title="Open Action Items"
            icon={CheckCircle}
            count={0}
          >
            <EmptyState
              icon={CheckCircle}
              title={t('meetingPrep.noOpenActionItems')}
              description="Outstanding action items from previous meetings will appear here."
              size="sm"
            />
          </CollapsibleSection>

          {/* Previous Meeting Minutes */}
          <CollapsibleSection
            title="Previous Meeting Minutes"
            icon={FileText}
          >
            <EmptyState
              icon={FileText}
              title="No previous minutes"
              description="A summary of the last meeting's key decisions will be shown here for reference."
              size="sm"
            />
          </CollapsibleSection>
        </div>
      </div>
    </div>
  </>
  )
}
