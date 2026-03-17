/**
 * HomePageSection Component
 *
 * Reusable wrapper for homepage sections with consistent layout,
 * typography, and spacing based on homepage configuration.
 */

import React from 'react'
import { useTranslation } from '@/i18n/I18nContext'
import { HOMEPAGE_SECTIONS, TYPOGRAPHY, SPACING } from '@/config/homepage-config'
import { clsx } from '@/utils/helpers'

type SectionKey = keyof typeof HOMEPAGE_SECTIONS

interface HomePageSectionProps {
  sectionKey: SectionKey
  children: React.ReactNode
  backgroundColor?: string
  showViewAll?: boolean
  viewAllLabel?: string
  onViewAll?: () => void
}

export const HomePageSection: React.FC<HomePageSectionProps> = ({
  sectionKey,
  children,
  backgroundColor,
  showViewAll = false,
  viewAllLabel = 'home.common.viewAll',
  onViewAll,
}) => {
  const { t } = useTranslation()
  const config = HOMEPAGE_SECTIONS[sectionKey]

  return (
    <section className={clsx(backgroundColor && SPACING.sectionPadding, backgroundColor)}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section heading */}
        <div className="flex items-baseline justify-between mb-6">
          <div>
            <h2 className={TYPOGRAPHY.sectionHeading}>{t(config.titleKey)}</h2>
            {'subtitleKey' in config && config.subtitleKey && (
              <p className={TYPOGRAPHY.sectionSubtitle}>{t(config.subtitleKey)}</p>
            )}
          </div>

          {/* View all link (if applicable) */}
          {showViewAll && onViewAll && (
            <button
              onClick={onViewAll}
              className="text-sm text-lsc-orange dark:text-lsc-orange-light font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange rounded px-2 py-1"
            >
              {t(viewAllLabel)} →
            </button>
          )}
        </div>

        {/* Grid container with section-specific layout */}
        <div className={clsx(`grid ${config.layout}`, SPACING.gridGap)}>
          {children}
        </div>
      </div>
    </section>
  )
}

export default HomePageSection
