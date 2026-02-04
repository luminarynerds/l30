import { useState } from 'react'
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
} from 'lucide-react'
import {
  getLegalTopics,
  getLegalGuides,
  getLegalForms,
  getUpcomingLegalClinics,
  getLegalProviders,
  type LegalTopic,
  type LegalGuideSummary,
  type LegalForm,
  type LegalClinicSummary,
  type LegalProviderSummary,
} from '../services/legal-api'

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

const googleRemovalResources: RemovalResource[] = [
  {
    name: 'Google Search Result Removal Request',
    description: 'Official Google tool to request removal of personal information like phone numbers, email addresses, or physical addresses from Google Search results.',
    url: 'https://support.google.com/websearch/troubleshooter/9685456',
    type: 'official',
  },
  {
    name: 'Remove Outdated Content from Google',
    description: 'Request removal of content that has already been deleted from a website but still appears in Google search results.',
    url: 'https://search.google.com/search-console/remove-outdated-content',
    type: 'official',
  },
  {
    name: 'Google Legal Removal Requests',
    description: 'Submit legal requests for content removal including defamation, copyright, and court orders.',
    url: 'https://support.google.com/legal/troubleshooter/1114905',
    type: 'official',
  },
  {
    name: 'Results About You Tool',
    description: 'Monitor and request removal of search results containing your personal contact information directly from Google.',
    url: 'https://support.google.com/websearch/answer/12719076',
    type: 'official',
  },
]

const otherRemovalResources: RemovalResource[] = [
  {
    name: 'NOS Privacy Commission',
    description: 'Learn about your privacy rights under regional law and how to file complaints about privacy violations.',
    url: '#',
    type: 'official',
  },
  {
    name: 'OptOutPrescreen.com',
    description: 'Official opt-out service for pre-approved credit and insurance offers.',
    url: 'https://www.optoutprescreen.com/',
    type: 'tool',
  },
  {
    name: 'NOS Do Not Call Registry',
    description: 'Register your phone number to reduce telemarketing calls.',
    url: '#',
    type: 'official',
  },
  {
    name: 'Have I Been Pwned',
    description: 'Check if your email or phone number has been compromised in a data breach.',
    url: 'https://haveibeenpwned.com/',
    type: 'tool',
  },
]

const dataBrokerOptOuts: RemovalResource[] = [
  {
    name: 'NOS411 Opt-Out',
    description: 'Request removal from the regional online directory.',
    url: '#',
    type: 'tool',
  },
  {
    name: 'Whitepages Opt-Out',
    description: 'Remove your listing from Whitepages people search.',
    url: 'https://www.whitepages.com/suppression-requests',
    type: 'tool',
  },
  {
    name: 'Spokeo Opt-Out',
    description: 'Request removal of your profile from Spokeo.',
    url: 'https://www.spokeo.com/optout',
    type: 'tool',
  },
  {
    name: 'BeenVerified Opt-Out',
    description: 'Remove your information from BeenVerified searches.',
    url: 'https://www.beenverified.com/faq/opt-out/',
    type: 'tool',
  },
]

const removalSteps: RemovalStep[] = [
  {
    step: 1,
    title: 'Search for Yourself',
    description: 'Google your name in quotes along with your city, phone number, or email to find what information is publicly available.',
  },
  {
    step: 2,
    title: 'Document What You Find',
    description: 'Screenshot or save URLs of pages containing your personal information. Note which sites host the content.',
  },
  {
    step: 3,
    title: 'Contact the Source Website',
    description: 'Request removal directly from the website hosting your information. Many sites have opt-out or removal request forms.',
  },
  {
    step: 4,
    title: "Use Google's Removal Tools",
    description: "If the source removes the content but it still appears in Google, use Google's outdated content removal tool.",
  },
  {
    step: 5,
    title: 'Opt Out from Data Brokers',
    description: 'Submit opt-out requests to people-search sites and data brokers. This may need to be repeated periodically.',
  },
  {
    step: 6,
    title: 'Set Up Monitoring',
    description: 'Create Google Alerts for your name to be notified when new content appears. Consider using the "Results About You" feature.',
  },
]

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
  const [activeTab, setActiveTab] = useState<TabId>('resources')
  const [searchQuery, setSearchQuery] = useState('')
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
      topic_id: activeCategory || undefined,
      limit: 20
    }),
  })

  // Fetch legal forms
  const { data: formsData, isLoading: formsLoading } = useQuery({
    queryKey: ['legal-forms', searchQuery],
    queryFn: () => getLegalForms({
      query: searchQuery || undefined,
      limit: 50
    }),
  })

  // Fetch upcoming clinics
  const { data: clinicsData, isLoading: clinicsLoading } = useQuery({
    queryKey: ['legal-clinics-upcoming'],
    queryFn: () => getUpcomingLegalClinics({ days: 60, limit: 10 }),
  })

  // Fetch legal providers
  const { data: providersData, isLoading: providersLoading } = useQuery({
    queryKey: ['legal-providers'],
    queryFn: () => getLegalProviders({ is_active: true, limit: 20 }),
  })

  const topics = topicsData?.topics || []
  const guides = guidesData?.guides || []
  const forms = formsData?.forms || []
  const clinics = clinicsData || []
  const providers = providersData?.providers || []

  // Filter guides by search query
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
    const [hours, minutes] = timeStr.split(':')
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
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                Free legal information, forms, and connections to legal aid services
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="max-w-6xl mx-auto px-4 pt-6">
        <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-200 dark:border-lsc-800 rounded-xl p-4">
          <p className="text-sm text-lsc-dark dark:text-lsc-orange-light/50">
            <strong>Disclaimer:</strong> The information provided here is for general educational purposes only and does not constitute legal advice.
            For specific legal matters, please consult with a qualified attorney or legal aid service.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Quick Access - Legal Aid Providers */}
        {providers.length > 0 && (
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-2xl p-6 mb-8">
            <div className="flex items-center gap-2 mb-6">
              <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
              <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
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
                    <h3 className="font-medium text-lsc-dark dark:text-earth-50 truncate">{provider.name}</h3>
                  </div>
                  <div className="space-y-2 text-sm">
                    {provider.phone && (
                      <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
                        <Phone aria-hidden="true" className="w-4 h-4" />
                        {provider.phone}
                      </p>
                    )}
                    {provider.city && (
                      <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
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

        {/* Tabs */}
        <div className="border-b border-lsc-border dark:border-earth-700 mb-6">
          <nav className="flex gap-2 sm:gap-3 md:gap-6 overflow-x-auto scrollbar-hide">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 md:px-4 pb-3 border-b-2 transition-colors whitespace-nowrap flex-shrink-0 text-xs sm:text-sm md:text-base ${
                  activeTab === tab.id
                    ? 'border-lsc-600 text-lsc-orange dark:text-lsc-orange-light'
                    : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-border'
                }`}
              >
                {tab.icon}
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'resources' && (
          <div>
            {/* Search */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 mb-6">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
                  <input
                    type="text"
                    placeholder="Search legal guides and resources..."
                    aria-label="Search legal resources"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Categories/Topics */}
            {topicsLoading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-lsc-orange" />
              </div>
            ) : topics.length > 0 && (
              <div className="flex flex-wrap gap-2 sm:gap-3 mb-8">
                <button
                  onClick={() => setActiveCategory(null)}
                  className={`flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 rounded-full border transition-colors text-xs sm:text-sm ${
                    activeCategory === null
                      ? 'bg-lsc-orange text-white border-lsc-600'
                      : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream/80 border-lsc-border dark:border-earth-700 hover:border-lsc-400'
                  }`}
                >
                  <Scale aria-hidden="true" className="w-4 h-4" />
                  <span className="font-medium">All Topics</span>
                </button>
                {topics.map((topic) => (
                  <button
                    key={topic.id}
                    onClick={() => setActiveCategory(activeCategory === topic.id ? null : topic.id)}
                    className={`flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 rounded-full border transition-colors text-xs sm:text-sm ${
                      activeCategory === topic.id
                        ? 'bg-lsc-orange text-white border-lsc-600'
                        : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream/80 border-lsc-border dark:border-earth-700 hover:border-lsc-400'
                    }`}
                  >
                    {getCategoryIcon(topic.slug)}
                    <span className="font-medium">{topic.name}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Guides */}
            {guidesLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
              </div>
            ) : filteredGuides.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-6">
                {filteredGuides.map((guide) => (
                  <div
                    key={guide.id}
                    className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/30 rounded-lg">
                        <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-lsc-dark dark:text-earth-50 mb-2">{guide.title}</h3>
                        {guide.summary && (
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3 line-clamp-2">
                            {guide.summary}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          {guide.topic_name && (
                            <span className="px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/80 rounded text-xs">
                              {guide.topic_name}
                            </span>
                          )}
                          <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs">
                            {guide.reading_level.replace('_', ' ')}
                          </span>
                          {guide.is_featured && (
                            <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 rounded text-xs">
                              Featured
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Scale aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
                <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                  No legal guides found
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  {searchQuery || activeCategory
                    ? 'Try adjusting your search or filters.'
                    : 'Legal guides will appear here once they are added to the system.'}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'clinics' && (
          <div className="space-y-6">
            {clinicsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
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
                        <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50">{clinic.title}</h3>
                        {clinic.is_virtual && (
                          <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs">
                            Virtual
                          </span>
                        )}
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3 text-sm">
                        <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
                          <Calendar aria-hidden="true" className="w-4 h-4" />
                          {formatDate(clinic.date)}
                        </p>
                        <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
                          <Clock aria-hidden="true" className="w-4 h-4" />
                          {formatTime(clinic.start_time)} - {formatTime(clinic.end_time)}
                        </p>
                        {clinic.location_name && (
                          <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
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
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  Check back soon for scheduled legal clinics.
                </p>
              </div>
            )}

            {/* Emergency Help */}
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
              <h3 className="font-semibold text-red-800 dark:text-red-200 mb-2">Need Immediate Legal Help?</h3>
              <p className="text-red-700 dark:text-red-300 text-sm mb-4">
                If you're facing an emergency legal situation, contact these resources:
              </p>
              <div className="flex flex-wrap gap-4">
                <a
                  href="tel:18005555555"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-2xl text-sm font-medium transition-colors"
                >
                  <Phone aria-hidden="true" className="w-4 h-4" />
                  NOS Legal Aid: 1-800-555-5555
                </a>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'forms' && (
          <div className="space-y-4">
            {/* Search for forms */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 mb-6">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
                  <input
                    type="text"
                    placeholder="Search legal forms..."
                    aria-label="Search legal forms"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {formsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-lsc-orange" />
              </div>
            ) : forms.length > 0 ? (
              forms.map((form) => (
                <div
                  key={form.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 flex justify-between items-center"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/30 rounded-2xl">
                      <FileText aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-cream/70" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lsc-dark dark:text-earth-50 mb-1">
                        {form.plain_language_title || form.title}
                      </h3>
                      {form.description && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{form.description}</p>
                      )}
                      <div className="flex flex-wrap gap-2 mt-2">
                        {form.form_number && (
                          <span className="inline-block px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/80 rounded text-xs">
                            {form.form_number}
                          </span>
                        )}
                        {form.topic_name && (
                          <span className="inline-block px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/80 rounded text-xs">
                            {form.topic_name}
                          </span>
                        )}
                        <span className={`inline-block px-2 py-0.5 rounded text-xs ${
                          form.difficulty_level === 'simple'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                            : form.difficulty_level === 'complex'
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                            : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                        }`}>
                          {form.difficulty_level}
                        </span>
                        {form.filing_fee !== null && form.filing_fee > 0 && (
                          <span className="inline-block px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs">
                            Fee: ${form.filing_fee}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {form.form_url && (
                    <a
                      href={form.form_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl text-sm font-medium transition-colors flex items-center gap-2"
                    >
                      <ExternalLink aria-hidden="true" className="w-4 h-4" />
                      View Form
                    </a>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-16">
                <FileText aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
                <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                  No forms found
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  {searchQuery
                    ? 'Try adjusting your search.'
                    : 'Legal forms will appear here once they are added to the system.'}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="space-y-8">
            {/* Introduction */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl">
                  <Globe aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-2">
                    Removing Your Information from Google Search
                  </h3>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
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
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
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
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Google's Official Tools */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Shield aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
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
                          <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs font-medium">
                            Official
                          </span>
                        </div>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">{resource.description}</p>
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
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
                  Data Broker Opt-Out Links
                </h2>
              </div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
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
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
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
                              ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                              : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                          }`}>
                            {resource.type === 'official' ? 'Official' : 'Tool'}
                          </span>
                        </div>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">{resource.description}</p>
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
                  <h3 className="font-semibold text-amber-800 dark:text-amber-200 mb-2">Important Information</h3>
                  <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-2">
                    <li>
                      <strong>Removal is not guaranteed.</strong> Google reviews requests and may decline if the content doesn't meet their criteria.
                    </li>
                    <li>
                      <strong>Removal from Google doesn't delete the source.</strong> Content must be removed from the original website to be fully deleted.
                    </li>
                    <li>
                      <strong>Data broker opt-outs may need to be repeated.</strong> Some sites re-add information from public records over time.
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
                  <h3 className="font-semibold text-lsc-dark dark:text-earth-50 mb-2">Need Help? Visit the Library</h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
                    Our staff can help you navigate these resources and provide guidance on protecting your online privacy.
                    We offer free one-on-one tech help sessions where we can walk you through the removal request process.
                  </p>
                  <a
                    href="/contact"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl text-sm font-medium transition-colors"
                  >
                    Book a Tech Help Session
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
