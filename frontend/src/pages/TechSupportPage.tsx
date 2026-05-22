/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Monitor,
  Wifi,
  Smartphone,
  Laptop,
  HelpCircle,
  Search,
  BookOpen,
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import {
  getUpcomingClasses,
  getTechHelpOptions,
  getQuickAccessSections,
  getTechResources,
  getTechFacilities,
  TechClass,
  TechHelpOption,
  QuickAccessSection,
  TechResource,
  TechFacilitySection,
} from '@/api/tech-support-api'
import { useTranslation } from '@/i18n'
import TriageTiles from '@/components/tech-support/TriageTiles'
import TalkToAPerson from '@/components/tech-support/TalkToAPerson'
import FacilitiesSection from '@/components/tech-support/FacilitiesSection'
import ClassesSection from '@/components/tech-support/ClassesSection'
import ExternalResourcesSection from '@/components/tech-support/ExternalResourcesSection'

const categories = [
  { id: 'basics', label: 'Computer Basics', icon: <Monitor aria-hidden="true" className="w-4 h-4" /> },
  { id: 'internet', label: 'Internet & Email', icon: <Wifi aria-hidden="true" className="w-4 h-4" /> },
  { id: 'mobile', label: 'Smartphones & Tablets', icon: <Smartphone aria-hidden="true" className="w-4 h-4" /> },
  { id: 'safety', label: 'Online Safety', icon: <HelpCircle aria-hidden="true" className="w-4 h-4" /> },
  { id: 'apps', label: 'Productivity Apps', icon: <Laptop aria-hidden="true" className="w-4 h-4" /> },
]

/**
 * /tech — Tech Help triage launchpad.
 *
 * Structure (top-down):
 *   1. Page header (StandardPageLayout)
 *   2. Triage tiles (E1) — 4 large tap targets into /guides/*
 *   3. Talk-to-a-person block (I2) — always visible
 *   4. Resources section (search + categories + cards)
 *   5. Facilities (I6) — from /tech-support/facilities API
 *   6. Classes (I5) — demoted teaser linking to /events
 *   7. Outside resources (I5) — quieter external links grid
 *   8. Related Services
 */
export default function TechSupportPage(): React.ReactElement {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const [upcomingClasses, setUpcomingClasses] = useState<TechClass[]>([])
  const [techHelpOptions, setTechHelpOptions] = useState<TechHelpOption[]>([])
  const [quickAccessSections, setQuickAccessSections] = useState<QuickAccessSection[]>([])
  const [techResources, setTechResources] = useState<TechResource[]>([])
  const [facilities, setFacilities] = useState<TechFacilitySection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)
        const [classes, helpOptions, sections, resources, fac] = await Promise.all([
          getUpcomingClasses(),
          getTechHelpOptions(),
          getQuickAccessSections(),
          getTechResources(),
          getTechFacilities(),
        ])
        setUpcomingClasses(classes)
        setTechHelpOptions(helpOptions)
        setQuickAccessSections(sections)
        setTechResources(resources)
        setFacilities(fac)
      } catch (err: unknown) {
        setError('We had trouble loading some tech support information. Please try refreshing the page.')
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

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
      title={t('techSupport.pageTitle', 'Tech Help')}
      subtitle={t(
        'techSupport.pageSubtitle',
        'Common problems, fixed step-by-step. No appointment needed.',
      )}
      icon={Laptop}
      isLoading={loading}
    >
      {/* Error Alert */}
      {error && (
        <div className="bg-status-danger-50 dark:bg-status-danger-900/30 border border-status-danger-200 dark:border-status-danger-800 rounded-lg p-4 mb-6">
          <p className="text-status-danger-800 dark:text-status-danger-200">{error}</p>
        </div>
      )}

      {/* E1 — Triage tiles above the fold */}
      <TriageTiles />

      {/* I2 — Talk to a person block */}
      <TalkToAPerson options={techHelpOptions} />

      {/* Resources section (kept, moved out of tab) */}
      <section aria-labelledby="tech-resources-heading" className="mb-10">
        <h2
          id="tech-resources-heading"
          className="font-serif text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-4"
        >
          Resources
        </h2>

        {/* Search */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 mb-4">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              <input
                type="text"
                placeholder={t('placeholder.techSupport.searchTechResources')}
                aria-label={t('aria.techSupport.searchTechResources')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Categories */}
        <div
          className="flex flex-wrap gap-2 mb-6"
          role="group"
          aria-label={t('aria.techSupport.filterByCategory')}
        >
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

        {filteredResources.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {filteredResources.map((resource) => (
              <a
                key={resource.title}
                href={resource.href}
                className="block bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5 hover:border-lsc-rose/40 transition-colors"
              >
                <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50 mb-2">
                  {resource.title}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                  {resource.description}
                </p>
                <div className="flex items-center justify-between text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  <span>{resource.format}</span>
                  <span>{resource.duration}</span>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Monitor aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
            <h3 className="text-base font-medium text-lsc-dark dark:text-earth-50 mb-1">
              No tech resources found
            </h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              Try adjusting your search or filters.
            </p>
          </div>
        )}
      </section>

      {/* I6 — Facilities from API */}
      <FacilitiesSection sections={facilities} />

      {/* I5 — Demoted Classes */}
      <ClassesSection classes={upcomingClasses} />

      {/* I5 — Demoted external resources */}
      <ExternalResourcesSection sections={quickAccessSections} />

      {/* Related Services */}
      <section
        aria-labelledby="related-services-heading"
        className="mt-12 pt-8 border-t border-lsc-border dark:border-earth-700"
      >
        <h2
          id="related-services-heading"
          className="font-serif text-lg font-semibold text-lsc-dark dark:text-earth-50 mb-4"
        >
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
                  <h3 className="font-medium text-lsc-dark dark:text-earth-50 mb-1">
                    Free WiFi & Internet Access
                  </h3>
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
                  <h3 className="font-medium text-lsc-dark dark:text-earth-50 mb-1">
                    Self-Service Tech Guides
                  </h3>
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
                  <h3 className="font-medium text-lsc-dark dark:text-earth-50 mb-1">
                    Digital Resources & eBooks
                  </h3>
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
