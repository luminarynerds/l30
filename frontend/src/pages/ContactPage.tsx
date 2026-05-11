/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  HelpCircle,
  Send,
  Car,
  Navigation,
  ArrowRight,
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import QuickContactCard from '@/components/QuickContactCard'
import { useTranslation} from '@/i18n'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useBranding } from '@/contexts/BrandingContext'

const subjectOptionKeys = [
  'generalInquiry',
  'libraryCard',
  'programsEvents',
  'suggestPurchase',
  'reportIssue',
  'other',
] as const

export default function ContactPage(): React.ReactElement {
    const branding = useBranding()
  const { t } = useTranslation()
  usePageTitle(t('contact.pageTitle'))
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const statusRef = useRef<HTMLDivElement>(null)

  // Move focus to the status message so screen readers announce submit outcome
  useEffect(() => {
    if (submitStatus !== 'idle' && statusRef.current) {
      statusRef.current.focus()
    }
  }, [submitStatus])

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ): void => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setIsSubmitting(true)
    setSubmitStatus('idle')

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      setSubmitStatus('success')
      setFormData({ name: '', email: '', subject: '', message: '' })
    } catch {
      setSubmitStatus('error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <StandardPageLayout
      title={t('contact.pageTitle')}
      subtitle={t('contact.haveAQuestionOrFeedback')}
      icon={MessageCircle}
    >

      {/* Quick Help Banner */}
      <section className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-earth-100 dark:bg-earth-800/50 flex items-center justify-center flex-shrink-0">
            <HelpCircle aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">{t('contact.systemStatus')}</h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
              {t('contact.systemStatusText1')} <a href="/status" className="text-lsc-rose dark:text-lsc-rose-light hover:underline font-medium">{t('contact.systemStatusPage')}</a> {t('contact.systemStatusText2')}
            </p>
            <a href="/status" className="inline-flex items-center gap-2 text-lsc-rose dark:text-lsc-rose-light hover:underline font-medium text-sm">
              {t('contact.viewSystemStatus')} <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Quick Numbers */}
      <QuickContactCard />

      {/* Contact Info Cards */}
      <section className="grid md:grid-cols-3 gap-6">
        {/* Phone */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-lsc-cream dark:bg-lsc-brown/30 flex items-center justify-center mb-4">
            <Phone aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light dark:text-lsc-cream/70" />
          </div>
          <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">{t('contact.phone')}</h2>
          {branding.phone && <a
            href={`tel:${branding.phone.replace(/\D/g, '')}`}
            className="text-lsc-rose dark:text-lsc-rose-light hover:text-lsc-rose dark:hover:text-lsc-rose-300 font-medium"
          >
            {branding.phone}
          </a>}
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            {t('contact.phoneHoursMonThu')}<br />
            {t('contact.phoneHoursFriSat')}<br />
            {t('contact.phoneHoursSun')}
          </p>
        </div>

        {/* Email */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center mb-4">
            <Mail aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          </div>
          <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">{t('contact.email')}</h2>
          {branding.contact_email && <a
            href={`mailto:${branding.contact_email}`}
            className="text-lsc-rose dark:text-lsc-rose-light hover:text-lsc-rose dark:hover:text-lsc-rose-300 font-medium"
          >
            {branding.contact_email}
          </a>}
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
            {t('contact.emailResponseTime')}
          </p>
        </div>

        {/* Address with Map */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-lsc-cream dark:bg-earth-800/30 flex items-center justify-center mb-4">
            <MapPin aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />
          </div>
          <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">{t('contact.address')}</h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
            Contact us at{' '}
            {branding.contact_email && <a
              href={`mailto:${branding.contact_email}`}
              className="text-lsc-rose dark:text-lsc-rose-light hover:underline font-medium"
            >
              {branding.contact_email}
            </a>}{' '}
            for mailing information.
          </p>
        </div>
      </section>

      {/* Hours link */}
      <div className="flex items-center gap-2 px-2">
        <Clock aria-hidden="true" className="w-4 h-4 text-lsc-rose" />
        <Link to="/branches" className="text-sm text-lsc-rose hover:underline font-medium">
          {t('contact.viewHoursAndLocations')}
        </Link>
      </div>

      {/* Contact Form */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-6">
          {t('contact.sendMessage')}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <fieldset className="space-y-6">
          <legend className="sr-only">{t('contact.sendMessage')}</legend>
          <div className="grid md:grid-cols-2 gap-6">
            {/* Name */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                {t('contact.nameLabel')} <span className="text-status-danger-500 dark:text-status-danger-400 dark:text-status-danger-400">*</span>
              </label>
              <input
                type="text"
                id="name"
                name="name"
                required
                value={formData.name}
                onChange={handleInputChange}
                aria-required="true"
                aria-describedby={submitStatus === 'error' ? 'contact-status' : undefined}
                className="w-full px-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-rose focus:border-transparent transition-colors"
                placeholder={t('placeholder.escalationModal.yourName')}
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                {t('contact.emailLabel')} <span className="text-status-danger-500 dark:text-status-danger-400 dark:text-status-danger-400">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                aria-required="true"
                aria-describedby={submitStatus === 'error' ? 'contact-status' : undefined}
                className="w-full px-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-rose focus:border-transparent transition-colors"
                placeholder={t('placeholder.authModals.youremailexamplecom')}
              />
            </div>
          </div>

          {/* Subject */}
          <div>
            <label htmlFor="subject" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              {t('contact.subjectLabel')} <span className="text-status-danger-500 dark:text-status-danger-400 dark:text-status-danger-400">*</span>
            </label>
            <select
              id="subject"
              name="subject"
              required
              value={formData.subject}
              onChange={handleInputChange}
              aria-required="true"
              aria-describedby={submitStatus === 'error' ? 'contact-status' : undefined}
              className="w-full px-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent transition-colors"
            >
              <option value="">{t('contact.selectSubject')}</option>
              {subjectOptionKeys.map((key) => (
                <option key={key} value={key}>
                  {t(`contact.subjectOptions.${key}`)}
                </option>
              ))}
            </select>
          </div>

          {/* Message */}
          <div>
            <label htmlFor="message" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              {t('contact.messageLabel')} <span className="text-status-danger-500 dark:text-status-danger-400 dark:text-status-danger-400">*</span>
            </label>
            <textarea
              id="message"
              name="message"
              required
              rows={5}
              value={formData.message}
              onChange={handleInputChange}
              aria-required="true"
              aria-describedby={submitStatus === 'error' ? 'contact-status' : undefined}
              className="w-full px-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-rose focus:border-transparent transition-colors resize-none"
              placeholder={t('contact.howCanWeHelpYou')}
            />
          </div>
          </fieldset>

          {/* Submit Status */}
          {submitStatus === 'success' && (
            <div
              ref={statusRef}
              id="contact-status"
              tabIndex={-1}
              role="alert"
              className="p-4 bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-xl"
            >
              <p className="text-status-success-700 dark:text-status-success-400 font-medium">
                {t('contact.successMessage')}
              </p>
            </div>
          )}
          {submitStatus === 'error' && (
            <div
              ref={statusRef}
              id="contact-status"
              tabIndex={-1}
              role="alert"
              className="p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl"
            >
              <p className="text-status-danger-700 dark:text-status-danger-400 font-medium">
                {t('contact.errorMessage')}
              </p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-lsc-rose text-white font-medium rounded-xl transition-colors"
          >
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full motion-safe:animate-spin" />
                {t('contact.sending')}
              </>
            ) : (
              <>
                <Send aria-hidden="true" className="w-5 h-5" />
                {t('contact.sendMessageBtn')}
              </>
            )}
          </button>
        </form>
      </section>

      {/* Need more help? */}
      <div className="flex items-center gap-2 px-2">
        <HelpCircle aria-hidden="true" className="w-4 h-4 text-lsc-rose" />
        <Link to="/help" className="text-sm text-lsc-rose hover:underline font-medium">
          {t('contact.browseHelpCenter')}
        </Link>
      </div>

      {/* Directions Section */}
      <section className="bg-gradient-to-br from-lsc-cream to-lsc-cream dark:from-earth-800 dark:to-earth-800 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-6">
          <Navigation aria-hidden="true" className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            {t('contact.gettingHere')}
          </h2>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Directions */}
          <div>
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">{t('contact.directions')}</h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
              {t('contact.directionsText')}
            </p>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              <strong>{t('contact.fromHighwayBold')}</strong> {t('contact.fromHighwayText')}
            </p>
          </div>

          {/* Parking Info */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Car aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">{t('contact.parking')}</h3>
            </div>
            <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/70">
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-rose mt-2 flex-shrink-0" />
                <span><strong>{t('contact.parkingLotBold')}</strong> {t('contact.parkingLotText')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-rose mt-2 flex-shrink-0" />
                <span><strong>{t('contact.streetParkingBold')}</strong> {t('contact.streetParkingText')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-rose mt-2 flex-shrink-0" />
                <span><strong>{t('contact.bikeRacksBold')}</strong> {t('contact.bikeRacksText')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-rose mt-2 flex-shrink-0" />
                <span><strong>{t('contact.busStopBold')}</strong> {t('contact.busStopText')}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </StandardPageLayout>
  )
}
