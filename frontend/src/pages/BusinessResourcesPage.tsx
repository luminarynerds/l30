import { useMemo, useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Building2,
  ExternalLink,
  GraduationCap,
  Landmark,
  Search,
  TrendingUp,
  Rocket,
  DollarSign,
  Megaphone,
  Scale,
  Settings,
  MapPin,
  Calendar,
  Database,
  Briefcase,
  FileText,
  PiggyBank,
  Users,
  Monitor,
  Printer,
  Phone,
  Clock,
  BookOpen,
  Target,
  Award,
  Lightbulb,
  Users2,
  Calculator,
} from 'lucide-react'
import { getEvents, type Event } from '@/api/api'
import RegistrationModal from '@/components/RegistrationModal'
import CrossLink from '@/components/CrossLink'
import StandardPageLayout from '@/components/StandardPageLayout'
import { WorkshopCardSkeletonList } from '@/components/skeletons'
import { useTranslation } from '@/i18n/I18nContext'
import { useCommunityResources } from '@/hooks/useCommunityResources'

type TabId = 'databases' | 'career' | 'smallbiz' | 'financial' | 'facilities'

const facilities = [
  { name: 'Main Conference Room', features: 'Seats 20, projector, whiteboard', capacity: '20', equipment: ['Projector', 'Whiteboard', 'Video conferencing'] },
  { name: 'Small Meeting Room A', features: 'Seats 6, monitor, phone', capacity: '6', equipment: ['Monitor', 'Conference phone'] },
  { name: 'Small Meeting Room B', features: 'Seats 6, monitor', capacity: '6', equipment: ['Monitor'] },
  { name: 'Study Room 1', features: 'Seats 4, quiet space', capacity: '4', equipment: ['Power outlets'] },
]

interface QuickLink {
  name: string
  url: string
  description?: string
}

interface QuickAccessSection {
  title: string
  icon: React.ReactNode
  links: QuickLink[]
}

interface ResourceCard {
  title: string
  description: string
  icon: React.ReactNode
  features: string[]
  access: 'free' | 'library-card' | 'in-library'
  url?: string
}

const hardcodedQuickAccess: QuickAccessSection[] = [
  {
    title: 'Federal Resources',
    icon: <Landmark aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'SBA - Small Business Administration', url: 'https://www.sba.gov' },
      { name: 'SCORE Mentorship', url: 'https://www.score.org' },
      { name: 'Grants.gov', url: 'https://www.grants.gov' },
    ],
  },
  {
    title: 'Learning & Training',
    icon: <GraduationCap aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Coursera for Business', url: 'https://www.coursera.org/business' },
      { name: 'Google Digital Garage', url: 'https://learndigital.withgoogle.com/digitalgarage' },
    ],
  },
  {
    title: 'Market Research',
    icon: <TrendingUp aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Census Business Builder', url: 'https://www.census.gov/data/data-tools/cbb.html' },
    ],
  },
]

// Workshops are now fetched dynamically from the events API


export default function BusinessResourcesPage(): React.ReactElement {
  const { t } = useTranslation()
  const { data: dbCategories = [] } = useCommunityResources('business')

  // Research Databases
  const researchDatabases: ResourceCard[] = useMemo(() => [
    {
      title: 'Reference USA',
      description: t('businessResources.comprehensiveDatabaseOfUS'),
      icon: <Database aria-hidden="true" className="w-6 h-6" />,
      features: ['Company profiles', 'Consumer data', 'Industry reports', 'Executive contacts'],
      access: 'library-card',
      url: '#',
    },
    {
      title: 'Business Source Complete',
      description: 'World\'s largest full-text business database with scholarly journals, trade publications, market research reports, and SWOT analyses.',
      icon: <BookOpen aria-hidden="true" className="w-6 h-6" />,
      features: ['Full-text articles', 'Case studies', 'SWOT analyses', 'Country reports'],
      access: 'library-card',
      url: '#',
    },
    {
      title: 'SBDC Resources',
      description: t('businessResources.smallBusinessDevelopmentCenterResources'),
      icon: <Lightbulb aria-hidden="true" className="w-6 h-6" />,
      features: ['Business plan templates', 'Financial tools', 'Startup guides', 'Mentorship info'],
      access: 'free',
      url: '#',
    },
    {
      title: 'IBISWorld Industry Reports',
      description: t('businessResources.detailedIndustryAnalysisReportsCovering'),
      icon: <TrendingUp aria-hidden="true" className="w-6 h-6" />,
      features: ['Industry analysis', 'Market trends', 'Competitive landscape', 'Forecasts'],
      access: 'in-library',
      url: '#',
    },
    {
      title: 'Mergent Online',
      description: t('businessResources.globalBusinessAndFinancialInformation'),
      icon: <Building2 className="w-6 h-6" />,
      features: ['Company financials', 'Annual reports', 'Bond data', 'Global coverage'],
      access: 'library-card',
      url: '#',
    },
    {
      title: 'Demographics Now',
      description: t('businessResources.locationBasedDemographicDataConsumer'),
      icon: <MapPin aria-hidden="true" className="w-6 h-6" />,
      features: ['Demographic data', 'Consumer spending', 'Market segments', 'Site selection'],
      access: 'in-library',
      url: '#',
    },
  ], [t])

  // Career Services
  const careerServices: ResourceCard[] = useMemo(() => [
    {
      title: 'Resume Writing Assistance',
      description: t('businessResources.getPersonalizedHelpCraftingA'),
      icon: <FileText aria-hidden="true" className="w-6 h-6" />,
      features: ['One-on-one consultations', 'Template library', 'ATS optimization tips', 'Cover letter help'],
      access: 'free',
    },
    {
      title: 'Job Search Databases',
      description: t('businessResources.accessPremiumJobBoardsAnd'),
      icon: <Briefcase aria-hidden="true" className="w-6 h-6" />,
      features: ['Indeed access', 'LinkedIn Premium trials', 'Indeed Hire', 'Government job boards'],
      access: 'in-library',
      url: '#',
    },
    {
      title: 'Interview Preparation',
      description: t('businessResources.practiceMakesPerfectUseOur'),
      icon: <Users aria-hidden="true" className="w-6 h-6" />,
      features: ['Mock interview guides', 'Industry-specific questions', 'Video practice room', 'Feedback sessions'],
      access: 'free',
    },
    {
      title: 'Career Counseling',
      description: t('businessResources.scheduleASessionWithOur'),
      icon: <Target aria-hidden="true" className="w-6 h-6" />,
      features: ['Career assessment', 'Skill gap analysis', 'Job market insights', 'Networking tips'],
      access: 'free',
    },
    {
      title: 'Professional Attire Closet',
      description: t('businessResources.needProfessionalClothingForAn'),
      icon: <Award aria-hidden="true" className="w-6 h-6" />,
      features: ['Business suits', 'Dress shirts', 'Accessories', 'All sizes available'],
      access: 'free',
    },
  ], [t])

  // Small Business Support
  const smallBusinessSupport: ResourceCard[] = useMemo(() => [
    {
      title: 'Business Plan Templates',
      description: t('businessResources.comprehensiveBusinessPlanTemplatesAnd'),
      icon: <FileText aria-hidden="true" className="w-6 h-6" />,
      features: ['Multiple formats', 'Financial projections', 'Marketing sections', 'Executive summary guides'],
      access: 'free',
      url: '#',
    },
    {
      title: 'Market Research Tools',
      description: t('businessResources.accessToolsAndDatabasesTo'),
      icon: <TrendingUp aria-hidden="true" className="w-6 h-6" />,
      features: ['Competitor analysis', 'Market sizing', 'Customer demographics', 'Industry trends'],
      access: 'library-card',
    },
    {
      title: 'Business Licensing Guide',
      description: t('businessResources.navigateTheLicensingProcessWith'),
      icon: <Scale aria-hidden="true" className="w-6 h-6" />,
      features: ['License checklist', 'Permit requirements', 'Registration links', 'Fee schedules'],
      access: 'free',
      url: '#',
    },
    {
      title: 'SCORE Mentorship',
      description: t('businessResources.connectWithExperiencedBusinessMentors'),
      icon: <Users2 className="w-6 h-6" />,
      features: ['One-on-one mentoring', 'Industry experts', 'Ongoing support', 'Workshop access'],
      access: 'free',
      url: 'https://www.score.org',
    },
    {
      title: 'Funding Resources',
      description: t('businessResources.exploreFundingOptionsIncludingGrants'),
      icon: <DollarSign aria-hidden="true" className="w-6 h-6" />,
      features: ['Grant databases', 'SBA loan info', 'Microloan programs', 'Investor guides'],
      access: 'free',
    },
    {
      title: 'Marketing Toolkit',
      description: t('businessResources.freeMarketingResourcesIncludingSocial'),
      icon: <Megaphone aria-hidden="true" className="w-6 h-6" />,
      features: ['Social media guides', 'Email templates', 'Branding basics', 'Marketing calendar'],
      access: 'free',
      url: '#',
    },
  ], [t])

  // Business Financial Tools (personal finance moved to Community Resources)
  const financialLiteracy: ResourceCard[] = useMemo(() => [
    {
      title: 'Tax Preparation Resources',
      description: t('businessResources.freeTaxPreparationAssistanceThrough'),
      icon: <Calculator aria-hidden="true" className="w-6 h-6" />,
      features: ['VITA assistance', 'Tax software access', 'Deduction guides', 'Self-employment help'],
      access: 'free',
    },
    {
      title: 'Small Business Accounting',
      description: t('businessResources.resourcesForSmallBusinessFinancial'),
      icon: <Settings aria-hidden="true" className="w-6 h-6" />,
      features: ['Bookkeeping guides', 'QuickBooks training', 'Invoice templates', 'Cash flow tools'],
      access: 'free',
    },
  ], [t])

  const technology = useMemo(() => [
    {
      name: 'Printing & Copying',
      description: t('businessResources.blackWhiteAndColorPrinting'),
      pricing: 'B&W: $0.10/page | Color: $0.25/page',
      icon: <Printer aria-hidden="true" className="w-5 h-5" />,
    },
    {
      name: 'Scanning',
      description: t('businessResources.scanDocumentsToEmailUsb'),
      pricing: 'Free',
      icon: <Monitor aria-hidden="true" className="w-5 h-5" />,
    },
    {
      name: 'Fax Services',
      description: t('businessResources.sendAndReceiveFaxesCover'),
      pricing: 'Local: $1 | Long distance: $2 | Incoming: $0.50/page',
      icon: <Phone aria-hidden="true" className="w-5 h-5" />,
    },
    {
      name: 'Notary Services',
      description: t('businessResources.notaryPublicAvailableByAppointment'),
      pricing: 'Free for basic notarization',
      icon: <FileText aria-hidden="true" className="w-5 h-5" />,
    },
  ], [t])

  const localPartners = useMemo(() => [
    {
      name: 'Local Chamber of Commerce',
      description: t('businessResources.localBusinessNetworkingAdvocacyAnd'),
      address: '456 Commerce Way',
      phone: '(555) 123-2345',
      services: ['Networking events', 'Business directory', 'Advocacy'],
    },
    {
      name: 'Small Business Development Center',
      description: t('businessResources.freeBusinessCounselingWorkshopsAnd'),
      address: '789 Enterprise Blvd',
      phone: '(555) 123-3456',
      services: ['Free counseling', 'Workshops', 'Loan assistance'],
    },
    {
      name: 'Economic Development Office',
      description: t('businessResources.grantsIncentivesAndBusinessAttraction'),
      address: '',
      phone: '(555) 123-4568',
      services: ['Grant programs', 'Tax incentives', 'Site selection'],
    },
    {
      name: 'Workforce Development Board',
      description: t('businessResources.employmentServicesTrainingProgramsAnd'),
      address: '300 Employment Circle',
      phone: '(555) 123-5678',
      services: ['Job training', 'Hiring programs', 'Skill assessments'],
    },
  ], [t])

  function getAccessBadge(access: 'free' | 'library-card' | 'in-library') {
    switch (access) {
      case 'free':
        return (
          <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded text-xs font-medium">
            {t('business.freeAccess')}
          </span>
        )
      case 'library-card':
        return (
          <span className="px-2 py-1 bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded text-xs font-medium">
            {t('business.libraryCardRequired')}
          </span>
        )
      case 'in-library':
        return (
          <span className="px-2 py-1 bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light rounded text-xs font-medium">
            {t('business.inLibraryOnly')}
          </span>
        )
    }
  }

  const [searchParams, setSearchParams] = useSearchParams()
  // Read tab from window.location directly to avoid stale searchParams
  // when React Router's v7_startTransition wraps navigation in a transition
  const initialTab = useRef(new URLSearchParams(window.location.search).get('tab'))
  const [activeTab, setActiveTab] = useState<TabId>(() => {
    const urlTab = initialTab.current
    const validTabs: TabId[] = ['databases', 'career', 'smallbiz', 'financial', 'facilities']
    return urlTab && validTabs.includes(urlTab as TabId) ? (urlTab as TabId) : 'databases'
  })

  // Sync tab with URL changes (back/forward navigation, external links)
  useEffect(() => {
    const urlTab = searchParams.get('tab')
    const validTabs: TabId[] = ['databases', 'career', 'smallbiz', 'financial', 'facilities']
    if (urlTab && validTabs.includes(urlTab as TabId)) {
      setActiveTab(urlTab as TabId)
    }
  }, [searchParams])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)

  // Fetch business workshops from the events API
  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['events', 'business'],
    queryFn: () => getEvents({ category: 'Business', upcoming: true, per_page: 10 }),
  })

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'databases', label: t('business.tabs.databases'), icon: <Database aria-hidden="true" className="w-4 h-4" /> },
    { id: 'career', label: t('business.tabs.career'), icon: <Briefcase aria-hidden="true" className="w-4 h-4" /> },
    { id: 'smallbiz', label: t('business.tabs.smallBiz'), icon: <Rocket aria-hidden="true" className="w-4 h-4" /> },
    { id: 'financial', label: t('business.tabs.financial'), icon: <PiggyBank aria-hidden="true" className="w-4 h-4" /> },
    { id: 'facilities', label: t('business.tabs.facilities'), icon: <Monitor aria-hidden="true" className="w-4 h-4" /> },
  ]

  const filterResources = (resources: ResourceCard[]) => {
    if (!searchQuery) return resources
    const query = searchQuery.toLowerCase()
    return resources.filter(
      (r) =>
        r.title.toLowerCase().includes(query) ||
        r.description.toLowerCase().includes(query) ||
        r.features.some((f) => f.toLowerCase().includes(query))
    )
  }

  const ResourceGrid = ({ resources }: { resources: ResourceCard[] }) => {
    const filtered = filterResources(resources)
    if (filtered.length === 0) {
      return (
        <div className="text-center py-12">
          <Search aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{t('business.noResults')}</p>
        </div>
      )
    }
    return (
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((resource) => (
          <div
            key={resource.title}
            className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 flex flex-col"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-xl text-lsc-orange dark:text-lsc-orange-light">
                {resource.icon}
              </div>
              {getAccessBadge(resource.access)}
            </div>
            <h3 className="font-semibold text-lsc-dark dark:text-earth-50 mb-2">{resource.title}</h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4 flex-grow">{resource.description}</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {resource.features.map((feature) => (
                <span
                  key={feature}
                  className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light rounded text-xs"
                >
                  {feature}
                </span>
              ))}
            </div>
            {resource.url && (
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors text-center flex items-center justify-center gap-2"
              >
                {t('business.accessResource')}
                <ExternalLink aria-hidden="true" className="w-4 h-4" />
              </a>
            )}
          </div>
        ))}
      </div>
    )
  }

  return (
    <StandardPageLayout
      title={t('business.title')}
      subtitle={t('business.subtitle')}
      icon={Building2}
    >
        {/* Quick Access */}
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/70" />
            <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
              {t('business.quickAccess')}
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {dbCategories.map((category) => (
              <div
                key={category.category}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="font-medium text-lsc-dark dark:text-earth-50">{category.title}</h3>
                </div>
                <ul className="space-y-2">
                  {category.links.map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:hover:text-lsc-orange flex items-center gap-1"
                      >
                        {link.name}
                        <ExternalLink aria-hidden="true" className="w-3 h-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {hardcodedQuickAccess.map((section) => (
              <div
                key={section.title}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex items-center gap-2 mb-3">
                  {section.icon}
                  <h3 className="font-medium text-lsc-dark dark:text-earth-50">{section.title}</h3>
                </div>
                <ul className="space-y-2">
                  {section.links.map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:hover:text-lsc-orange flex items-center gap-1"
                      >
                        {link.name}
                        <ExternalLink aria-hidden="true" className="w-3 h-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-lsc-border dark:border-earth-700 mb-6 overflow-x-auto">
          <nav className="flex gap-2 sm:gap-3 md:gap-4 min-w-max">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id)
                  setSearchParams(tab.id === 'databases' ? {} : { tab: tab.id }, { replace: true })
                }}
                className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 pb-3 border-b-2 transition-colors whitespace-nowrap flex-shrink-0 text-xs sm:text-sm md:text-base ${
                  activeTab === tab.id
                    ? 'border-earth-600 text-lsc-orange dark:text-lsc-orange-light'
                    : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-border'
                }`}
              >
                {tab.icon}
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Search */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
            <input
              type="text"
              placeholder={t('business.searchPlaceholder')}
              aria-label={t('business.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'databases' && (
          <div>
            <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-xl p-6 mb-8">
              <h3 className="font-semibold text-earth-800 dark:text-lsc-orange-light/80 mb-2">{t('businessResources.needHelpGettingStarted')}</h3>
              <p className="text-lsc-orange dark:text-lsc-orange-light text-sm">
                Our reference librarians can help you navigate these databases and find the information you need.
                Stop by the reference desk for assistance.
              </p>
            </div>
            <ResourceGrid resources={researchDatabases} />
          </div>
        )}

        {activeTab === 'career' && (
          <div>
            <div className="bg-lsc-cream dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl p-6 mb-8">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Career Services Hours</h3>
              <p className="text-lsc-orange dark:text-lsc-orange-light text-sm">
                Career counseling available Tuesday-Thursday, 10 AM - 4 PM. Walk-ins welcome, appointments preferred.
                Stop by the reference desk to schedule.
              </p>
            </div>
            <ResourceGrid resources={careerServices} />
            <CrossLink
              text="Professional development courses available through LinkedIn Learning."
              linkText="Visit Digital Resources"
              href="/digital"
            />
          </div>
        )}

        {activeTab === 'smallbiz' && (
          <div>
            <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-earth-200 dark:border-earth-800 rounded-xl p-6 mb-8">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-orange-light/50 mb-2">SCORE Mentorship Available</h3>
              <p className="text-lsc-orange dark:text-lsc-orange-light text-sm">
                Free one-on-one business mentoring available at the library on the 2nd and 4th Tuesday of each month.
                Call to schedule your appointment with an experienced business mentor.
              </p>
            </div>
            <ResourceGrid resources={smallBusinessSupport} />

            {/* Local Partners */}
            <h3 className="text-xl font-semibold text-lsc-dark dark:text-earth-50 mt-12 mb-6">Local Business Partners</h3>
            <div className="grid md:grid-cols-2 gap-6">
              {localPartners.map((partner) => (
                <div
                  key={partner.name}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                >
                  <h4 className="font-semibold text-lsc-dark dark:text-earth-50 mb-2">{partner.name}</h4>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">{partner.description}</p>
                  <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1 mb-4">
                    {partner.address && (
                      <p className="flex items-center gap-2">
                        <MapPin aria-hidden="true" className="w-4 h-4" />
                        {partner.address}
                      </p>
                    )}
                    <p className="flex items-center gap-2">
                      <Phone aria-hidden="true" className="w-4 h-4" />
                      {partner.phone}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {partner.services.map((service) => (
                      <span
                        key={service}
                        className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light rounded text-xs"
                      >
                        {service}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'financial' && (
          <div>
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6 mb-8">
              <h3 className="font-semibold text-green-800 dark:text-green-200 mb-2">{t('businessResources.freeTaxPreparationVita')}</h3>
              <p className="text-green-700 dark:text-green-300 text-sm">
                Volunteer Income Tax Assistance available February 1 - April 15. Free tax preparation for qualifying individuals.
                Appointments required - stop by the reference desk starting January 15.
              </p>
            </div>
            <ResourceGrid resources={financialLiteracy} />
            <CrossLink
              text="Looking for personal finance help? Budgeting, credit building, homebuyer education, and more."
              linkText="Visit Community Resources"
              href="/help-guide#community"
            />
          </div>
        )}

        {activeTab === 'facilities' && (
          <div>
            {/* Meeting Rooms */}
            <h3 className="text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-6 flex items-center gap-2">
              <Users aria-hidden="true" className="w-5 h-5" />
              Meeting & Conference Rooms
            </h3>
            <div className="grid md:grid-cols-2 gap-6 mb-12">
              {facilities.map((room: { name: string; features: string; capacity: string; equipment: string[]; hourlyRate?: string }) => (
                <div
                  key={room.name}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h4 className="font-semibold text-lsc-dark dark:text-earth-50">{room.name}</h4>
                    <span className="px-2 py-1 bg-lsc-cream dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded text-xs font-medium">
                      {room.hourlyRate}
                    </span>
                  </div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">{room.features}</p>
                  <div className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                    <Users aria-hidden="true" className="w-4 h-4" />
                    <span>{room.capacity}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {room.equipment.map((item: string) => (
                      <span
                        key={item}
                        className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light rounded text-xs"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Technology Services */}
            <h3 className="text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-6 flex items-center gap-2">
              <Printer aria-hidden="true" className="w-5 h-5" />
              Technology & Business Services
            </h3>
            <div className="grid md:grid-cols-2 gap-6 mb-12">
              {technology.map((tech) => (
                <div
                  key={tech.name}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-xl text-lsc-orange dark:text-lsc-orange-light">
                      {tech.icon}
                    </div>
                    <h4 className="font-semibold text-lsc-dark dark:text-earth-50">{tech.name}</h4>
                  </div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">{tech.description}</p>
                  <p className="text-sm font-medium text-lsc-orange dark:text-lsc-orange-light">{tech.pricing}</p>
                </div>
              ))}
            </div>

            {/* Room Booking Info */}
            <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6">
              <h3 className="font-semibold text-lsc-dark dark:text-earth-50 mb-4 flex items-center gap-2">
                <Calendar aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                Room Reservation Information
              </h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-lsc-dark dark:text-earth-300 mb-2">How to Book</h4>
                  <ul className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 space-y-1">
                    <li>- Stop by the front desk to reserve</li>
                    <li>- Book up to 2 weeks in advance</li>
                    <li>- Walk-ins welcome based on availability</li>
                    <li>- Valid library card required for booking</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-lsc-dark dark:text-earth-300 mb-2">Policies</h4>
                  <ul className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 space-y-1">
                    <li>- 2-hour maximum per booking</li>
                    <li>- No food in conference rooms</li>
                    <li>- Must clean up after use</li>
                    <li>- Cancellation: 24-hour notice requested</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Upcoming Workshops - Always visible */}
        <div className="mt-12">
          <h3 className="text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-6 flex items-center gap-2">
            <Calendar aria-hidden="true" className="w-5 h-5" />
            {t('business.upcomingWorkshops')}
          </h3>
          <div className="space-y-4">
            {eventsLoading ? (
              <WorkshopCardSkeletonList count={3} />
            ) : eventsData?.data && eventsData.data.length > 0 ? (
              eventsData.data.map((event) => (
                <div
                  key={event.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                >
                  <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {event.audience && (
                          <span className="text-xs font-medium text-lsc-orange dark:text-lsc-orange-light uppercase tracking-wide">
                            {event.audience}
                          </span>
                        )}
                      </div>
                      <h4 className="font-semibold text-lsc-dark dark:text-earth-50 mb-2">{event.title}</h4>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">{event.description}</p>
                      <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                        <span className="flex items-center gap-1">
                          <Calendar aria-hidden="true" className="w-4 h-4" />
                          {new Date(event.start_time).toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock aria-hidden="true" className="w-4 h-4" />
                          {new Date(event.start_time).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                          {event.end_time && (
                            <>
                              {' - '}
                              {new Date(event.end_time).toLocaleTimeString('en-US', {
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </>
                          )}
                        </span>
                        {event.location && (
                          <span className="flex items-center gap-1">
                            <MapPin aria-hidden="true" className="w-4 h-4" />
                            {event.location}
                          </span>
                        )}
                        {event.spots_remaining !== null && (
                          <span className="flex items-center gap-1">
                            <Users aria-hidden="true" className="w-4 h-4" />
                            {event.spots_remaining > 0
                              ? `${event.spots_remaining} spots left`
                              : 'Waitlist available'}
                          </span>
                        )}
                      </div>
                    </div>
                    {event.registration_required ? (
                      <button
                        onClick={() => setSelectedEvent(event)}
                        className="px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors whitespace-nowrap"
                      >
                        {event.spots_remaining === 0 ? t('business.joinWaitlist') : t('business.register')}
                      </button>
                    ) : (
                      <span className="px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-xl text-sm font-medium whitespace-nowrap">
                        {t('business.noRegistrationRequired')}
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                <Calendar className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-2">
                  No upcoming business workshops scheduled.
                </p>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70">
                  Check back soon or stop by the reference desk for more information.
                </p>
              </div>
            )}
          </div>
        </div>

      {/* Registration Modal */}
      {selectedEvent && (
        <RegistrationModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </StandardPageLayout>
  )
}
