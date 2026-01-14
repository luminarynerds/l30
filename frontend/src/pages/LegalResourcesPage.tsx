import { useState } from 'react'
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
} from 'lucide-react'

type TabId = 'resources' | 'clinics' | 'forms'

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
    title: 'Legal Aid',
    icon: <Scale aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />,
    links: [
      { name: 'Legal Aid Ontario', url: 'https://www.legalaid.on.ca' },
      { name: 'Pro Bono Ontario', url: 'https://www.probonoontario.org' },
      { name: 'Community Legal Clinic', url: '#' },
    ],
  },
  {
    title: 'Court Resources',
    icon: <FileText aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />,
    links: [
      { name: 'Ontario Court Forms', url: 'https://ontariocourtforms.on.ca' },
      { name: 'Small Claims Court Guide', url: '#' },
      { name: 'Family Court Information', url: '#' },
    ],
  },
  {
    title: 'Housing & Tenants',
    icon: <Home aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />,
    links: [
      { name: 'Landlord and Tenant Board', url: 'https://tribunalsontario.ca/ltb/' },
      { name: 'Tenant Rights Ontario', url: '#' },
      { name: 'Housing Help Centre', url: '#' },
    ],
  },
  {
    title: 'Family Law',
    icon: <Heart aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />,
    links: [
      { name: 'Family Law Information Centre', url: '#' },
      { name: 'Child Support Guidelines', url: '#' },
      { name: 'Separation & Divorce Help', url: '#' },
    ],
  },
]

const categories = [
  { id: 'family', label: 'Family Law', icon: <Heart aria-hidden="true" className="w-4 h-4" /> },
  { id: 'housing', label: 'Housing & Tenants', icon: <Home aria-hidden="true" className="w-4 h-4" /> },
  { id: 'employment', label: 'Employment Law', icon: <Briefcase aria-hidden="true" className="w-4 h-4" /> },
  { id: 'consumer', label: 'Consumer Rights', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
  { id: 'immigration', label: 'Immigration', icon: <FileText aria-hidden="true" className="w-4 h-4" /> },
]

const legalClinics = [
  {
    name: 'Little Schitt Creek Community Legal Clinic',
    description: 'Free legal advice for low-income residents',
    address: '200 Justice Lane',
    phone: '(613) 555-5678',
    hours: 'Mon-Fri: 9 AM - 5 PM',
    services: ['Housing', 'Employment', 'Social Benefits'],
  },
  {
    name: 'Pro Bono Law Clinic at Library',
    description: 'Volunteer lawyers provide free consultations',
    address: '123 Main Street (Library)',
    phone: '(613) 555-1234',
    hours: 'Saturdays: 10 AM - 2 PM',
    services: ['General Legal Advice', 'Document Review'],
  },
  {
    name: 'Family Law Information Centre',
    description: 'Help with family court matters',
    address: '300 Court Street',
    phone: '(613) 555-9012',
    hours: 'Mon-Fri: 8:30 AM - 4:30 PM',
    services: ['Divorce', 'Custody', 'Support'],
  },
]

const commonForms = [
  {
    name: 'Small Claims Court - Plaintiff Claim',
    description: 'Form 7A - Start a claim for up to $35,000',
    category: 'Civil',
  },
  {
    name: 'Application for Landlord Tenant Board',
    description: 'L1 - Apply to evict tenant for non-payment',
    category: 'Housing',
  },
  {
    name: 'Simple Divorce Application',
    description: 'Form 8A - Uncontested divorce application',
    category: 'Family',
  },
  {
    name: 'Power of Attorney for Property',
    description: 'Legal document for financial decisions',
    category: 'Estate',
  },
  {
    name: 'Name Change Application',
    description: 'Adult name change request form',
    category: 'Personal',
  },
]

export default function LegalResourcesPage(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<TabId>('resources')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'resources', label: 'Legal Resources', icon: <Scale aria-hidden="true" className="w-4 h-4" /> },
    { id: 'clinics', label: 'Free Legal Clinics', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
    { id: 'forms', label: 'Common Forms', icon: <FileText aria-hidden="true" className="w-4 h-4" /> },
  ]

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <Scale aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                Legal Resource Center
              </h1>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
                Free legal information, forms, and connections to legal aid services
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="max-w-6xl mx-auto px-4 pt-6">
        <div className="bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-200 dark:border-lsc-800 rounded-xl p-4">
          <p className="text-sm text-lsc-dark dark:text-lsc-orange/50">
            <strong>Disclaimer:</strong> The information provided here is for general educational purposes only and does not constitute legal advice.
            For specific legal matters, please consult with a qualified attorney or legal aid service.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Quick Access */}
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-2xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange dark:text-lsc-dark/50" />
            <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
              Quick Access to Legal Help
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
                        className="text-sm text-lsc-orange dark:text-lsc-orange hover:text-lsc-orange dark:hover:text-lsc-orange flex items-center gap-1"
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
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 pb-3 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-lsc-600 text-lsc-orange dark:text-lsc-orange'
                    : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/80 hover:text-lsc-dark dark:hover:text-lsc-border'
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
                    placeholder="Search legal resources..." aria-label="Search legal resources"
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

            {/* Empty State */}
            <div className="text-center py-16">
              <Scale aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-border dark:text-lsc-dark/70 mb-4" />
              <h3 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                No legal resources found
              </h3>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/80">
                Try adjusting your search or filters, or check back soon for new resources.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'clinics' && (
          <div className="space-y-6">
            {legalClinics.map((clinic) => (
              <div
                key={clinic.name}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-2">{clinic.name}</h3>
                    <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-4">{clinic.description}</p>
                    <div className="grid sm:grid-cols-2 gap-3 text-sm">
                      <p className="flex items-center gap-2 text-lsc-dark/60 dark:text-lsc-cream/80">
                        <MapPin aria-hidden="true" className="w-4 h-4" />
                        {clinic.address}
                      </p>
                      <p className="flex items-center gap-2 text-lsc-dark/60 dark:text-lsc-cream/80">
                        <Phone aria-hidden="true" className="w-4 h-4" />
                        {clinic.phone}
                      </p>
                      <p className="flex items-center gap-2 text-lsc-dark/60 dark:text-lsc-cream/80">
                        <Clock aria-hidden="true" className="w-4 h-4" />
                        {clinic.hours}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {clinic.services.map((service) => (
                      <span
                        key={service}
                        className="px-3 py-1 bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange rounded-full text-xs font-medium"
                      >
                        {service}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}

            {/* Emergency Help */}
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
              <h3 className="font-semibold text-red-800 dark:text-red-200 mb-2">Need Immediate Legal Help?</h3>
              <p className="text-red-700 dark:text-red-300 text-sm mb-4">
                If you're facing an emergency legal situation, contact these resources:
              </p>
              <div className="flex flex-wrap gap-4">
                <a
                  href="tel:18003870747"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-2xl text-sm font-medium transition-colors"
                >
                  <Phone aria-hidden="true" className="w-4 h-4" />
                  Legal Aid Ontario: 1-800-387-0747
                </a>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'forms' && (
          <div className="space-y-4">
            {commonForms.map((form) => (
              <div
                key={form.name}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 flex justify-between items-center"
              >
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-lsc-cream dark:bg-lsc-brown/30 rounded-2xl">
                    <FileText aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange dark:text-lsc-dark/50" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lsc-dark dark:text-earth-50 mb-1">{form.name}</h3>
                    <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">{form.description}</p>
                    <span className="inline-block mt-2 px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/60 dark:text-lsc-cream/80 rounded text-xs">
                      {form.category}
                    </span>
                  </div>
                </div>
                <button className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl text-sm font-medium transition-colors flex items-center gap-2">
                  <ExternalLink aria-hidden="true" className="w-4 h-4" />
                  View Form
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
