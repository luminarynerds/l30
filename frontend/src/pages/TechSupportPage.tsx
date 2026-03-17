import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Monitor,
  ExternalLink,
  Wifi,
  Smartphone,
  Laptop,
  Printer,
  HelpCircle,
  Calendar,
  Search,
  Phone,
  MapPin,
  Clock,
  BookOpen,
  Users,
  ArrowRight,
  Scale,
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { getUpcomingClasses, getTechHelpOptions, getQuickAccessSections, getTechResources, TechClass, TechHelpOption, QuickAccessSection, TechResource } from '@/api/tech-support-api'
import { useTranslation } from '@/i18n'

type TabId = 'resources' | 'classes' | 'help'

const sectionIconMap: Record<string, React.ReactNode> = {
  'Internet & WiFi': <Wifi aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />,
  'Devices': <Laptop aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />,
  'Learning': <BookOpen aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />,
  'Printing & Scanning': <Printer aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />,
}

const categories = [
  { id: 'basics', label: 'Computer Basics', icon: <Monitor aria-hidden="true" className="w-4 h-4" /> },
  { id: 'internet', label: 'Internet & Email', icon: <Wifi aria-hidden="true" className="w-4 h-4" /> },
  { id: 'mobile', label: 'Smartphones & Tablets', icon: <Smartphone aria-hidden="true" className="w-4 h-4" /> },
  { id: 'safety', label: 'Online Safety', icon: <HelpCircle aria-hidden="true" className="w-4 h-4" /> },
  { id: 'apps', label: 'Productivity Apps', icon: <Laptop aria-hidden="true" className="w-4 h-4" /> },
]

const helpOptionIconMap: Record<string, React.ReactNode> = {
  'Drop-In Tech Help': <HelpCircle aria-hidden="true" className="w-6 h-6" />,
  'Tech Appointments': <Calendar aria-hidden="true" className="w-6 h-6" />,
  'Tech Help Hotline': <Phone aria-hidden="true" className="w-6 h-6" />,
}

export default function TechSupportPage(): React.ReactElement {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabId>('resources')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const [upcomingClasses, setUpcomingClasses] = useState<TechClass[]>([])
  const [techHelpOptions, setTechHelpOptions] = useState<TechHelpOption[]>([])
  const [quickAccessSections, setQuickAccessSections] = useState<QuickAccessSection[]>([])
  const [techResources, setTechResources] = useState<TechResource[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)
        const [classes, helpOptions, sections, resources] = await Promise.all([
          getUpcomingClasses(),
          getTechHelpOptions(),
          getQuickAccessSections(),
          getTechResources(),
        ])
        setUpcomingClasses(classes)
        setTechHelpOptions(helpOptions)
        setQuickAccessSections(sections)
        setTechResources(resources)
      } catch (err: unknown) {
        setError('We had trouble loading some tech support information. Please try refreshing the page.')
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'resources', label: 'Tech Resources', icon: <Monitor aria-hidden="true" className="w-4 h-4" /> },
    { id: 'classes', label: 'Classes & Workshops', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
    { id: 'help', label: 'Get Help', icon: <HelpCircle aria-hidden="true" className="w-4 h-4" /> },
  ]

  const filteredResources = techResources.filter((resource) => {
    const matchesCategory = !activeCategory || resource.category === activeCategory
    const normalizedSearch = searchQuery.toLowerCase().trim()
    const matchesSearch =
      !normalizedSearch ||
      resource.title.toLowerCase().includes(normalizedSearch) ||
      resource.description.toLowerCase().includes(normalizedSearch)

    return matchesCategory && matchesSearch
  })

  return (
    <StandardPageLayout
      title="Tech Support Center"
      subtitle={t('techSupport.freeTechnologyHelpClassesAnd')}
      icon={Laptop}
      isLoading={loading}
    >
        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <p className="text-red-800 dark:text-red-200">{error}</p>
          </div>
        )}
        {/* Interactive Guides CTA */}
        <Link to="/guides" className="block mb-8">
          <div className="bg-gradient-to-r from-brand-accent/10 to-brand-accent/5 dark:from-brand-accent/20 dark:to-brand-accent/10 border-2 border-brand-accent/40 dark:border-brand-accent/30 rounded-xl p-6 hover:border-brand-accent/60 dark:hover:border-brand-accent/50 transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-brand-dark dark:text-earth-50 mb-2">
                  Self-Service Tech Guides
                </h2>
                <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-3">
                  Need help with password resets, WiFi, printing, or email? Try our interactive step-by-step guides first-most problems can be solved in 10-15 minutes without waiting for staff help.
                </p>
                <div className="flex items-center gap-2 text-brand-accent dark:text-brand-accent-light font-medium">
                  Browse All Guides
                  <ArrowRight aria-hidden="true" className="w-4 h-4" />
                </div>
              </div>
              <div className="p-3 bg-brand-accent/20 dark:bg-brand-accent/30 rounded-xl flex-shrink-0">
                <HelpCircle aria-hidden="true" className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" />
              </div>
            </div>
          </div>
        </Link>

        {/* Bankruptcy Filing Search CTA */}
        <Link to="/legal/bankruptcy" className="block mb-8">
          <div className="bg-gradient-to-r from-sage-100/50 to-sage-50/30 dark:from-sage-900/20 dark:to-sage-800/10 border-2 border-sage-300/40 dark:border-sage-700/30 rounded-xl p-6 hover:border-sage-400/60 dark:hover:border-sage-600/50 transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-brand-dark dark:text-earth-50 mb-2">
                  Bankruptcy Filing Search
                </h2>
                <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-3">
                  Search recent federal bankruptcy filings for free. Powered by CourtListener and the RECAP Archive.
                </p>
                <div className="flex items-center gap-2 text-sage-700 dark:text-sage-400 font-medium">
                  Search Filings
                  <ArrowRight aria-hidden="true" className="w-4 h-4" />
                </div>
              </div>
              <div className="p-3 bg-sage-200/50 dark:bg-sage-800/30 rounded-xl flex-shrink-0">
                <Scale aria-hidden="true" className="w-6 h-6 text-sage-700 dark:text-sage-400" />
              </div>
            </div>
          </div>
        </Link>

        {/* Quick Access */}
        <div className="bg-brand-cream dark:bg-brand-surface/20 rounded-xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <ExternalLink aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light dark:text-brand-cream/70" />
            <h2 className="text-lg font-semibold text-brand-dark dark:text-earth-50">
              Quick Access to Tech Resources
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {quickAccessSections.map((section) => (
              <div
                key={section.title}
                className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700"
              >
                <div className="flex items-center gap-2 mb-3">
                  {sectionIconMap[section.title]}
                  <h3 className="font-medium text-brand-dark dark:text-earth-50">{section.title}</h3>
                </div>
                <ul className="space-y-2">
                  {(section.links || []).map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-brand-accent dark:text-brand-accent-light hover:text-brand-accent dark:hover:text-brand-accent flex items-center gap-1"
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
        <div className="border-b border-brand-border dark:border-earth-700 mb-6">
          <nav className="flex gap-6" role="tablist" aria-label="Tech support sections">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`tabpanel-${tab.id}`}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-earth-600 text-brand-accent dark:text-brand-accent-light'
                    : 'border-transparent text-brand-dark/70 dark:text-brand-cream/80 hover:text-brand-dark dark:hover:text-brand-border'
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
          <div id="tabpanel-resources" role="tabpanel" aria-labelledby="tab-resources">
            {/* Search */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700 mb-6">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" />
                  <input
                    type="text"
                    placeholder="Search tech resources..." aria-label="Search tech resources"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-brand-border dark:border-earth-700 rounded-xl bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Categories */}
            <div className="flex flex-wrap gap-2 mb-8">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(activeCategory === cat.id ? null : cat.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-colors ${
                    activeCategory === cat.id
                      ? 'bg-brand-accent text-white border-earth-600'
                      : 'bg-brand-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream/80 border-brand-border dark:border-earth-700 hover:border-earth-400'
                  }`}
                >
                  {cat.icon}
                  <span className="text-sm font-medium">{cat.label}</span>
                </button>
              ))}
            </div>

            {/* Computer Lab Info */}
            <div className="bg-brand-cream dark:bg-earth-800/20 border border-brand-border dark:border-earth-700 rounded-xl p-6 mb-8">
              <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">Public Computer Lab</h3>
              <p className="text-brand-accent dark:text-brand-accent-light text-sm mb-4">
                Free computer and internet access available during library hours. Sessions are limited to 2 hours when others are waiting.
              </p>
              <div className="flex flex-wrap gap-4 text-sm text-brand-accent dark:text-brand-accent-light">
                <span className="flex items-center gap-1">
                  <Monitor aria-hidden="true" className="w-4 h-4" /> 12 computers available
                </span>
                <span className="flex items-center gap-1">
                  <Printer aria-hidden="true" className="w-4 h-4" /> B&W printing: $0.10/page
                </span>
                <span className="flex items-center gap-1">
                  <Wifi aria-hidden="true" className="w-4 h-4" /> Free WiFi throughout building
                </span>
              </div>
            </div>

            {filteredResources.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {filteredResources.map((resource) => (
                  <a
                    key={resource.title}
                    href={resource.href}
                    className="block bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5 hover:border-brand-accent/40 transition-colors"
                  >
                    <h3 className="text-lg font-semibold text-brand-dark dark:text-earth-50 mb-2">{resource.title}</h3>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">{resource.description}</p>
                    <div className="flex items-center justify-between text-sm text-brand-dark/70 dark:text-brand-cream/80">
                      <span>{resource.format}</span>
                      <span>{resource.duration}</span>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Monitor aria-hidden="true" className="w-16 h-16 mx-auto text-brand-border dark:text-brand-cream/70 mb-4" />
                <h3 className="text-lg font-medium text-brand-dark dark:text-earth-50 mb-2">
                  No tech resources found
                </h3>
                <p className="text-brand-dark/70 dark:text-brand-cream/80">
                  Try adjusting your search or filters, or check back soon for new resources.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'classes' && (
          <div id="tabpanel-classes" role="tabpanel" aria-labelledby="tab-classes" className="space-y-4">
            <div className="bg-brand-cream dark:bg-brand-dark/20 border border-earth-200 dark:border-earth-800 rounded-xl p-4 mb-6">
              <p className="text-sm text-brand-dark dark:text-brand-accent-light/50">
                <strong>{t('techSupport.allClassesAreFree')}</strong> Registration is recommended but not required. Drop-ins welcome if space is available.
              </p>
            </div>

            {upcomingClasses.map((cls) => (
              <div
                key={cls.title}
                className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700"
              >
                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-lg text-brand-dark dark:text-earth-50">{cls.title}</h3>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        cls.level === 'Beginner'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                          : 'bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light'
                      }`}>
                        {cls.level}
                      </span>
                    </div>
                    <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-3">{cls.description}</p>
                    <div className="flex flex-wrap gap-4 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                      <span className="flex items-center gap-1">
                        <Calendar aria-hidden="true" className="w-4 h-4" />
                        {cls.date}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock aria-hidden="true" className="w-4 h-4" />
                        {cls.time}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin aria-hidden="true" className="w-4 h-4" />
                        {cls.location}
                      </span>
                    </div>
                  </div>
                  <button className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl text-sm font-medium transition-colors whitespace-nowrap">
                    Register
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'help' && (
          <div id="tabpanel-help" role="tabpanel" aria-labelledby="tab-help" className="grid md:grid-cols-3 gap-6">
            {techHelpOptions.map((option) => (
              <div
                key={option.title}
                className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 border border-brand-border dark:border-earth-700 text-center"
              >
                <div className="inline-flex p-3 bg-brand-cream dark:bg-earth-800/30 rounded-xl mb-4">
                  <div className="text-brand-accent dark:text-brand-accent-light">{helpOptionIconMap[option.title]}</div>
                </div>
                <h3 className="font-semibold text-lg text-brand-dark dark:text-earth-50 mb-2">{option.title}</h3>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4">{option.description}</p>
                <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70 space-y-1">
                  <p className="flex items-center justify-center gap-2">
                    <Clock aria-hidden="true" className="w-4 h-4" />
                    {option.schedule}
                  </p>
                  {option.location && (
                    <p className="flex items-center justify-center gap-2">
                      <MapPin aria-hidden="true" className="w-4 h-4" />
                      {option.location}
                    </p>
                  )}
                  {option.phone && (
                    <p className="flex items-center justify-center gap-2">
                      <Phone aria-hidden="true" className="w-4 h-4" />
                      {option.phone}
                    </p>
                  )}
                </div>
                <button className="mt-4 w-full px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl text-sm font-medium transition-colors">
                  {option.title === 'Tech Appointments' ? 'Book Appointment' : 'Learn More'}
                </button>
              </div>
            ))}
          </div>
        )}
    </StandardPageLayout>
  )
}
