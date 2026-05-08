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

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {actions.map((action) => {
          const Icon = action.icon
          if (actions.length === 0) return null

  return (
            <Link
              key={action.titleKey}
              to={action.link}
              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl bg-lsc-white dark:bg-earth-800/40 border border-lsc-border dark:border-earth-700/30 hover:border-sage-400 dark:hover:border-lsc-orange/40 hover:bg-earth-50 dark:hover:bg-earth-800/70 transition-all duration-300 group"
            >
              <Icon className="w-6 h-6 text-sage-700 dark:text-lsc-orange motion-safe:group-hover:scale-110 motion-safe:transition-transform duration-300" aria-hidden={true} />
              <span className="text-sm font-medium text-center text-lsc-dark dark:text-lsc-cream group-hover:text-sage-600 dark:group-hover:text-lsc-orange transition-colors duration-300">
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
