/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import { useState, useEffect, useRef, useCallback } from 'react'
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
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { getUpcomingClasses, getTechHelpOptions, getQuickAccessSections, getTechResources, TechClass, TechHelpOption, QuickAccessSection, TechResource } from '@/api/tech-support-api'
import { useTranslation} from '@/i18n'

type TabId = 'resources' | 'classes' | 'help'

const sectionIconMap: Record<string, React.ReactNode> = {
  'Internet & WiFi': <Wifi aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />,
  'Devices': <Laptop aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />,
  'Learning': <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />,
  'Printing & Scanning': <Printer aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />,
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

  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, idx: number, tabsList: { id: TabId }[]) => {
      let nextIdx: number | null = null
      if (e.key === 'ArrowRight') {
        nextIdx = (idx + 1) % tabsList.length
      } else if (e.key === 'ArrowLeft') {
        nextIdx = (idx - 1 + tabsList.length) % tabsList.length
      } else if (e.key === 'Home') {
        nextIdx = 0
      } else if (e.key === 'End') {
        nextIdx = tabsList.length - 1
      }
      if (nextIdx !== null) {
        const target = tabsList[nextIdx]
        if (target) {
          e.preventDefault()
          setActiveTab(target.id)
          tabRefs.current[nextIdx]?.focus()
        }
      }
    },
    [setActiveTab],
  )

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
          <div className="bg-status-danger-50 dark:bg-status-danger-900/30 border border-status-danger-200 dark:border-status-danger-800 rounded-lg p-4 mb-6">
            <p className="text-status-danger-800 dark:text-status-danger-200">{error}</p>
          </div>
        )}
        {/* Interactive Guides CTA */}
        <Link to="/guides" className="block mb-8">
          <div className="bg-gradient-to-r from-lsc-rose/10 to-lsc-rose/5 dark:from-lsc-rose/20 dark:to-lsc-rose/10 border-2 border-lsc-rose/40 dark:border-lsc-rose/30 rounded-xl p-6 hover:border-lsc-rose/60 dark:hover:border-lsc-rose/50 transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50 mb-2">
                  Self-Service Tech Guides
                </h2>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                  Need help with password resets, WiFi, printing, or email? Try our interactive step-by-step guides first-most problems can be solved in 10-15 minutes without waiting for staff help.
                </p>
                <div className="flex items-center gap-2 text-lsc-rose dark:text-lsc-rose-light font-medium">
                  Browse All Guides
                  <ArrowRight aria-hidden="true" className="w-4 h-4" />
                </div>
              </div>
              <div className="p-3 bg-lsc-rose/20 dark:bg-lsc-rose/30 rounded-xl flex-shrink-0">
                <HelpCircle aria-hidden="true" className="w-6 h-6 text-lsc-rose dark:text-lsc-rose-light" />
              </div>
            </div>
          </div>
        </Link>

        {/* Quick Access */}
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light dark:text-lsc-cream/70" />
            <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50">
              Quick Access to Tech Resources
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {quickAccessSections.map((section) => (
              <div
                key={section.title}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex items-center gap-2 mb-3">
                  {sectionIconMap[section.title]}
                  <h3 className="font-medium text-lsc-dark dark:text-earth-50">{section.title}</h3>
                </div>
                <ul className="space-y-2">
                  {(section.links || []).map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-earth-700 dark:text-lsc-cream underline hover:text-earth-900 dark:hover:text-white flex items-center gap-1"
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
        <div className="border-b border-lsc-border dark:border-earth-700 mb-6">
          <nav className="flex gap-6" role="tablist" aria-label={t('aria.techSupport.techSupportSections')}>
            {tabs.map((tab, idx) => (
              <button
                key={tab.id}
                ref={(el) => { tabRefs.current[idx] = el }}
                id={`tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx, tabs)}
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`tabpanel-${tab.id}`}
                tabIndex={activeTab === tab.id ? 0 : -1}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-earth-600 text-earth-700 dark:text-lsc-cream font-semibold'
                    : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-border'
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
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 mb-6">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                  <input
                    type="text"
                    placeholder={t('placeholder.techSupport.searchTechResources')} aria-label={t('aria.techSupport.searchTechResources')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Categories */}
            <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label={t('aria.techSupport.filterByCategory')}>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(activeCategory === cat.id ? null : cat.id)}
                  aria-pressed={activeCategory === cat.id}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-colors ${
                    activeCategory === cat.id
                      ? 'bg-lsc-rose text-white border-earth-600'
                      : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream/80 border-lsc-border dark:border-earth-700 hover:border-earth-400'
                  }`}
                >
                  {cat.icon}
                  <span className="text-sm font-medium">{cat.label}</span>
                </button>
              ))}
            </div>

            {/* Computer Lab Info */}
            <div className="bg-lsc-cream dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl p-6 mb-8">
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Public Computer Lab</h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-4">
                Free computer and internet access available during library hours. Sessions are limited to 2 hours when others are waiting.
              </p>
              <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                <span className="flex items-center gap-1">
                  <Monitor aria-hidden="true" className="w-4 h-4" /> 12 computers available
                </span>
                <span className="flex items-center gap-1">
                  <Printer aria-hidden="true" className="w-4 h-4" /> B&W printing: $0.10/page
                </span>
                <span className="flex items-center gap-1">
                  <Printer aria-hidden="true" className="w-4 h-4" /> Color printing: $0.25/page
                </span>
                <span className="flex items-center gap-1">
                  <Wifi aria-hidden="true" className="w-4 h-4" /> Free WiFi throughout building
                </span>
              </div>
            </div>

            {/* Printer Locations */}
            <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 mb-8">
              <div className="flex items-center gap-2 mb-4">
                <Printer aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />
                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Printer Locations</h3>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 mb-4">
                <div className="bg-lsc-cream dark:bg-earth-800/30 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin aria-hidden="true" className="w-4 h-4 text-lsc-rose dark:text-lsc-rose-light" />
                    <h4 className="font-medium text-sm text-lsc-dark dark:text-lsc-cream">Main Floor Computer Lab</h4>
                  </div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">B&W and color printing available. Use library computers or bring your own device via WiFi.</p>
                </div>
                <div className="bg-lsc-cream dark:bg-earth-800/30 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin aria-hidden="true" className="w-4 h-4 text-lsc-rose dark:text-lsc-rose-light" />
                    <h4 className="font-medium text-sm text-lsc-dark dark:text-lsc-cream">Second Floor Reference Area</h4>
                  </div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">B&W printing only.</p>
                </div>
              </div>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                Bring your own device or use a library computer. Staff can help at any service desk.
              </p>
            </div>

            {filteredResources.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {filteredResources.map((resource) => (
                  <a
                    key={resource.title}
                    href={resource.href}
                    className="block bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5 hover:border-lsc-rose/40 transition-colors"
                  >
                    <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50 mb-2">{resource.title}</h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{resource.description}</p>
                    <div className="flex items-center justify-between text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      <span>{resource.format}</span>
                      <span>{resource.duration}</span>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Monitor aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
                <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                  No tech resources found
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  Try adjusting your search or filters, or check back soon for new resources.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'classes' && (
          <div id="tabpanel-classes" role="tabpanel" aria-labelledby="tab-classes" className="space-y-4">
            <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-800 rounded-xl p-4 mb-6">
              <p className="text-sm text-lsc-dark dark:text-lsc-rose-light/50">
                <strong>{t('techSupport.allClassesAreFree')}</strong> Registration is recommended but not required. Drop-ins welcome if space is available.
              </p>
            </div>

            {upcomingClasses.length > 0 ? (
              <div className="space-y-4">
                {upcomingClasses.map((cls) => (
                  <div
                    key={cls.title}
                    className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                  >
                    <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-earth-50">{cls.title}</h3>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            cls.level === 'Beginner'
                              ? 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-400'
                              : 'bg-earth-100 dark:bg-earth-800/30 text-lsc-rose dark:text-lsc-rose-light'
                          }`}>
                            {cls.level}
                          </span>
                        </div>
                        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{cls.description}</p>
                        <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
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
                      <Link to="/events" className="px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl text-sm font-medium transition-colors whitespace-nowrap inline-block text-center">
                        Register
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Users aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
                <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                  No upcoming classes or workshops
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  Check back soon for new tech classes and workshops!
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'help' && (
          <div id="tabpanel-help" role="tabpanel" aria-labelledby="tab-help">
            {techHelpOptions.length > 0 ? (
              <div className="grid md:grid-cols-3 gap-6">
                {techHelpOptions.map((option) => (
                  <div
                    key={option.title}
                    className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 text-center"
                  >
                    <div className="inline-flex p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl mb-4">
                      <div className="text-lsc-rose dark:text-lsc-rose-light">{helpOptionIconMap[option.title]}</div>
                    </div>
                    <h3 className="font-serif font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-2">{option.title}</h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">{option.description}</p>
                    <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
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
                    {option.title === 'Tech Help Hotline' && option.phone ? (
                      <a href={`tel:${option.phone.replace(/[^\d+]/g, '')}`} className="mt-4 w-full px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl text-sm font-medium transition-colors block text-center">
                        Call Now
                      </a>
                    ) : (
                      <Link to={option.title === 'Tech Appointments' ? '/events' : '/guides'} className="mt-4 w-full px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-xl text-sm font-medium transition-colors block text-center" aria-label={`Learn more about ${option.title}`}>
                        {option.title === 'Tech Appointments' ? 'Book Appointment' : 'Learn More'}
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <HelpCircle aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
                <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                  No help options available
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                  Please check back soon or contact us for assistance.
                </p>
              </div>
            )}
          </div>
        )}
        {/* Related Services */}
        <section aria-labelledby="related-services-heading" className="mt-12 pt-8 border-t border-lsc-border dark:border-earth-700">
          <h2 id="related-services-heading" className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50 mb-4">
            Related Services
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            <Link to="/wifi" className="block">
              <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5 hover:border-sage-400/60 dark:hover:border-sage-600/50 transition-colors">
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-sage-100 dark:bg-sage-900/30 rounded-lg flex-shrink-0">
                    <Wifi aria-hidden="true" className="w-5 h-5 text-sage-700 dark:text-sage-400" />
                  </div>
                  <div>
                    <h3 className="font-medium text-lsc-dark dark:text-earth-50 mb-1">Free WiFi & Internet Access</h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      Connect to free WiFi throughout the library. Get connection details, hotspot lending info, and more.
                    </p>
                  </div>
                </div>
              </div>
            </Link>
            <Link to="/guides" className="block">
              <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5 hover:border-sage-400/60 dark:hover:border-sage-600/50 transition-colors">
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-sage-100 dark:bg-sage-900/30 rounded-lg flex-shrink-0">
                    <BookOpen aria-hidden="true" className="w-5 h-5 text-sage-700 dark:text-sage-400" />
                  </div>
                  <div>
                    <h3 className="font-medium text-lsc-dark dark:text-earth-50 mb-1">Self-Service Tech Guides</h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      Step-by-step guides for passwords, printing, email setup, and common tech tasks.
                    </p>
                  </div>
                </div>
              </div>
            </Link>
            <Link to="/digital" className="block">
              <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-5 hover:border-sage-400/60 dark:hover:border-sage-600/50 transition-colors">
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-sage-100 dark:bg-sage-900/30 rounded-lg flex-shrink-0">
                    <Monitor aria-hidden="true" className="w-5 h-5 text-sage-700 dark:text-sage-400" />
                  </div>
                  <div>
                    <h3 className="font-medium text-lsc-dark dark:text-earth-50 mb-1">Digital Resources & eBooks</h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      Access eBooks, databases, streaming services, and other digital resources with your library card.
                    </p>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </section>
    </StandardPageLayout>
  )
}
