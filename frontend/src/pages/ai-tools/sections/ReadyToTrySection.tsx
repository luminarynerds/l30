/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { clsx } from '@/utils/helpers'
import { useTranslation } from '@/i18n'
import { MAGNETIC_HOVER } from '../motion'

export default function ReadyToTrySection(): React.ReactElement {
  const { t } = useTranslation()
  return (
    <section className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl p-6 text-center">
      <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
        {t('aITools.readyHeading', 'Ready to Try It?')}
      </h2>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
        {t(
          'aITools.readyBody',
          "Come to the library and ask any staff member. We'll show you around.",
        )}
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link
          to="/digital"
          className={clsx(
            'inline-flex items-center justify-center px-6 py-3 bg-lsc-rose text-lsc-white rounded-xl font-semibold hover:bg-lsc-rose/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose focus-visible:ring-offset-2',
            MAGNETIC_HOVER,
          )}
        >
          {t('aITools.allDigitalResources', 'All Digital Resources')}
          <ArrowRight aria-hidden="true" className="w-5 h-5 ml-2" />
        </Link>
        <Link
          to="/contact"
          className={clsx(
            'inline-flex items-center justify-center px-6 py-3 bg-lsc-cream dark:bg-lsc-dark/30 text-lsc-rose dark:text-lsc-rose-light rounded-xl font-semibold hover:bg-lsc-cream/80 dark:hover:bg-lsc-dark/50 border border-lsc-rose focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose focus-visible:ring-offset-2',
            MAGNETIC_HOVER,
          )}
        >
          {t('aITools.getInTouch', 'Get in Touch')}
        </Link>
      </div>
    </section>
  )
}
