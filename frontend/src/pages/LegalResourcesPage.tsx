import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Scale,
  ExternalLink,
  FileText,
  Users,
  Home,
  Briefcase,
  Heart,
  Search,
  Phone,
  MapPin,
  Clock,
  Shield,
  Globe,
  Trash2,
  AlertCircle,
  CheckCircle,
  Loader2,
  BookOpen,
  Calendar,
  ArrowRight,
  Landmark,
} from 'lucide-react'
import {
  getLegalTopics,
  getLegalGuides,
  getLegalForms,
  getUpcomingLegalClinics,
  getLegalProviders,
  getLegalCollections,
} from '@/api/legal-api'
import LegalCollectionCard from '../components/legal/LegalCollectionCard'
import ExpandableGuideCard from '../components/legal/ExpandableGuideCard'
import ExpandableFormCard from '../components/legal/ExpandableFormCard'
import Breadcrumb from '../components/legal/Breadcrumb'
import { useTranslation} from '@/i18n'

type TabId = 'resources' | 'clinics' | 'forms' | 'privacy'

// Privacy tab static data (external reference links)
interface RemovalResource {
  name: string
  description: string
  url: string
  type: 'official' | 'guide' | 'tool'
}

interface RemovalStep {
  step: number
  title: string
  description: string
}

// Category icons for topics
const getCategoryIcon = (slug: string) => {
  const icons: Record<string, React.ReactNode> = {
    family: <Heart aria-hidden="true" className="w-4 h-4" />,
    housing: <Home aria-hidden="true" className="w-4 h-4" />,
    employment: <Briefcase aria-hidden="true" className="w-4 h-4" />,
    consumer: <Users aria-hidden="true" className="w-4 h-4" />,
    immigration: <FileText aria-hidden="true" className="w-4 h-4" />,
  }
  return icons[slug] || <Scale aria-hidden="true" className="w-4 h-4" />
}

export default function LegalResourcesPage(): React.ReactElement {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabId>('resources')

  const googleRemovalResources: RemovalResource[] = useMemo(() => [
    {
      name: 'Google Search Content Removal',
      description: 'Request removal of personal info like phone numbers, email addresses, or physical addresses from Google Search results.',
      url: 'https://support.google.com/websearch/troubleshooter/9685456',
      type: 'official',
    },
    {
      name: 'Google Results About You',
      description: 'Use the "Results about you" tool to find and request removal of results containing your personal contact info.',
      url: 'https://myactivity.google.com/results-about-you',
      type: 'official',
    },
    {
      name: 'Outdated Content Removal',
      description: 'Request removal of outdated cached pages that no longer exist on the original website.',
      url: 'https://search.google.com/search-console/remove-outdated-content',
      type: 'official',
    },
    {
      name: 'Legal Removal Requests',
      description: 'Submit legal requests for removal of content that violates laws (defamation, copyright, court orders).',
      url: 'https://support.google.com/legal/troubleshooter/1114905',
      type: 'official',
    },
  ], [])

  const otherRemovalResources: RemovalResource[] = useMemo(() => [
    {
      name: 'FTC Identity Theft Recovery',
      description: 'Official federal resource for identity theft victims with step-by-step recovery plans.',
      url: 'https://www.identitytheft.gov/',
      type: 'official',
    },
    {
      name: 'Have I Been Pwned',
      description: 'Check if your email or phone has been exposed in a data breach. Free monitoring available.',
      url: 'https://haveibeenpwned.com/',
      type: 'tool',
    },
    {
      name: 'Privacy Rights Clearinghouse',
      description: 'Comprehensive guides on privacy rights, data broker opt-outs, and consumer privacy protection.',
      url: 'https://privacyrights.org/',
      type: 'official',
    },
    {
      name: 'EFF Surveillance Self-Defense',
      description: 'Tips, tools, and how-tos for safer online communications from the Electronic Frontier Foundation.',
      url: 'https://ssd.eff.org/',
      type: 'tool',
    },
  ], [])

  const dataBrokerOptOuts: RemovalResource[] = useMemo(() => [
    {
      name: 'Spokeo',
      description: 'People search engine opt-out',
      url: 'https://www.spokeo.com/optout',
      type: 'tool',
    },
    {
      name: 'WhitePages',
      description: 'Directory listing removal',
      url: 'https://www.whitepages.com/suppression-requests',
      type: 'tool',
    },
    {
      name: 'BeenVerified',
      description: 'Background check opt-out',
      url: 'https://www.beenverified.com/faq/opt-out/',
      type: 'tool',
    },
    {
      name: 'Intelius',
      description: 'People search removal',
      url: 'https://www.intelius.com/opt-out',
      type: 'tool',
    },
  ], [])

  const removalSteps: RemovalStep[] = useMemo(() => [
    {
      step: 1,
      title: 'Search for Yourself',
      description: 'Google your full name, phone number, address, and email to see what information is publicly available.',
    },
    {
      step: 2,
      title: 'Document What You Find',
      description: 'Save URLs and screenshots of pages containing your personal information for your removal requests.',
    },
    {
      step: 3,
      title: 'Submit Removal Requests',
      description: 'Use Google\'s official tools above to request removal of results containing your personal information.',
    },
    {
      step: 4,
      title: 'Contact Original Sites',
      description: 'Reach out to website owners directly to request content removal at the source.',
    },
    {
      step: 5,
      title: 'Opt Out of Data Brokers',
      description: 'Use the opt-out links below to remove your info from people-search websites.',
    },
    {
      step: 6,
      title: 'Monitor Regularly',
      description: 'Set up Google Alerts for your name and check periodically. Data brokers may re-add your info over time.',
    },
  ], [])
  const [searchQuery, setSearchQuery] = useState('')
  const [guidesLimit, setGuidesLimit] = useState(6)
  const [activeCategory, setActiveCategory] = useState<number | null>(null)

  // Fetch legal topics
  const { data: topicsData, isLoading: topicsLoading } = useQuery({
    queryKey: ['legal-topics'],
    queryFn: () => getLegalTopics({ is_active: true, limit: 50 }),
  })

  // Fetch legal guides
  const { data: guidesData, isLoading: guidesLoading } = useQuery({
    queryKey: ['legal-guides', activeCategory],
    queryFn: () => getLegalGuides({
      ...(activeCategory ? { topic_id: activeCategory } : {}),
      limit: 20
    }),
  })

  // Fetch legal forms
  const { data: formsData, isLoading: formsLoading } = useQuery({
    queryKey: ['legal-forms', searchQuery],
    queryFn: () => getLegalForms({
      ...(searchQuery ? { query: searchQuery } : {}),
      limit: 50
    }),
  })

  // Fetch upcoming clinics
  const { data: clinicsData, isLoading: clinicsLoading } = useQuery({
    queryKey: ['legal-clinics-upcoming'],
    queryFn: () => getUpcomingLegalClinics({ days: 60, limit: 10 }),
  })

  // Fetch legal providers
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { data: providersData, isLoading: _providersLoading } = useQuery({
    queryKey: ['legal-providers'],
    queryFn: () => getLegalProviders({ is_active: true, limit: 20 }),
  })

  // Fetch featured legal collections
  const { data: collectionsData, isLoading: collectionsLoading } = useQuery({
    queryKey: ['legal-collections-featured'],
    queryFn: () => getLegalCollections({ is_featured: true, limit: 10 }),
  })

  const topics = topicsData?.topics || []
  const guides = guidesData?.guides || []
  const forms = formsData?.forms || []
  const clinics = clinicsData || []
  const providers = providersData?.providers || []
  const collections = collectionsData?.collections || []

  // Filter guides by search query - reset limit when filters change
  const filteredGuides = guides.filter(guide =>
    !searchQuery ||
    guide.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    guide.summary?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'resources', label: 'Legal Resources', icon: <Scale aria-hidden="true" className="w-4 h-4" /> },
    { id: 'clinics', label: 'Free Legal Clinics', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
    { id: 'forms', label: 'Common Forms', icon: <FileText aria-hidden="true" className="w-4 h-4" /> },
    { id: 'privacy', label: 'Online Privacy & Removal', icon: <Shield aria-hidden="true" className="w-4 h-4" /> },
  ]

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    })
  }

  const formatTime = (timeStr: string) => {
    const [hours = '0', minutes] = timeStr.split(':')
    const hour = parseInt(hours)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const hour12 = hour % 12 || 12
    return `${hour12}:${minutes} ${ampm}`
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <Scale aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                Legal Resource Center
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                Free legal information, forms, and connections to legal aid services
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="max-w-6xl mx-auto px-4 pt-6">
        <div role="note" aria-label={t('aria.legalResources.legalDisclaimer')} className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-800 rounded-xl p-4">
          <p className="text-sm text-lsc-dark dark:text-lsc-orange-light/50">
            <strong>Disclaimer:</strong> The information provided here is for general educational purposes only and does not constitute legal advice.
            For specific legal matters, please consult with a qualified attorney or legal aid service.
          </p>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="max-w-6xl mx-auto px-4 py-4">
        <Breadcrumb
          items={[
            { label: 'Legal Resources', isCurrentPage: true }
          ]}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Quick Access - Legal Aid Providers */}
        {providers.length > 0 && (
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6 mb-8">
            <div className="flex items-center gap-2 mb-6">
              <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50">
                Quick Access to Legal Help
              </h2>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {providers.slice(0, 4).map((provider) => (
                <div
                  key={provider.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Scale aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                    <h3 className="font-medium text-lsc-dark dark:text-earth-50 truncate" title={provider.name}>{provider.name}</h3>
                  </div>
                  <div className="space-y-2 text-sm">
                    {provider.phone && (
                      <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                        <Phone aria-hidden="true" className="w-4 h-4" />
                        {provider.phone}
                      </p>
                    )}
                    {provider.city && (
                      <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                        <MapPin aria-hidden="true" className="w-4 h-4" />
                        {provider.city}, {provider.state}
                      </p>
                    )}
                    {provider.virtual_services && (
                      <span className="inline-block px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-xs">
                        Virtual Available
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Featured Collections */}
        {collections.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-6">
              <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50">
                Guided Legal Journeys
              </h2>
            </div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
              Curated paths through related forms, guides, and services for common legal situations.
            </p>
            {collectionsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {collections.map((collection) => {
                  // Simple related collections mapping for demo
                  const relationshipMap: Record<string, string[]> = {
                    'facing-eviction': ['small-claims-court', 'employment-wages'],
                    'immigration-help': ['employment-wages'],
                    'custody-family-law': ['small-claims-court'],
                    'employment-wages': ['small-claims-court', 'facing-eviction'],
                    'small-claims-court': ['employment-wages', 'facing-eviction'],
                  }

                  const relatedSlugs = relationshipMap[collection.slug] || []
                  const relatedCollectionsList = collections.filter((c) =>
                    relatedSlugs.includes(c.slug)
                  )

                  return (
                    <LegalCollectionCard
                      key={collection.id}
                      collection={collection}
                      relatedCollections={relatedCollectionsList}
                    />
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="border-b border-lsc-border dark:border-earth-700 mb-6">
          <div role="tablist" aria-label={t('aria.legalResources.legalResourceSections')} className="flex gap-2 sm:gap-3 md:gap-6 overflow-x-auto scrollbar-hide">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                id={`tab-${tab.id}`}
                aria-controls={`tabpanel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 pb-3 border-b-2 transition-colors whitespace-nowrap flex-shrink-0 text-xs sm:text-sm md:text-base ${
                  activeTab === tab.id
                    ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light'
                    : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-earth-50'
                }`}
              >
                {tab.icon}
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'resources' && (
          <div role="tabpanel" id="tabpanel-resources" aria-labelledby="tab-resources">
            {/* Search */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 mb-6">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  <input
                    type="text"
                    placeholder={t('legalResources.searchLegalGuidesAndResources')}
                    aria-label={t('aria.legalResources.searchLegalResources')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 text-base border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Categories/Topics */}
            {topicsLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : topics.length > 0 && (
              <div role="group" aria-label={t('aria.legalResources.filterByTopic')} className="flex flex-wrap gap-2 sm:gap-3 mb-8">
                <button
                  onClick={() => setActiveCategory(null)}
                  aria-pressed={activeCategory === null}
                  className={`flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 rounded-full border transition-colors text-xs sm:text-sm ${
                    activeCategory === null
                      ? 'bg-lsc-orange text-white border-earth-600'
                      : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream/80 border-lsc-border dark:border-earth-700 hover:border-earth-400'
                  }`}
                >
                  <Scale aria-hidden="true" className="w-4 h-4" />
                  <span className="font-medium">All Topics</span>
                </button>
                {topics.map((topic) => (
                  <button
                    key={topic.id}
                    onClick={() => setActiveCategory(activeCategory === topic.id ? null : topic.id)}
                    aria-pressed={activeCategory === topic.id}
                    className={`flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 rounded-full border transition-colors text-xs sm:text-sm ${
                      activeCategory === topic.id
                        ? 'bg-lsc-orange text-white border-earth-600'
                        : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream/80 border-lsc-border dark:border-earth-700 hover:border-earth-400'
                    }`}
                  >
                    {getCategoryIcon(topic.slug)}
                    <span className="font-medium">{topic.name}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Bankruptcy Filing Search */}
            <Link
              to="/legal/bankruptcy"
              className="block bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange/40 dark:hover:border-lsc-orange/30 transition-colors mb-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Landmark aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                    <h3 className="font-medium text-lsc-dark dark:text-earth-50">Bankruptcy Filing Search</h3>
                  </div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                    Search recent federal bankruptcy filings from all U.S. courts. Free access via CourtListener.
                  </p>
                  <span className="inline-flex items-center gap-1 text-sm text-lsc-orange dark:text-lsc-orange-light font-medium">
                    Search Filings
                    <ArrowRight aria-hidden="true" className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </Link>

            {/* Guides */}
            {guidesLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : filteredGuides.length > 0 ? (
              <>
              <div className="grid gap-6">
                {filteredGuides.slice(0, guidesLimit).map((guide) => (
                  <ExpandableGuideCard
                    key={guide.id}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    guide={guide as any}
                  />
                ))}
              </div>
              {filteredGuides.length > guidesLimit && (
                <button
                  onClick={() => setGuidesLimit((prev) => prev + 6)}
                  className="mt-6 w-full py-3 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light bg-lsc-cream/50 dark:bg-earth-800/50 hover:bg-lsc-cream dark:hover:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl transition-colors"
                >
                  Show more ({filteredGuides.length - guidesLimit} remaining)
                </button>
              )}
              </>
            ) : (
              <div className="text-center py-16">
                <Scale aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
                <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                  No legal guides found
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  {searchQuery || activeCategory
                    ? 'Try adjusting your search or filters.'
                    : 'Legal guides will appear here once they are added to the system.'}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'clinics' && (
          <div role="tabpanel" id="tabpanel-clinics" aria-labelledby="tab-clinics" className="space-y-6">
            {clinicsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : clinics.length > 0 ? (
              clinics.map((clinic) => (
                <div
                  key={clinic.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                >
                  <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-start gap-3 mb-2">
                        <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-earth-50">{clinic.title}</h3>
                        {clinic.is_virtual && (
                          <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded text-xs">
                            Virtual
                          </span>
                        )}
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3 text-sm">
                        <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                          <Calendar aria-hidden="true" className="w-4 h-4" />
                          {formatDate(clinic.date)}
                        </p>
                        <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                          <Clock aria-hidden="true" className="w-4 h-4" />
                          {formatTime(clinic.start_time)} - {formatTime(clinic.end_time)}
                        </p>
                        {clinic.location_name && (
                          <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                            <MapPin aria-hidden="true" className="w-4 h-4" />
                            {clinic.location_name}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        clinic.spots_available > 0
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                          : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                      }`}>
                        {clinic.spots_available > 0
                          ? `${clinic.spots_available} spots available`
                          : 'Full'}
                      </span>
                      {clinic.topic_name && (
                        <span className="px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light rounded-full text-xs font-medium">
                          {clinic.topic_name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-16">
                <Calendar aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
                <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                  No upcoming clinics
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  Check back soon for scheduled legal clinics.
                </p>
              </div>
            )}

            {/* Emergency Help */}
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
              <h3 className="font-serif font-semibold text-red-800 dark:text-red-200 mb-2">{t('legalResources.needImmediateLegalHelp')}</h3>
              <p className="text-red-700 dark:text-red-300 text-sm mb-4">
                If you're facing an emergency legal situation, contact these resources:
              </p>
              <div className="flex flex-wrap gap-4">
                <a
                  href="https://www.lsc.gov/about-lsc/what-legal-aid/get-legal-help"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-colors"
                >
                  <Phone aria-hidden="true" className="w-4 h-4" />
                  Find Legal Aid Near You (LSC)
                </a>
                <a
                  href="tel:211"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-colors"
                >
                  <Phone aria-hidden="true" className="w-4 h-4" />
                  Dial 211 for local crisis and referral help
                </a>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'forms' && (
          <div role="tabpanel" id="tabpanel-forms" aria-labelledby="tab-forms" className="space-y-4">
            {/* Search for forms */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 mb-6">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  <input
                    type="text"
                    placeholder={t('placeholder.legalResources.searchLegalForms')}
                    aria-label={t('aria.legalResources.searchLegalForms')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {formsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : forms.length > 0 ? (
              <div className="space-y-4">
                {forms.map((form) => (
                  <ExpandableFormCard
                    key={form.id}
                    form={form}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <FileText aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
                <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                  No forms found
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  {searchQuery
                    ? 'Try adjusting your search.'
                    : 'Legal forms will appear here once they are added to the system.'}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'privacy' && (
          <div role="tabpanel" id="tabpanel-privacy" aria-labelledby="tab-privacy" className="space-y-8">
            {/* Introduction */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl">
                  <Globe aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
                </div>
                <div>
                  <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-2">
                    Removing Your Information from Google Search
                  </h3>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                    Concerned about personal information appearing in search results? You have options.
                    Google provides tools to request removal of certain types of personal information,
                    and there are steps you can take to reduce your online footprint.
                  </p>
                </div>
              </div>
            </div>

            {/* Step-by-Step Guide */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50">
                  Step-by-Step Removal Guide
                </h2>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {removalSteps.map((item) => (
                  <div
                    key={item.step}
                    className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <span className="w-8 h-8 bg-lsc-orange text-white rounded-full flex items-center justify-center font-semibold text-sm">
                        {item.step}
                      </span>
                      <h3 className="font-medium text-lsc-dark dark:text-earth-50">{item.title}</h3>
                    </div>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Google's Official Tools */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Shield aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50">
                  Google's Official Removal Tools
                </h2>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {googleRemovalResources.map((resource) => (
                  <div
                    key={resource.name}
                    className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-medium text-lsc-dark dark:text-earth-50">{resource.name}</h3>
                          <span className="px-2 py-0.5 bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded text-xs font-medium">
                            Official
                          </span>
                        </div>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{resource.description}</p>
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-lsc-orange hover:text-lsc-orange/80 font-medium"
                        >
                          Visit Resource
                          <ExternalLink aria-hidden="true" className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Data Broker Opt-Outs */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Trash2 aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50">
                  Data Broker Opt-Out Links
                </h2>
              </div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                People-search websites collect and display personal information. You can request removal from these sites directly.
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {dataBrokerOptOuts.map((resource) => (
                  <a
                    key={resource.name}
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange transition-colors group"
                  >
                    <h3 className="font-medium text-lsc-dark dark:text-earth-50 mb-1 group-hover:text-lsc-orange transition-colors">
                      {resource.name}
                    </h3>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{resource.description}</p>
                    <span className="inline-flex items-center gap-1 text-xs text-lsc-orange mt-2">
                      Opt Out <ExternalLink aria-hidden="true" className="w-3 h-3" />
                    </span>
                  </a>
                ))}
              </div>
            </div>

            {/* Other Privacy Resources */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Scale aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50">
                  Privacy Rights & Additional Resources
                </h2>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                {otherRemovalResources.map((resource) => (
                  <div
                    key={resource.name}
                    className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-medium text-lsc-dark dark:text-earth-50">{resource.name}</h3>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            resource.type === 'official'
                              ? 'bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light'
                              : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                          }`}>
                            {resource.type === 'official' ? 'Official' : 'Tool'}
                          </span>
                        </div>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{resource.description}</p>
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-lsc-orange hover:text-lsc-orange/80 font-medium"
                        >
                          Visit Resource
                          <ExternalLink aria-hidden="true" className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Important Notice */}
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-6">
              <div className="flex items-start gap-4">
                <AlertCircle aria-hidden="true" className="w-6 h-6 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-serif font-semibold text-amber-800 dark:text-amber-200 mb-2">Important Information</h3>
                  <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-2">
                    <li>
                      <strong>{t('legalResources.removalIsNotGuaranteed')}</strong> Google reviews requests and may decline if the content doesn't meet their criteria.
                    </li>
                    <li>
                      <strong>{t('legalResources.removalFromGoogleDoesnT')}</strong> Content must be removed from the original website to be fully deleted.
                    </li>
                    <li>
                      <strong>{t('legalResources.dataBrokerOptOutsMay')}</strong> Some sites re-add information from public records over time.
                    </li>
                    <li>
                      <strong>Consider your safety.</strong> If you're in danger, contact local authorities. Domestic violence organizations can help with privacy planning.
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Library Help */}
            <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6">
              <div className="flex items-start gap-4">
                <Users aria-hidden="true" className="w-6 h-6 text-lsc-orange flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-serif font-semibold text-lsc-dark dark:text-earth-50 mb-2">{t('legalResources.needHelpVisitTheLibrary')}</h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                    {t('legalResources.needHelpNavigatingRemoval', 'Need help navigating the legal resource removal process? Contact us and we\'ll do our best to guide you through it.')}
                  </p>
                  <Link
                    to="/contact"
                    aria-label={t('legalResources.contactUsAria', 'Contact the library for help with legal resources')}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange focus-visible:ring-offset-2"
                  >
                    {t('legalResources.contactUs', 'Contact us')}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
