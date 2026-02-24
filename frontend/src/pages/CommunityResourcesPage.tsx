import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Users,
  ExternalLink,
  Heart,
  Home,
  Utensils,
  Stethoscope,
  GraduationCap,
  Baby,
  Search,
  Phone,
  MapPin,
  Clock,
  PiggyBank,
  TrendingUp,
  CreditCard,
  Landmark,
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'

type TabId = 'resources' | 'services' | 'financial' | 'volunteer'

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
    title: 'Food & Nutrition',
    icon: <Utensils aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Local Food Bank', url: '#' },
      { name: 'Community Kitchen Program', url: '#' },
      { name: 'Meals on Wheels', url: '#' },
    ],
  },
  {
    title: 'Health & Wellness',
    icon: <Stethoscope aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Community Health Centre', url: '#' },
      { name: 'Mental Health Support Line', url: '#' },
      { name: 'Addiction Services', url: '#' },
    ],
  },
  {
    title: 'Housing Support',
    icon: <Home aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Affordable Housing Registry', url: '#' },
      { name: 'Emergency Shelter Info', url: '#' },
      { name: 'Rent Assistance Program', url: '#' },
    ],
  },
  {
    title: 'Family Services',
    icon: <Baby aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Childcare Subsidies', url: '#' },
      { name: 'Parenting Programs', url: '#' },
      { name: 'Youth Services', url: '#' },
    ],
  },
]

const categories = [
  { id: 'food', label: 'Food Security', icon: <Utensils aria-hidden="true" className="w-4 h-4" /> },
  { id: 'housing', label: 'Housing', icon: <Home aria-hidden="true" className="w-4 h-4" /> },
  { id: 'health', label: 'Health', icon: <Stethoscope aria-hidden="true" className="w-4 h-4" /> },
  { id: 'education', label: 'Education', icon: <GraduationCap aria-hidden="true" className="w-4 h-4" /> },
  { id: 'seniors', label: 'Seniors', icon: <Heart aria-hidden="true" className="w-4 h-4" /> },
]

const communityServices = [
  {
    name: 'Little Schitt Creek Food Bank',
    description: 'Emergency food assistance for families in need',
    address: '500 Helping Hand Way',
    phone: '(555) 123-6789',
    hours: 'Tue, Thu: 10 AM - 4 PM, Sat: 9 AM - 12 PM',
    services: ['Food Hampers', 'Baby Supplies', 'Pet Food'],
  },
  {
    name: 'Community Health Centre',
    description: 'Primary healthcare for all community members',
    address: '150 Wellness Drive',
    phone: '(555) 123-7890',
    hours: 'Mon-Fri: 8 AM - 6 PM',
    services: ['Medical', 'Dental', 'Mental Health'],
  },
  {
    name: 'Senior Services Centre',
    description: 'Programs and support for older adults',
    address: '75 Golden Years Lane',
    phone: '(555) 123-8901',
    hours: 'Mon-Fri: 9 AM - 4 PM',
    services: ['Meals', 'Transportation', 'Social Programs'],
  },
  {
    name: 'Youth Drop-In Centre',
    description: 'Safe space and programs for youth ages 12-24',
    address: '200 Future Street',
    phone: '(555) 123-9012',
    hours: 'Mon-Sat: 3 PM - 9 PM',
    services: ['Homework Help', 'Recreation', 'Counseling'],
  },
]

interface FinancialResource {
  title: string
  description: string
  icon: React.ReactNode
  features: string[]
}

const financialWellnessResources: FinancialResource[] = [
  {
    title: 'Budgeting Tools & Workshops',
    description: 'Learn to manage your money with budgeting workshops, online tools, and one-on-one financial coaching sessions.',
    icon: <PiggyBank aria-hidden="true" className="w-6 h-6" />,
    features: ['Budget templates', 'Expense tracking', 'Savings strategies', 'Debt management'],
  },
  {
    title: 'Investment Basics',
    description: 'Educational resources on investing fundamentals including retirement accounts, stocks, bonds, and building long-term wealth.',
    icon: <TrendingUp aria-hidden="true" className="w-6 h-6" />,
    features: ['Investment guides', 'Retirement planning', 'Risk assessment', 'Online courses'],
  },
  {
    title: 'Credit Building Program',
    description: 'Understand and improve your credit score. Access credit reports, learn credit-building strategies, and get dispute assistance.',
    icon: <CreditCard aria-hidden="true" className="w-6 h-6" />,
    features: ['Free credit reports', 'Score improvement tips', 'Dispute assistance', 'Identity protection'],
  },
  {
    title: 'Homebuyer Education',
    description: 'First-time homebuyer resources including mortgage basics, down payment assistance programs, and homebuyer education certificates.',
    icon: <Landmark aria-hidden="true" className="w-6 h-6" />,
    features: ['Mortgage calculators', 'Assistance programs', 'HUD-approved courses', 'Closing cost guides'],
  },
]

const volunteerOpportunities = [
  {
    organization: 'Food Bank',
    role: 'Food Sorter & Packer',
    commitment: '4 hours/week',
    description: 'Help sort and pack food hampers for families in need.',
  },
  {
    organization: 'Library',
    role: 'Literacy Tutor',
    commitment: '2 hours/week',
    description: 'Help adults improve their reading and writing skills.',
  },
  {
    organization: 'Senior Centre',
    role: 'Friendly Visitor',
    commitment: '1-2 hours/week',
    description: 'Visit isolated seniors for companionship and conversation.',
  },
  {
    organization: 'Community Garden',
    role: 'Garden Helper',
    commitment: 'Seasonal, flexible',
    description: 'Help maintain the community garden and teach gardening skills.',
  },
]

export default function CommunityResourcesPage(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<TabId>('resources')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'resources', label: 'Community Resources', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
    { id: 'services', label: 'Local Services', icon: <Heart aria-hidden="true" className="w-4 h-4" /> },
    { id: 'financial', label: 'Financial Wellness', icon: <PiggyBank aria-hidden="true" className="w-4 h-4" /> },
    { id: 'volunteer', label: 'Volunteer', icon: <Heart aria-hidden="true" className="w-4 h-4" /> },
  ]

  return (
    <StandardPageLayout
      title="Community Resource Center"
      subtitle="Connecting you with local services, support programs, and volunteer opportunities"
      icon={Heart}
    >
        {/* Quick Access */}
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/70" />
            <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
              Quick Access to Community Support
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
          <nav className="flex gap-6">
            {tabs.map((tab) => (
              <Button variant="secondary"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </Button>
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
                    placeholder="Search community resources..." aria-label="Search community resources"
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
                <Button variant="secondary"
                  key={cat.id}
                  onClick={() => setActiveCategory(activeCategory === cat.id ? null : cat.id)}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                </Button>
              ))}
            </div>

            {/* Crisis Help */}
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6 mb-8">
              <h3 className="font-semibold text-red-800 dark:text-red-200 mb-2">Need Immediate Help?</h3>
              <p className="text-red-700 dark:text-red-300 text-sm mb-4">
                If you're in crisis or need urgent assistance:
              </p>
              <div className="flex flex-wrap gap-4">
                <a
                  href="tel:211"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-colors"
                >
                  <Phone aria-hidden="true" className="w-4 h-4" />
                  Call 211 for Community Services
                </a>
                <a
                  href="tel:988"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-colors"
                >
                  <Phone aria-hidden="true" className="w-4 h-4" />
                  988 Crisis Line
                </a>
              </div>
            </div>

            {/* Empty State */}
            <div className="text-center py-16">
              <Users aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-4" />
              <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                No community resources found
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Try adjusting your search or filters, or check back soon for new resources.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'services' && (
          <div className="space-y-6">
            {communityServices.map((service) => (
              <div
                key={service.name}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-2">{service.name}</h3>
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">{service.description}</p>
                    <div className="grid sm:grid-cols-2 gap-3 text-sm">
                      <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
                        <MapPin aria-hidden="true" className="w-4 h-4" />
                        {service.address}
                      </p>
                      <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
                        <Phone aria-hidden="true" className="w-4 h-4" />
                        {service.phone}
                      </p>
                      <p className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 sm:col-span-2">
                        <Clock aria-hidden="true" className="w-4 h-4" />
                        {service.hours}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {service.services.map((s) => (
                      <span
                        key={s}
                        className="px-3 py-1 bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light rounded-full text-xs font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'financial' && (
          <div>
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-6 mb-8">
              <h3 className="font-semibold text-green-800 dark:text-green-200 mb-2">Free Financial Coaching</h3>
              <p className="text-green-700 dark:text-green-300 text-sm">
                One-on-one financial coaching available by appointment. Call (555) 123-4567 to schedule a session
                with a trained volunteer counselor.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {financialWellnessResources.map((resource) => (
                <div
                  key={resource.title}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                >
                  <div className="flex items-start gap-3 mb-3">
                    <div className="p-2 bg-lsc-cream dark:bg-earth-800/30 rounded-xl text-lsc-orange dark:text-lsc-orange-light">
                      {resource.icon}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lsc-dark dark:text-earth-50">{resource.title}</h3>
                    </div>
                  </div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">{resource.description}</p>
                  <div className="flex flex-wrap gap-2">
                    {resource.features.map((feature) => (
                      <span
                        key={feature}
                        className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light rounded text-xs"
                      >
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'volunteer' && (
          <div>
            <div className="bg-lsc-cream dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl p-6 mb-8">
              <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Make a Difference</h3>
              <p className="text-lsc-orange dark:text-lsc-orange-light text-sm">
                Volunteering is a great way to give back to your community, meet new people, and develop new skills.
                Check out these opportunities to get involved!
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {volunteerOpportunities.map((opp) => (
                <div
                  key={opp.role}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span className="text-xs font-medium text-lsc-orange dark:text-lsc-orange-light uppercase tracking-wide">
                        {opp.organization}
                      </span>
                      <h3 className="font-semibold text-lsc-dark dark:text-earth-50 mt-1">{opp.role}</h3>
                    </div>
                    <span className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/80 rounded text-xs">
                      {opp.commitment}
                    </span>
                  </div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">{opp.description}</p>
                  <Button variant="primary">
                    Learn More
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
    </StandardPageLayout>
  )
}
