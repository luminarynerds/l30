import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  HelpCircle,
  ChevronDown,
  Send,
  Car,
  Navigation,
  ArrowRight
} from 'lucide-react'

interface FAQItem {
  question: string
  answer: string
}

const faqItems: FAQItem[] = [
  {
    question: 'How do I get a library card?',
    answer: 'Visit us with proof of address (utility bill, lease, or government ID) and a photo ID. Cards are free for all Little Schitt Creek residents. Non-residents can purchase a card for $50/year. You can also start the process online through our Account page.',
  },
  {
    question: 'What are the loan periods?',
    answer: 'Books and audiobooks: 3 weeks. DVDs and Blu-rays: 1 week. Magazines: 2 weeks. New releases: 2 weeks (no renewal). Digital items vary by platform but are typically 2-3 weeks.',
  },
  {
    question: 'How do I renew items?',
    answer: 'You can renew items online through your account, by calling us at (613) 555-1234, or in person. Items can be renewed up to 2 times unless there is a hold placed by another patron.',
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
    answer: 'Check our System Status page anytime to see if the library system is working. You\'ll see the overall status, database health, and which services are online or offline. No login needed — it\'s available to everyone.',
  },
  {
    question: 'Something seems broken. Where do I report it?',
    answer: 'First, check our System Status page to see if we already know about the issue. If everything shows "operational" but something still isn\'t working, call us at (613) 555-1234 or email howdy@littleschitt.com. Please describe what you were trying to do — that helps us fix it faster.',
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
    <div className="space-y-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <section className="text-center py-6">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-lsc-cream dark:bg-earth-800/30 flex items-center justify-center">
            <Mail aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
            Contact Us
          </h1>
        </div>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 max-w-2xl mx-auto">
          Have a question or feedback? We would love to hear from you. Reach out using any of the methods below.
        </p>
      </section>

      {/* Quick Help Banner */}
      <section className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-800/50 flex items-center justify-center flex-shrink-0">
            <HelpCircle aria-hidden="true" className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">System Status</h2>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
              Before contacting us, check if the system is working. Our <a href="/api/v1/api-status/dashboard" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">System Status page</a> shows if services are up or down in real-time. No login needed.
            </p>
            <a href="/api/v1/api-status/dashboard" className="inline-flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:underline font-medium text-sm">
              View System Status <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Contact Info Cards */}
      <section className="grid md:grid-cols-3 gap-6">
        {/* Phone */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-2xl bg-lsc-cream dark:bg-lsc-brown/30 flex items-center justify-center mb-4">
            <Phone aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/50" />
          </div>
          <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Phone</h2>
          <a
            href="tel:6135551234"
            className="text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:hover:text-lsc-orange300 font-medium"
          >
            (613) 555-1234
          </a>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
            Mon-Thu: 9 AM - 8 PM<br />
            Fri-Sat: 10 AM - 6 PM<br />
            Sun: 1 PM - 5 PM
          </p>
        </div>

        {/* Email */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-2xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center mb-4">
            <Mail aria-hidden="true" className="w-5 h-5 text-lsc-dark/60 dark:text-lsc-cream/80" />
          </div>
          <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Email</h2>
          <a
            href="mailto:howdy@littleschitt.com"
            className="text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:hover:text-lsc-orange300 font-medium"
          >
            howdy@littleschitt.com
          </a>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
            We respond within 1-2 business days (Monday through Friday)
          </p>
        </div>

        {/* Address with Map */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
          <div className="w-10 h-10 rounded-2xl bg-lsc-cream dark:bg-earth-800/30 flex items-center justify-center mb-4">
            <MapPin aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
          </div>
          <h2 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Address</h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            123 Main Street<br />
            Little Schitt Creek, ON<br />
            K0A 1A0
          </p>
          {/* Map Placeholder */}
          <div className="mt-4 h-24 bg-lsc-cream dark:bg-lsc-brown rounded-2xl flex items-center justify-center border-2 border-dashed border-lsc-border dark:border-earth-700">
            <div className="text-center">
              <MapPin aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-cream/70 mx-auto mb-1" />
              <span className="text-xs text-lsc-cream0 dark:text-lsc-cream/70 dark:text-lsc-cream/80">Map</span>
            </div>
          </div>
        </div>
      </section>

      {/* Hours of Operation */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <Clock aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/50" />
          <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
            Hours of Operation
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-lsc-cream dark:bg-lsc-brown rounded-2xl p-4">
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">Monday - Thursday</h3>
            <p className="text-lsc-orange dark:text-lsc-orange-light font-semibold">9:00 AM - 8:00 PM</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown rounded-2xl p-4">
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">Friday - Saturday</h3>
            <p className="text-lsc-orange dark:text-lsc-orange-light font-semibold">10:00 AM - 6:00 PM</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-brown rounded-2xl p-4">
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">Sunday</h3>
            <p className="text-lsc-orange dark:text-lsc-orange-light font-semibold">1:00 PM - 5:00 PM</p>
          </div>
          <div className="bg-lsc-cream dark:bg-lsc-dark/20 rounded-2xl p-4">
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">Holidays</h3>
            <p className="text-lsc-orange dark:text-lsc-orange-light font-semibold text-sm">Closed on statutory holidays. Check our Events page for special hours.</p>
          </div>
        </div>
      </section>

      {/* Contact Form */}
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-6">
          Send Us a Message
        </h2>
        <form onSubmit={handleSubmit} className="space-y-6">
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
                className="w-full px-4 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 focus:ring-2 focus:ring-lsc-orange focus:border-transparent transition-colors"
                placeholder="Your name"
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
                className="w-full px-4 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 focus:ring-2 focus:ring-lsc-orange focus:border-transparent transition-colors"
                placeholder="your.email@example.com"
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
              className="w-full px-4 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent transition-colors"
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
              className="w-full px-4 py-3 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder-lsc-dark/50 dark:placeholder-lsc-cream/80 focus:ring-2 focus:ring-lsc-orange focus:border-transparent transition-colors resize-none"
              placeholder="How can we help you?"
            />
          </div>

          {/* Submit Status */}
          {submitStatus === 'success' && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-2xl">
              <p className="text-green-700 dark:text-green-400 font-medium">
                Thank you for your message! We will get back to you soon.
              </p>
            </div>
          )}
          {submitStatus === 'error' && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl">
              <p className="text-red-700 dark:text-red-400 font-medium">
                Unable to send your message (this is usually a temporary email issue). Please try again in a moment, or contact us directly at (613) 555-1234.
              </p>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange disabled:bg-lsc-orange text-white font-medium rounded-2xl transition-colors"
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
      <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <HelpCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light dark:text-lsc-cream/50" />
            <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream">
              Frequently Asked Questions
            </h2>
          </div>
          <Link
            to="/faq"
            className="text-sm text-lsc-orange hover:text-lsc-orange/80 font-medium flex items-center gap-1"
          >
            View All FAQs
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="space-y-3">
          {faqItems.map((item, index) => (
            <div
              key={index}
              className="border border-lsc-border dark:border-earth-700 rounded-2xl overflow-hidden"
            >
              <button
                onClick={() => toggleFAQ(index)}
                aria-expanded={openFAQ === index}
                aria-label={`Toggle FAQ: ${item.question}`}
                className="w-full flex items-center justify-between p-4 text-left bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-white dark:hover:bg-lsc-brown/90 transition-colors"
              >
                <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                  {item.question}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-lsc-dark/60 dark:text-lsc-cream/80 transition-transform ${
                    openFAQ === index ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFAQ === index && (
                <div className="p-4 bg-lsc-white dark:bg-earth-800 border-t border-lsc-border dark:border-earth-700">
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/80 leading-relaxed">
                    {item.answer}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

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
              The library is located in downtown Little Schitt Creek, on the corner of Main Street and Library Lane,
              directly across from the Town Hall. Look for the historic brick building with the green awning.
            </p>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              <strong>From Highway 7:</strong> Take Exit 42 toward Little Schitt Creek. Continue on County Road 15
              for 3 km, then turn left onto Main Street. The library is 200 meters on your right.
            </p>
          </div>

          {/* Parking Info */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Car aria-hidden="true" className="w-5 h-5 text-lsc-dark/60 dark:text-lsc-cream/80" />
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">Parking</h3>
            </div>
            <ul className="space-y-2 text-lsc-dark/70 dark:text-lsc-cream/80">
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-cream0 mt-2 flex-shrink-0" />
                <span><strong>Free parking lot</strong> behind the library (enter via Library Lane) - 45 spaces including 4 accessible spots</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-cream0 mt-2 flex-shrink-0" />
                <span><strong>Street parking</strong> on Main Street - 2-hour limit, free</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-cream0 mt-2 flex-shrink-0" />
                <span><strong>Bike racks</strong> available at the front entrance</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-2 h-2 rounded-full bg-lsc-cream0 mt-2 flex-shrink-0" />
                <span><strong>Bus Stop</strong> - Route 12 stops directly in front of the library</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  )
}
