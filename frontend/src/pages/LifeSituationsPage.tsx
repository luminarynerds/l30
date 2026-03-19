import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  HelpCircle,
  Briefcase,
  MapPin,
  Monitor,
  Baby,
  Heart,
  Building2,
  ChevronDown,
  Phone,
  ArrowRight,
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { usePageTitle } from '@/hooks/usePageTitle'

interface Situation {
  id: string
  title: string
  icon: React.ReactNode
  color: string
  links: { label: string; to: string; description: string }[]
}

const situations: Situation[] = [
  {
    id: 'job-loss',
    title: 'I Lost My Job',
    icon: <Briefcase aria-hidden="true" className="w-6 h-6" />,
    color: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20',
    links: [
      { label: 'Career Services & Resume Help', to: '/business?tab=career', description: 'Free resume reviews, interview prep, and job search strategies' },
      { label: 'Free Computer & WiFi Access', to: '/tech', description: 'Use library computers for job applications and email' },
      { label: 'Financial Wellness Coaching', to: '/community?tab=financial', description: 'Free budgeting help and benefits enrollment' },
      { label: 'Community Resources', to: '/community', description: 'Food assistance, housing support, and more' },
    ],
  },
  {
    id: 'new-to-town',
    title: "I'm New to Town",
    icon: <MapPin aria-hidden="true" className="w-6 h-6" />,
    color: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20',
    links: [
      { label: 'Get a Library Card', to: '/card-application', description: 'Free for all residents - just bring an ID and proof of address' },
      { label: 'Community Resources Directory', to: '/community', description: 'Find local services, organizations, and support' },
      { label: 'Events & Programs', to: '/events', description: 'Meet people at book clubs, classes, and community events' },
      { label: 'Tech Support & WiFi', to: '/tech', description: 'Free WiFi, computer access, and tech help' },
    ],
  },
  {
    id: 'senior-tech',
    title: 'I Need Tech Help (Seniors)',
    icon: <Monitor aria-hidden="true" className="w-6 h-6" />,
    color: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/20',
    links: [
      { label: 'Tech Classes & Workshops', to: '/tech', description: 'Free beginner-friendly classes on computers, phones, and email' },
      { label: 'Drop-In Tech Help', to: '/tech', description: 'One-on-one help with your device, no appointment needed' },
      { label: 'Accessibility Settings', to: '/accessibility', description: 'Large text, high contrast, and reading assistance tools' },
      { label: 'Self-Service Tech Guides', to: '/guides', description: 'Step-by-step guides for common tasks like WiFi and printing' },
    ],
  },
  {
    id: 'new-parent',
    title: "I'm a New Parent",
    icon: <Baby aria-hidden="true" className="w-6 h-6" />,
    color: 'text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-900/20',
    links: [
      { label: "Children's Programs & Storytime", to: '/youth', description: 'Weekly storytime, crafts, and early literacy activities' },
      { label: 'Parenting Resources', to: '/community?tab=resources', description: 'Books, guides, and community support for new parents' },
      { label: 'Family Reading Challenges', to: '/reading-challenge', description: 'Fun reading goals for the whole family' },
      { label: 'Community Family Services', to: '/community', description: 'Childcare resources, parenting programs, and support groups' },
    ],
  },
  {
    id: 'hardship',
    title: "I'm Experiencing Hardship",
    icon: <Heart aria-hidden="true" className="w-6 h-6" />,
    color: 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20',
    links: [
      { label: 'Food Assistance', to: '/community', description: 'Local food banks, community kitchens, and meal programs' },
      { label: 'Housing & Shelter Info', to: '/community', description: 'Emergency shelter, affordable housing, and rent assistance' },
      { label: 'Financial Help & Benefits', to: '/community?tab=financial', description: 'Free financial coaching and benefits enrollment assistance' },
      { label: 'Crisis Support Lines', to: '/contact', description: 'Call 211 for services, 988 for crisis support, 911 for emergencies' },
    ],
  },
  {
    id: 'business',
    title: "I'm Starting a Business",
    icon: <Building2 aria-hidden="true" className="w-6 h-6" />,
    color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20',
    links: [
      { label: 'Business Resources & Databases', to: '/business', description: 'Free access to market research, business planning tools, and databases' },
      { label: 'Meeting Rooms', to: '/rooms', description: 'Free meeting rooms for non-profit groups, affordable for businesses' },
      { label: 'Technology & Printing', to: '/tech', description: 'Computers, WiFi, printing, and scanning for your business needs' },
      { label: 'Networking Events', to: '/events', description: 'Connect with other entrepreneurs and community leaders' },
    ],
  },
]

export default function LifeSituationsPage(): React.ReactElement {
  usePageTitle('Life Situations Guide')
  const [openSituation, setOpenSituation] = useState<string | null>(null)

  const toggleSituation = (id: string) => {
    setOpenSituation(openSituation === id ? null : id)
  }

  return (
    <StandardPageLayout
      title="How Can We Help?"
      subtitle="Whatever you're going through, the library has resources for you. Click a situation below to find what you need."
      icon={HelpCircle}
    >
      <div className="space-y-4">
        {situations.map((situation) => (
          <div
            key={situation.id}
            className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden"
          >
            <button
              onClick={() => toggleSituation(situation.id)}
              aria-expanded={openSituation === situation.id}
              className="w-full flex items-center justify-between gap-4 p-5 text-left hover:bg-lsc-cream/50 dark:hover:bg-earth-800/50 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-xl ${situation.color}`}>
                  {situation.icon}
                </div>
                <h2 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                  {situation.title}
                </h2>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50 transition-transform ${
                  openSituation === situation.id ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {openSituation === situation.id && (
              <div className="px-5 pb-5 border-t border-lsc-border dark:border-earth-700">
                <div className="grid sm:grid-cols-2 gap-3 pt-4">
                  {situation.links.map(({ label, to, description }) => (
                    <Link
                      key={label}
                      to={to}
                      className="flex items-start gap-3 p-4 rounded-xl bg-lsc-cream/50 dark:bg-earth-800/30 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors group"
                    >
                      <ArrowRight
                        aria-hidden="true"
                        className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5 group-hover:translate-x-0.5 transition-transform"
                      />
                      <div>
                        <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition-colors">
                          {label}
                        </span>
                        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5">
                          {description}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="mt-4 pt-4 border-t border-lsc-border dark:border-earth-700">
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 flex items-center gap-2">
                    <Phone aria-hidden="true" className="w-4 h-4" />
                    Not sure where to start? Call us at{' '}
                    <a href="tel:5551234567" className="text-lsc-orange dark:text-lsc-orange-light font-medium hover:underline">
                      (555) 123-4567
                    </a>
                  </p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Bottom CTA */}
      <div className="mt-8 bg-lsc-cream dark:bg-earth-800/20 rounded-xl p-6 text-center">
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          Don&apos;t see your situation? We can still help.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/ask-librarian"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors"
          >
            Chat with a Librarian
          </Link>
          <a
            href="tel:5551234567"
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream rounded-xl text-sm font-medium hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
          >
            <Phone aria-hidden="true" className="w-4 h-4" />
            Call (555) 123-4567
          </a>
        </div>
      </div>
    </StandardPageLayout>
  )
}
