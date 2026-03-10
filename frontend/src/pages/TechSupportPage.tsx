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
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { getUpcomingClasses, getTechHelpOptions, getQuickAccessSections, TechClass, TechHelpOption, QuickAccessSection } from '@/api/tech-support-api'

type TabId = 'resources' | 'classes' | 'help'

interface QuickLink {
  name: string
  url: string
}

interface QuickAccessSection {
  title: string
  icon: React.ReactNode
  links: QuickLink[]
}

interface TechResource {
  title: string
  description: string
  category: string
  format: string
  duration: string
  href: string
}

const techResourceCatalog: TechResource[] = [
  {
    title: 'Computer Basics: Getting Started',
    description: 'Learn to use a mouse, keyboard, desktop windows, and common settings at your own pace.',
    category: 'basics',
    format: 'Self-paced guide',
    duration: '20 min',
    href: '/tech-support?guide=computer-basics',
  },
  {
    title: 'Internet Safety Checklist',
    description: 'Simple steps to avoid scams, create stronger passwords, and protect your personal information online.',
    category: 'safety',
    format: 'Printable PDF',
    duration: '10 min',
    href: '/guides/scam-recognition',
  },
  {
    title: 'Email Essentials',
    description: 'Practice creating an email account, organizing inbox folders, and identifying suspicious messages.',
    category: 'internet',
    format: 'Interactive lesson',
    duration: '30 min',
    href: '/guides/email-account',
  },
  {
    title: 'Smartphone Basics for Android & iPhone',
    description: 'Get confident with app installs, notifications, photos, updates, and accessibility settings.',
    category: 'mobile',
    format: 'Video + worksheet',
    duration: '25 min',
    href: '/tech-support?guide=smartphone-basics',
  },
  {
    title: 'Job Search with Library Computers',
    description: 'Use browser bookmarks, cloud storage, and resume templates to streamline your applications.',
    category: 'apps',
    format: 'Step-by-step guide',
    duration: '35 min',
    href: '/tech-support?guide=job-search',
  },
  {
    title: 'Printing & Scanning Help',
    description: 'Find instructions for wireless printing, scan-to-email, and troubleshooting print queue issues.',
    category: 'apps',
    format: 'Quick reference',
    duration: '15 min',
    href: '/guides/library-card',
  },
]

const sectionIconMap: Record<string, React.ReactNode> = {
  'Internet & WiFi': <Wifi aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
  'Devices': <Laptop aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
  'Learning': <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
  'Printing & Scanning': <Printer aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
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
  const [activeTab, setActiveTab] = useState<TabId>('resources')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const [upcomingClasses, setUpcomingClasses] = useState<TechClass[]>([])
  const [techHelpOptions, setTechHelpOptions] = useState<TechHelpOption[]>([])
  const [quickAccessSections, setQuickAccessSections] = useState<QuickAccessSection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)
        const [classes, helpOptions, resources] = await Promise.all([
          getUpcomingClasses(),
          getTechHelpOptions(),
          getQuickAccessSections(),
        ])

        // Provide defaults if API returns empty
        setUpcomingClasses(classes.length > 0 ? classes : [
          {
            title: 'Computer Basics for Beginners',
            date: 'Mar 15, 2026',
            time: '2:00 PM',
            location: 'Main Meeting Room',
            level: 'Beginner',
            description: 'Learn essential computer skills including using a mouse, keyboard, and navigating Windows or macOS.',
          },
          {
            title: 'Email & Internet Safety',
            date: 'Mar 18, 2026',
            time: '3:00 PM',
            location: 'Computer Lab',
            level: 'Beginner',
            description: 'Set up email accounts and learn how to protect yourself from scams online.',
          },
          {
            title: 'Smartphone Essentials',
            date: 'Mar 22, 2026',
            time: '10:00 AM',
            location: 'Main Meeting Room',
            level: 'Beginner',
            description: 'Master your iPhone or Android with hands-on practice using apps, photos, and settings.',
          },
        ])

        setTechHelpOptions(helpOptions.length > 0 ? helpOptions : [
          {
            title: 'Drop-In Tech Help',
            description: 'Walk in without an appointment and get help from our friendly tech staff.',
            schedule: 'Mon–Fri 10 AM–5 PM, Sat 11 AM–3 PM',
            location: 'Computer Lab',
          },
          {
            title: 'Tech Appointments',
            description: 'Book a one-on-one session for personalized tech support.',
            schedule: 'By appointment',
            location: 'Tech Help Desk',
            phone: '(555) 555-0100',
          },
          {
            title: 'Tech Help Hotline',
            description: 'Call us with your tech questions.',
            schedule: 'Tue–Thu 2–4 PM',
            phone: '(555) 555-0101',
          },
        ])

        setQuickAccessSections(resources.length > 0 ? resources : [
          {
            title: 'Internet & WiFi',
            links: [
              { name: 'Connect to Library WiFi', url: '#' },
              { name: 'Troubleshoot Connection Issues', url: '#' },
              { name: 'WiFi Hotspot Info', url: '#' },
            ],
          },
          {
            title: 'Devices',
            links: [
              { name: 'Phone Setup Help', url: '#' },
              { name: 'Tablet & iPad Guide', url: '#' },
              { name: 'Laptop Basics', url: '#' },
            ],
          },
          {
            title: 'Learning',
            links: [
              { name: 'Free Online Courses', url: '#' },
              { name: 'LinkedIn Learning Access', url: '#' },
              { name: 'Job Search Resources', url: '#' },
            ],
          },
          {
            title: 'Printing & Scanning',
            links: [
              { name: 'Set Up Wireless Printing', url: '#' },
              { name: 'Check Print Jobs', url: '#' },
              { name: 'Scan Documents', url: '#' },
            ],
          },
        ])
      } catch (err: unknown) {
        setError('Failed to load some tech support information, but showing default resources')
        console.error('Error fetching tech support data:', err)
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

  const filteredResources = techResourceCatalog.filter((resource) => {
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
      subtitle="Free technology help, classes, and resources for all skill levels"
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
          <div className="bg-gradient-to-r from-lsc-orange/10 to-lsc-orange/5 dark:from-lsc-orange/20 dark:to-lsc-orange/10 border-2 border-lsc-orange/40 dark:border-lsc-orange/30 rounded-xl p-6 hover:border-lsc-orange/60 dark:hover:border-lsc-orange/50 transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-2">
                  Self-Service Tech Guides
                </h2>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
                  Need help with password resets, WiFi, printing, or email? Try our interactive step-by-step guides first-most problems can be solved in 10-15 minutes without waiting for staff help.
                </p>
                <div className="flex items-center gap-2 text-lsc-orange dark:text-lsc-orange-light font-medium">
                  Browse All Guides
                  <ArrowRight aria-hidden="true" className="w-4 h-4" />
                </div>
              </div>
              <div className="p-3 bg-lsc-orange/20 dark:bg-lsc-orange/30 rounded-xl flex-shrink-0">
                <HelpCircle aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
              </div>
            </div>
          </div>
        </Link>

        {/* Quick Access */}
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/70" />
            <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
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
        <div className="border-b border-lsc-border dark:border-earth-700 mb-6">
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

        {/* Tab Content */}
        {activeTab === 'resources' && (
          <div id="tabpanel-resources" role="tabpanel" aria-labelledby="tab-resources">
            {/* Search */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700 mb-6">
              <div className="flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
                  <input
                    type="text"
                    placeholder="Search tech resources..." aria-label="Search tech resources"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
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
                      ? 'bg-lsc-orange text-white border-earth-600'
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
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Public Computer Lab</h3>
              <p className="text-lsc-orange dark:text-lsc-orange-light text-sm mb-4">
                Free computer and internet access available during library hours. Sessions are limited to 2 hours when others are waiting.
              </p>
              <div className="flex flex-wrap gap-4 text-sm text-lsc-orange dark:text-lsc-orange-light">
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
                    className="block bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5 hover:border-lsc-orange/40 transition-colors"
                  >
                    <h3 className="text-lg font-semibold text-lsc-dark dark:text-earth-50 mb-2">{resource.title}</h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">{resource.description}</p>
                    <div className="flex items-center justify-between text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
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
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  Try adjusting your search or filters, or check back soon for new resources.
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'classes' && (
          <div id="tabpanel-classes" role="tabpanel" aria-labelledby="tab-classes" className="space-y-4">
            <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-earth-200 dark:border-earth-800 rounded-xl p-4 mb-6">
              <p className="text-sm text-lsc-dark dark:text-lsc-orange-light/50">
                <strong>All classes are free!</strong> Registration is recommended but not required. Drop-ins welcome if space is available.
              </p>
            </div>

            {upcomingClasses.map((cls) => (
              <div
                key={cls.title}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50">{cls.title}</h3>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        cls.level === 'Beginner'
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                          : 'bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light'
                      }`}>
                        {cls.level}
                      </span>
                    </div>
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">{cls.description}</p>
                    <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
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
                  <button className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors whitespace-nowrap">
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
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 text-center"
              >
                <div className="inline-flex p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl mb-4">
                  <div className="text-lsc-orange dark:text-lsc-orange-light">{helpOptionIconMap[option.title]}</div>
                </div>
                <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-2">{option.title}</h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">{option.description}</p>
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
                <button className="mt-4 w-full px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors">
                  {option.title === 'Tech Appointments' ? 'Book Appointment' : 'Learn More'}
                </button>
              </div>
            ))}
          </div>
        )}
    </StandardPageLayout>
  )
}
