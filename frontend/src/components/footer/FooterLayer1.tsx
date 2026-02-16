import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, MapPin, Phone, Mail, Send, X } from 'lucide-react'
import { useTranslation } from '../../i18n/I18nContext'
import { subscribeToNewsletter } from '../../api/marketing-api'

interface FooterLayer1Props {
  focusRingClass: string
  textSizeClass: string
  headingTextSizeClass: string
  smallTextSizeClass: string
  contrastClass: string
  mutedContrastClass: string
}

export default function FooterLayer1({
  focusRingClass,
  textSizeClass,
  headingTextSizeClass,
  smallTextSizeClass,
  contrastClass,
  mutedContrastClass,
}: FooterLayer1Props) {
  const { t } = useTranslation()

  const [email, setEmail] = useState('')
  const [isSubscribing, setIsSubscribing] = useState(false)
  const [subscribeStatus, setSubscribeStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [newsletterDismissed, setNewsletterDismissed] = useState(() => {
    return localStorage.getItem('newsletterDismissed') === 'true'
  })

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return

    setIsSubscribing(true)
    setSubscribeStatus('idle')

    try {
      await subscribeToNewsletter({
        email,
        consent_source: 'newsletter_form',
      })
      setSubscribeStatus('success')
      setEmail('')
    } catch {
      setSubscribeStatus('error')
    } finally {
      setIsSubscribing(false)
    }
  }

  const dismissNewsletter = () => {
    setNewsletterDismissed(true)
    localStorage.setItem('newsletterDismissed', 'true')
  }

  const googleMapsUrl = 'https://www.google.com/maps/search/?api=1&query=123+Main+Street+Little+Schitt+Creek+SN+12345'

  return (
    <div className="space-y-12">
      {/* Logo and tagline */}
      <div className="mb-10">
        <Link
          to="/"
          className={`inline-flex items-center gap-3 mb-2 rounded-lg ${focusRingClass}`}
        >
          <BookOpen aria-hidden className="w-6 h-6 text-lsc-orange" />
          <span className={`${headingTextSizeClass} font-serif font-bold`}>
            {t('header.libraryFullName')}
          </span>
        </Link>
        <p className={`${textSizeClass} ${mutedContrastClass}`}>
          {t('footer.tagline')}
        </p>
      </div>

      {/* Newsletter signup - dismissable */}
      {!newsletterDismissed && (
        <div className="mb-12 p-6 bg-lsc-orange/10 dark:bg-lsc-orange/20 rounded-xl relative">
          <button
            onClick={dismissNewsletter}
            className={`absolute top-3 right-3 p-1.5 rounded-lg hover:bg-lsc-orange/20 ${focusRingClass}`}
            aria-label={t('common.close')}
          >
            <X aria-hidden className="w-4 h-4" />
          </button>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pr-8">
            <div>
              <h2 className={`${textSizeClass} font-semibold uppercase tracking-wider mb-1`}>
                {t('footer.stayUpdated')}
              </h2>
              <p className={`${textSizeClass} ${mutedContrastClass}`}>
                {t('footer.newsletterDesc')}
              </p>
              <p className={`${smallTextSizeClass} ${mutedContrastClass} mt-1 italic`}>
                {t('footer.newsletterOptional')}
              </p>
            </div>
            <form onSubmit={handleNewsletterSubmit} className="flex gap-2 w-full md:w-auto">
              <label htmlFor="footer-email" className="sr-only">
                {t('footer.emailPlaceholder')}
              </label>
              <input
                id="footer-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder={t('footer.emailPlaceholder')}
                className={`flex-1 md:w-64 px-4 py-2.5 rounded-xl border border-lsc-border dark:border-lsc-dark/30 bg-white dark:bg-lsc-dark ${textSizeClass} ${focusRingClass}`}
                required
                disabled={isSubscribing}
                aria-describedby="newsletter-hint"
              />
              <button
                type="submit"
                disabled={isSubscribing}
                className={`px-4 py-2.5 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl ${textSizeClass} font-medium transition-colors flex items-center gap-2 disabled:opacity-50 ${focusRingClass}`}
              >
                <Send aria-hidden className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {isSubscribing ? t('footer.subscribing') : t('footer.subscribe')}
                </span>
              </button>
            </form>
          </div>
          <p id="newsletter-hint" className={`${smallTextSizeClass} ${mutedContrastClass} mt-2`}>
            {t('footer.newsletterWhatHappens')}
          </p>
          {subscribeStatus === 'success' && (
            <p className={`mt-3 ${textSizeClass} text-green-700 dark:text-green-400`} role="status">
              {t('footer.subscribeSuccess')}
            </p>
          )}
          {subscribeStatus === 'error' && (
            <p className={`mt-3 ${textSizeClass} text-red-700 dark:text-red-400`} role="alert">
              {t('footer.subscribeError')}
            </p>
          )}
        </div>
      )}

      {/* Contact section */}
      <section aria-labelledby="footer-contact-heading" className="mb-10">
        <h3 id="footer-contact-heading" className={`${textSizeClass} font-semibold uppercase tracking-wider mb-4`}>
          {t('footer.contact')}
        </h3>
        <address className={`not-italic space-y-3 ${textSizeClass}`}>
          <p className="flex items-start gap-3">
            <MapPin
              aria-hidden
              className="w-5 h-5 mt-0.5 flex-shrink-0 text-lsc-orange"
            />
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
            >
              {t('footer.address')}
              <br />
              {t('footer.city')}
              <span className="sr-only"> ({t('footer.opensInNewTab')}) ({t('footer.mapsOpensApp')})</span>
            </a>
          </p>
          <p className="flex items-center gap-3">
            <Phone
              aria-hidden
              className="w-5 h-5 flex-shrink-0 text-lsc-orange"
            />
            <a
              href="tel:5551234567"
              className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
            >
              {t('footer.phone')}
              <span className="sr-only"> ({t('footer.phoneCallsApp')})</span>
            </a>
          </p>
          <p className="flex items-center gap-3">
            <Mail
              aria-hidden
              className="w-5 h-5 flex-shrink-0 text-lsc-orange"
            />
            <a
              href="mailto:howdy@littleschitt.com"
              className={`hover:text-lsc-orange transition-colors rounded ${focusRingClass}`}
            >
              {t('footer.email')}
              <span className="sr-only"> ({t('footer.emailOpensApp')})</span>
            </a>
          </p>
        </address>
      </section>

      {/* Prominent CTA */}
      <div className="mb-10">
        <Link
          to="/register"
          className={`inline-block px-8 py-4 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-xl ${textSizeClass} font-bold transition-colors ${focusRingClass}`}
        >
          {t('footer.getCardCta')}
        </Link>
      </div>
    </div>
  )
}
