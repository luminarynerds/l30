import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  HelpCircle,
  ChevronDown,
  Send,
  Car,
  Navigation,
  ArrowRight
} from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { useTranslation } from '@/i18n'
import { usePageTitle } from '@/hooks/usePageTitle'
import { libraryConfig } from '@/config/library'

interface FAQItem {
  question: string
  answer: string
}

const faqItems: FAQItem[] = [
  {
    question: 'How do I get a library card?',
    answer: `Visit us with proof of address (utility bill, lease, or government ID) and a photo ID. Cards are free for all ${libraryConfig.city} residents. Non-residents can purchase a card for $50/year. You can also start the process online through our Account page.`,
  },
  {
    question: 'What are the loan periods?',
    answer: 'Books and audiobooks: 3 weeks. DVDs and Blu-rays: 1 week. Magazines: 2 weeks. New releases: 2 weeks (no renewal). Digital items vary by platform but are typically 2-3 weeks.',
  },
  {
    question: 'How do I renew items?',
    answer: 'You can renew items online through your account, by calling us at (555) 123-4567, or in person. Items can be renewed up to 2 times unless there is a hold placed by another patron.',
  },
  {
    question: 'Do you offer interlibrary loan?',
    answer: 'Yes! If we do not have what you are looking for, we can request it from another library in our consortium. Requests typically take 1-2 weeks. There is no charge for books; a small fee may apply for special materials.',
  },
  {
    question: 'How do I book a meeting room?',
    answer: 'Meeting rooms can be booked online through our Events page or by calling the library. Rooms are available free for non-profit community groups and $25/hour for private events. Booking opens 30 days in advance.',
  },
  {
    question: 'What is the WiFi password?',
    answer: 'Our public WiFi network is "LSC-Library-Guest" and no password is required. For faster speeds on "LSC-Library-Plus", use your library card number as the password. Free WiFi is available during all open hours.',
  },
  {
    question: 'Is the system down? How do I check the status?',
    answer: 'Check our System Status page anytime to see if the library system is working. You\'ll see the overall status, database health, and which services are online or offline. No login needed - it\'s available to everyone.',
  },
  {
    question: 'Something seems broken. Where do I report it?',
    answer: `First, check our System Status page to see if we already know about the issue. If everything shows "operational" but something still isn't working, call us at (555) 123-4567 or email ${libraryConfig.email}. Please describe what you were trying to do - that helps us fix it faster.`,
  },
]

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
  const [openFAQ, setOpenFAQ] = useState<number | null>(null)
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

  const toggleFAQ = (index: number): void => {
    setOpenFAQ(openFAQ === index ? null : index)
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
            <HelpCircle aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">System Status</h2>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
              Before contacting us, check if the system is working. Our <a href="/status" className="text-brand-accent dark:text-brand-accent-light hover:underline font-medium">System Status page</a> shows if services are up or down in real-time. No login needed.
            </p>
            <a href="/status" className="inline-flex items-center gap-2 text-brand-accent dark:text-brand-accent-light hover:underline font-medium text-sm">
              View System Status <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Contact Info Cards */}
      <section className="grid md:grid-cols-3 gap-6">
        {/* Phone */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-brand-cream dark:bg-brand-surface/30 flex items-center justify-center mb-4">
            <Phone aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light dark:text-brand-cream/70" />
          </div>
          <h2 className="font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">Phone</h2>
          <a
            href="tel:5551234567"
            className="text-brand-accent dark:text-brand-accent-light hover:text-brand-accent dark:hover:text-brand-accent300 font-medium"
          >
            (555) 123-4567
          </a>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">
            Mon-Thu: 9 AM - 8 PM<br />
            Fri-Sat: 10 AM - 6 PM<br />
            Sun: 9 AM - 8 PM
          </p>
        </div>

        {/* Email */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-brand-cream dark:bg-brand-surface flex items-center justify-center mb-4">
            <Mail aria-hidden="true" className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" />
          </div>
          <h2 className="font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">Email</h2>
          <a
            href={`mailto:${libraryConfig.email}`}
            className="text-brand-accent dark:text-brand-accent-light hover:text-brand-accent dark:hover:text-brand-accent300 font-medium"
          >
            {libraryConfig.email}
          </a>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">
            We respond within 1-2 business days (Monday through Friday)
          </p>
        </div>

        {/* Address with Map */}
        <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-brand-cream dark:bg-earth-800/30 flex items-center justify-center mb-4">
            <MapPin aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          </div>
          <h2 className="font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">Address</h2>
          <p className="text-brand-dark/70 dark:text-brand-cream/80">
            123 Main Street<br />
            {libraryConfig.city}, SN<br />
            12345
          </p>
          {/* Map Placeholder */}
          <div className="mt-4 h-24 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center border-2 border-dashed border-brand-border dark:border-earth-700">
            <div className="text-center">
              <MapPin aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-cream/70 mx-auto mb-1" />
              <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Map</span>
            </div>
          </div>
        </div>
      </section>

      {/* Hours of Operation */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <Clock aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light dark:text-brand-cream/70" />
          <h2 className="font-serif font-bold text-xl text-brand-dark dark:text-brand-cream">
            Hours of Operation
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4">
            <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-2">Monday - Thursday</h3>
            <p className="text-brand-accent dark:text-brand-accent-light font-semibold">9:00 AM - 8:00 PM</p>
          </div>
          <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4">
            <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-2">Friday - Saturday</h3>
            <p className="text-brand-accent dark:text-brand-accent-light font-semibold">10:00 AM - 6:00 PM</p>
          </div>
          <div className="bg-brand-cream dark:bg-brand-surface rounded-xl p-4">
            <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-2">Sunday</h3>
            <p className="text-brand-accent dark:text-brand-accent-light font-semibold">9:00 AM - 8:00 PM</p>
          </div>
          <div className="bg-brand-cream dark:bg-brand-dark/20 rounded-xl p-4">
            <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-2">Holidays</h3>
            <p className="text-brand-accent dark:text-brand-accent-light font-semibold text-sm">{t('contact.closedOnStatutoryHolidaysCheck')}</p>
          </div>
        </div>
      </section>

      {/* Contact Form */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif font-bold text-xl text-brand-dark dark:text-brand-cream mb-6">
          Send Us a Message
        </h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Name */}
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-2">
                Name <span className="text-red-500 dark:text-red-400 dark:text-red-400">*</span>
              </label>
              <input
                type="text"
                id="name"
                name="name"
                required
                value={formData.name}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent transition-colors"
                placeholder="Your name"
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-2">
                Email <span className="text-red-500 dark:text-red-400 dark:text-red-400">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent transition-colors"
                placeholder="your.email@example.com"
              />
            </div>
          </div>

          {/* Subject */}
          <div>
            <label htmlFor="subject" className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-2">
              Subject <span className="text-red-500 dark:text-red-400 dark:text-red-400">*</span>
            </label>
            <select
              id="subject"
              name="subject"
              required
              value={formData.subject}
              onChange={handleInputChange}
              className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent transition-colors"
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
            <label htmlFor="message" className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-2">
              Message <span className="text-red-500 dark:text-red-400 dark:text-red-400">*</span>
            </label>
            <textarea
              id="message"
              name="message"
              required
              rows={5}
              value={formData.message}
              onChange={handleInputChange}
              className="w-full px-4 py-3 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent transition-colors resize-none"
              placeholder={t('contact.howCanWeHelpYou')}
            />
          </div>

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
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-brand-accent text-white font-medium rounded-xl transition-colors"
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

      {/* FAQ Section */}
      <section className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <HelpCircle aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light dark:text-brand-cream/70" />
            <h2 className="font-serif font-bold text-xl text-brand-dark dark:text-brand-cream">
              Frequently Asked Questions
            </h2>
          </div>
          <Link
            to="/faq"
            className="text-sm text-brand-accent hover:text-brand-accent/80 font-medium flex items-center gap-1"
          >
            View All FAQs
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="space-y-3">
          {faqItems.map((item, index) => (
            <div
              key={index}
              className="border border-brand-border dark:border-earth-700 rounded-xl overflow-hidden"
            >
              <button
                onClick={() => toggleFAQ(index)}
                aria-expanded={openFAQ === index}
                aria-label={`Toggle FAQ: ${item.question}`}
                className="w-full flex items-center justify-between p-4 text-left bg-brand-cream dark:bg-brand-surface hover:bg-brand-white dark:hover:bg-brand-surface/90 transition-colors"
              >
                <span className="font-medium text-brand-dark dark:text-brand-cream">
                  {item.question}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80 transition-transform ${
                    openFAQ === index ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFAQ === index && (
                <div className="p-4 bg-brand-white dark:bg-earth-800 border-t border-brand-border dark:border-earth-700">
                  <p className="text-brand-dark/70 dark:text-brand-cream/80 leading-relaxed">
                    {item.answer}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Directions Section */}
      <section className="bg-gradient-to-br from-brand-cream to-brand-cream dark:from-earth-800 dark:to-earth-800 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-6">
          <Navigation aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
          <h2 className="font-serif font-bold text-xl text-brand-dark dark:text-brand-cream">
            Getting Here
          </h2>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Directions */}
          <div>
            <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-3">Directions</h3>
            <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
              The library is located in downtown {libraryConfig.city}, on the corner of Main Street and Library Lane,
              directly across from the Town Hall. Look for the historic brick building with the green awning.
            </p>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">
              <strong>From Highway 7:</strong> Take Exit 42 toward {libraryConfig.city}. Continue on County Road 15
              for 3 km, then turn left onto Main Street. The library is 200 meters on your right.
            </p>
          </div>

          {/* Parking Info */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Car aria-hidden="true" className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" />
              <h3 className="font-medium text-brand-dark dark:text-brand-cream">Parking</h3>
            </div>
            <ul className="space-y-2 text-brand-dark/70 dark:text-brand-cream/80">
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-accent mt-2 flex-shrink-0" />
                <span><strong>Free parking lot</strong> behind the library (enter via Library Lane) - 45 spaces including 4 accessible spots</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-accent mt-2 flex-shrink-0" />
                <span><strong>Street parking</strong> on Main Street - 2-hour limit, free</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-accent mt-2 flex-shrink-0" />
                <span><strong>Bike racks</strong> available at the front entrance</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-accent mt-2 flex-shrink-0" />
                <span><strong>Bus Stop</strong> - Route 12 stops directly in front of the library</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </StandardPageLayout>
  )
}
