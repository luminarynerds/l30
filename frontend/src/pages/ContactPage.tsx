import { useState } from 'react'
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
import { CONTACT_EMAIL } from '@/constants/contact'

const subjectOptions = [
  'General Inquiry',
  'Library Card',
  'Programs & Events',
  'Suggest a Purchase',
  'Report an Issue',
  'Other',
]

export default function ContactPage(): React.ReactElement {
  usePageTitle('Contact Us')
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle')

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
      title="Contact Us"
      subtitle={t('contact.haveAQuestionOrFeedback')}
      icon={MessageCircle}
    >

      {/* Quick Help Banner */}
      <section className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-earth-100 dark:bg-earth-800/50 flex items-center justify-center flex-shrink-0">
            <HelpCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">System Status</h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
              Before contacting us, check if the system is working. Our <a href="/status" className="text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium">System Status page</a> shows if services are up or down in real-time. No login needed.
            </p>
            <a href="/status" className="inline-flex items-center gap-2 text-lsc-orange dark:text-lsc-orange-light hover:underline font-medium text-sm">
              View System Status <ArrowRight aria-hidden="true" className="w-4 h-4" />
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
            <Phone aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/70" />
          </div>
          <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Phone</h2>
          <a
            href="tel:5551234567"
            className="text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:hover:text-lsc-orange300 font-medium"
          >
            (555) 123-4567
          </a>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
            Mon-Thu: 9 AM - 8 PM<br />
            Fri-Sat: 10 AM - 6 PM<br />
            Sun: 9 AM - 8 PM
          </p>
        </div>

        {/* Email */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center mb-4">
            <Mail aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
          </div>
          <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Email</h2>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:hover:text-lsc-orange300 font-medium"
          >
            {CONTACT_EMAIL}
          </a>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
            We respond within 1-2 business days (Monday through Friday)
          </p>
        </div>

        {/* Address with Map */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-lsc-cream dark:bg-earth-800/30 flex items-center justify-center mb-4">
            <MapPin aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Address</h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            123 Main Street<br />
            Our Town, SN<br />
            12345
          </p>
          {/* Map Placeholder */}
          <div className="mt-4 h-24 bg-lsc-cream dark:bg-lsc-brown rounded-xl flex items-center justify-center border-2 border-dashed border-lsc-border dark:border-earth-700">
            <div className="text-center">
              <MapPin aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-cream/70 mx-auto mb-1" />
              <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Map</span>
            </div>
          </div>
        </div>
      </section>

      {/* Hours link */}
      <div className="flex items-center gap-2 px-2">
        <Clock aria-hidden="true" className="w-4 h-4 text-lsc-orange" />
        <Link to="/branches" className="text-sm text-lsc-orange hover:underline font-medium">
          View hours and locations →
        </Link>
      </div>

      {/* Contact Form */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-6">
          Send Us a Message
        </h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <fieldset className="space-y-6">
          <legend className="sr-only">Send Us a Message</legend>
          <div className="grid md:grid-cols-2 gap-6">
            {/* Name */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                Name <span className="text-red-500 dark:text-red-400 dark:text-red-400">*</span>
              </label>
              <input
                type="text"
                id="name"
                name="name"
                required
                value={formData.name}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:border-transparent transition-colors"
                placeholder={t('placeholder.escalationModal.yourName')}
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
                Email <span className="text-red-500 dark:text-red-400 dark:text-red-400">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:border-transparent transition-colors"
                placeholder={t('placeholder.authModals.youremailexamplecom')}
              />
            </div>
          </div>

          {/* Subject */}
          <div>
            <label htmlFor="subject" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              Subject <span className="text-red-500 dark:text-red-400 dark:text-red-400">*</span>
            </label>
            <select
              id="subject"
              name="subject"
              required
              value={formData.subject}
              onChange={handleInputChange}
              className="w-full px-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent transition-colors"
            >
              <option value="">Select a subject...</option>
              {subjectOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          {/* Message */}
          <div>
            <label htmlFor="message" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-2">
              Message <span className="text-red-500 dark:text-red-400 dark:text-red-400">*</span>
            </label>
            <textarea
              id="message"
              name="message"
              required
              rows={5}
              value={formData.message}
              onChange={handleInputChange}
              className="w-full px-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-lsc-orange focus:border-transparent transition-colors resize-none"
              placeholder={t('contact.howCanWeHelpYou')}
            />
          </div>
          </fieldset>

          {/* Submit Status */}
          {submitStatus === 'success' && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
              <p className="text-green-700 dark:text-green-400 font-medium">
                Thank you for your message! We will get back to you soon.
              </p>
            </div>
          )}
          {submitStatus === 'error' && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
              <p className="text-red-700 dark:text-red-400 font-medium">
                Unable to send your message (this is usually a temporary email issue). Please try again in a moment, or contact us directly at (555) 123-4567.
              </p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange text-white font-medium rounded-xl transition-colors"
          >
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full motion-safe:animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send aria-hidden="true" className="w-5 h-5" />
                Send Message
              </>
            )}
          </button>
        </form>
      </section>

      {/* Need more help? */}
      <div className="flex items-center gap-2 px-2">
        <HelpCircle aria-hidden="true" className="w-4 h-4 text-lsc-orange" />
        <Link to="/help" className="text-sm text-lsc-orange hover:underline font-medium">
          Browse our Help Center →
        </Link>
      </div>

      {/* Directions Section */}
      <section className="bg-gradient-to-br from-lsc-cream to-lsc-cream dark:from-earth-800 dark:to-earth-800 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-6">
          <Navigation aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            Getting Here
          </h2>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Directions */}
          <div>
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Directions</h3>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
              The library is located downtown, on the corner of Main Street and Library Lane,
              directly across from the Town Hall. Look for the historic brick building with the green awning.
            </p>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              <strong>From Highway 7:</strong> Take Exit 42 toward town. Continue on County Road 15
              for 3 km, then turn left onto Main Street. The library is 200 meters on your right.
            </p>
          </div>

          {/* Parking Info */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Car aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">Parking</h3>
            </div>
            <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/80">
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-orange mt-2 flex-shrink-0" />
                <span><strong>Free parking lot</strong> behind the library (enter via Library Lane) - 45 spaces including 4 accessible spots</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-orange mt-2 flex-shrink-0" />
                <span><strong>Street parking</strong> on Main Street - 2-hour limit, free</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-orange mt-2 flex-shrink-0" />
                <span><strong>Bike racks</strong> available at the front entrance</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-orange mt-2 flex-shrink-0" />
                <span><strong>Bus Stop</strong> - Route 12 stops directly in front of the library</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </StandardPageLayout>
  )
}
