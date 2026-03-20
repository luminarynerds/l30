import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Monitor, Newspaper, GraduationCap, Languages,
  ScrollText, Music, AlertCircle, ChevronDown, ChevronUp,
  Sparkles, Clock, Zap, ExternalLink, Shield,
  Film, BookOpen, PenLine, Play, ClipboardCheck,
  ArrowRight,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import ExitStrategySection from '@/components/ExitStrategySection'
import CrossLink from '@/components/CrossLink'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { isStreamingEnabled } from '@/utils/streamingFeature'
import { useTranslation } from '@/i18n'

// Enhanced Resource interface with new fields for better user guidance
interface Resource {
  name: string
  description: string
  icon: React.ElementType
  badge?: string
  badgeColor?: string
  details?: string
  link?: string // Internal link to dedicated page
  // New accessibility and UX fields
  timeEstimate?: string // e.g., "5 minutes"
  difficulty?: 'easy' | 'medium' | 'advanced'
  accountRequirements?: string // e.g., "Library card number only"
  deviceSupport?: string // e.g., "Desktop + Mobile"
  features?: string[] // Key features list
  offlineAccess?: boolean // Can access offline
  downloadLimits?: string // e.g., "5 per week"
  // Transparency fields
  privacyPolicyUrl?: string // Link to vendor's privacy policy
  // Getting started + data removal info
  usageGuide?: {
    service: string
    getStarted: string[] // Steps to start using
    dataRemoval: string // How to remove your data when done
    alternativePromo?: {
      title: string
      description: string
      link: string
    }
  }
}

// startHereResources and otherResources moved inside DigitalResourcesPage component

const useCaseGuide = [
  { need: 'New eBooks & audiobooks', service: 'Palace Project', note: 'Open-source, no middlemen' },
  { need: 'Classic literature', service: 'Project Gutenberg', note: 'Free forever, 75,000+ titles' },
  { need: 'Independent authors', service: 'Indie Authors', note: 'Staff-vetted catalog' },
  { need: 'Indie films & documentaries', service: 'Kanopy', note: '10 plays/month' },
  { need: 'Music to keep', service: 'Freegal', note: '5 downloads/week, yours forever' },
  { need: 'Movies & TV', service: 'Kanopy', note: 'Indie + documentaries' },
  { need: 'Newspapers & magazines', service: 'PressReader', note: '7,000+ publications' },
  { need: 'Learn a language', service: 'Mango Languages', note: '70+ languages' },
  { need: 'Professional skills', service: 'LinkedIn Learning', note: 'Certificates included' },
  { need: 'Product reviews', service: 'Consumer Reports', note: 'Unbiased testing' },
]

const faqs = [
  {
    question: 'What is the Palace Project?',
    answer: 'The Palace Project is a free, open-source app built by libraries (originally by NYPL as SimplyE). It connects directly to library collections without corporate middlemen. No tracking, no upsells, no vendor lock-in. Your library controls the catalog, and the code is open for anyone to inspect.',
  },
  {
    question: 'Why did the library switch away from OverDrive and Hoopla?',
    answer: 'The costs were unsustainable and the value kept shrinking. OverDrive\'s private equity ownership meant rising prices and less control. Hoopla\'s pay-per-use model made budgeting unpredictable. Between Palace Project (eBooks, audiobooks), Kanopy (indie films, documentaries), Project Gutenberg (75,000+ free classics), and our Indie Authors catalog, you now have more variety from open, library-controlled sources. The savings are funding MakerSpace 3.0.',
  },
  {
    question: 'Most of these services don\'t have waitlists?',
    answer: 'Correct. Palace Project, Kanopy, Gutenberg, and Freegal all use models where content is always available instantly. No holds, no waiting. Some titles on Palace Project may still have limited licenses, but most open content is always available.',
  },
  {
    question: "Why can't I use Ancestry from home?",
    answer: 'Ancestry Library Edition is licensed for in-library use only. This is a publisher restriction, not ours. The home version (Ancestry.com) requires a personal subscription.',
  },
  {
    question: 'Is the library using AI to pick my books?',
    answer: 'No. Our Indie Author catalog is curated by real library staff. We believe human art deserves human voices and human curation. Our open content collections are selected by librarians, not algorithms.',
  },
  {
    question: 'Do these apps track me?',
    answer: 'Palace Project is open-source and designed with privacy in mind - no tracking beyond what\'s needed for borrowing. For third-party services like Kanopy and Freegal, we link to each privacy policy so you can decide. What we do control: our in-library AI tools run locally and don\'t send your data anywhere. If you want us to dig into a specific service, ask.',
  },
]

// Helper to sanitize IDs by removing spaces and special characters
function sanitizeId(text: string): string {
  return text.replace(/\s+/g, '-').toLowerCase()
}

// ResourceCard component - Enhanced with metadata, features, and exit strategy
function ResourceCard({ resource, expanded, onToggle }: {
  resource: Resource
  expanded: boolean
  onToggle: () => void
}): React.ReactElement {
  const resourceId = sanitizeId(resource.name)
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-start gap-4 text-left"
        aria-expanded={expanded}
        aria-controls={`resource-details-${resourceId}`}
      >
        <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
          <resource.icon className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              {resource.name}
            </h3>
            {resource.badge && (
              <span className={clsx('text-xs font-medium', resource.badgeColor)}>
                {resource.badge}
              </span>
            )}
          </div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
            {resource.description}
          </p>

          {/* Quick metadata in collapsed view */}
          {resource.timeEstimate && (
            <div className="flex items-center gap-2 mt-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
              <Clock className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
              <span>{resource.timeEstimate} to get started</span>
              {resource.difficulty && (
                <>
                  <span className="text-lsc-dark/40 dark:text-lsc-cream/70">•</span>
                  <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                    {resource.difficulty === 'easy' ? 'Pretty straightforward' : resource.difficulty === 'medium' ? 'One small hoop' : 'Worth the setup'}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
        <div className="flex-shrink-0 text-lsc-dark/70 dark:text-lsc-cream/80">
          {expanded ? <ChevronUp aria-hidden="true" className="w-5 h-5" /> : <ChevronDown aria-hidden="true" className="w-5 h-5" />}
        </div>
      </button>

      {/* Expanded content with all details */}
      <div id={`resource-details-${resourceId}`} className="px-5 pb-5 pt-0" hidden={!expanded}>
        {expanded && (
          <div className="border-t border-lsc-border dark:border-earth-700 pt-5 space-y-5">

            {/* Main description */}
            {resource.details && (
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{resource.details}</p>
              </div>
            )}

            {/* Link to dedicated page if available */}
            {resource.link && (
              <Link
                to={resource.link}
                className="inline-flex items-center gap-2 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline"
              >
                Explore {resource.name}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}

            {/* Quick facts grid */}
            {(resource.accountRequirements || resource.deviceSupport || resource.downloadLimits) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {resource.accountRequirements && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      Account Setup
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{resource.accountRequirements}</p>
                  </div>
                )}
                {resource.deviceSupport && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      Works On
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{resource.deviceSupport}</p>
                  </div>
                )}
                {resource.downloadLimits && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      Limits
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{resource.downloadLimits}</p>
                  </div>
                )}
                {resource.offlineAccess !== undefined && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      Offline Access
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                      {resource.offlineAccess ? 'Available after download' : 'Streaming only'}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Features list */}
            {resource.features && resource.features.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-2">
                  Key Features
                </p>
                <ul className="space-y-1">
                  {resource.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                      <Zap className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Privacy & Transparency section */}
            {resource.privacyPolicyUrl && (
              <div className="p-4 bg-earth-50 dark:bg-earth-800/50 rounded-lg border border-earth-200 dark:border-earth-700">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-earth-600 dark:text-earth-300 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="flex-1 space-y-2">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide">
                      Privacy & Data
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                      This is a third-party service with its own data practices.{' '}
                      <a
                        href={resource.privacyPolicyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium"
                      >
                        Read their privacy policy
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                      Don't like what you see?{' '}
                      <a
                        href="/contact?subject=Vendor%20Privacy%20Concern"
                        className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium"
                      >
                        Tell us
                      </a>
                      -we negotiate with vendors on your behalf and want to know what matters to you.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Exit strategy section - transparency and empowerment */}
            {resource.usageGuide && (
              <ExitStrategySection
                service={resource.usageGuide.service}
                cancelSteps={resource.usageGuide.getStarted}
                timeline={resource.usageGuide.dataRemoval}
                {...(resource.usageGuide.alternativePromo ? { alternativePromo: resource.usageGuide.alternativePromo } : {})}
                defaultExpanded={false}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}


export default function DigitalResourcesPage(): React.ReactElement {
  const { t } = useTranslation()
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())
  const { features } = useOrganizationFeatures()
  const streamingEnabled = isStreamingEnabled(features)

  const startHereResources: Resource[] = useMemo(() => [
    {
      name: 'Palace Project',
      description: 'eBooks and audiobooks from an open-source platform built by libraries, for libraries.',
      icon: BookOpen,
      link: '/palace',
      details: 'The Palace Project is a free, open-source app created by libraries to give you direct access to eBooks and audiobooks without corporate middlemen. Built by the same team behind SimplyE at NYPL. No waitlists on most titles, no tracking, no upsells.',
      timeEstimate: '3 minutes',
      difficulty: 'easy',
      accountRequirements: 'Library card number only',
      deviceSupport: 'Desktop + Mobile + App (iOS & Android)',
      features: ['Open-source platform built by libraries', 'eBooks & audiobooks', 'No corporate middlemen or tracking', 'OPDS-based open catalog', 'Supports EPUB, PDF, and audiobook formats', 'No waitlists on most titles'],
      offlineAccess: true,
      downloadLimits: 'Varies by title availability',
      usageGuide: {
        service: 'Palace Project',
        getStarted: ['Download the Palace Project app or visit the website', 'Sign in with your library card number', 'Browse and borrow eBooks and audiobooks instantly'],
        dataRemoval: 'No separate account to delete. Access is tied to your library card. Borrowed items return automatically at due date.',
      },
    },
    {
      name: 'Project Gutenberg',
      description: '75,000+ free eBooks. No waitlists, no due dates. Yours to keep forever.',
      icon: BookOpen,
      link: '/gutenberg',
      details: 'The oldest digital library in the world. Download classic literature, history, science, poetry, and more in any format. No library card needed.',
      timeEstimate: '1 minute',
      difficulty: 'easy',
      accountRequirements: 'None - completely free and open to everyone',
      deviceSupport: 'Any device with a browser or e-reader',
      features: ['75,000+ free eBooks', 'Download in EPUB, Kindle, HTML, or plain text', 'No account needed', 'Keep books forever', '60+ languages'],
      offlineAccess: true,
      usageGuide: {
        service: 'Project Gutenberg',
        getStarted: ['Visit gutenberg.org or browse through our catalog', 'Search for any title or author', 'Download in EPUB, Kindle, or plain text. No account needed.'],
        dataRemoval: 'No account exists. No data is stored. Downloaded books are yours to keep forever.',
      },
    },
    {
      name: 'Indie Authors',
      description: t('digitalResources.staffVettedIndependentWritersFresh'),
      icon: PenLine,
      link: '/indie/discover',
      details: 'Our growing catalog of independent authors, each title reviewed by library staff before it enters the collection. Your reads directly support real writers.',
      timeEstimate: '2 minutes',
      difficulty: 'easy',
      accountRequirements: 'Library card number only',
      deviceSupport: 'Desktop + Mobile',
      features: ['Every title reviewed by library staff', 'Support independent authors directly', 'Diverse genres and perspectives', 'Growing collection'],
      offlineAccess: true,
      usageGuide: {
        service: 'Indie Authors',
        getStarted: ['Browse the indie catalog from the library website', 'Sign in with your library card to borrow', 'Read on any device with a browser'],
        dataRemoval: 'No separate account. Borrowing history is tied to your library card. Contact the library to request data removal.',
      },
    },
    {
      name: 'Kanopy',
      description: t('digitalResources.independentFilmsDocumentariesAndEducational'),
      icon: Film,
      details: 'Stream award-winning indie films, thought-provoking documentaries, and educational content. 10 plays per month with your library card.',
      timeEstimate: '3 minutes',
      difficulty: 'easy',
      accountRequirements: 'Library card number only',
      deviceSupport: 'Desktop + Mobile + App + Smart TV',
      features: ['Independent & art-house films', 'Documentaries & educational content', '10 plays per month', 'No waitlists', 'Stream on any device'],
      offlineAccess: false,
      downloadLimits: '10 plays per month',
      privacyPolicyUrl: 'https://www.kanopy.com/privacy',
      usageGuide: {
        service: 'Kanopy',
        getStarted: ['Visit kanopy.com and select our library', 'Sign in with your library card number', 'Start streaming films and documentaries (10 plays per month)'],
        dataRemoval: 'Contact Kanopy support to request account deletion. Viewing history is cleared when your account is removed.',
      },
    },
  ], [t])

  const otherResources: Resource[] = useMemo(() => [
    {
      name: 'Freegal Music',
      description: t('digitalResources.streamAndDownloadMillionsOf'),
      icon: Music,
      details: '5 downloads per week that you keep forever, plus unlimited streaming.',
      timeEstimate: '3 minutes',
      difficulty: 'easy',
      accountRequirements: 'Library card number only',
      deviceSupport: 'Desktop + Mobile + App',
      features: ['Millions of songs', '5 downloads/week (keep forever)', 'Unlimited streaming', 'High-quality MP3s', 'Create playlists'],
      offlineAccess: true,
      downloadLimits: '5 downloads per week (keep forever)',
      privacyPolicyUrl: 'https://www.freegalmusic.com/privacy-policy',
      usageGuide: {
        service: 'Freegal Music',
        getStarted: ['Visit freegalmusic.com or download the Freegal app', 'Sign in with your library card number', 'Stream unlimited music or download 5 songs per week to keep forever'],
        dataRemoval: 'Downloaded songs are yours permanently. Contact Freegal support to request account data deletion.',
      },
    },
    {
      name: 'PressReader',
      description: '7,000+ newspapers and magazines from around the world.',
      icon: Newspaper,
      details: 'Read current issues of newspapers and magazines from over 100 countries in 60+ languages.',
      timeEstimate: '3 minutes',
      difficulty: 'easy',
      accountRequirements: 'Library card number only',
      deviceSupport: 'Desktop + Mobile + Tablet + App',
      features: ['7,000+ publications', '60+ languages', '100+ countries', 'Current issues only', 'Read offline after download'],
      offlineAccess: true,
      privacyPolicyUrl: 'https://www.pressreader.com/privacy-policy',
      usageGuide: {
        service: 'PressReader',
        getStarted: ['Visit pressreader.com or download the PressReader app', 'Connect through our library for free access', 'Browse 7,000+ newspapers and magazines from around the world'],
        dataRemoval: 'No personal account is created. Access is controlled by your library card. No data to remove.',
      },
    },
    {
      name: 'Consumer Reports',
      description: t('digitalResources.unbiasedProductReviewsAndRatings'),
      icon: ClipboardCheck,
      details: 'Full access to Consumer Reports product testing, reviews, and buying guides. Covers electronics, appliances, cars, health, and more.',
      timeEstimate: '2 minutes',
      difficulty: 'easy',
      accountRequirements: 'Library card number only',
      deviceSupport: 'Desktop + Mobile',
      features: ['Unbiased product testing', 'Detailed buying guides', 'Car reviews & reliability ratings', 'Health & food safety reports'],
      offlineAccess: false,
      privacyPolicyUrl: 'https://www.consumerreports.org/cro/customerservice/privacy-policy/highlights/index.htm',
      usageGuide: {
        service: 'Consumer Reports',
        getStarted: ['Access Consumer Reports through the library website', 'No login needed when on the library network', 'Search product reviews, ratings, and buying guides'],
        dataRemoval: 'No personal account is created. Access is provided through the library. No data to remove.',
      },
    },
    {
      name: 'LinkedIn Learning',
      description: t('digitalResources.professionalDevelopmentCoursesInBusiness'),
      icon: GraduationCap,
      details: 'Unlimited access to thousands of video courses. Earn certificates of completion.',
      timeEstimate: '5 minutes',
      difficulty: 'easy',
      accountRequirements: 'Library card + LinkedIn account (free)',
      deviceSupport: 'Desktop + Mobile + App',
      features: ['Unlimited courses', 'Certificates of completion', 'Expert instructors', 'Business, tech, creative content', 'Download for offline viewing'],
      offlineAccess: true,
      privacyPolicyUrl: 'https://www.linkedin.com/legal/privacy-policy',
      usageGuide: {
        service: 'LinkedIn Learning',
        getStarted: ['Visit the library website and find LinkedIn Learning', 'Create or connect your LinkedIn account', 'Browse 16,000+ courses in business, tech, and creative skills'],
        dataRemoval: 'Log into LinkedIn > Account > Manage your account > Learning > Settings > Remove LinkedIn Learning. Certificates you earned remain on your profile.',
      },
    },
    {
      name: 'Mango Languages',
      description: t('digitalResources.learnLanguagesWithConversationBased'),
      icon: Languages,
      details: 'Interactive lessons focus on practical conversation skills. Includes ESL courses.',
      timeEstimate: '10 minutes',
      difficulty: 'medium',
      accountRequirements: 'Library card number only',
      deviceSupport: 'Desktop + Mobile + App',
      features: ['70+ languages', 'Conversation-based', 'ESL courses', 'Progress tracking', 'Mobile app available'],
      offlineAccess: true,
      privacyPolicyUrl: 'https://mangolanguages.com/legal/privacy-policy/',
      usageGuide: {
        service: 'Mango Languages',
        getStarted: ['Visit mangolanguages.com or download the Mango app', 'Sign in with your library card number', 'Choose from 70+ languages and start your first lesson'],
        dataRemoval: 'Contact Mango Languages support to request account deletion. Your progress data will be removed.',
      },
    },
    {
      name: 'Ancestry Library Edition',
      description: t('digitalResources.billionsOfGenealogyRecordsFor'),
      icon: ScrollText,
      badge: 'In-library only',
      badgeColor: 'text-lsc-orange dark:text-lsc-orange-light',
      details: 'Access historical records, family trees, and DNA insights. Must be used on library computers.',
      timeEstimate: '5 minutes',
      difficulty: 'medium',
      accountRequirements: 'None - access through library computers only',
      deviceSupport: 'In-library computers only',
      features: ['Billions of genealogy records', 'Historical documents', 'Family tree builder', 'DNA matches', 'Expert guidance'],
      offlineAccess: false,
      privacyPolicyUrl: 'https://www.ancestrylibrary.com/c/legal/privacystatement',
      exitStrategy: {
        service: 'Ancestry Library Edition',
        steps: ['This is an in-library service with no account', 'No cancellation needed', 'Simply use it during library hours'],
        timeline: 'Available on library computers during all operating hours',
      },
    },
  ], [t])

  const toggleItem = (name: string): void => {
    setExpandedItems(prev => {
      const next = new Set(prev)
      if (next.has(name)) {
        next.delete(name)
      } else {
        next.add(name)
      }
      return next
    })
  }

  return (
    <StandardPageLayout
      title={t('digitalResources.digitalAccessForEveryone')}
      subtitle={t('digitalResources.everyResourceOnThisPage')}
      icon={Monitor}
    >

      {/* Use-case guide - replaces the old single-option decision helper */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 text-center">
          What do you need? We'll point you there.
        </h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {useCaseGuide.map(item => (
            <div key={item.need} className="flex items-baseline gap-2 p-2 rounded-lg hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20">
              <dt className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">
                {item.need}
              </dt>
              <span className="border-b border-dotted border-lsc-dark/30 dark:border-lsc-cream/30 flex-1 min-w-4" aria-hidden="true" />
              <dd className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream whitespace-nowrap">
                {item.service}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 text-center mt-4">
          No single vendor. No single point of failure. No one between you and what you need.
        </p>
      </div>

      {/* Streaming page link */}
      {streamingEnabled && (
        <Link
          to="/streaming"
          className="flex items-center gap-4 p-5 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border border-purple-200 dark:border-purple-800 rounded-xl hover:shadow-md transition-shadow group"
        >
          <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/40 flex items-center justify-center flex-shrink-0">
            <Play className="w-6 h-6 text-purple-600 dark:text-purple-400" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <span className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-purple-700 dark:group-hover:text-purple-300 transition-colors">
              Browse & Stream Now
            </span>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              Search our streaming catalogs, check out content, and manage your digital borrowing - all in one place.
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/70 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors flex-shrink-0" aria-hidden="true" />
        </Link>
      )}

      {/* Start Here */}
      <section aria-labelledby="essentials-heading">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 id="essentials-heading" className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            The Essentials
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          Open-source and indie alternatives that replace expensive vendor subscriptions. Click any card for the honest details.
        </p>
        <div className="space-y-3">
          {startHereResources.map(resource => (
            <ResourceCard
              key={resource.name}
              resource={resource}
              expanded={expandedItems.has(resource.name)}
              onToggle={() => toggleItem(resource.name)}
            />
          ))}
        </div>
      </section>

      {/* Everything Else */}
      <section aria-labelledby="go-deeper-heading">
        <h2 id="go-deeper-heading" className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Go Deeper
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          Music you keep forever. Languages you actually learn. Professional skills that get you hired. All free.
        </p>
        <div className="space-y-3">
          {otherResources.length > 0 ? (
            otherResources.map(resource => (
              <ResourceCard
                key={resource.name}
                resource={resource}
                expanded={expandedItems.has(resource.name)}
                onToggle={() => toggleItem(resource.name)}
              />
            ))
          ) : (
            <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/80">
              No resources found in this category.
            </div>
          )}
        </div>
      </section>

      {/* Reassurance for overwhelmed users */}
      <div className="text-center py-4">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic">
          You don't need to use all of these. Start with one. Or start with a book — they're still the best technology we've ever invented.
        </p>
      </div>

      {/* Transparency note - streamlined */}
      <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-earth-200 dark:border-earth-800 rounded-xl p-4 flex gap-3">
        <AlertCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-lsc-dark dark:text-lsc-cream/90">
            <strong>About our numbers:</strong> We have access to 45,000 eBooks through the state consortium plus 75,000+ through Project Gutenberg. eBook licenses are often much more expensive than print copies and can expire after a set number of checkouts or time period, so we can't always buy unlimited access. Some services use monthly checkout limits instead of waitlists. We list these limits so you know what to expect.
          </p>
        </div>
      </div>

      {/* Open Content Philosophy */}
      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-5">
        <div className="flex gap-4">
          <Shield aria-hidden="true" className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-3">
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Why We Chose Open Content
            </h2>
            <div className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 space-y-3">
              <p>
                <strong>{t('digitalResources.wePrioritizeOpenSourceIndie')}</strong> The Palace Project is built by libraries, for libraries - no corporate middlemen taking a cut. Project Gutenberg is the original free digital library. Our Indie Author program pays writers directly. These choices mean more of your tax dollars go to content, not vendor profits.
              </p>
              <p>
                <strong>{t('digitalResources.ourPositionOnAiContent')}</strong> We believe human creativity deserves human voices. Our Indie Author catalog is curated by real library staff. We advocate for clear labeling and try to prioritize human-narrated content across all our collections.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Migration notice for patrons looking for old services */}
      <div className="bg-lsc-cream dark:bg-lsc-brown/20 border border-lsc-border dark:border-earth-700 rounded-xl p-5">
        <div className="flex gap-4">
          <AlertCircle aria-hidden="true" className="w-6 h-6 text-lsc-dark/50 dark:text-lsc-cream/70 flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h2 className="text-base font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Looking for OverDrive, Libby, or Hoopla?
            </h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
              We moved to open-source and indie alternatives. The costs of commercial digital media platforms were unsustainable and the value kept shrinking. Rather than keep paying more for less, we reinvested those dollars in the Palace Project, our Indie Author program, and MakerSpace 3.0.
            </p>

            <details className="group">
              <summary className="text-sm font-medium text-lsc-orange dark:text-lsc-orange-light cursor-pointer hover:underline">
                See the full transition plan (for board members and directors)
              </summary>
              <div className="mt-3 space-y-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 bg-lsc-white dark:bg-earth-800 rounded-lg">
                    <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-1">Annual Savings</p>
                    <p>OverDrive + Hoopla cost $38,000/year. Palace Project consortium fee is $4,200/year. Net savings: <strong>$33,800/year</strong> redirected to Indie Authors program, MakerSpace equipment, and programming.</p>
                  </div>
                  <div className="p-3 bg-lsc-white dark:bg-earth-800 rounded-lg">
                    <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-1">Timeline</p>
                    <p><strong>Month 1-2:</strong> Palace Project deployed, staff trained. <strong>Month 3:</strong> OverDrive contract non-renewed. <strong>Month 4:</strong> Hoopla suspended. <strong>Month 6:</strong> Full transition complete with patron feedback review.</p>
                  </div>
                  <div className="p-3 bg-lsc-white dark:bg-earth-800 rounded-lg">
                    <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-1">Rollback Plan</p>
                    <p>Both OverDrive and Hoopla offer month-to-month reactivation. If patron satisfaction drops below 70% in quarterly surveys, the board can vote to restore either service within 30 days. No data is lost during transition.</p>
                  </div>
                  <div className="p-3 bg-lsc-white dark:bg-earth-800 rounded-lg">
                    <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs uppercase tracking-wide mb-1">Risk Mitigation</p>
                    <p>State consortium guarantees Palace Project availability. Gutenberg titles are public domain (zero vendor risk). Kanopy and Freegal contracts are independent and unaffected. Staff handles transition support via Ask a Librarian.</p>
                  </div>
                </div>
                <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 italic">
                  Questions? Contact the director's office or review the full cost analysis in the March board packet.
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>

      {/* CrossLink to AI Tools */}
      <CrossLink
        text="Looking for AI-powered writing help, book recommendations, or other smart tools?"
        linkText="Explore our AI Tools"
        href="/ai"
      />

      {/* Build Your Own AI Tools - Promotional Section */}
      <section aria-labelledby="build-heading" className="rounded-xl bg-gradient-to-br from-lsc-orange/5 to-lsc-orange/10 dark:from-lsc-orange/10 dark:to-lsc-orange/20 border-2 border-lsc-orange/30 dark:border-lsc-orange-light/30 p-6 sm:p-8">
        <div className="max-w-3xl">
          <div className="flex items-start gap-4 mb-4">
            <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <h2 id="build-heading" className="text-2xl sm:text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                Stop Renting. Start Building.
              </h2>
              <p className="text-base text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                Why pay monthly for tools you could own? Our hands-on workshops teach you to build custom AI assistants, automate your workflow, and solve real problems with code. No experience needed.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href="/events/ai-tools-class"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange dark:focus:ring-offset-earth-800"
                >
                  Explore AI Tools Class
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </a>
                <a
                  href="/events"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-border dark:hover:bg-lsc-brown/80 text-lsc-dark dark:text-lsc-cream font-semibold rounded-xl transition-colors border border-lsc-border dark:border-lsc-brown focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange dark:focus:ring-offset-earth-800"
                >
                  See All Events
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Honest Answers */}
      <section aria-labelledby="faq-heading" className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <AlertCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 id="faq-heading" className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            The Questions Nobody Asks
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          We answer them anyway
        </p>
        <div className="grid md:grid-cols-2 gap-4">
          {faqs.map(faq => (
            <div key={faq.question} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 text-left">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                {faq.question}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </StandardPageLayout>
  )
}
