import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Monitor, Newspaper, GraduationCap, Languages,
  ScrollText, Music, AlertCircle, ChevronDown, ChevronUp,
  Sparkles, Clock, Zap, Bot, ExternalLink, Shield,
  Film, BookOpen, PenLine, Play, ClipboardCheck,
  ArrowRight,
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import ExitStrategySection from '@/components/ExitStrategySection'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { isStreamingEnabled } from '@/utils/streamingFeature'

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
  // Exit strategy information for transparency
  exitStrategy?: {
    service: string // Name of service for exit strategy section
    steps: string[] // Steps to stop using/cancel
    timeline: string // When access stops
    alternativePromo?: {
      title: string
      description: string
      link: string
    }
  }
}

const startHereResources: Resource[] = [
  {
    name: 'Hoopla Digital',
    description: 'eBooks, audiobooks, movies, TV, music, and comics. No waitlists ever.',
    icon: Monitor,
    details: 'Borrow up to 10 items per month. Everything is always available instantly - no waiting!',
    timeEstimate: '3 minutes',
    difficulty: 'easy',
    accountRequirements: 'Library card number only',
    deviceSupport: 'Desktop + Mobile + App',
    features: ['Instant borrowing', '10 items per month', 'eBooks, audiobooks, movies, TV, music, comics', 'No waitlists', 'No holds, no lines'],
    offlineAccess: true,
    downloadLimits: '10 items per month',
    privacyPolicyUrl: 'https://www.hoopladigital.com/privacy',
    exitStrategy: {
      service: 'Hoopla Digital',
      steps: ['Simply stop using the app or browser', 'No account cancellation needed', 'Borrowed items automatically return after 14 days'],
      timeline: 'Your account remains on file indefinitely, borrowed content automatically returns',
    },
  },
  {
    name: 'Kanopy',
    description: 'Independent films, documentaries, and educational content. The good stuff.',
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
    exitStrategy: {
      service: 'Kanopy',
      steps: ['Simply stop using Kanopy', 'No account cancellation needed', 'Plays auto-expire after 72 hours'],
      timeline: 'Your account remains on file, plays reset monthly',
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
    exitStrategy: {
      service: 'Project Gutenberg',
      steps: ['Nothing to cancel - these are free public domain books', 'No account exists to close', 'Downloaded books are yours permanently'],
      timeline: 'No account, no data, no commitment',
    },
  },
  {
    name: 'Indie Authors',
    description: 'Staff-vetted independent writers. Fresh voices, no corporate middlemen.',
    icon: PenLine,
    link: '/indie/discover',
    details: 'Our growing catalog of independent authors, each title reviewed by library staff before it enters the collection. Your reads directly support real writers.',
    timeEstimate: '2 minutes',
    difficulty: 'easy',
    accountRequirements: 'Library card number only',
    deviceSupport: 'Desktop + Mobile',
    features: ['Every title reviewed by library staff', 'Support independent authors directly', 'Diverse genres and perspectives', 'Growing collection'],
    offlineAccess: true,
    exitStrategy: {
      service: 'Indie Authors',
      steps: ['Simply stop browsing the catalog', 'No separate account to manage', 'Access tied to your library card'],
      timeline: 'Available as long as you have an active library card',
    },
  },
]

const otherResources: Resource[] = [
  {
    name: 'Freegal Music',
    description: 'Stream and download millions of songs. Keep the downloads forever.',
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
    exitStrategy: {
      service: 'Freegal Music',
      steps: ['Simply stop using Freegal', 'No account cancellation required', 'Downloaded songs remain yours forever'],
      timeline: 'Your account remains on file, downloaded music is yours permanently',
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
    exitStrategy: {
      service: 'PressReader',
      steps: ['Simply stop visiting PressReader', 'No account creation needed', 'No cancellation required'],
      timeline: 'No account to manage - access controlled by library card',
    },
  },
  {
    name: 'Consumer Reports',
    description: 'Unbiased product reviews and ratings to help you make smarter purchases.',
    icon: ClipboardCheck,
    details: 'Full access to Consumer Reports product testing, reviews, and buying guides. Covers electronics, appliances, cars, health, and more.',
    timeEstimate: '2 minutes',
    difficulty: 'easy',
    accountRequirements: 'Library card number only',
    deviceSupport: 'Desktop + Mobile',
    features: ['Unbiased product testing', 'Detailed buying guides', 'Car reviews & reliability ratings', 'Health & food safety reports'],
    offlineAccess: false,
    privacyPolicyUrl: 'https://www.consumerreports.org/cro/customerservice/privacy-policy/highlights/index.htm',
    exitStrategy: {
      service: 'Consumer Reports',
      steps: ['Simply stop visiting Consumer Reports through the library', 'No account cancellation needed', 'Access controlled by library card'],
      timeline: 'No personal account to manage',
    },
  },
  {
    name: 'LinkedIn Learning',
    description: 'Professional development courses in business, tech, and creative skills.',
    icon: GraduationCap,
    details: 'Unlimited access to thousands of video courses. Earn certificates of completion.',
    timeEstimate: '5 minutes',
    difficulty: 'easy',
    accountRequirements: 'Library card + LinkedIn account (free)',
    deviceSupport: 'Desktop + Mobile + App',
    features: ['Unlimited courses', 'Certificates of completion', 'Expert instructors', 'Business, tech, creative content', 'Download for offline viewing'],
    offlineAccess: true,
    privacyPolicyUrl: 'https://www.linkedin.com/legal/privacy-policy',
    exitStrategy: {
      service: 'LinkedIn Learning',
      steps: ['Log into your LinkedIn account', 'Go to Account > Manage your account > Learning', 'Visit "Settings"', 'Select "Remove LinkedIn Learning from my account"'],
      timeline: 'Your access to courses will be removed immediately, but your certificates remain',
    },
  },
  {
    name: 'Mango Languages',
    description: 'Learn 70+ languages with conversation-based lessons.',
    icon: Languages,
    details: 'Interactive lessons focus on practical conversation skills. Includes ESL courses.',
    timeEstimate: '10 minutes',
    difficulty: 'medium',
    accountRequirements: 'Library card number only',
    deviceSupport: 'Desktop + Mobile + App',
    features: ['70+ languages', 'Conversation-based', 'ESL courses', 'Progress tracking', 'Mobile app available'],
    offlineAccess: true,
    privacyPolicyUrl: 'https://mangolanguages.com/legal/privacy-policy/',
    exitStrategy: {
      service: 'Mango Languages',
      steps: ['Simply stop using the platform', 'No account cancellation needed', 'Your progress is automatically saved'],
      timeline: 'Your account remains on file as long as you have an active library card',
    },
  },
  {
    name: 'Ancestry Library Edition',
    description: 'Billions of genealogy records for family history research.',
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
  {
    name: 'AI Writing Assistant',
    description: 'Local AI-powered writing help. Runs privately on library computers - your words stay yours.',
    icon: Sparkles,
    badge: 'In-library only',
    badgeColor: 'text-lsc-orange dark:text-lsc-orange-light',
    details: 'Get help with brainstorming, editing, cover letters, or getting unstuck. Available on all library computers.',
    timeEstimate: '2 minutes',
    difficulty: 'easy',
    accountRequirements: 'None - use on public library computers',
    deviceSupport: 'In-library computers only',
    features: ['Brainstorming', 'Editing', 'Cover letter help', 'Private - your words stay on-site', 'No login required'],
    offlineAccess: false,
    // No external privacy policy - this is our own in-library tool
    exitStrategy: {
      service: 'AI Writing Assistant',
      steps: ['This is an in-library service with no account', 'No cancellation needed', 'Access is automatic on all library computers'],
      timeline: 'Available during library hours on all public computers',
    },
  },
]

const useCaseGuide = [
  { need: 'New eBooks & audiobooks', service: 'Hoopla', note: 'No waitlists, 10/month' },
  { need: 'Classic literature', service: 'Project Gutenberg', note: 'Free forever, 75,000+ titles' },
  { need: 'Indie films & documentaries', service: 'Kanopy', note: '10 plays/month' },
  { need: 'Independent authors', service: 'Indie Authors', note: 'Staff-vetted catalog' },
  { need: 'Music to keep', service: 'Freegal', note: '5 downloads/week, yours forever' },
  { need: 'Movies & TV', service: 'Hoopla or Kanopy', note: 'Mainstream + indie' },
  { need: 'Newspapers & magazines', service: 'PressReader', note: '7,000+ publications' },
  { need: 'Learn a language', service: 'Mango Languages', note: '70+ languages' },
  { need: 'Professional skills', service: 'LinkedIn Learning', note: 'Certificates included' },
  { need: 'Product reviews', service: 'Consumer Reports', note: 'Unbiased testing' },
]

const faqs = [
  {
    question: 'Do I really not need OverDrive/Libby anymore?',
    answer: 'You don\'t. We moved on from OverDrive because the costs were unsustainable and the value kept shrinking. Between Hoopla (newer titles, audiobooks, movies, music), Kanopy (indie films, documentaries), Project Gutenberg (75,000+ free classics), and our Indie Authors catalog, you have more variety from more sources than OverDrive alone ever provided. The savings are funding MakerSpace 3.0.',
  },
  {
    question: 'Most of these services don\'t have waitlists?',
    answer: 'Correct. Hoopla, Kanopy, Gutenberg, and Freegal all use models where content is always available instantly. No holds, no waiting. The tradeoff is monthly checkout limits (e.g., 10 items on Hoopla, 10 plays on Kanopy) instead of waitlists. We think that\'s a better deal.',
  },
  {
    question: "Why can't I use Ancestry from home?",
    answer: 'Ancestry Library Edition is licensed for in-library use only. This is a publisher restriction, not ours. The home version (Ancestry.com) requires a personal subscription.',
  },
  {
    question: 'Is the library using AI to pick my books?',
    answer: 'No. Our Indie Author catalog is curated by real library staff. Hoopla does include some AI-narrated audiobooks from publishers - we try to filter them out because we believe human art deserves human voices, but some slip through. Always check the "Narrator" field before you download.',
  },
  {
    question: 'Do these apps track me?',
    answer: 'Honestly? We don\'t fully know. These are third-party companies with their own privacy policies. We link to each service\'s privacy policy so you can decide for yourself. What we do control: our in-library AI tools run locally and don\'t send your data anywhere. For everything else, you can usually turn off personalized recommendations in settings. If you want us to dig into a specific service, ask - we\'re curious too.',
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
                  <span className="text-lsc-dark/40 dark:text-lsc-cream/40">•</span>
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
      {expanded && (
        <div id={`resource-details-${resourceId}`} className="px-5 pb-5 pt-0">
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
                  <Shield className="w-5 h-5 text-earth-600 dark:text-earth-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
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
            {resource.exitStrategy && (
              <ExitStrategySection
                service={resource.exitStrategy.service}
                cancelSteps={resource.exitStrategy.steps}
                timeline={resource.exitStrategy.timeline}
                alternativePromo={resource.exitStrategy.alternativePromo}
                defaultExpanded={false}
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}


export default function DigitalResourcesPage(): React.ReactElement {
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set())
  const { features } = useOrganizationFeatures()
  const streamingEnabled = isStreamingEnabled(features)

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
    <div className="space-y-12 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
          Digital Resources
        </h1>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80">
          eBooks, audiobooks, movies, music, and learning tools. All free with your library card.
        </p>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-2">
          75,000+ free eBooks through Project Gutenberg. 45,000+ titles through the state consortium.
          Plus streaming, language learning, and more - from multiple independent sources.
        </p>
      </div>

      {/* Use-case guide - replaces the old single-option decision helper */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5">
        <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 text-center">
          Not sure where to start? Find what fits.
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {useCaseGuide.map(item => (
            <div key={item.need} className="flex items-baseline gap-2 p-2 rounded-lg hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20">
              <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-nowrap">
                {item.need}
              </span>
              <span className="border-b border-dotted border-lsc-dark/30 dark:border-lsc-cream/30 flex-1 min-w-4" />
              <span className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream whitespace-nowrap">
                {item.service}
              </span>
            </div>
          ))}
        </div>
        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 text-center mt-4">
          No single vendor. No single point of failure. That's the point.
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
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-purple-700 dark:group-hover:text-purple-300 transition-colors">
              Browse & Stream Now
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              Search Hoopla and Kanopy catalogs, check out content, and manage your streaming - all in one place.
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors flex-shrink-0" aria-hidden="true" />
        </Link>
      )}

      {/* Start Here */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Start Here
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          Four services that cover most of what people want. Click to expand for honest details.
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
      <section>
        <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Everything Else
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          Music, magazines, product reviews, genealogy, language learning, professional development, and more.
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
          Feeling overwhelmed? You don't need to use all of these. You don't need to use any of them.
          Your library card works on regular books too. (Remember books? They're still great.)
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

      {/* AI Transparency Disclaimer */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-5">
        <div className="flex gap-4">
          <Bot aria-hidden="true" className="w-6 h-6 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-3">
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              AI Transparency: What We Know (and Don't Know)
            </h2>
            <div className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 space-y-3">
              <p>
                <strong>AI-narrated audiobooks exist in these collections.</strong> Hoopla includes audiobooks read by synthetic "Digital Voices" instead of human narrators. Publishers don't always clearly label these. We try to filter them out, but some slip through. Before downloading an audiobook, check the narrator field - names like "Synthesized Voice," "Digital Voice," or "AI Narrator" indicate machine narration.
              </p>
              <p>
                <strong>We don't control what's in these collections.</strong> These are third-party services with their own curation decisions. Hoopla in particular uses a pay-per-use model where we pay for access to a broad catalog we didn't individually select. This means content may appear that doesn't meet our usual collection standards, including AI-generated or AI-narrated materials.
              </p>
              <p>
                <strong>Our position:</strong> We believe human creativity deserves human voices. We advocate for clear labeling from vendors and try to prioritize human-narrated content. But transparency starts with being honest with you: we don't have full visibility into what our vendors include, and the lines around AI-generated content are still being drawn industry-wide.
              </p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 pt-2 border-t border-amber-200 dark:border-amber-800">
                <strong>How to spot AI narration:</strong> Check the narrator field in Hoopla before borrowing. Names like "Digital Voice," "Synthesized Voice," or "AI Narrator" indicate machine narration. When in doubt, ask us - we're happy to help you find human-narrated alternatives.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* OverDrive notice - moved down, tightened language */}
      <div className="bg-lsc-cream dark:bg-lsc-brown/20 border border-lsc-border dark:border-earth-700 rounded-xl p-5">
        <div className="flex gap-4">
          <Shield aria-hidden="true" className="w-6 h-6 text-lsc-dark/50 dark:text-lsc-cream/50 flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h2 className="text-base font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Looking for OverDrive or Libby?
            </h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              We ended our OverDrive contract. The costs were unsustainable and the value kept shrinking under private equity ownership. Rather than keep paying more for less, we reinvested those dollars in Kanopy, our Indie Author program, and MakerSpace 3.0. Between Hoopla, Kanopy, Gutenberg, and Indie Authors, you now have more variety from more sources than OverDrive alone ever provided.
            </p>
          </div>
        </div>
      </div>

      {/* Build Your Own AI Tools - Promotional Section */}
      <section className="rounded-xl bg-gradient-to-br from-lsc-orange/5 to-lsc-orange/10 dark:from-lsc-orange/10 dark:to-lsc-orange/20 border-2 border-lsc-orange/30 dark:border-lsc-orange-light/30 p-6 sm:p-8">
        <div className="max-w-3xl">
          <div className="flex items-start gap-4 mb-4">
            <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                Don't Like the Subscription Model? Build Your Own Tools
              </h2>
              <p className="text-base text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                Rather than renting access to AI writing assistants or professional development tools, learn to build custom tools tailored to your specific needs. Our hands-on class teaches you how to create ChatGPT-powered assistants, automate workflows, and solve real problems with code.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href="/events/ai-tools-class"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange dark:focus:ring-offset-earth-800"
                >
                  Explore AI Tools Class
                  <ChevronDown className="w-5 h-5 rotate-270" aria-hidden="true" />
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
      <section className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <AlertCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Honest Answers
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          The questions everyone has but nobody asks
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
    </div>
  )
}
