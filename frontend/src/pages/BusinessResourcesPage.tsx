import { Link } from 'react-router-dom'
import { Building2, ArrowRight } from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n/I18nContext'

export default function BusinessResourcesPage(): React.ReactElement {
  const { t } = useTranslation()

  return (
    <StandardPageLayout
      title={t('business.title')}
      subtitle={t('business.subtitle')}
      icon={Building2}
    >
      <section className="max-w-2xl mx-auto text-center bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl p-8 md:p-12 border border-lsc-orange/20 dark:border-lsc-orange/30">
        <div className="w-14 h-14 rounded-full bg-lsc-orange/20 dark:bg-lsc-orange/30 flex items-center justify-center mx-auto mb-5">
          <Building2 aria-hidden="true" className="w-7 h-7 text-lsc-orange dark:text-lsc-orange-light" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-4">
          {t('businessResources.comingSoonTitle', "We're rebuilding this section")}
        </h2>
        <p className="text-lsc-dark/80 dark:text-lsc-cream/80 leading-relaxed mb-6">
          {t(
            'businessResources.comingSoonBody',
            "We're rebuilding this section to make sure the information here is accurate and useful. In the meantime, please reach out—we're happy to help in person or by email."
          )}
        </p>
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 bg-lsc-orange hover:bg-lsc-orange-dark text-white font-semibold px-6 py-3 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2 focus:ring-offset-lsc-cream dark:focus:ring-offset-lsc-brown"
        >
          {t('businessResources.comingSoonCta', 'Contact us')}
          <ArrowRight aria-hidden="true" className="w-4 h-4" />
        </Link>
        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60 mt-5">
          {t('businessResources.comingSoonMicrocopy', "We'll be back with real content soon.")}
        </p>
      </section>
    </StandardPageLayout>
  )
}
