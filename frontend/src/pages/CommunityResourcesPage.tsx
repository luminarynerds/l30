import { Link } from 'react-router-dom'
import { Heart, ExternalLink, Phone, Users } from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useCommunityResources } from '@/hooks/useCommunityResources'

export default function CommunityResourcesPage(): React.ReactElement {
  const { data: categories = [], isLoading } = useCommunityResources('community')

  return (
    <StandardPageLayout
      title="Community Resources"
      subtitle="Local organizations offering food, housing, health, employment, and family support — free and confidential."
      icon={Heart}
    >
      {/* Crisis Help Banner */}
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6 mb-8">
        <h2 className="font-semibold text-red-800 dark:text-red-200 mb-2">Need Immediate Help?</h2>
        <p className="text-red-700 dark:text-red-300 text-sm mb-4">
          You don&apos;t need to explain. You don&apos;t need an appointment. Just call.
        </p>
        <div className="flex flex-wrap gap-4">
          <a
            href="tel:211"
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-colors"
          >
            <Phone aria-hidden="true" className="w-4 h-4" />
            Call 211 — Community Services
          </a>
          <a
            href="tel:988"
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-colors"
          >
            <Phone aria-hidden="true" className="w-4 h-4" />
            988 — Crisis Line
          </a>
        </div>
      </div>

      {/* Dynamic resource categories */}
      {isLoading ? null : categories.length > 0 ? (
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20">
              <Users aria-hidden="true" className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-lsc-dark dark:text-lsc-cream">Local Organizations</h2>
              <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                All free. No judgment. No appointment required.
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((category) => (
              <div
                key={category.category}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl p-5 border border-lsc-border dark:border-earth-700"
              >
                <h3 className="font-semibold text-lsc-dark dark:text-earth-50 mb-3">{category.title}</h3>
                <ul className="space-y-2">
                  {category.links.map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-lsc-orange dark:text-lsc-orange-light hover:underline flex items-center gap-1"
                      >
                        {link.name}
                        <ExternalLink aria-hidden="true" className="w-3 h-3 flex-shrink-0" />
                      </a>
                      {link.description && (
                        <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5">{link.description}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto text-center py-8">
          <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-8 border border-lsc-border dark:border-earth-700">
            <p className="text-lsc-dark dark:text-earth-50 text-base leading-relaxed mb-6">
              We&apos;re building out this directory to make sure every link is accurate and up to date.
              In the meantime, we&apos;re happy to help in person or by phone.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link
                to="/contact"
                className="inline-flex items-center justify-center px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2"
              >
                Contact us
              </Link>
              <a
                href="tel:211"
                className="inline-flex items-center gap-2 px-6 py-3 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream rounded-xl text-sm font-medium hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
              >
                <Phone aria-hidden="true" className="w-4 h-4" />
                Call 211
              </a>
            </div>
            <p className="mt-6 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              Need help right now?{' '}
              <Link
                to="/get-help"
                className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium"
              >
                Get help now
              </Link>
            </p>
          </div>
        </div>
      )}

      {/* Life situations cross-link */}
      <div className="mt-10 bg-lsc-cream dark:bg-earth-800/20 rounded-xl p-6 text-center">
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
          Not sure where to start? Tell us what you&apos;re going through.
        </p>
        <Link
          to="/life-situations"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors"
        >
          Browse by Life Situation
        </Link>
      </div>
    </StandardPageLayout>
  )
}
