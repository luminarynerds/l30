import { Link } from 'react-router-dom'
import { Facebook, Instagram, Mail } from 'lucide-react'
import { useTranslation } from '../../i18n/I18nContext'

interface FooterLayer3Props {
  focusRingClass: string
  textSizeClass: string
  smallTextSizeClass: string
  mutedContrastClass: string
}

export default function FooterLayer3({
  focusRingClass,
  textSizeClass,
  smallTextSizeClass,
  mutedContrastClass,
}: FooterLayer3Props) {
  const { t } = useTranslation()

  return (
    <div className="space-y-8">
      {/* Quick Actions - horizontal on desktop, no icons */}
      <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-8">
        <nav role="navigation" aria-label={t('footer.quickActions')}>
          <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <li>
              <Link
                to="/donate"
                className={`${smallTextSizeClass} ${mutedContrastClass} hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                {t('footer.supportLibrary')}
              </Link>
            </li>
            <li>
              <Link
                to="/contact"
                className={`${smallTextSizeClass} ${mutedContrastClass} hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                {t('footer.contactUs')}
              </Link>
            </li>
            <li>
              <Link
                to="/privacy"
                className={`${smallTextSizeClass} ${mutedContrastClass} hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                {t('footer.privacy')}
              </Link>
            </li>
            <li>
              <Link
                to="/terms"
                className={`${smallTextSizeClass} ${mutedContrastClass} hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                {t('footer.terms')}
              </Link>
            </li>
            <li>
              <Link
                to="/careers"
                className={`${smallTextSizeClass} ${mutedContrastClass} hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
              >
                Careers
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      {/* Social media */}
      <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-8">
        <div className="flex items-center justify-center gap-2">
          <span className={`${textSizeClass} font-medium mr-2`}>{t('footer.followUs')}</span>
          <a
            href="https://facebook.com/littleschittcreeklibrary"
            target="_blank"
            rel="noopener noreferrer"
            className={`p-2.5 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 transition-colors ${focusRingClass}`}
            aria-label={`${t('footer.followOnFacebook')} (${t('footer.externalLink')}, ${t('footer.opensInNewTab')})`}
          >
            <Facebook aria-hidden className="w-5 h-5" />
          </a>
          <a
            href="https://instagram.com/littleschittcreeklibrary"
            target="_blank"
            rel="noopener noreferrer"
            className={`p-2.5 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 transition-colors ${focusRingClass}`}
            aria-label={`${t('footer.followOnInstagram')} (${t('footer.externalLink')}, ${t('footer.opensInNewTab')})`}
          >
            <Instagram aria-hidden className="w-5 h-5" />
          </a>
          <a
            href="https://littleschittlibrary.substack.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`p-2.5 rounded-full bg-lsc-orange/10 hover:bg-lsc-orange/20 dark:bg-lsc-orange-light/20 dark:hover:bg-lsc-orange/30 transition-colors ${focusRingClass}`}
            aria-label={`${t('footer.followOnSubstack')} (${t('footer.externalLink')}, ${t('footer.opensInNewTab')})`}
          >
            <Mail aria-hidden className="w-5 h-5" />
          </a>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-lsc-border dark:border-lsc-dark/30 pt-8">
        <p className={`${smallTextSizeClass} text-center ${mutedContrastClass}`}>
          {t('footer.copyright')}
        </p>
      </div>
    </div>
  )
}
