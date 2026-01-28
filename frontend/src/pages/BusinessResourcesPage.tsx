import { useState } from 'react'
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
  CreditCard,
  Calculator,
  Lightbulb,
  Users2,
  Loader2,
} from 'lucide-react'
import { getEvents, type Event } from '@/services/api'
import RegistrationModal from '@/components/RegistrationModal'

type TabId = 'databases' | 'career' | 'smallbiz' | 'financial' | 'facilities'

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

const quickAccessSections: QuickAccessSection[] = [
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
    title: 'State Resources',
    icon: <Building2 className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Ontario Business Registry', url: 'https://www.ontario.ca/page/business' },
      { name: 'Small Business Enterprise Centre', url: 'https://www.ontario.ca/page/small-business-enterprise-centre' },
      { name: 'Canada Business Network', url: 'https://canadabusiness.ca' },
    ],
  },
  {
    title: 'Learning & Training',
    icon: <GraduationCap aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'LinkedIn Learning (Library Access)', url: '#' },
      { name: 'Coursera for Business', url: 'https://www.coursera.org/business' },
      { name: 'Google Digital Garage', url: 'https://learndigital.withgoogle.com/digitalgarage' },
    ],
  },
  {
    title: 'Market Research',
    icon: <TrendingUp aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Census Business Builder', url: 'https://www.census.gov/data/data-tools/cbb.html' },
      { name: 'Statistics Canada', url: 'https://www.statcan.gc.ca' },
      { name: 'IBISWorld (Library Access)', url: '#' },
    ],
  },
]

// Research Databases
const researchDatabases: ResourceCard[] = [
  {
    title: 'Reference USA',
    description: 'Comprehensive database of U.S. businesses and consumers. Find company profiles, executive contacts, and market data for prospecting, competitive analysis, and job searching.',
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
    description: 'Small Business Development Center resources including business plan templates, financial calculators, and startup guides from our regional SBDC partner.',
    icon: <Lightbulb aria-hidden="true" className="w-6 h-6" />,
    features: ['Business plan templates', 'Financial tools', 'Startup guides', 'Mentorship info'],
    access: 'free',
    url: '#',
  },
  {
    title: 'IBISWorld Industry Reports',
    description: 'Detailed industry analysis reports covering market size, growth trends, competition, and key success factors for thousands of industries.',
    icon: <TrendingUp aria-hidden="true" className="w-6 h-6" />,
    features: ['Industry analysis', 'Market trends', 'Competitive landscape', 'Forecasts'],
    access: 'in-library',
    url: '#',
  },
  {
    title: 'Mergent Online',
    description: 'Global business and financial information on public and private companies including annual reports, financials, and company histories.',
    icon: <Building2 className="w-6 h-6" />,
    features: ['Company financials', 'Annual reports', 'Bond data', 'Global coverage'],
    access: 'library-card',
    url: '#',
  },
  {
    title: 'Demographics Now',
    description: 'Location-based demographic data, consumer spending patterns, and market segmentation tools for site selection and market analysis.',
    icon: <MapPin aria-hidden="true" className="w-6 h-6" />,
    features: ['Demographic data', 'Consumer spending', 'Market segments', 'Site selection'],
    access: 'in-library',
    url: '#',
  },
]

// Career Services
const careerServices: ResourceCard[] = [
  {
    title: 'Resume Writing Assistance',
    description: 'Get personalized help crafting a professional resume. Our trained staff can review your resume, suggest improvements, and help you tailor it for specific positions.',
    icon: <FileText aria-hidden="true" className="w-6 h-6" />,
    features: ['One-on-one consultations', 'Template library', 'ATS optimization tips', 'Cover letter help'],
    access: 'free',
  },
  {
    title: 'Job Search Databases',
    description: 'Access premium job boards and employment resources. Search thousands of job listings, set up alerts, and research potential employers.',
    icon: <Briefcase aria-hidden="true" className="w-6 h-6" />,
    features: ['Indeed access', 'LinkedIn Premium trials', 'Indeed Hire', 'Government job boards'],
    access: 'in-library',
    url: '#',
  },
  {
    title: 'Interview Preparation',
    description: 'Practice makes perfect. Use our interview prep resources including mock interview guides, common questions by industry, and video practice tools.',
    icon: <Users aria-hidden="true" className="w-6 h-6" />,
    features: ['Mock interview guides', 'Industry-specific questions', 'Video practice room', 'Feedback sessions'],
    access: 'free',
  },
  {
    title: 'LinkedIn Learning',
    description: 'Free access to thousands of online courses covering business skills, software, and professional development. Earn certificates to boost your resume.',
    icon: <GraduationCap aria-hidden="true" className="w-6 h-6" />,
    features: ['16,000+ courses', 'Certificates', 'Skill assessments', 'Learning paths'],
    access: 'library-card',
    url: '#',
  },
  {
    title: 'Career Counseling',
    description: 'Schedule a session with our career services coordinator for personalized guidance on career transitions, skill development, and job search strategies.',
    icon: <Target aria-hidden="true" className="w-6 h-6" />,
    features: ['Career assessment', 'Skill gap analysis', 'Job market insights', 'Networking tips'],
    access: 'free',
  },
  {
    title: 'Professional Attire Closet',
    description: 'Need professional clothing for an interview? Borrow business attire from our community closet at no cost. Available in various sizes.',
    icon: <Award aria-hidden="true" className="w-6 h-6" />,
    features: ['Business suits', 'Dress shirts', 'Accessories', 'All sizes available'],
    access: 'free',
  },
]

// Small Business Support
const smallBusinessSupport: ResourceCard[] = [
  {
    title: 'Business Plan Templates',
    description: 'Comprehensive business plan templates and guides to help you structure your ideas, plan your finances, and present to investors or lenders.',
    icon: <FileText aria-hidden="true" className="w-6 h-6" />,
    features: ['Multiple formats', 'Financial projections', 'Marketing sections', 'Executive summary guides'],
    access: 'free',
    url: '#',
  },
  {
    title: 'Market Research Tools',
    description: 'Access tools and databases to research your target market, analyze competitors, and identify opportunities in your industry.',
    icon: <TrendingUp aria-hidden="true" className="w-6 h-6" />,
    features: ['Competitor analysis', 'Market sizing', 'Customer demographics', 'Industry trends'],
    access: 'library-card',
  },
  {
    title: 'Business Licensing Guide',
    description: 'Navigate the licensing process with our comprehensive guide covering local, provincial, and federal business registration requirements.',
    icon: <Scale aria-hidden="true" className="w-6 h-6" />,
    features: ['License checklist', 'Permit requirements', 'Registration links', 'Fee schedules'],
    access: 'free',
    url: '#',
  },
  {
    title: 'SCORE Mentorship',
    description: 'Connect with experienced business mentors through SCORE. Get free, confidential advice from volunteers with real-world business experience.',
    icon: <Users2 className="w-6 h-6" />,
    features: ['One-on-one mentoring', 'Industry experts', 'Ongoing support', 'Workshop access'],
    access: 'free',
    url: 'https://www.score.org',
  },
  {
    title: 'Funding Resources',
    description: 'Explore funding options including grants, loans, and investor resources. Learn about SBA loans, microloans, and crowdfunding platforms.',
    icon: <DollarSign aria-hidden="true" className="w-6 h-6" />,
    features: ['Grant databases', 'SBA loan info', 'Microloan programs', 'Investor guides'],
    access: 'free',
  },
  {
    title: 'Marketing Toolkit',
    description: 'Free marketing resources including social media guides, email marketing templates, and branding basics for small businesses.',
    icon: <Megaphone aria-hidden="true" className="w-6 h-6" />,
    features: ['Social media guides', 'Email templates', 'Branding basics', 'Marketing calendar'],
    access: 'free',
    url: '#',
  },
]

// Financial Literacy
const financialLiteracy: ResourceCard[] = [
  {
    title: 'Tax Preparation Resources',
    description: 'Free tax preparation assistance through VITA (Volunteer Income Tax Assistance) and access to tax preparation software during tax season.',
    icon: <Calculator aria-hidden="true" className="w-6 h-6" />,
    features: ['VITA assistance', 'Tax software access', 'Deduction guides', 'Self-employment help'],
    access: 'free',
  },
  {
    title: 'Budgeting Tools & Workshops',
    description: 'Learn to manage your money with budgeting workshops, online tools, and one-on-one financial coaching sessions.',
    icon: <PiggyBank aria-hidden="true" className="w-6 h-6" />,
    features: ['Budget templates', 'Expense tracking', 'Savings strategies', 'Debt management'],
    access: 'free',
  },
  {
    title: 'Investment Basics',
    description: 'Educational resources on investing fundamentals including retirement accounts, stocks, bonds, and building long-term wealth.',
    icon: <TrendingUp aria-hidden="true" className="w-6 h-6" />,
    features: ['Investment guides', 'Retirement planning', 'Risk assessment', 'Online courses'],
    access: 'library-card',
  },
  {
    title: 'Credit Building Program',
    description: 'Understand and improve your credit score. Access credit reports, learn credit-building strategies, and get dispute assistance.',
    icon: <CreditCard aria-hidden="true" className="w-6 h-6" />,
    features: ['Free credit reports', 'Score improvement tips', 'Dispute assistance', 'Identity protection'],
    access: 'free',
  },
  {
    title: 'Small Business Accounting',
    description: 'Resources for small business financial management including bookkeeping basics, QuickBooks training, and cash flow management.',
    icon: <Settings aria-hidden="true" className="w-6 h-6" />,
    features: ['Bookkeeping guides', 'QuickBooks training', 'Invoice templates', 'Cash flow tools'],
    access: 'free',
  },
  {
    title: 'Homebuyer Education',
    description: 'First-time homebuyer resources including mortgage basics, down payment assistance programs, and homebuyer education certificates.',
    icon: <Landmark aria-hidden="true" className="w-6 h-6" />,
    features: ['Mortgage calculators', 'Assistance programs', 'HUD-approved courses', 'Closing cost guides'],
    access: 'free',
  },
]

// Meeting Rooms & Technology
const facilities = [
  {
    name: 'Conference Room A',
    capacity: '12 people',
    equipment: ['75" Display', 'Video conferencing', 'Whiteboard', 'Phone'],
    hourlyRate: 'Free (2hr max)',
    features: 'Ideal for team meetings, presentations, and client consultations.',
  },
  {
    name: 'Conference Room B',
    capacity: '8 people',
    equipment: ['55" Display', 'Whiteboard', 'Speakerphone'],
    hourlyRate: 'Free (2hr max)',
    features: 'Perfect for small group meetings and interviews.',
  },
  {
    name: 'Private Study Room',
    capacity: '4 people',
    equipment: ['Monitor hookup', 'Power outlets'],
    hourlyRate: 'Free (2hr max)',
    features: 'Quiet space for focused work or small discussions.',
  },
  {
    name: 'Business Computer Lab',
    capacity: '10 workstations',
    equipment: ['High-speed internet', 'Microsoft Office', 'Adobe Suite', 'Business software'],
    hourlyRate: 'Free',
    features: 'Dedicated computers with business software for job searching, business planning, and document creation.',
  },
]

const technology = [
  {
    name: 'Printing & Copying',
    description: 'Black & white and color printing available. Volume discounts for business customers.',
    pricing: 'B&W: $0.10/page | Color: $0.25/page',
    icon: <Printer aria-hidden="true" className="w-5 h-5" />,
  },
  {
    name: 'Scanning',
    description: 'Scan documents to email, USB, or cloud storage. OCR available for text recognition.',
    pricing: 'Free',
    icon: <Monitor aria-hidden="true" className="w-5 h-5" />,
  },
  {
    name: 'Fax Services',
    description: 'Send and receive faxes. Cover sheets provided.',
    pricing: 'Local: $1 | Long distance: $2 | Incoming: $0.50/page',
    icon: <Phone aria-hidden="true" className="w-5 h-5" />,
  },
  {
    name: 'Notary Services',
    description: 'Notary public available by appointment for business documents.',
    pricing: 'Free for basic notarization',
    icon: <FileText aria-hidden="true" className="w-5 h-5" />,
  },
]

const localPartners = [
  {
    name: 'Little Schitt Creek Chamber of Commerce',
    description: 'Local business networking, advocacy, and community events',
    address: '456 Commerce Way',
    phone: '(613) 555-2345',
    services: ['Networking events', 'Business directory', 'Advocacy'],
  },
  {
    name: 'Small Business Development Center',
    description: 'Free business counseling, workshops, and training programs',
    address: '789 Enterprise Blvd',
    phone: '(613) 555-3456',
    services: ['Free counseling', 'Workshops', 'Loan assistance'],
  },
  {
    name: 'Economic Development Office',
    description: 'Grants, incentives, and business attraction programs',
    address: '123 Main Street, Suite 200',
    phone: '(613) 555-4567',
    services: ['Grant programs', 'Tax incentives', 'Site selection'],
  },
  {
    name: 'Workforce Development Board',
    description: 'Employment services, training programs, and hiring incentives',
    address: '300 Employment Circle',
    phone: '(613) 555-5678',
    services: ['Job training', 'Hiring programs', 'Skill assessments'],
  },
]

// Workshops are now fetched dynamically from the events API

function getAccessBadge(access: 'free' | 'library-card' | 'in-library') {
  switch (access) {
    case 'free':
      return (
        <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded text-xs font-medium">
          Free Access
        </span>
      )
    case 'library-card':
      return (
        <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded text-xs font-medium">
          Library Card Required
        </span>
      )
    case 'in-library':
      return (
        <span className="px-2 py-1 bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-orange dark:text-lsc-orange-light rounded text-xs font-medium">
          In-Library Only
        </span>
      )
  }
}

export default function BusinessResourcesPage(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<TabId>('databases')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)

  // Fetch business workshops from the events API
  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['events', 'business'],
    queryFn: () => getEvents({ category: 'Business', upcoming: true, per_page: 10 }),
  })

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'databases', label: 'Research Databases', icon: <Database aria-hidden="true" className="w-4 h-4" /> },
    { id: 'career', label: 'Career Services', icon: <Briefcase aria-hidden="true" className="w-4 h-4" /> },
    { id: 'smallbiz', label: 'Small Business', icon: <Rocket aria-hidden="true" className="w-4 h-4" /> },
    { id: 'financial', label: 'Financial Literacy', icon: <PiggyBank aria-hidden="true" className="w-4 h-4" /> },
    { id: 'facilities', label: 'Rooms & Tech', icon: <Monitor aria-hidden="true" className="w-4 h-4" /> },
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
          <p className="text-lsc-dark/60 dark:text-lsc-cream/80">No resources match your search.</p>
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
              <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-2xl text-lsc-orange dark:text-lsc-orange-light">
                {resource.icon}
              </div>
              {getAccessBadge(resource.access)}
            </div>
            <h3 className="font-semibold text-lsc-dark dark:text-earth-50 mb-2">{resource.title}</h3>
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-4 flex-grow">{resource.description}</p>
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
                className="w-full px-4 py-2 bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl text-sm font-medium transition-colors text-center flex items-center justify-center gap-2"
              >
                Access Resource
                <ExternalLink aria-hidden="true" className="w-4 h-4" />
              </a>
            )}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <Building2 className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                Business Resource Center
              </h1>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
                Free resources, support, and training for small business owners, entrepreneurs, and job seekers
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Quick Access */}
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-2xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/50" />
            <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
              Quick Access to Business Resources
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
        <div className="border-b border-lsc-border dark:border-earth-700 mb-6 overflow-x-auto">
          <nav className="flex gap-4 min-w-max">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-lsc-600 text-lsc-orange dark:text-lsc-orange-light'
                    : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-border'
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
              placeholder="Search resources..."
              aria-label="Search resources"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-2xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 dark:placeholder-lsc-cream/60 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'databases' && (
          <div>
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6 mb-8">
              <h3 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">Need Help Getting Started?</h3>
              <p className="text-blue-700 dark:text-blue-300 text-sm">
                Our reference librarians can help you navigate these databases and find the information you need.
                Stop by the reference desk or call (613) 555-1234 for assistance.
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
                Call (613) 555-1234 or stop by the reference desk to schedule.
              </p>
            </div>
            <ResourceGrid resources={careerServices} />
          </div>
        )}

        {activeTab === 'smallbiz' && (
          <div>
            <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-200 dark:border-lsc-800 rounded-xl p-6 mb-8">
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
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-4">{partner.description}</p>
                  <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1 mb-4">
                    <p className="flex items-center gap-2">
                      <MapPin aria-hidden="true" className="w-4 h-4" />
                      {partner.address}
                    </p>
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
              <h3 className="font-semibold text-green-800 dark:text-green-200 mb-2">Free Tax Preparation (VITA)</h3>
              <p className="text-green-700 dark:text-green-300 text-sm">
                Volunteer Income Tax Assistance available February 1 - April 15. Free tax preparation for qualifying individuals.
                Appointments required - call (613) 555-1234 starting January 15.
              </p>
            </div>
            <ResourceGrid resources={financialLiteracy} />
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
              {facilities.map((room) => (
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
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-3">{room.features}</p>
                  <div className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                    <Users aria-hidden="true" className="w-4 h-4" />
                    <span>{room.capacity}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {room.equipment.map((item) => (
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
                    <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-2xl text-lsc-orange dark:text-lsc-orange-light">
                      {tech.icon}
                    </div>
                    <h4 className="font-semibold text-lsc-dark dark:text-earth-50">{tech.name}</h4>
                  </div>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-3">{tech.description}</p>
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
                  <h4 className="font-medium text-lsc-dark dark:text-lsc-border mb-2">How to Book</h4>
                  <ul className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 space-y-1">
                    <li>- Call (613) 555-1234 to reserve</li>
                    <li>- Book up to 2 weeks in advance</li>
                    <li>- Walk-ins welcome based on availability</li>
                    <li>- Valid library card required for booking</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-lsc-dark dark:text-lsc-border mb-2">Policies</h4>
                  <ul className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 space-y-1">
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
            Upcoming Business Workshops
          </h3>
          <div className="space-y-4">
            {eventsLoading ? (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin mx-auto text-lsc-orange mb-2" />
                <p className="text-lsc-dark/60 dark:text-lsc-cream/80">Loading workshops...</p>
              </div>
            ) : eventsData?.items && eventsData.items.length > 0 ? (
              eventsData.items.map((event) => (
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
                      <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-3">{event.description}</p>
                      <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/80">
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
                        className="px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl text-sm font-medium transition-colors whitespace-nowrap"
                      >
                        {event.spots_remaining === 0 ? 'Join Waitlist' : 'Register'}
                      </button>
                    ) : (
                      <span className="px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-2xl text-sm font-medium whitespace-nowrap">
                        No Registration Required
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 border border-lsc-border dark:border-earth-700 text-center">
                <Calendar className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
                <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-2">
                  No upcoming business workshops scheduled.
                </p>
                <p className="text-sm text-lsc-dark/40 dark:text-lsc-cream/60">
                  Check back soon or contact us at (613) 555-1234 for more information.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Registration Modal */}
      {selectedEvent && (
        <RegistrationModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  )
}
