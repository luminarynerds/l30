import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Printer,
  Mail,
  Wifi,
  Smartphone,
  Search,
  ChevronRight,
  HelpCircle,
  CheckCircle,
  Clock,
  ArrowRight,
} from 'lucide-react'
import { useTranslation } from '@/i18n'

interface Guide {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  route: string
  duration: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  category: 'email' | 'printing' | 'devices' | 'security'
  isComingSoon?: boolean
}

interface FAQItem {
  id: string
  question: string
  answer: string
  category: string
}

// guides moved inside SelfServiceTechSupportHub component

const faqs: FAQItem[] = [
  {
    id: 'faq-1',
    question: 'How much does it cost to print at the library?',
    answer: 'Black & white printing costs $0.10 per page. Color printing is available at a higher cost. You can pay at the checkout desk or set up a library account with prepaid printing credits.',
    category: 'Printing',
  },
  {
    id: 'faq-2',
    question: 'Do I need to register my device to use WiFi?',
    answer: 'No registration is needed for basic WiFi access. Connect to "LSC_Public" and you\'re ready to go. Some services like printing may require you to log in with a library card.',
    category: 'WiFi',
  },
  {
    id: 'faq-3',
    question: 'What if I forget my email password?',
    answer: 'Click "Forgot password?" on the Gmail login page. You\'ll be asked to verify your identity using a recovery email or phone number you set up during account creation.',
    category: 'Email',
  },
  {
    id: 'faq-4',
    question: 'Can I print from my phone?',
    answer: 'Yes! Most phones can connect to wireless printers. Follow our "Wireless Printing" guide for step-by-step instructions for iPhone, Android, or other devices.',
    category: 'Printing',
  },
  {
    id: 'faq-5',
    question: 'Is my email account safe?',
    answer: 'Gmail has excellent security. To make it even safer, enable 2-Factor Authentication in your account settings. This adds an extra layer of protection.',
    category: 'Email',
  },
  {
    id: 'faq-6',
    question: 'What do I do if a printer is broken?',
    answer: 'Ask any library staff member. We monitor printers regularly and will either fix the issue or route you to a working printer. You won\'t be charged if a printer malfunctions.',
    category: 'Printing',
  },
]

const categories = [
  { id: 'email', label: 'Email & Accounts', count: 4 },
  { id: 'printing', label: 'Printing & Scanning', count: 1 },
  { id: 'devices', label: 'Devices & WiFi', count: 3 },
  { id: 'security', label: 'Safety & Security', count: 2 },
]

export default function SelfServiceTechSupportHub(): React.ReactElement {
  const { t } = useTranslation()

  const guides: Guide[] = useMemo(() => [
    {
      id: 'wifi-troubleshooting',
      title: 'WiFi Troubleshooting',
      description: 'Can\'t connect or WiFi keeps dropping? Interactive troubleshooter to fix your specific problem.',
      icon: <Wifi className="w-6 h-6" />,
      route: '/guides/wifi-troubleshooting',
      duration: '10-15 minutes',
      difficulty: 'beginner',
      category: 'devices',
    },
    {
      id: 'password-reset',
      title: t('selfServiceTechSupportHub.resetAForgottenPassword'),
      description: t('selfServiceTechSupportHub.forgotYourEmailPasswordOr'),
      icon: <Mail className="w-6 h-6" />,
      route: '/guides/password-reset',
      duration: '10-15 minutes',
      difficulty: 'beginner',
      category: 'security',
    },
    {
      id: 'email-setup',
      title: t('selfServiceTechSupportHub.creatingAnEmailAccount'),
      description: t('selfServiceTechSupportHub.setUpYourFirstFree'),
      icon: <Mail className="w-6 h-6" />,
      route: '/guides/email-account',
      duration: '15-20 minutes',
      difficulty: 'beginner',
      category: 'email',
    },
    {
      id: 'email-on-phone',
      title: t('selfServiceTechSupportHub.checkEmailOnYourPhone'),
      description: t('selfServiceTechSupportHub.setUpGmailOutlookOr'),
      icon: <Smartphone className="w-6 h-6" />,
      route: '/guides/email-on-phone',
      duration: '10-15 minutes',
      difficulty: 'beginner',
      category: 'devices',
    },
    {
      id: 'wireless-printing',
      title: t('selfServiceTechSupportHub.wirelessPrintingAtTheLibrary'),
      description: t('selfServiceTechSupportHub.learnHowToPrintFrom'),
      icon: <Printer className="w-6 h-6" />,
      route: '/guides/wireless-printing',
      duration: '10-15 minutes',
      difficulty: 'beginner',
      category: 'printing',
    },
    {
      id: 'check-print-jobs',
      title: t('selfServiceTechSupportHub.checkYourPrintJobStatus'),
      description: t('selfServiceTechSupportHub.seeIfYourPrintJob'),
      icon: <Printer className="w-6 h-6" />,
      route: '/guides/check-print-jobs',
      duration: '5-10 minutes',
      difficulty: 'beginner',
      category: 'printing',
    },
    {
      id: 'library-card',
      title: t('selfServiceTechSupportHub.getYourLibraryCard'),
      description: t('selfServiceTechSupportHub.easyStepByStepGuide'),
      icon: <Mail className="w-6 h-6" />,
      route: '/guides/library-card',
      duration: '5-10 minutes',
      difficulty: 'beginner',
      category: 'email',
    },
    {
      id: 'scam-recognition',
      title: 'Recognizing & Avoiding Scams',
      description: t('selfServiceTechSupportHub.learnToSpotCommonOnline'),
      icon: <Mail className="w-6 h-6" />,
      route: '/guides/scam-recognition',
      duration: '20-25 minutes',
      difficulty: 'beginner',
      category: 'security',
    },
    {
      id: 'email-basics',
      title: 'Email Basics',
      description: t('selfServiceTechSupportHub.learnHowToSendReceive'),
      icon: <Mail className="w-6 h-6" />,
      route: '/guides/email-basics',
      duration: '20-25 minutes',
      difficulty: 'beginner',
      category: 'email',
      isComingSoon: true,
    },
    {
      id: 'wifi-connect',
      title: 'Connecting to WiFi',
      description: t('selfServiceTechSupportHub.stepByStepInstructionsFor'),
      icon: <Wifi className="w-6 h-6" />,
      route: '/guides/wifi-connection',
      duration: '5-10 minutes',
      difficulty: 'beginner',
      category: 'devices',
      isComingSoon: true,
    },
  ], [t])

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null)

  const filteredGuides = guides.filter((guide) => {
    const matchesSearch =
      guide.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      guide.description.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = !selectedCategory || guide.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const filteredFAQs = faqs.filter((faq) => {
    const matchesSearch =
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesSearch
  })

  const getDifficultyBadge = (difficulty: string) => {
    const colors: Record<string, string> = {
      beginner: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400',
      intermediate: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400',
      advanced: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
    }
    return colors[difficulty] || colors.beginner
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl">
              <BookOpen aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-earth-50">
                Self-Service Tech Support
              </h1>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                Learn at your own pace with interactive guides, or escalate to human support when you need it
              </p>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
            <input
              type="text"
              placeholder={t('selfServiceTechSupportHub.searchGuidesAndFaqs')} aria-label="Search tech support"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Category Filters */}
        <div className="mb-8 flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-4 py-2 rounded-full font-medium transition-colors ${
              selectedCategory === null
                ? 'bg-lsc-orange text-white'
                : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-earth-700 hover:border-lsc-orange'
            }`}
          >
            All Topics
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-full font-medium transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-lsc-orange text-white'
                  : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-earth-700 hover:border-lsc-orange'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Guides Section */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-lsc-dark dark:text-earth-50 mb-6 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-lsc-orange" />
            Step-by-Step Guides
          </h2>

          {filteredGuides.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredGuides.map((guide) => (
                <div
                  key={guide.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700 hover:shadow-lg transition-shadow flex flex-col h-full group"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="p-3 bg-lsc-cream dark:bg-earth-800/30 rounded-xl text-lsc-orange dark:text-lsc-orange-light group-hover:scale-110 transition-transform">
                      {guide.icon}
                    </div>
                    {guide.isComingSoon && (
                      <span className="px-2 py-1 text-xs font-medium bg-earth-100 dark:bg-earth-800/30 text-lsc-orange dark:text-lsc-orange-light rounded">
                        Coming Soon
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-semibold text-lsc-dark dark:text-earth-50 mb-2">{guide.title}</h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4 flex-grow">
                    {guide.description}
                  </p>

                  <div className="space-y-3 mb-4 pt-4 border-t border-lsc-border dark:border-earth-700">
                    <div className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      <Clock className="w-4 h-4" />
                      <span>{guide.duration}</span>
                    </div>
                    <div>
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getDifficultyBadge(guide.difficulty)}`}>
                        {guide.difficulty.charAt(0).toUpperCase() + guide.difficulty.slice(1)}
                      </span>
                    </div>
                  </div>

                  {guide.isComingSoon ? (
                    <span className="flex items-center justify-center gap-2 w-full py-3 rounded-xl font-medium bg-lsc-border text-lsc-dark/50 dark:bg-earth-700 dark:text-lsc-cream/70 cursor-not-allowed">
                      Coming Soon
                    </span>
                  ) : (
                    <Link
                      to={guide.route}
                      className="flex items-center justify-center gap-2 w-full py-3 rounded-xl font-medium transition-colors bg-lsc-orange hover:bg-lsc-orange/90 text-white"
                    >
                      Start Guide
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
              <BookOpen className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{t('selfServiceTechSupportHub.noGuidesFoundTryA')}</p>
            </div>
          )}
        </div>

        {/* FAQ Section */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-lsc-dark dark:text-earth-50 mb-6 flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-lsc-orange" />
            Frequently Asked Questions
          </h2>

          {filteredFAQs.length > 0 ? (
            <div className="space-y-3">
              {filteredFAQs.map((faq) => (
                <details
                  key={faq.id}
                  className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 group"
                >
                  <summary className="p-6 cursor-pointer flex items-center justify-between list-none hover:bg-lsc-cream dark:hover:bg-earth-700/50 transition-colors">
                    <div className="flex items-start gap-4 flex-1">
                      <span className="text-xs font-medium px-2 py-1 bg-lsc-cream dark:bg-lsc-brown/30 text-lsc-orange dark:text-lsc-orange-light rounded mt-1 flex-shrink-0">
                        {faq.category}
                      </span>
                      <span className="font-medium text-lsc-dark dark:text-earth-50 text-left">{faq.question}</span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light transition-transform group-open:rotate-90 flex-shrink-0" />
                  </summary>
                  <div className="px-6 pb-6 pl-20 border-t border-lsc-border dark:border-earth-700">
                    <p className="text-lsc-dark dark:text-lsc-cream whitespace-pre-wrap">{faq.answer}</p>
                  </div>
                </details>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
              <HelpCircle className="w-12 h-12 mx-auto text-lsc-border dark:text-lsc-cream/70 mb-3" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{t('selfServiceTechSupportHub.noFaqsFoundTryA')}</p>
            </div>
          )}
        </div>

        {/* Escalation CTA */}
        <div className="bg-gradient-to-r from-lsc-orange to-lsc-orange/80 dark:from-lsc-brown/40 dark:to-lsc-brown/20 rounded-xl p-8 text-center border border-lsc-orange dark:border-lsc-orange/50">
          <h2 className="text-2xl font-semibold text-lsc-dark dark:text-earth-50 mb-3">
            Still Need Help?
          </h2>
          <p className="text-lsc-dark dark:text-lsc-cream mb-6 max-w-2xl mx-auto">
            Our trained tech support staff are here when you need them. We offer drop-in help, appointments, and phone support.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/tech"
              className="px-8 py-3 bg-lsc-dark hover:bg-lsc-dark text-white rounded-xl font-medium transition-colors"
            >
              Contact Human Support
            </Link>
            <a
              href="tel:(555) 867-5309"
              className="px-8 py-3 bg-lsc-white hover:bg-lsc-white text-lsc-orange rounded-xl font-medium transition-colors"
            >
              Call Tech Help Hotline
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
