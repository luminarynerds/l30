import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Monitor, Newspaper, GraduationCap, Languages,
  ScrollText, Music, AlertCircle, ChevronDown, ChevronUp,
  Sparkles, Clock, Zap, ExternalLink, Shield,
  PenLine, Play, ClipboardCheck,
  ArrowRight, Library,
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

// useCaseGuide and faqs moved inside DigitalResourcesPage component for i18n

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
  const { t } = useTranslation()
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
              <span>{t('digitalResources.readyIn', { time: resource.timeEstimate })}</span>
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
                {t('digitalResources.explore', { name: resource.name })}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}

            {/* Quick facts grid */}
            {(resource.accountRequirements || resource.deviceSupport || resource.downloadLimits) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {resource.accountRequirements && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      {t('digitalResources.accountSetup')}
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{resource.accountRequirements}</p>
                  </div>
                )}
                {resource.deviceSupport && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      {t('digitalResources.worksOn')}
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{resource.deviceSupport}</p>
                  </div>
                )}
                {resource.downloadLimits && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      {t('digitalResources.limits')}
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">{resource.downloadLimits}</p>
                  </div>
                )}
                {resource.offlineAccess !== undefined && (
                  <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-lg">
                    <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-1">
                      {t('digitalResources.offlineAccess')}
                    </p>
                    <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                      {resource.offlineAccess ? t('digitalResources.availableAfterDownload') : t('digitalResources.streamingOnly')}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Features list */}
            {resource.features && resource.features.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-lsc-dark dark:text-lsc-cream/90 uppercase tracking-wide mb-2">
                  {t('digitalResources.keyFeatures')}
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
                      {t('digitalResources.privacyAndData')}
                    </p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                      {t('digitalResources.thirdPartyPrivacy')}{' '}
                      <a
                        href={resource.privacyPolicyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium"
                      >
                        {t('digitalResources.readTheirPrivacyPolicy')}
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </p>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                      {t('digitalResources.dontLikeWhatYouSee')}{' '}
                      <a
                        href="/contact?subject=Vendor%20Privacy%20Concern"
                        className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium"
                      >
                        {t('digitalResources.tellUs')}
                      </a>
                      {t('digitalResources.tellUsVendorPrivacy')}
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
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set(['Metis Library']))
  const { features } = useOrganizationFeatures()
  const streamingEnabled = isStreamingEnabled(features)

  const useCaseGuide = useMemo(() => [
    { need: t('digitalResources.useCaseGuide.sharedEbookLending'), service: 'Metis Library', note: t('digitalResources.useCaseGuide.multiLibraryIndieCatalog') },
    { need: t('digitalResources.useCaseGuide.independentAuthors'), service: 'Indie Authors', note: t('digitalResources.useCaseGuide.staffVettedCatalog') },
    { need: t('digitalResources.useCaseGuide.musicToKeep'), service: 'Freegal', note: t('digitalResources.useCaseGuide.fiveDownloadsWeekYoursForever') },
    { need: t('digitalResources.useCaseGuide.newspapersMagazines'), service: 'PressReader', note: t('digitalResources.useCaseGuide.sevenThousandPlusPublications') },
    { need: t('digitalResources.useCaseGuide.learnALanguage'), service: 'Mango Languages', note: t('digitalResources.useCaseGuide.seventyPlusLanguages') },
    { need: t('digitalResources.useCaseGuide.professionalSkills'), service: 'LinkedIn Learning', note: t('digitalResources.useCaseGuide.certificatesIncluded') },
    { need: t('digitalResources.useCaseGuide.productReviews'), service: 'Consumer Reports', note: t('digitalResources.useCaseGuide.unbiasedTesting') },
  ], [t])

  const faqs = useMemo(() => [
    {
      question: t('digitalResources.faq.q1'),
      answer: t('digitalResources.faq.a1'),
    },
    {
      question: t('digitalResources.faq.q2'),
      answer: t('digitalResources.faq.a2'),
    },
    {
      question: t('digitalResources.faq.q3'),
      answer: t('digitalResources.faq.a3'),
    },
    {
      question: t('digitalResources.faq.q4'),
      answer: t('digitalResources.faq.a4'),
    },
    {
      question: t('digitalResources.faq.q5'),
      answer: t('digitalResources.faq.a5'),
      linkText: t('digitalResources.faq.a5LinkText'),
      linkHref: '/about/ai-policy',
    },
    {
      question: t('digitalResources.faq.q6'),
      answer: t('digitalResources.faq.a6'),
    },
  ], [t])

  const startHereResources: Resource[] = useMemo(() => [
    {
      name: 'Metis Library',
      description: t('digitalResources.metisLibrary.description'),
      icon: Library,
      details: t('digitalResources.metisLibrary.details'),
      timeEstimate: t('digitalResources.metisLibrary.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.metisLibrary.accountRequirements'),
      deviceSupport: t('digitalResources.metisLibrary.deviceSupport'),
      features: [
        t('digitalResources.metisLibrary.feature1'),
        t('digitalResources.metisLibrary.feature2'),
        t('digitalResources.metisLibrary.feature3'),
        t('digitalResources.metisLibrary.feature4'),
        t('digitalResources.metisLibrary.feature5'),
        t('digitalResources.metisLibrary.feature6'),
      ],
      offlineAccess: true,
      downloadLimits: t('digitalResources.metisLibrary.downloadLimits'),
      usageGuide: {
        service: 'Metis Library',
        getStarted: [
          t('digitalResources.metisLibrary.guideStep1'),
          t('digitalResources.metisLibrary.guideStep2'),
          t('digitalResources.metisLibrary.guideStep3'),
        ],
        dataRemoval: t('digitalResources.metisLibrary.dataRemoval'),
      },
    },
    {
      name: 'Indie Authors',
      description: t('digitalResources.staffVettedIndependentWritersFresh'),
      icon: PenLine,
      link: '/indie/discover',
      details: t('digitalResources.indieAuthors.details'),
      timeEstimate: t('digitalResources.indieAuthors.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.indieAuthors.accountRequirements'),
      deviceSupport: t('digitalResources.indieAuthors.deviceSupport'),
      features: [t('digitalResources.indieAuthors.feature1'), t('digitalResources.indieAuthors.feature2'), t('digitalResources.indieAuthors.feature3'), t('digitalResources.indieAuthors.feature4')],
      offlineAccess: true,
      usageGuide: {
        service: 'Indie Authors',
        getStarted: [t('digitalResources.indieAuthors.guideStep1'), t('digitalResources.indieAuthors.guideStep2'), t('digitalResources.indieAuthors.guideStep3')],
        dataRemoval: t('digitalResources.indieAuthors.dataRemoval'),
      },
    },
  ], [t])

  const otherResources: Resource[] = useMemo(() => [
    {
      name: 'Freegal Music',
      description: t('digitalResources.streamAndDownloadMillionsOf'),
      icon: Music,
      details: t('digitalResources.freegalMusic.details'),
      timeEstimate: t('digitalResources.freegalMusic.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.freegalMusic.accountRequirements'),
      deviceSupport: t('digitalResources.freegalMusic.deviceSupport'),
      features: [t('digitalResources.freegalMusic.feature1'), t('digitalResources.freegalMusic.feature2'), t('digitalResources.freegalMusic.feature3'), t('digitalResources.freegalMusic.feature4'), t('digitalResources.freegalMusic.feature5')],
      offlineAccess: true,
      downloadLimits: t('digitalResources.freegalMusic.downloadLimits'),
      privacyPolicyUrl: 'https://www.freegalmusic.com/privacy-policy',
      usageGuide: {
        service: 'Freegal Music',
        getStarted: [t('digitalResources.freegalMusic.guideStep1'), t('digitalResources.freegalMusic.guideStep2'), t('digitalResources.freegalMusic.guideStep3')],
        dataRemoval: t('digitalResources.freegalMusic.dataRemoval'),
      },
    },
    {
      name: 'PressReader',
      description: t('digitalResources.pressReader.description'),
      icon: Newspaper,
      details: t('digitalResources.pressReader.details'),
      timeEstimate: t('digitalResources.pressReader.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.pressReader.accountRequirements'),
      deviceSupport: t('digitalResources.pressReader.deviceSupport'),
      features: [t('digitalResources.pressReader.feature1'), t('digitalResources.pressReader.feature2'), t('digitalResources.pressReader.feature3'), t('digitalResources.pressReader.feature4'), t('digitalResources.pressReader.feature5')],
      offlineAccess: true,
      privacyPolicyUrl: 'https://www.pressreader.com/privacy-policy',
      usageGuide: {
        service: 'PressReader',
        getStarted: [t('digitalResources.pressReader.guideStep1'), t('digitalResources.pressReader.guideStep2'), t('digitalResources.pressReader.guideStep3')],
        dataRemoval: t('digitalResources.pressReader.dataRemoval'),
      },
    },
    {
      name: 'Consumer Reports',
      description: t('digitalResources.unbiasedProductReviewsAndRatings'),
      icon: ClipboardCheck,
      details: t('digitalResources.consumerReports.details'),
      timeEstimate: t('digitalResources.consumerReports.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.consumerReports.accountRequirements'),
      deviceSupport: t('digitalResources.consumerReports.deviceSupport'),
      features: [t('digitalResources.consumerReports.feature1'), t('digitalResources.consumerReports.feature2'), t('digitalResources.consumerReports.feature3'), t('digitalResources.consumerReports.feature4')],
      offlineAccess: false,
      privacyPolicyUrl: 'https://www.consumerreports.org/cro/customerservice/privacy-policy/highlights/index.htm',
      usageGuide: {
        service: 'Consumer Reports',
        getStarted: [t('digitalResources.consumerReports.guideStep1'), t('digitalResources.consumerReports.guideStep2'), t('digitalResources.consumerReports.guideStep3')],
        dataRemoval: t('digitalResources.consumerReports.dataRemoval'),
      },
    },
    {
      name: 'LinkedIn Learning',
      description: t('digitalResources.professionalDevelopmentCoursesInBusiness'),
      icon: GraduationCap,
      details: t('digitalResources.linkedinLearning.details'),
      timeEstimate: t('digitalResources.linkedinLearning.timeEstimate'),
      difficulty: 'easy',
      accountRequirements: t('digitalResources.linkedinLearning.accountRequirements'),
      deviceSupport: t('digitalResources.linkedinLearning.deviceSupport'),
      features: [t('digitalResources.linkedinLearning.feature1'), t('digitalResources.linkedinLearning.feature2'), t('digitalResources.linkedinLearning.feature3'), t('digitalResources.linkedinLearning.feature4'), t('digitalResources.linkedinLearning.feature5')],
      offlineAccess: true,
      privacyPolicyUrl: 'https://www.linkedin.com/legal/privacy-policy',
      usageGuide: {
        service: 'LinkedIn Learning',
        getStarted: [t('digitalResources.linkedinLearning.guideStep1'), t('digitalResources.linkedinLearning.guideStep2'), t('digitalResources.linkedinLearning.guideStep3')],
        dataRemoval: t('digitalResources.linkedinLearning.dataRemoval'),
      },
    },
    {
      name: 'Mango Languages',
      description: t('digitalResources.learnLanguagesWithConversationBased'),
      icon: Languages,
      details: t('digitalResources.mangoLanguages.details'),
      timeEstimate: t('digitalResources.mangoLanguages.timeEstimate'),
      difficulty: 'medium',
      accountRequirements: t('digitalResources.mangoLanguages.accountRequirements'),
      deviceSupport: t('digitalResources.mangoLanguages.deviceSupport'),
      features: [t('digitalResources.mangoLanguages.feature1'), t('digitalResources.mangoLanguages.feature2'), t('digitalResources.mangoLanguages.feature3'), t('digitalResources.mangoLanguages.feature4'), t('digitalResources.mangoLanguages.feature5')],
      offlineAccess: true,
      privacyPolicyUrl: 'https://mangolanguages.com/legal/privacy-policy/',
      usageGuide: {
        service: 'Mango Languages',
        getStarted: [t('digitalResources.mangoLanguages.guideStep1'), t('digitalResources.mangoLanguages.guideStep2'), t('digitalResources.mangoLanguages.guideStep3')],
        dataRemoval: t('digitalResources.mangoLanguages.dataRemoval'),
      },
    },
    {
      name: 'Ancestry Library Edition',
      description: t('digitalResources.billionsOfGenealogyRecordsFor'),
      icon: ScrollText,
      badge: t('digitalResources.ancestryLibrary.badge'),
      badgeColor: 'text-lsc-orange dark:text-lsc-orange-light',
      details: t('digitalResources.ancestryLibrary.details'),
      timeEstimate: t('digitalResources.ancestryLibrary.timeEstimate'),
      difficulty: 'medium',
      accountRequirements: t('digitalResources.ancestryLibrary.accountRequirements'),
      deviceSupport: t('digitalResources.ancestryLibrary.deviceSupport'),
      features: [t('digitalResources.ancestryLibrary.feature1'), t('digitalResources.ancestryLibrary.feature2'), t('digitalResources.ancestryLibrary.feature3'), t('digitalResources.ancestryLibrary.feature4'), t('digitalResources.ancestryLibrary.feature5')],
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
          {t('digitalResources.useCaseGuide.heading')}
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
          {t('digitalResources.useCaseGuide.noSingleVendorNote')}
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
              {t('digitalResources.browseStreamNow')}
            </span>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              {t('digitalResources.browseStreamNowDesc')}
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
            {t('digitalResources.theEssentials')}
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          {t('digitalResources.theEssentialsDesc')}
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
          {t('digitalResources.goDeeper')}
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          {t('digitalResources.goDeeperDesc')}
        </p>
        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mb-6 italic">
          {t('digitalResources.goDeeperGrant')}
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
              {t('digitalResources.noResourcesFound')}
            </div>
          )}
        </div>
      </section>

      {/* Reassurance for overwhelmed users */}
      <div className="text-center py-4">
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic">
          {t('digitalResources.reassurance')}
        </p>
      </div>

      {/* Transparency note - streamlined */}
      <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-earth-200 dark:border-earth-800 rounded-xl p-4 flex gap-3">
        <AlertCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-lsc-dark dark:text-lsc-cream/90">
            <strong>{t('digitalResources.aboutOurNumbers')}</strong> {t('digitalResources.aboutOurNumbersText')}
          </p>
        </div>
      </div>

      {/* Open Content Philosophy */}
      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-5">
        <div className="flex gap-4">
          <Shield aria-hidden="true" className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-3">
            <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {t('digitalResources.whyWeChoseOpenContent')}
            </h2>
            <div className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90 space-y-3">
              <p>
                <strong>{t('digitalResources.wePrioritizeOpenSourceIndie')}</strong> {t('digitalResources.openContentMetisDesc')}
              </p>
              <p>
                <strong>{t('digitalResources.ourPositionOnAiContent')}</strong> {t('digitalResources.openContentAiDesc')}{' '}
                <Link to="/about/ai-policy" className="text-green-700 dark:text-green-300 hover:underline font-medium">
                  {t('digitalResources.readFullAiPosition')} &rarr;
                </Link>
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
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                {t('digitalResources.lookingForOldPlatforms')}
              </h2>
              <span className="text-xs font-medium text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900/40 px-2 py-0.5 rounded-full">
                {t('digitalResources.transitionCompleted')}
              </span>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
              {t('digitalResources.oldPlatformExplanation')}
            </p>

            <p className="text-sm mt-2">
              <span className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 italic mr-2">{t('digitalResources.completedMarch2026')}</span>
              <Link to="/about/digital-transition" className="text-sm font-medium text-lsc-orange dark:text-lsc-orange-light hover:underline">
                {t('digitalResources.readFullTransitionPlan')} &rarr;
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* CrossLink to AI Tools */}
      <CrossLink
        text={t('digitalResources.crossLinkAiTools')}
        linkText={t('digitalResources.crossLinkAiToolsLink')}
        href="/ai"
      />

      {/* Honest Answers */}
      <section aria-labelledby="faq-heading" className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <AlertCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 id="faq-heading" className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            {t('digitalResources.faqHeading')}
          </h2>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          {t('digitalResources.faqSubheading')}
        </p>
        <div className="grid md:grid-cols-2 gap-4">
          {faqs.map(faq => (
            <div key={faq.question} className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 text-left">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                {faq.question}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {faq.answer}
                {'linkHref' in faq && faq.linkHref && (
                  <>
                    {' '}
                    <Link to={faq.linkHref} className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium">
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {(faq as any).linkText || t('digitalResources.learnMore')} &rarr;
                    </Link>
                  </>
                )}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Build Your Own AI Tools - Promotional Section */}
      <section aria-labelledby="build-heading" className="rounded-xl bg-gradient-to-br from-lsc-orange/5 to-lsc-orange/10 dark:from-lsc-orange/10 dark:to-lsc-orange/20 border-2 border-lsc-orange/30 dark:border-lsc-orange-light/30 p-6 sm:p-8">
        <div className="max-w-3xl">
          <div className="flex items-start gap-4 mb-4">
            <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <h2 id="build-heading" className="text-2xl sm:text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                {t('digitalResources.stopRentingStartBuilding')}
              </h2>
              <p className="text-base text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                {t('digitalResources.stopRentingDesc')}
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href="/events/ai-tools-class"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-semibold rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange dark:focus:ring-offset-earth-800"
                >
                  {t('digitalResources.exploreAiToolsClass')}
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </a>
                <a
                  href="/events"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-border dark:hover:bg-lsc-brown/80 text-lsc-dark dark:text-lsc-cream font-semibold rounded-xl transition-colors border border-lsc-border dark:border-lsc-brown focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-orange dark:focus:ring-offset-earth-800"
                >
                  {t('digitalResources.seeAllEvents')}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </StandardPageLayout>
  )
}
