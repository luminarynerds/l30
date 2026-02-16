import { Link } from 'react-router-dom'
import {
  Clock,
  HelpCircle,
  MessageCircle,
  Laptop,
  Scale,
  Library,
} from 'lucide-react'
import { useTranslation } from '../../i18n/I18nContext'

interface FooterLayer2Props {
  libraryStatus: {
    isOpen: boolean
    statusText: string
    statusKey: string
    statusParams: Record<string, string>
  }
  focusRingClass: string
  textSizeClass: string
  smallTextSizeClass: string
  mutedContrastClass: string
}

export default function FooterLayer2({
  libraryStatus,
  focusRingClass,
  textSizeClass,
  smallTextSizeClass,
  mutedContrastClass,
}: FooterLayer2Props) {
  const { t } = useTranslation()

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
      {/* Hours with open/closed status */}
      <section aria-labelledby="footer-hours-heading">
        <h3 id="footer-hours-heading" className={`flex items-center gap-2 ${textSizeClass} font-semibold uppercase tracking-wider mb-4`}>
          <Clock aria-hidden className="w-4 h-4" />
          {t('footer.hours')}
        </h3>
        {/* Current status badge */}
        <div className="mb-4">
          <span
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${textSizeClass} font-medium ${
              libraryStatus.isOpen
                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
            }`}
            role="status"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                libraryStatus.isOpen ? 'bg-green-500' : 'bg-amber-500'
              }`}
              aria-hidden
            />
            {libraryStatus.isOpen ? t('footer.openNow') : t('footer.closedNow')}
          </span>
          <p className={`${smallTextSizeClass} ${mutedContrastClass} mt-2`}>
            {t(libraryStatus.statusKey, libraryStatus.statusParams)}
          </p>
        </div>
        <dl className={`space-y-2 ${textSizeClass}`}>
          <div className="flex justify-between gap-4 py-1">
            <dt className="font-medium">{t('footer.hoursMonThu')}</dt>
            <dd className={mutedContrastClass}>{t('footer.timesMonThu')}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1">
            <dt className="font-medium">{t('footer.hoursFriSat')}</dt>
            <dd className={mutedContrastClass}>{t('footer.timesFriSat')}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1">
            <dt className="font-medium">{t('footer.hoursSunday')}</dt>
            <dd className={mutedContrastClass}>{t('footer.timesSunday')}</dd>
          </div>
        </dl>
      </section>

      {/* Explore */}
      <section aria-labelledby="footer-explore-heading">
        <h3 id="footer-explore-heading" className={`${textSizeClass} font-semibold uppercase tracking-wider mb-4`}>
          {t('footer.explore')}
        </h3>
        <nav role="navigation" aria-label={t('footer.explore')}>
          <ul className={`space-y-3 ${textSizeClass}`}>
            <li>
              <Link
                to="/catalog"
                className={`inline-block hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                {t('navigation.catalog')}
              </Link>
            </li>
            <li>
              <Link
                to="/events"
                className={`inline-block hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                {t('navigation.events')}
              </Link>
            </li>
            <li>
              <Link
                to="/digital"
                className={`inline-block hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                {t('navigation.digitalResources')}
              </Link>
            </li>
            <li>
              <Link
                to="/about"
                className={`inline-block hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                {t('common.about')}
              </Link>
            </li>
            <li>
              <Link
                to="/faq"
                className={`inline-block hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                {t('navigation.faq')}
              </Link>
            </li>
          </ul>
        </nav>
      </section>

      {/* Services & Help */}
      <section aria-labelledby="footer-services-heading">
        <h3 id="footer-services-heading" className={`flex items-center gap-2 ${textSizeClass} font-semibold uppercase tracking-wider mb-4`}>
          <HelpCircle aria-hidden className="w-4 h-4" />
          {t('footer.services')}
        </h3>
        <nav role="navigation" aria-label={t('footer.servicesAndHelp')}>
          <ul className={`space-y-3 ${textSizeClass}`}>
            <li>
              <Link
                to="/ask-librarian"
                className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                <MessageCircle aria-hidden className="w-4 h-4 flex-shrink-0" />
                {t('navigation.askALibrarian')}
              </Link>
            </li>
            <li>
              <Link
                to="/tech"
                className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                <Laptop aria-hidden className="w-4 h-4 flex-shrink-0" />
                {t('navigation.techSupport')}
              </Link>
            </li>
            <li>
              <Link
                to="/genealogy/ask-genealogist"
                className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                <MessageCircle aria-hidden className="w-4 h-4 flex-shrink-0" />
                {t('footer.askAGenealogist')}
              </Link>
            </li>
            <li>
              <Link
                to="/genealogy/archives"
                className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                <Library aria-hidden className="w-4 h-4 flex-shrink-0" />
                {t('navigation.communityArchives')}
              </Link>
            </li>
            <li>
              <Link
                to="/legal"
                className={`inline-flex items-center gap-2 hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                <Scale aria-hidden className="w-4 h-4 flex-shrink-0" />
                {t('navigation.legalHelp')}
              </Link>
            </li>
          </ul>
        </nav>
      </section>
    </div>
  )
}
