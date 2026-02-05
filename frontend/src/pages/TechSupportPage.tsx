import { useState } from 'react'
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

const quickAccessSections: QuickAccessSection[] = [
  {
    title: 'Internet & WiFi',
    icon: <Wifi aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Free Library WiFi Info', url: '#' },
      { name: 'Low-Cost Internet Programs', url: '#' },
      { name: 'WiFi Hotspot Lending', url: '#' },
    ],
  },
  {
    title: 'Devices',
    icon: <Laptop aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Laptop Lending Program', url: '#' },
      { name: 'Tablet Borrowing', url: '#' },
      { name: 'E-Reader Checkout', url: '#' },
    ],
  },
  {
    title: 'Learning',
    icon: <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Northstar Digital Literacy', url: 'https://www.digitalliteracyassessment.org' },
      { name: 'GCFGlobal Free Learning', url: 'https://edu.gcfglobal.org' },
      { name: 'LinkedIn Learning', url: '#' },
    ],
  },
  {
    title: 'Printing & Scanning',
    icon: <Printer aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Print from Home', url: '#' },
      { name: 'Scanning Services', url: '#' },
      { name: 'Fax Services', url: '#' },
    ],
  },
]

const categories = [
  { id: 'basics', label: 'Computer Basics', icon: <Monitor aria-hidden="true" className="w-4 h-4" /> },
  { id: 'internet', label: 'Internet & Email', icon: <Wifi aria-hidden="true" className="w-4 h-4" /> },
  { id: 'mobile', label: 'Smartphones & Tablets', icon: <Smartphone aria-hidden="true" className="w-4 h-4" /> },
  { id: 'safety', label: 'Online Safety', icon: <HelpCircle aria-hidden="true" className="w-4 h-4" /> },
  { id: 'apps', label: 'Productivity Apps', icon: <Laptop aria-hidden="true" className="w-4 h-4" /> },
]

const upcomingClasses = [
  {
    title: 'Computer Basics for Beginners',
    date: 'Every Tuesday',
    time: '10:00 AM - 12:00 PM',
    location: 'Library Computer Lab',
    level: 'Beginner',
    description: 'Learn mouse, keyboard, and basic computer navigation.',
  },
  {
    title: 'Introduction to Email',
    date: 'Every Wednesday',
    time: '2:00 PM - 3:30 PM',
    location: 'Library Computer Lab',
    level: 'Beginner',
    description: 'Set up and use email effectively and safely.',
  },
  {
    title: 'Smartphone Basics',
    date: 'Every Thursday',
    time: '6:00 PM - 7:30 PM',
    location: 'Meeting Room A',
    level: 'Beginner',
    description: 'Get the most out of your iPhone or Android device.',
  },
  {
    title: 'Online Safety & Security',
    date: 'First Saturday of Month',
    time: '10:00 AM - 12:00 PM',
    location: 'Library Computer Lab',
    level: 'All Levels',
    description: 'Protect yourself from scams, phishing, and identity theft.',
  },
]

const techHelpOptions = [
  {
    title: 'Drop-In Tech Help',
    icon: <HelpCircle aria-hidden="true" className="w-6 h-6" />,
    description: 'Get one-on-one help with your technology questions. No appointment needed!',
    schedule: 'Mon, Wed, Fri: 2 PM - 4 PM',
    location: 'Library Reference Desk',
  },
  {
    title: 'Tech Appointments',
    icon: <Calendar aria-hidden="true" className="w-6 h-6" />,
    description: 'Book a 30-minute session with a tech volunteer for personalized help.',
    schedule: 'By appointment',
    location: 'Library Computer Lab',
  },
  {
    title: 'Tech Help Hotline',
    icon: <Phone aria-hidden="true" className="w-6 h-6" />,
    description: 'Call for quick tech questions or to schedule an appointment.',
    schedule: 'Mon-Fri: 9 AM - 5 PM',
    phone: '(555) 123-4567 ext. 5',
  },
]

export default function TechSupportPage(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<TabId>('resources')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'resources', label: 'Tech Resources', icon: <Monitor aria-hidden="true" className="w-4 h-4" /> },
    { id: 'classes', label: 'Classes & Workshops', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
    { id: 'help', label: 'Get Help', icon: <HelpCircle aria-hidden="true" className="w-4 h-4" /> },
  ]

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <Monitor aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                Tech Support Center
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                Free technology help, classes, and resources for all skill levels
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Interactive Guides CTA */}
        <Link to="/tech-support" className="block mb-8">
          <div className="bg-gradient-to-r from-lsc-orange/10 to-lsc-orange/5 dark:from-lsc-orange/20 dark:to-lsc-orange/10 border-2 border-lsc-orange/40 dark:border-lsc-orange/30 rounded-2xl p-6 hover:border-lsc-orange/60 dark:hover:border-lsc-orange/50 transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-lsc-dark dark:text-earth-50 mb-2">
                  Self-Service Tech Guides
                </h2>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
                  Need help with password resets, WiFi, printing, or email? Try our interactive step-by-step guides first—most problems can be solved in 10-15 minutes without waiting for staff help.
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
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-2xl p-6 mb-8">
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
                    className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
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
                      ? 'bg-lsc-orange text-white border-lsc-600'
                      : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream/80 border-lsc-border dark:border-earth-700 hover:border-lsc-400'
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

            {/* Empty State */}
            <div className="text-center py-16">
              <Monitor aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
              <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                No tech resources found
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Try adjusting your search or filters, or check back soon for new resources.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'classes' && (
          <div id="tabpanel-classes" role="tabpanel" aria-labelledby="tab-classes" className="space-y-4">
            <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-200 dark:border-lsc-800 rounded-xl p-4 mb-6">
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
                          : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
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
                  <button className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl text-sm font-medium transition-colors whitespace-nowrap">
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
                  <div className="text-lsc-orange dark:text-lsc-orange-light">{option.icon}</div>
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
                <button className="mt-4 w-full px-4 py-2 bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl text-sm font-medium transition-colors">
                  {option.title === 'Tech Appointments' ? 'Book Appointment' : 'Learn More'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
