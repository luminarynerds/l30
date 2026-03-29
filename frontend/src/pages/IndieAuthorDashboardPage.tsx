/**
 * Indie Author Dashboard
 * Manage your books, view stats, and upload new content
 */
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Upload,
  TrendingUp,
  Megaphone,
  Clock,
  Star,
  Users,
  CheckCircle,
  AlertCircle,
  Loader2,
  Plus,
  Eye,
  Edit,
  FileText,
  Award,
  Coffee,
  CreditCard,
  Headphones,
  Printer,
  Package,
  ShieldCheck,
  MessageCircle,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import AuthorAmaTab from '@/components/ama/AuthorAmaTab'
import {
  getMyAuthorProfile,
  getAuthorDashboard,
  getMyEbooks,
  generateSlug,
  type IndieEbook,
  type EbookSubmissionStatus,
} from '@/api/indie-api'
import { getActiveAudiobookBorrows } from '@/api/indie-audiobook-api'
import { getMyUpdates } from '@/api/domains/content/indie-engagement-api'
import AuthorUpdateCard from '@/components/indie/AuthorUpdateCard'
import AuthorUpdateForm from '@/components/indie/AuthorUpdateForm'
import { useTranslation } from '@/i18n'

const STATUS_LABELS: Record<EbookSubmissionStatus, { labelKey: string; color: string; icon: React.ReactNode }> = {
  draft: { labelKey: 'indieAuthorDashboard.statusDraft', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300', icon: <Edit className="w-3 h-3" /> },
  submitted: { labelKey: 'indieAuthorDashboard.statusSubmitted', color: 'bg-earth-100 text-lsc-orange dark:bg-earth-800 dark:text-lsc-orange-light/80', icon: <Clock className="w-3 h-3" /> },
  ai_review: { labelKey: 'indieAuthorDashboard.statusAiReview', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200', icon: <Loader2 className="w-3 h-3 motion-safe:animate-spin" /> },
  staff_review: { labelKey: 'indieAuthorDashboard.statusStaffReview', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200', icon: <Eye className="w-3 h-3" /> },
  revision_requested: { labelKey: 'indieAuthorDashboard.statusNeedsWork', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200', icon: <AlertCircle className="w-3 h-3" /> },
  approved: { labelKey: 'indieAuthorDashboard.statusPublished', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200', icon: <CheckCircle className="w-3 h-3" /> },
  rejected: { labelKey: 'indieAuthorDashboard.statusRejected', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200', icon: <AlertCircle className="w-3 h-3" /> },
  unpublished: { labelKey: 'indieAuthorDashboard.statusUnpublished', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300', icon: <Eye className="w-3 h-3" /> },
}

const TRUST_LABEL_KEYS = ['indieAuthorDashboard.trustNewAuthor', 'indieAuthorDashboard.trustEstablished', 'indieAuthorDashboard.trustTrustedAuthor']

function StatCard({ icon, label, value, subtext }: {
  icon: React.ReactNode
  label: string
  value: string | number
  subtext?: string
}): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-lsc-cream dark:bg-lsc-brown rounded-lg">
          {icon}
        </div>
        <div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{label}</p>
          <p className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream">{value}</p>
          {subtext && (
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{subtext}</p>
          )}
        </div>
      </div>
    </div>
  )
}

function EbookRow({ ebook }: { ebook: IndieEbook }): React.ReactElement {
  const { t } = useTranslation()
  const statusInfo = STATUS_LABELS[ebook.submission_status] ?? { labelKey: 'indieAuthorDashboard.statusUnknown', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300', icon: null }

  return (
    <Link
      to={`/indie/book/edit/${ebook.id}`}
      className="flex items-center gap-4 p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange transition-colors"
    >
      {/* Cover */}
      <div className="w-12 h-16 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center flex-shrink-0 overflow-hidden">
        {ebook.cover_url ? (
          <img src={ebook.cover_url} alt={t('indieAuthorDashboard.coverAlt', { title: ebook.title })} className="w-full h-full object-cover" />
        ) : (
          <BookOpen className="w-6 h-6 text-lsc-orange/50" />
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream truncate">{ebook.title}</h3>
        <div className="flex items-center gap-3 mt-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          <span className={clsx('px-2 py-0.5 rounded flex items-center gap-1', statusInfo.color)}>
            {statusInfo.icon}
            {t(statusInfo.labelKey)}
          </span>
          {ebook.submission_status === 'approved' && (
            <>
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {ebook.total_borrows} {t('indieAuthorDashboard.borrows')}
              </span>
              {ebook.average_rating && (
                <span className="flex items-center gap-1">
                  <Star className="w-3 h-3 text-yellow-500" />
                  {ebook.average_rating.toFixed(1)}
                </span>
              )}
            </>
          )}
        </div>
        {ebook.rejection_reason && ebook.submission_status === 'rejected' && (
          <p className="text-xs text-red-500 mt-1 truncate">{ebook.rejection_reason}</p>
        )}
      </div>

      {/* Arrow */}
      <div className="text-lsc-dark/30 dark:text-lsc-cream/30">
        <Edit className="w-5 h-5" />
      </div>
    </Link>
  )
}

export default function IndieAuthorDashboardPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()

  const { data: profile, isLoading: profileLoading, error: profileError } = useQuery({
    queryKey: ['author-profile'],
    queryFn: getMyAuthorProfile,
  })

  const { data: stats } = useQuery({
    queryKey: ['author-dashboard'],
    queryFn: getAuthorDashboard,
    enabled: !!profile,
  })

  const { data: ebooks, isLoading: ebooksLoading } = useQuery({
    queryKey: ['my-ebooks'],
    queryFn: () => getMyEbooks(),
    enabled: !!profile,
  })

  // Fetch audiobook stats (temporarily using active borrows)
  // In Phase 5+, this should query author-specific audiobook stats
  const { data: audiobooks } = useQuery({
    queryKey: ['my-audiobooks'],
    queryFn: () => getActiveAudiobookBorrows(),
    enabled: !!profile,
  })

  // Author updates
  const { data: myUpdates } = useQuery({
    queryKey: ['indie-my-updates'],
    queryFn: getMyUpdates,
    enabled: !!profile,
  })
  const [showUpdateForm, setShowUpdateForm] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'ama'>('overview')

  // Not logged in
  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieAuthorDashboard.signInRequired')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          {t('indieAuthorDashboard.signInRequiredDesc')}
        </p>
        <Link to="/login" className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg">
          {t('indieAuthorDashboard.signIn')}
        </Link>
      </div>
    )
  }

  // Loading
  if (profileLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  // Not an author yet
  if (profileError || !profile) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <BookOpen className="w-16 h-16 mx-auto mb-4 text-lsc-orange/50" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          {t('indieAuthorDashboard.becomeAnAuthor')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          {t('indieAuthorDashboard.becomeAnAuthorDesc')}
        </p>
        <Link
          to="/indie/author/register"
          className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg"
        >
          {t('indieAuthorDashboard.registerAsAuthor')}
        </Link>
      </div>
    )
  }

  const isVerified = profile.verification_status === 'verified'
  const isPending = profile.verification_status === 'pending'

  const TABS: { id: 'overview' | 'ama'; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'ama', label: 'AMA Sessions', icon: <MessageCircle className="w-4 h-4" /> },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {t('indieAuthorDashboard.greeting', { penName: profile.pen_name })}
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
            {isVerified
              ? t('indieAuthorDashboard.dashboardSubtitleVerified')
              : isPending
              ? t('indieAuthorDashboard.dashboardSubtitlePending')
              : t('indieAuthorDashboard.dashboardSubtitleAttention')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/indie/author/${generateSlug(profile.pen_name, profile.id)}`}
            className="px-4 py-2 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-border dark:hover:bg-lsc-brown/80 flex items-center gap-2"
          >
            <Eye className="w-4 h-4" />
            {t('indieAuthorDashboard.viewPublicProfile')}
          </Link>
          <Link
            to="/indie/author/edit"
            className="px-4 py-2 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-border dark:hover:bg-lsc-brown/80 flex items-center gap-2"
          >
            <Edit className="w-4 h-4" />
            {t('indieAuthorDashboard.editProfile')}
          </Link>
          {isVerified && (
            <>
              <Link
                to="/indie/book/new"
                className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                {t('indieAuthorDashboard.newBook')}
              </Link>
              <Link
                to="/indie/audiobooks/upload"
                className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                {t('indieAuthorDashboard.newAudiobook')}
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex gap-1 border-b border-lsc-border dark:border-earth-700">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={clsx(
              'flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px',
              activeTab === tab.id
                ? 'border-lsc-orange text-lsc-orange'
                : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream'
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* AMA Sessions Tab */}
      {activeTab === 'ama' && <AuthorAmaTab />}

      {/* Overview Tab Content */}
      {activeTab === 'overview' && <>

      {/* Verification Status Banner */}
      {!isVerified && (
        <div className={clsx(
          'rounded-xl p-4 flex items-start gap-3',
          isPending
            ? 'bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700'
            : 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800'
        )}>
          {isPending ? (
            <Clock className="w-5 h-5 text-earth-500 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
          )}
          <div>
            <h3 className={clsx(
              'font-semibold',
              isPending ? 'text-earth-800 dark:text-lsc-orange-light/80' : 'text-amber-800 dark:text-amber-200'
            )}>
              {isPending ? t('indieAuthorDashboard.profileUnderReview') : t('indieAuthorDashboard.verificationIssue')}
            </h3>
            <p className={clsx(
              'text-sm mt-1',
              isPending ? 'text-lsc-orange dark:text-lsc-orange-light' : 'text-amber-700 dark:text-amber-300'
            )}>
              {isPending
                ? t('indieAuthorDashboard.profileUnderReviewDesc')
                : t('indieAuthorDashboard.verificationIssueDesc', { status: profile.verification_status })}
            </p>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard
            icon={<BookOpen className="w-5 h-5 text-lsc-orange" />}
            label={t('indieAuthorDashboard.labelPublished')}
            value={stats.published_books}
            subtext={t('indieAuthorDashboard.ofTotal', { total: stats.total_books })}
          />
          <StatCard
            icon={<Users className="w-5 h-5 text-lsc-orange" />}
            label={t('indieAuthorDashboard.labelTotalBorrows')}
            value={stats.total_borrows}
            subtext={t('indieAuthorDashboard.activeNow', { count: stats.current_borrows })}
          />
          <StatCard
            icon={<Star className="w-5 h-5 text-lsc-orange" />}
            label={t('indieAuthorDashboard.labelAvgRating')}
            value={stats.average_rating ? stats.average_rating.toFixed(1) : '-'}
            subtext={t('indieAuthorDashboard.reviewCount', { count: stats.total_ratings })}
          />
          <StatCard
            icon={<Award className="w-5 h-5 text-lsc-orange" />}
            label={t('indieAuthorDashboard.labelTrustLevel')}
            value={t(TRUST_LABEL_KEYS[stats.trust_level] || 'indieAuthorDashboard.trustNew')}
          />
        </div>
      )}

      {/* Pending Review Notice */}
      {stats && stats.pending_review > 0 && (
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 flex items-center gap-3">
          <Coffee className="w-5 h-5 text-lsc-orange" />
          <p className="text-lsc-dark dark:text-lsc-cream">
            <strong>{stats.pending_review}</strong> {stats.pending_review === 1 ? t('indieAuthorDashboard.pendingReviewTextSingular') : t('indieAuthorDashboard.pendingReviewTextPlural')}
          </p>
        </div>
      )}

      {/* Audiobooks Section */}
      {audiobooks && audiobooks.length > 0 && (
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <Headphones className="w-6 h-6 text-lsc-orange" />
              {t('indieAuthorDashboard.yourAudiobooks')}
            </h2>
            <Link
              to="/indie/audiobooks/my-borrows"
              className="text-sm text-lsc-orange hover:underline"
            >
              {t('indieAuthorDashboard.viewAll')}
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard
              icon={<Headphones className="w-5 h-5 text-lsc-orange" />}
              label={t('indieAuthorDashboard.totalAudiobooks')}
              value={audiobooks.length}
            />
            <StatCard
              icon={<Users className="w-5 h-5 text-lsc-orange" />}
              label={t('indieAuthorDashboard.activeListeners')}
              value={audiobooks.length}
            />
            <StatCard
              icon={<Clock className="w-5 h-5 text-lsc-orange" />}
              label={t('indieAuthorDashboard.totalHoursListened')}
              value={Math.floor(audiobooks.reduce((sum, ab) => sum + (ab.audiobook_duration_seconds || 0), 0) / 3600)}
            />
            <StatCard
              icon={<Star className="w-5 h-5 text-lsc-orange" />}
              label={t('indieAuthorDashboard.labelAvgRating')}
              value={audiobooks.length > 0 ? '-' : '-'}
            />
          </div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-4">
            <Link to="/indie/audiobooks/upload" className="text-lsc-orange hover:underline">{t('indieAuthorDashboard.uploadANewAudiobook')}</Link> to grow your collection.
          </p>
        </div>
      )}

      {/* My Updates Section */}
      {isVerified && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-lsc-orange" />
              My Updates
            </h2>
            <button
              onClick={() => setShowUpdateForm(true)}
              className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Create Update
            </button>
          </div>
          {myUpdates && myUpdates.length > 0 ? (
            <div className="space-y-3">
              {myUpdates.slice(0, 5).map((update) => (
                <AuthorUpdateCard key={update.id} update={update} showAuthor={false} />
              ))}
              {myUpdates.length > 5 && (
                <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50 text-center">
                  + {myUpdates.length - 5} more updates
                </p>
              )}
            </div>
          ) : (
            <div className="text-center py-8 bg-lsc-cream dark:bg-earth-800 rounded-xl">
              <Megaphone className="w-10 h-10 mx-auto mb-2 text-lsc-dark/20 dark:text-lsc-cream/20" />
              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                Share updates with your readers! Announce new books, events, or milestones.
              </p>
            </div>
          )}
          <AuthorUpdateForm
            isOpen={showUpdateForm}
            onClose={() => setShowUpdateForm(false)}
            onSaved={() => {}}
          />
        </div>
      )}

      {/* My Cards Link */}
      <Link
        to="/indie/my-cards"
        className="flex items-center gap-3 bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange transition-colors"
      >
        <CreditCard className="w-6 h-6 text-lsc-orange" />
        <div>
          <span className="font-medium text-lsc-dark dark:text-lsc-cream">{t('indieMyCards.title')}</span>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('indieMyCards.noCardsDesc')}</p>
        </div>
      </Link>

      {/* Books List */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {t('indieAuthorDashboard.yourBooks')}
          </h2>
          {isVerified && ebooks && ebooks.length > 0 && (
            <Link
              to="/indie/book/new"
              className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              {t('indieAuthorDashboard.addAnother')}
            </Link>
          )}
        </div>

        {ebooksLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
          </div>
        ) : ebooks && ebooks.length > 0 ? (
          <div className="space-y-3">
            {ebooks.map((ebook) => (
              <EbookRow key={ebook.id} ebook={ebook} />
            ))}
          </div>
        ) : isVerified ? (
          <div className="text-center py-12 bg-lsc-cream dark:bg-earth-800 rounded-xl">
            <BookOpen className="w-16 h-16 mx-auto mb-4 text-lsc-dark/20 dark:text-lsc-cream/20" />
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              {t('indieAuthorDashboard.noBooksYet')}
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
              {t('indieAuthorDashboard.noBooksYetDesc')}
            </p>
            <Link
              to="/indie/book/new"
              className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
            >
              <Upload className="w-4 h-4" />
              {t('indieAuthorDashboard.uploadYourFirstBook')}
            </Link>
          </div>
        ) : (
          <div className="text-center py-12 bg-lsc-cream dark:bg-earth-800 rounded-xl">
            <Clock className="w-16 h-16 mx-auto mb-4 text-lsc-dark/20 dark:text-lsc-cream/20" />
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              {t('indieAuthorDashboard.almostThere')}
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              {t('indieAuthorDashboard.almostThereDesc')}
            </p>
          </div>
        )}
      </div>

      {/* Quick Links */}
      {isVerified && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            {t('indieAuthorDashboard.authorTools')}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link
              to="/indie/earnings"
              className="p-4 rounded-lg bg-lsc-cream dark:bg-earth-700 hover:border-lsc-orange border border-transparent transition-colors text-center"
            >
              <TrendingUp className="w-6 h-6 text-lsc-orange mx-auto mb-2" />
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorDashboard.earnings')}</p>
            </Link>
            <Link
              to="/indie/payouts"
              className="p-4 rounded-lg bg-lsc-cream dark:bg-earth-700 hover:border-lsc-orange border border-transparent transition-colors text-center"
            >
              <Users className="w-6 h-6 text-lsc-orange mx-auto mb-2" />
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorDashboard.payouts')}</p>
            </Link>
            <Link
              to="/indie/settings"
              className="p-4 rounded-lg bg-lsc-cream dark:bg-earth-700 hover:border-lsc-orange border border-transparent transition-colors text-center"
            >
              <Star className="w-6 h-6 text-lsc-orange mx-auto mb-2" />
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorDashboard.settings')}</p>
            </Link>
            <Link
              to="/indie/analytics"
              className="p-4 rounded-lg bg-lsc-cream dark:bg-earth-700 hover:border-lsc-orange border border-transparent transition-colors text-center"
            >
              <Eye className="w-6 h-6 text-lsc-orange mx-auto mb-2" />
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorDashboard.analytics')}</p>
            </Link>
            <Link
              to="/indie/pod/config"
              className="p-4 rounded-lg bg-lsc-cream dark:bg-earth-700 hover:border-lsc-orange border border-transparent transition-colors text-center"
            >
              <Printer className="w-6 h-6 text-lsc-orange mx-auto mb-2" />
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{t('nav.podConfig', 'Print on Demand')}</p>
            </Link>
            <Link
              to="/indie/pod/orders"
              className="p-4 rounded-lg bg-lsc-cream dark:bg-earth-700 hover:border-lsc-orange border border-transparent transition-colors text-center"
            >
              <Package className="w-6 h-6 text-lsc-orange mx-auto mb-2" />
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{t('nav.podOrders', 'My Print Orders')}</p>
            </Link>
            <Link
              to="/indie/verification"
              className="p-4 rounded-lg bg-lsc-cream dark:bg-earth-700 hover:border-lsc-orange border border-transparent transition-colors text-center"
            >
              <ShieldCheck className="w-6 h-6 text-lsc-orange mx-auto mb-2" />
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{t('nav.verification', 'Verification')}</p>
            </Link>
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-6">
        <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          {t('indieAuthorDashboard.needHelp')}
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorDashboard.fileFormats')}</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                <strong>{t('indieAuthorDashboard.ebooks')}</strong> {t('indieAuthorDashboard.pdfEpubMobiUpTo')}<br/>
                <strong>{t('indieAuthorDashboard.audiobooks')}</strong> {t('indieAuthorDashboard.audiobookFormats')}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorDashboard.reviewTime')}</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {t('indieAuthorDashboard.reviewTimeDesc')}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <TrendingUp className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorDashboard.buildTrust')}</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {t('indieAuthorDashboard.buildTrustDesc')}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Star className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('indieAuthorDashboard.questions')}</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {t('indieAuthorDashboard.questionsDesc')} <Link to="/contact" className="text-lsc-orange hover:underline">{t('indieAuthorDashboard.sendUsAMessage')}</Link>.
              </p>
            </div>
          </div>
        </div>
      </div>

      </>}
    </div>
  )
}
