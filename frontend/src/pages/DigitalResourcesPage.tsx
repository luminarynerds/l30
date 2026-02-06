import { useState } from 'react'
import {
  Smartphone, Monitor, Newspaper, GraduationCap, Languages,
  ScrollText, Music, AlertCircle, ChevronDown, ChevronUp,
  Sparkles, Clock, Zap, Bot, ExternalLink, Shield, TriangleAlert
} from 'lucide-react'
import { clsx } from '@/utils/helpers'
import ExitStrategySection from '@/components/ExitStrategySection'
import WorkflowCard from '@/components/WorkflowCard'

// Enhanced Resource interface with new fields for better user guidance
interface Resource {
  name: string
  description: string
  icon: React.ElementType
  badge?: string
  badgeColor?: string
  details?: string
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
    name: 'Libby by OverDrive',
    description: 'Ending April 1 — Finish any checkouts before then. See Hoopla for an alternative.',
    icon: Smartphone,
    badge: 'Ending April 1',
    badgeColor: 'text-red-600 dark:text-red-400',
    details: 'We are ending our contract with OverDrive due to concerns about patron privacy, restrictive licensing terms, and rising costs. Libby will stop working on April 1, 2025. Please finish any checkouts before that date. Hoopla offers eBooks and audiobooks with no waitlists.',
    timeEstimate: '5 minutes',
    difficulty: 'easy',
    accountRequirements: 'Library card number only',
    deviceSupport: 'Desktop + Mobile + App',
    features: ['Service ending April 1, 2025', 'Finish checkouts before cutoff', 'Hoopla is a great alternative', 'No new holds recommended'],
    offlineAccess: true,
    privacyPolicyUrl: 'https://www.overdrive.com/policies/privacy-policy',
    exitStrategy: {
      service: 'Libby',
      steps: ['Finish any current checkouts before April 1', 'Downloaded items will stop working after April 1', 'No account cancellation needed on your end'],
      timeline: 'Service ends April 1, 2025. All access will be removed at that time.',
    },
  },
  {
    name: 'Hoopla Digital',
    description: 'Movies, TV, music, audiobooks, and comics. No waitlists ever.',
    icon: Monitor,
    details: 'Borrow up to 10 items per month. Everything is always available instantly - no waiting!',
    timeEstimate: '3 minutes',
    difficulty: 'easy',
    accountRequirements: 'Library card number only',
    deviceSupport: 'Desktop + Mobile + App',
    features: ['Instant borrowing', '10 items per month', 'Movies, TV, music, audiobooks, comics', 'No waitlists', 'No holds, no lines'],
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
    name: 'AI Writing Assistant',
    description: 'Local AI-powered writing help. Runs privately on library computers—your words stay yours.',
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

const otherResources: Resource[] = [
  {
    name: 'Kanopy',
    description: 'Award-winning films, documentaries, and The Great Courses.',
    icon: Monitor,
    details: '10 play credits per month. Includes criterion collection, indie films, and educational content.',
    timeEstimate: '5 minutes',
    difficulty: 'easy',
    accountRequirements: 'Library card number only',
    deviceSupport: 'Desktop + Mobile + Smart TV + App',
    features: ['Award-winning films', 'Documentaries', 'The Great Courses', '10 play credits/month', 'High-definition quality'],
    offlineAccess: false,
    downloadLimits: '10 streaming credits per month',
    privacyPolicyUrl: 'https://www.kanopy.com/privacy',
    exitStrategy: {
      service: 'Kanopy',
      steps: ['Log into your Kanopy account', 'Go to Account Settings', 'Select "Cancel my account"', 'Confirm cancellation'],
      timeline: 'Your account will be closed and access will end immediately',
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
]

const faqs = [
  {
    question: 'Why are there waitlists for eBooks?',
    answer: 'Publishers require libraries to license eBooks just like physical books - one copy, one user at a time. Popular titles have limited licenses, so you may need to wait. Hoopla never has waitlists because it uses a different licensing model.',
  },
  {
    question: "Why can't I use Ancestry from home?",
    answer: 'Ancestry Library Edition is licensed for in-library use only. This is a publisher restriction, not ours. The home version (Ancestry.com) requires a personal subscription.',
  },
  {
    question: 'Is the library using AI to pick my books?',
    answer: 'We aren\'t. But Libby is. OverDrive (the company that runs the Libby app) recently launched an AI tool called "Inspire Me" and has started allowing AI-narrated audiobooks into the collection. If you use the "Inspire Me" feature in Libby, you\'re chatting with an AI, not a librarian. It\'s okay for ideas, but it doesn\'t know what you actually like. Some audiobooks are now read by "Digital Voices." We try to filter them out because we believe human art deserves human voices, but some slip through. Always check the "Narrator" field before you download.',
  },
  {
    question: 'Do these apps track me? What about their AI?',
    answer: 'Honestly? We don\'t fully know. These are third-party companies with their own privacy policies that we didn\'t write and can\'t control. Most of them probably use algorithms to recommend stuff—whether that counts as "AI" depends on who you ask. We genuinely don\'t have visibility into what they do with your reading or viewing history. What we do control: our in-library AI tools run locally and don\'t send your data anywhere. Your cover letter stays your cover letter. For everything else, we link to each service\'s privacy policy. You can usually turn off personalized recommendations in settings. And if you want us to dig into a specific service, ask—we\'re curious too.',
  },
]

// ResourceCard component - Enhanced with metadata, features, and exit strategy
function ResourceCard({ resource, expanded, onToggle }: {
  resource: Resource
  expanded: boolean
  onToggle: () => void
}): React.ReactElement {
  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm hover:shadow-md transition-shadow">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-start gap-4 text-left"
        aria-expanded={expanded}
        aria-controls={`resource-details-${resource.name}`}
      >
        <div className="w-12 h-12 rounded-2xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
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
        <div id={`resource-details-${resource.name}`} className="px-5 pb-5 pt-0">
          <div className="border-t border-lsc-border dark:border-earth-700 pt-5 space-y-5">

            {/* Main description */}
            {resource.details && (
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{resource.details}</p>
              </div>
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
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-slate-500 dark:text-slate-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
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
                      —we negotiate with vendors on your behalf and want to know what matters to you.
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
          45,000+ eBooks and 22,000+ audiobooks through the state consortium.
          Plus streaming, language learning, and more.
        </p>
      </div>

      {/* OverDrive Closure Notice */}
      <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-300 dark:border-red-800 rounded-xl p-5">
        <div className="flex gap-4">
          <TriangleAlert aria-hidden="true" className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              OverDrive (Libby) Is Going Away April 1
            </h2>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              We've made the difficult decision to end our contract with OverDrive. After careful review, we found that OverDrive's privacy practices don't meet the standards we believe our patrons deserve, the licensing terms increasingly favor the publisher over the library, and the rising costs make it harder to justify when better alternatives exist.
            </p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              <strong>Libby will stop working on April 1, 2025.</strong> Any items you have checked out will need to be finished before then. Holds will not be fulfilled after that date.
            </p>
            <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">
              <strong>What to use instead:</strong> Hoopla has eBooks, audiobooks, and more with no waitlists. Our physical collection is always here too. We're also exploring new digital lending options that better respect your privacy—stay tuned.
            </p>
          </div>
        </div>
      </div>

      {/* Simple decision helper - reduces cognitive load */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 text-center">
        <p className="text-base text-lsc-dark dark:text-lsc-cream">
          <strong>Not sure where to start?</strong> Hoopla for reading and watching. That's the whole strategy.
        </p>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
          (The other stuff is great too, but nobody's keeping score.)
        </p>
      </div>

      {/* Transparency note - streamlined, factual language */}
      <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-200 dark:border-lsc-800 rounded-xl p-4 flex gap-3">
        <AlertCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-lsc-dark dark:text-lsc-cream/90">
            <strong>About our numbers:</strong> We have access to 45,000 eBooks through the state consortium. eBook licenses are often much more expensive than print copies and can expire after a set number of checkouts or time period, so we can’t always buy unlimited access. Popular titles have waitlists due to publisher licensing limits. Some services require a library card to authenticate. We list these limits so you know what to expect.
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
                <strong>AI-narrated audiobooks exist in these collections.</strong> OverDrive (Libby) and Hoopla both include audiobooks read by synthetic "Digital Voices" instead of human narrators. Publishers don't always clearly label these. We try to filter them out, but some slip through. Before downloading an audiobook, check the narrator field—names like "Synthesized Voice," "Digital Voice," or "AI Narrator" indicate machine narration.
              </p>
              <p>
                <strong>We don't control what's in these collections.</strong> These are third-party services with their own curation decisions. Hoopla in particular uses a pay-per-use model where we pay for access to a broad catalog we didn't individually select. This means content may appear that doesn't meet our usual collection standards, including AI-generated or AI-narrated materials.
              </p>
              <p>
                <strong>Our position:</strong> We believe human creativity deserves human voices. We advocate for clear labeling from vendors and try to prioritize human-narrated content. But transparency starts with being honest with you: we don't have full visibility into what our vendors include, and the lines around AI-generated content are still being drawn industry-wide.
              </p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 pt-2 border-t border-amber-200 dark:border-amber-800">
                <strong>How to spot AI narration in Libby:</strong> Search for "Digital Voice" or "Synthesized Voice" in the app. Narrator fields with these terms indicate AI narration. When in doubt, ask us—we're happy to help you find human-narrated alternatives.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Start Here */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Start Here
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          These two cover most of what people want. Click to expand for honest details.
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
          Movies, magazines, genealogy, language learning, music, and professional development.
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

      {/* Reassurance for overwhelmed users - reduces anxiety */}
      <div className="text-center py-4">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic">
          Feeling overwhelmed? You don't need to use all of these. You don't need to use any of them.
          Your library card works on regular books too. (Remember books? They're still great.)
        </p>
      </div>

      {/* Build Your Own AI Tools - Promotional Section */}
      {/* This section highlights an alternative to subscription-based tools */}
      <section className="rounded-2xl bg-gradient-to-br from-lsc-orange/5 to-lsc-orange/10 dark:from-lsc-orange/10 dark:to-lsc-orange/20 border-2 border-lsc-orange/30 dark:border-lsc-orange-light/30 p-6 sm:p-8">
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
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-semibold rounded-2xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange dark:focus:ring-offset-earth-800"
                >
                  Explore AI Tools Class
                  <ChevronDown className="w-5 h-5 rotate-270" aria-hidden="true" />
                </a>
                <a
                  href="/events"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-border dark:hover:bg-lsc-brown/80 text-lsc-dark dark:text-lsc-cream font-semibold rounded-2xl transition-colors border border-lsc-border dark:border-lsc-brown focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange dark:focus:ring-offset-earth-800"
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
