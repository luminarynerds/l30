/**
 * Indie Author Dashboard
 * Manage your books, view stats, and upload new content
 */
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Upload,
  TrendingUp,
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
  Headphones,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useAuth } from '@/contexts/AuthContext'
import {
  getMyAuthorProfile,
  getAuthorDashboard,
  getMyEbooks,
  generateSlug,
  type IndieEbook,
  type EbookSubmissionStatus,
} from '@/api/indie-api'
import { getActiveAudiobookBorrows } from '@/api/indie-audiobook-api'
import { useTranslation } from '@/i18n'

const STATUS_LABELS: Record<EbookSubmissionStatus, { label: string; color: string; icon: React.ReactNode }> = {
  draft: { label: 'Draft', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300', icon: <Edit className="w-3 h-3" /> },
  submitted: { label: 'Submitted', color: 'bg-earth-100 text-lsc-orange dark:bg-earth-800 dark:text-lsc-orange-light/80', icon: <Clock className="w-3 h-3" /> },
  ai_review: { label: 'AI Review', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-200', icon: <Loader2 className="w-3 h-3 motion-safe:animate-spin" /> },
  staff_review: { label: 'Staff Review', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-200', icon: <Eye className="w-3 h-3" /> },
  revision_requested: { label: 'Needs Work', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200', icon: <AlertCircle className="w-3 h-3" /> },
  approved: { label: 'Published', color: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200', icon: <CheckCircle className="w-3 h-3" /> },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-200', icon: <AlertCircle className="w-3 h-3" /> },
  unpublished: { label: 'Unpublished', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300', icon: <Eye className="w-3 h-3" /> },
}

const TRUST_LABELS = ['New Author', 'Established', 'Trusted Author']

function StatCard({ icon, label, value, subtext }: {
  icon: React.ReactNode
  label: string
  value: string | number
  subtext?: string
}): React.ReactElement {
  const { t } = useTranslation()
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
  const statusInfo = STATUS_LABELS[ebook.submission_status] ?? { label: 'Unknown', color: 'bg-earth-100 text-earth-700 dark:bg-earth-800 dark:text-earth-300', icon: null }

  return (
    <Link
      to={`/indie/book/edit/${ebook.id}`}
      className="flex items-center gap-4 p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange transition-colors"
    >
      {/* Cover */}
      <div className="w-12 h-16 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center flex-shrink-0 overflow-hidden">
        {ebook.cover_url ? (
          <img src={ebook.cover_url} alt={`Cover of ${ebook.title}`} className="w-full h-full object-cover" />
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
            {statusInfo.label}
          </span>
          {ebook.submission_status === 'approved' && (
            <>
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {ebook.total_borrows} borrows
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

  // Not logged in
  if (!user) {
    return (
      <div className="max-w-lg mx-auto text-center py-12">
        <AlertCircle className="w-16 h-16 mx-auto mb-4 text-amber-500" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Sign In Required
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          Sign in to access your author dashboard.
        </p>
        <Link to="/login" className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg">
          Sign In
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
          Become an Author
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          You haven't registered as an author yet. Got stories to share?
        </p>
        <Link
          to="/indie/author/register"
          className="inline-block px-6 py-3 bg-lsc-orange text-white rounded-lg"
        >
          Register as Author
        </Link>
      </div>
    )
  }

  const isVerified = profile.verification_status === 'verified'
  const isPending = profile.verification_status === 'pending'

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Hey, {profile.pen_name}!
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
            {isVerified
              ? "Your author dashboard. Let's see how your books are doing."
              : isPending
              ? "We're reviewing your profile. Grab a coffee, we'll be quick."
              : "Your author profile needs attention."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/indie/author/${generateSlug(profile.pen_name, profile.id)}`}
            className="px-4 py-2 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-border dark:hover:bg-lsc-brown/80 flex items-center gap-2"
          >
            <Eye className="w-4 h-4" />
            View Public Profile
          </Link>
          <Link
            to="/indie/author/edit"
            className="px-4 py-2 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-border dark:hover:bg-lsc-brown/80 flex items-center gap-2"
          >
            <Edit className="w-4 h-4" />
            Edit Profile
          </Link>
          {isVerified && (
            <>
              <Link
                to="/indie/book/new"
                className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                New Book
              </Link>
              <Link
                to="/indie/audiobooks/upload"
                className="px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                New Audiobook
              </Link>
            </>
          )}
        </div>
      </div>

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
              {isPending ? 'Profile Under Review' : 'Verification Issue'}
            </h3>
            <p className={clsx(
              'text-sm mt-1',
              isPending ? 'text-lsc-orange dark:text-lsc-orange-light' : 'text-amber-700 dark:text-amber-300'
            )}>
              {isPending
                ? "Our team is reviewing your author profile. This usually takes 1-2 days. We'll email you when you're approved!"
                : `Status: ${profile.verification_status}. Please contact us if you think this is an error.`}
            </p>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard
            icon={<BookOpen className="w-5 h-5 text-lsc-orange" />}
            label="Published"
            value={stats.published_books}
            subtext={`of ${stats.total_books} total`}
          />
          <StatCard
            icon={<Users className="w-5 h-5 text-lsc-orange" />}
            label="Total Borrows"
            value={stats.total_borrows}
            subtext={`${stats.current_borrows} active now`}
          />
          <StatCard
            icon={<Star className="w-5 h-5 text-lsc-orange" />}
            label="Avg Rating"
            value={stats.average_rating ? stats.average_rating.toFixed(1) : '-'}
            subtext={`${stats.total_ratings} reviews`}
          />
          <StatCard
            icon={<Award className="w-5 h-5 text-lsc-orange" />}
            label="Trust Level"
            value={TRUST_LABELS[stats.trust_level] || 'New'}
          />
        </div>
      )}

      {/* Pending Review Notice */}
      {stats && stats.pending_review > 0 && (
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-4 flex items-center gap-3">
          <Coffee className="w-5 h-5 text-lsc-orange" />
          <p className="text-lsc-dark dark:text-lsc-cream">
            <strong>{stats.pending_review}</strong> {stats.pending_review === 1 ? 'book is' : 'books are'} currently being reviewed.
            Patience, friend. Good things take time.
          </p>
        </div>
      )}

      {/* Audiobooks Section */}
      {audiobooks && audiobooks.length > 0 && (
        <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <Headphones className="w-6 h-6 text-lsc-orange" />
              Your Audiobooks
            </h2>
            <Link
              to="/indie/audiobooks/my-borrows"
              className="text-sm text-lsc-orange hover:underline"
            >
              View All →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard
              icon={<Headphones className="w-5 h-5 text-lsc-orange" />}
              label="Total Audiobooks"
              value={audiobooks.length}
            />
            <StatCard
              icon={<Users className="w-5 h-5 text-lsc-orange" />}
              label="Active Listeners"
              value={audiobooks.length}
            />
            <StatCard
              icon={<Clock className="w-5 h-5 text-lsc-orange" />}
              label="Total Hours Listened"
              value={Math.floor(audiobooks.reduce((sum, ab) => sum + (ab.audiobook_duration_seconds || 0), 0) / 3600)}
            />
            <StatCard
              icon={<Star className="w-5 h-5 text-lsc-orange" />}
              label="Avg Rating"
              value={audiobooks.length > 0 ? '-' : '-'}
            />
          </div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-4">
            📍 <Link to="/indie/audiobooks/upload" className="text-lsc-orange hover:underline">{t('indieAuthorDashboard.uploadANewAudiobook')}</Link> to grow your collection.
          </p>
        </div>
      )}

      {/* Books List */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Your Books
          </h2>
          {isVerified && ebooks && ebooks.length > 0 && (
            <Link
              to="/indie/book/new"
              className="text-sm text-lsc-orange hover:underline flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Add Another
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
              No books yet
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
              Time to change that! Upload your first masterpiece.
            </p>
            <Link
              to="/indie/book/new"
              className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90"
            >
              <Upload className="w-4 h-4" />
              Upload Your First Book
            </Link>
          </div>
        ) : (
          <div className="text-center py-12 bg-lsc-cream dark:bg-earth-800 rounded-xl">
            <Clock className="w-16 h-16 mx-auto mb-4 text-lsc-dark/20 dark:text-lsc-cream/20" />
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              Almost there!
            </h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              Once your profile is verified, you can start uploading books.
            </p>
          </div>
        )}
      </div>

      {/* Quick Links */}
      {isVerified && (
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
            Author Tools
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link
              to="/indie/earnings"
              className="p-4 rounded-lg bg-lsc-cream dark:bg-earth-700 hover:border-lsc-orange border border-transparent transition-colors text-center"
            >
              <TrendingUp className="w-6 h-6 text-lsc-orange mx-auto mb-2" />
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Earnings</p>
            </Link>
            <Link
              to="/indie/payouts"
              className="p-4 rounded-lg bg-lsc-cream dark:bg-earth-700 hover:border-lsc-orange border border-transparent transition-colors text-center"
            >
              <Users className="w-6 h-6 text-lsc-orange mx-auto mb-2" />
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Payouts</p>
            </Link>
            <Link
              to="/indie/settings"
              className="p-4 rounded-lg bg-lsc-cream dark:bg-earth-700 hover:border-lsc-orange border border-transparent transition-colors text-center"
            >
              <Star className="w-6 h-6 text-lsc-orange mx-auto mb-2" />
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Settings</p>
            </Link>
            <Link
              to="/indie/analytics"
              className="p-4 rounded-lg bg-lsc-cream dark:bg-earth-700 hover:border-lsc-orange border border-transparent transition-colors text-center"
            >
              <Eye className="w-6 h-6 text-lsc-orange mx-auto mb-2" />
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Analytics</p>
            </Link>
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-6">
        <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          Need Help?
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">File Formats</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                <strong>Ebooks:</strong> {t('indieAuthorDashboard.pdfEpubMobiUpTo')}<br/>
                <strong>Audiobooks:</strong> MP3, M4B, M4A, AAC, FLAC, OGG, Opus (up to 500MB)
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">Review Time</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Most books are reviewed within 2-3 days. We're thorough!
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <TrendingUp className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">Build Trust</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                More approved books = faster reviews for your next one.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Star className="w-5 h-5 text-lsc-orange flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">Questions?</h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                Stop by the library or <Link to="/contact" className="text-lsc-orange hover:underline">send us a message</Link>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
