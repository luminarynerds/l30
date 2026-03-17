import { Link } from 'react-router-dom'
import { ChevronRight, BookOpen } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface RelatedGuide {
  id: string
  title: string
  route: string
}

interface RelatedGuidesProps {
  currentGuideId: string
}

const guideRelationships: Record<string, RelatedGuide[]> = {
  'wifi-troubleshooting': [
    { id: 'email-on-phone', title: 'Check Email on Your Phone', route: '/guides/email-on-phone' },
    { id: 'wireless-printing', title: 'Wireless Printing at the Library', route: '/guides/wireless-printing' },
  ],
  'password-reset': [
    { id: 'email-setup', title: 'Creating an Email Account', route: '/guides/email-account' },
    { id: 'email-on-phone', title: 'Check Email on Your Phone', route: '/guides/email-on-phone' },
  ],
  'email-setup': [
    { id: 'email-on-phone', title: 'Check Email on Your Phone', route: '/guides/email-on-phone' },
    { id: 'password-reset', title: 'Reset a Forgotten Password', route: '/guides/password-reset' },
  ],
  'email-on-phone': [
    { id: 'email-setup', title: 'Creating an Email Account', route: '/guides/email-account' },
    { id: 'password-reset', title: 'Reset a Forgotten Password', route: '/guides/password-reset' },
  ],
  'wireless-printing': [
    { id: 'wifi-troubleshooting', title: 'WiFi Troubleshooting', route: '/guides/wifi-troubleshooting' },
  ],
  'library-card': [
    { id: 'wifi-troubleshooting', title: 'WiFi Troubleshooting', route: '/guides/wifi-troubleshooting' },
    { id: 'email-setup', title: 'Creating an Email Account', route: '/guides/email-account' },
  ],
  'scam-recognition': [
    { id: 'password-reset', title: 'Reset a Forgotten Password', route: '/guides/password-reset' },
    { id: 'email-setup', title: 'Creating an Email Account', route: '/guides/email-account' },
  ],
}

export default function RelatedGuides({ currentGuideId }: RelatedGuidesProps): React.ReactElement | null {
  const { t } = useTranslation()
  const related = guideRelationships[currentGuideId]

  if (!related || related.length === 0) {
    return null
  }

  return (
    <div className="bg-brand-cream dark:bg-brand-surface/20 rounded-xl p-6 border border-brand-border dark:border-earth-700 mt-8">
      <h3 className="font-semibold text-brand-dark dark:text-earth-50 mb-4 flex items-center gap-2">
        <BookOpen className="w-5 h-5 text-brand-accent" />
        You Might Also Need
      </h3>
      <div className="space-y-2">
        {related.map((guide) => (
          <Link
            key={guide.id}
            to={guide.route}
            className="flex items-center justify-between p-3 rounded-lg bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 hover:border-brand-accent dark:hover:border-brand-accent-light hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors group"
          >
            <span className="text-sm font-medium text-brand-dark dark:text-brand-cream group-hover:text-brand-accent dark:group-hover:text-brand-accent-light">
              {guide.title}
            </span>
            <ChevronRight className="w-4 h-4 text-brand-dark/40 dark:text-brand-cream/70 group-hover:text-brand-accent dark:group-hover:text-brand-accent-light" />
          </Link>
        ))}
      </div>
    </div>
  )
}
