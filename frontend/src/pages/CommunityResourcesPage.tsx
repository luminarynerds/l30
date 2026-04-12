import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/Button'
import {
  Users,
  ExternalLink,
  Heart,
  Baby,
  Search,
  Phone,
  MapPin,
  Clock,
  PiggyBank,
  TrendingUp,
  CreditCard,
  Landmark,
  Briefcase,
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation} from '@/i18n'
import { useCommunityResources } from '@/hooks/useCommunityResources'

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

const hardcodedSections: QuickAccessSection[] = [
  {
    title: 'Jobs & Employment',
    icon: <Briefcase aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Resume Writing Help', url: '/business?tab=career' },
      { name: 'Job Search Resources', url: '/business?tab=career' },
      { name: 'Computer & WiFi Access', url: '/tech' },
    ],
  },
  {
    title: 'Family Services',
    icon: <Baby aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />,
    links: [
      { name: 'Parent Mentors Program', url: '/parent-mentors' },
    ],
  },
]


interface FinancialResource {
  title: string
  description: string
  icon: React.ReactNode
  features: string[]
}

export default function CommunityResourcesPage(): React.ReactElement {
  const { t } = useTranslation()
  const { data: dbCategories = [] } = useCommunityResources('community')

  const communityServices = useMemo(() => [
    {
      name: 'Community Food Bank',
      description: t('communityResources.emergencyFoodAssistanceForFamilies'),
      address: '500 Helping Hand Way',
      phone: '(555) 123-6789',
      hours: 'Tue, Thu: 10 AM - 4 PM, Sat: 9 AM - 12 PM',
      services: ['Food Hampers', 'Baby Supplies', 'Pet Food'],
    },
    {
      name: 'Community Health Centre',
      description: t('communityResources.primaryHealthcareForAllCommunity'),
      address: '150 Wellness Drive',
      phone: '(555) 123-7890',
      hours: 'Mon-Fri: 8 AM - 6 PM',
      services: ['Medical', 'Dental', 'Mental Health'],
    },
    {
      name: 'Senior Services Centre',
      description: t('communityResources.programsAndSupportForOlder'),
      address: '75 Golden Years Lane',
      phone: '(555) 123-8901',
      hours: 'Mon-Fri: 9 AM - 4 PM',
      services: ['Meals', 'Transportation', 'Social Programs'],
    },
    {
      name: 'Youth Drop-In Centre',
      description: t('communityResources.safeSpaceAndProgramsFor'),
      address: '200 Future Street',
      phone: '(555) 123-9012',
      hours: 'Mon-Sat: 3 PM - 9 PM',
      services: ['Homework Help', 'Recreation', 'Counseling'],
    },
  ], [t])

  const financialWellnessResources: FinancialResource[] = useMemo(() => [
    {
      title: 'Budgeting Tools & Workshops',
      description: t('communityResources.learnToManageYourMoney'),
      icon: <PiggyBank aria-hidden="true" className="w-6 h-6" />,
      features: ['Budget templates', 'Expense tracking', 'Savings strategies', 'Debt management'],
    },
    {
      title: 'Investment Basics',
      description: t('communityResources.educationalResourcesOnInvestingFundamentals'),
      icon: <TrendingUp aria-hidden="true" className="w-6 h-6" />,
      features: ['Investment guides', 'Retirement planning', 'Risk assessment', 'Online courses'],
    },
    {
      title: 'Credit Building Program',
      description: t('communityResources.understandAndImproveYourCredit'),
      icon: <CreditCard aria-hidden="true" className="w-6 h-6" />,
      features: ['Free credit reports', 'Score improvement tips', 'Dispute assistance', 'Identity protection'],
    },
    {
      title: 'Homebuyer Education',
      description: t('communityResources.firstTimeHomebuyerResourcesIncluding'),
      icon: <Landmark aria-hidden="true" className="w-6 h-6" />,
      features: ['Mortgage calculators', 'Assistance programs', 'HUD-approved courses', 'Closing cost guides'],
    },
  ], [t])

  const volunteerOpportunities = useMemo(() => [
    {
      organization: 'Food Bank',
      role: 'Food Sorter & Packer',
      commitment: '4 hours/week',
      description: t('communityResources.helpSortAndPackFood'),
    },
    {
      organization: 'Library',
      role: 'Literacy Tutor',
      commitment: '2 hours/week',
      description: t('communityResources.helpAdultsImproveTheirReading'),
    },
    {
      organization: 'Senior Centre',
      role: 'Friendly Visitor',
      commitment: '1-2 hours/week',
      description: t('communityResources.visitIsolatedSeniorsForCompanionship'),
    },
    {
      organization: 'Community Garden',
      role: 'Garden Helper',
      commitment: 'Seasonal, flexible',
      description: t('communityResources.helpMaintainTheCommunityGarden'),
    },
  ], [t])
  const [activeTab, setActiveTab] = useState<TabId>('resources')
  const [searchQuery, setSearchQuery] = useState('')

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'resources', label: 'Community Resources', icon: <Users aria-hidden="true" className="w-4 h-4" /> },
    { id: 'services', label: 'Local Services', icon: <Heart aria-hidden="true" className="w-4 h-4" /> },
    { id: 'financial', label: 'Financial Wellness', icon: <PiggyBank aria-hidden="true" className="w-4 h-4" /> },
    { id: 'volunteer', label: 'Volunteer', icon: <Heart aria-hidden="true" className="w-4 h-4" /> },
  ]

  return (
    <StandardPageLayout
      title={t('communityResources.theSafetyNetThatActually')}
      subtitle={t('communityResources.foodHousingHealthLegalHelp')}
      icon={Heart}
    >
        {/* Quick Access */}
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <ExternalLink aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/70" />
            <h2 className="text-lg font-semibold text-lsc-dark dark:text-earth-50">
              Start Here — Get Help Now
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {dbCategories.map((category) => (
              <div
                key={category.category}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 border border-lsc-border dark:border-earth-700"
              >
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="font-medium text-lsc-dark dark:text-earth-50">{category.title}</h3>
                </div>
                <ul className="space-y-2">
                  {category.links.map((link) => (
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
            {hardcodedSections.map((section) => (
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
          <nav className="flex gap-1 -mb-px overflow-x-auto" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-lsc-orange text-lsc-orange dark:text-lsc-orange-light'
                    : 'border-transparent text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream hover:border-lsc-border dark:hover:border-earth-600'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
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
                    placeholder={t('placeholder.communityResources.searchCommunityResources')} aria-label={t('aria.communityResources.searchCommunityResources')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              </div>
            </div>


            {/* Crisis Help */}
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6 mb-8">
              <h2 className="font-semibold text-red-800 dark:text-red-200 text-base mb-2">Need Immediate Help?</h2>
              <p className="text-red-700 dark:text-red-300 text-sm mb-4">
                You don't need to explain. You don't need an appointment. Just call.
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
              <h2 className="text-lg font-medium text-lsc-dark dark:text-earth-50 mb-2">
                We're building this resource directory
              </h2>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                Community resources are being added. In the meantime, call us at (555) 867-5309 or stop by — we can connect you with what you need right now.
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
                    <h2 className="font-semibold text-lg text-lsc-dark dark:text-earth-50 mb-2">{service.name}</h2>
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
              <h2 className="font-semibold text-green-800 dark:text-green-200 text-base mb-2">{t('communityResources.freeOneOnOneFinancial')}</h2>
              <p className="text-green-700 dark:text-green-300 text-sm">
                Budgets, debt, credit repair, taxes, benefits enrollment — a trained volunteer walks you through it. No sales pitch. No products. Just help. Call (555) 867-5309 to schedule.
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
              <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream text-base mb-2">{t('communityResources.yourTimeChangesThings')}</h2>
              <p className="text-lsc-orange dark:text-lsc-orange-light text-sm">
                Every volunteer hour here goes directly to someone who needs it. No galas. No overhead. Just people helping people.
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
