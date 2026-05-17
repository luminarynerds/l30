/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Monitor, Wrench, BookOpen, Users, Scale, Package } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'

interface ActionItem {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: React.ComponentType<any>
  titleKey: string
  link: string
  featureFlag?: string
}

const ActionGrid: React.FC = () => {
  const { t } = useTranslation()
  const { isFeatureEnabled } = useOrganizationFeatures()

  const actions = useMemo(() => {
    const all: ActionItem[] = [
      { icon: Wrench, titleKey: 'home.actionGrid.makerspace', link: '/makerspace', featureFlag: 'makerspace_enabled' },
      { icon: BookOpen, titleKey: 'home.actionGrid.kidsTeens', link: '/youth', featureFlag: 'community_features_enabled' },
      { icon: BookOpen, titleKey: 'home.actionGrid.teen', link: '/teen', featureFlag: 'community_features_enabled' },
      { icon: Users, titleKey: 'home.actionGrid.bookClubs', link: '/book-clubs', featureFlag: 'book_clubs_enabled' },
      { icon: Scale, titleKey: 'home.actionGrid.legalAid', link: '/legal', featureFlag: 'legal_services_enabled' },
      { icon: Monitor, titleKey: 'home.actionGrid.digitalResources', link: '/digital', featureFlag: 'collection_management_enabled' },
      { icon: Package, titleKey: 'home.actionGrid.libraryOfThings', link: '/catalog?format=equipment', featureFlag: 'collection_management_enabled' },
    ]
    return all.filter(a => !a.featureFlag || isFeatureEnabled(a.featureFlag as any))
  }, [isFeatureEnabled])

  if (actions.length === 0) return null

  return (
    <section className="">
      <div className="mb-6 md:mb-10">
        <h2 className="font-serif text-2xl md:text-3xl text-lsc-dark dark:text-lsc-cream">
          {t('home.actionGrid.title')}
        </h2>
        <p className="text-sm md:text-base text-earth-600 dark:text-earth-400 mt-2">
          {t('home.actionGrid.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 md:gap-6">
        {actions.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.titleKey}
              to={action.link}
              className="flex flex-col items-center justify-center gap-3 p-6 md:p-8 rounded-2xl bg-lsc-white dark:bg-earth-800/40 border border-lsc-border dark:border-earth-700/30 hover:border-sage-400 dark:hover:border-lsc-rose/40 hover:bg-earth-50 dark:hover:bg-earth-800/70 motion-safe:hover:scale-105 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group shadow-sm hover:shadow-soft-lg"
            >
              <div className="w-12 h-12 rounded-xl bg-earth-50 dark:bg-earth-900/30 flex items-center justify-center group-hover:bg-sage-50 dark:group-hover:bg-lsc-rose/10 transition-colors duration-500">
                <Icon className="w-6 h-6 text-sage-700 dark:text-lsc-rose-light motion-safe:group-hover:scale-110 motion-safe:transition-transform duration-500" aria-hidden={true} />
              </div>
              <span className="text-sm md:text-base font-semibold text-center text-lsc-dark dark:text-lsc-cream group-hover:text-sage-600 dark:group-hover:text-lsc-rose-light transition-colors duration-500">
                {t(action.titleKey)}
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default ActionGrid
