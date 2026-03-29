import React from 'react'
import { Link } from 'react-router-dom'
import { Search, Monitor, Calendar, Wrench, BookOpen, Users, HelpCircle, Scale, Package } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'

interface ActionItem {
  icon: React.ComponentType<any>
  titleKey: string
  link: string
}

const ActionGrid: React.FC = () => {
  const { t } = useTranslation()

  const actions: ActionItem[] = [
    { icon: Search, titleKey: 'home.actionGrid.browseCatalog', link: '/catalog' },
    { icon: Monitor, titleKey: 'home.actionGrid.digitalResources', link: '/digital' },
    { icon: Calendar, titleKey: 'home.actionGrid.eventsPrograms', link: '/events' },
    { icon: Wrench, titleKey: 'home.actionGrid.makerspace', link: '/makerspace' },
    { icon: BookOpen, titleKey: 'home.actionGrid.kidsTeens', link: '/youth' },
    { icon: Users, titleKey: 'home.actionGrid.bookClubs', link: '/book-clubs' },
    { icon: HelpCircle, titleKey: 'home.actionGrid.getHelp', link: '/help' },
    { icon: Scale, titleKey: 'home.actionGrid.legalAid', link: '/legal' },
    { icon: Package, titleKey: 'home.actionGrid.libraryOfThings', link: '/catalog?type=non-book' },
  ]

  return (
    <section className="scroll-reveal">
      <div className="mb-6 md:mb-10">
        <h2 className="font-serif text-2xl md:text-3xl text-lsc-dark dark:text-lsc-cream">
          {t('home.actionGrid.title')}
        </h2>
        <p className="text-sm md:text-base text-earth-600 dark:text-earth-400 mt-2">
          {t('home.actionGrid.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {actions.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.titleKey}
              to={action.link}
              className="flex flex-col items-center justify-center gap-3 p-5 rounded-xl bg-white dark:bg-earth-800/40 border border-earth-200 dark:border-earth-700/30 hover:border-sage-400 dark:hover:border-lsc-orange/40 hover:bg-earth-50 dark:hover:bg-earth-800/70 transition-all duration-300 group"
            >
              <Icon className="w-6 h-6 text-sage-700 dark:text-lsc-orange group-hover:scale-110 transition-transform duration-300" aria-hidden={true} />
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
