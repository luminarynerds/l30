import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'

export default function CommunityResourcesPage(): React.ReactElement {
  const { t } = useTranslation()

  return (
    <StandardPageLayout
      title={t('communityResources.comingSoonTitle', 'Community Resources')}
      subtitle={t(
        'communityResources.comingSoonSubtitle',
        'This section is being rebuilt.',
      )}
      icon={Heart}
    >
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-8 border border-lsc-border dark:border-earth-700">
          <p className="text-lsc-dark dark:text-earth-50 text-base leading-relaxed mb-6">
            {t(
              'communityResources.comingSoonBody',
              "We're rebuilding this section to make sure the information here is accurate and useful. In the meantime, please reach out — we're happy to help in person or by email.",
            )}
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2"
          >
            {t('communityResources.comingSoonContactCta', 'Contact us')}
          </Link>
          <p className="mt-6 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            {t(
              'communityResources.comingSoonUrgentPrefix',
              'Need help right now?',
            )}{' '}
            <Link
              to="/get-help"
              className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium"
            >
              {t('communityResources.comingSoonUrgentLink', 'Get help now')}
            </Link>
          </p>
        </div>
      </div>
    </StandardPageLayout>
  )
}
