import * as Sentry from "@sentry/browser"
import { useState } from 'react'
import { X, Mail, Phone, MapPin } from 'lucide-react'
import toast from 'react-hot-toast'
import { createSupportTicket } from '@/api/support-api'
import { isApiError } from '@/lib/api-client'
import { useTranslation } from '@/i18n'

interface EscalationModalProps {
  guideTitle: string
  stepNumber: number
  totalSteps: number
}

export default function EscalationModal({
  guideTitle,
  stepNumber,
  totalSteps,
}: EscalationModalProps): React.ReactElement {
  const { t } = useTranslation()
  const [showModal, setShowModal] = useState(false)
  const [selectedMethod, setSelectedMethod] = useState<'email' | 'phone' | 'visit' | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    issue: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!formData.name || !formData.email || !formData.issue) {
      toast.error(t('components.escalation.pleaseFillInAllRequired'))
      return
    }

    if (!selectedMethod) {
      toast.error(t('components.escalation.pleaseSelectASupportMethod'))
      return
    }

    setIsSubmitting(true)
    try {
      const supportTicket = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        guide: guideTitle,
        step: stepNumber,
        totalSteps,
        issue: formData.issue,
        method: selectedMethod,
        timestamp: new Date().toISOString(),
      }

      // Create support ticket via API
      const response = await createSupportTicket(supportTicket)

      // Show success message with ticket reference
      toast.success(
        `Support request submitted! Reference: ${response.reference_number}. We'll be in touch soon.`
      )

      // Clear form and close modal
      setShowModal(false)
      setFormData({ name: '', email: '', phone: '', issue: '' })
      setSelectedMethod(null)
    } catch (error: unknown) {
      let errorMessage = 'Failed to submit support request. Please try again.'

      if (isApiError(error)) {
        if (error.status === 400) {
          errorMessage = 'Invalid form data. Please check and try again.'
        } else if (error.status === 401) {
          errorMessage = 'Please sign in to submit a support request.'
        } else if (error.status === 429) {
          errorMessage = 'Too many requests. Please wait a moment and try again.'
        } else if (error.status >= 500) {
          errorMessage = 'Server error. Please try again later.'
        } else {
          errorMessage = error.detail || errorMessage
        }
      }

      toast.error(errorMessage)
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!showModal) {
    return (
      <div>
        <button
          onClick={() => setShowModal(true)}
          className="px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium transition-colors"
        >
          Contact Support
        </button>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="border-b border-brand-border dark:border-earth-700 p-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-brand-dark dark:text-earth-50">
              Get Support
            </h2>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mt-1">
              We're here to help with "{guideTitle}"
            </p>
          </div>
          <button
            onClick={() => setShowModal(false)}
            className="text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {/* Support Options */}
          <div className="mb-8">
            <h3 className="font-semibold text-brand-dark dark:text-earth-50 mb-4">
              How would you like to get help?
            </h3>
            <div className="grid gap-4">
              <button
                onClick={() => setSelectedMethod('email')}
                className={`text-left p-4 rounded-xl border-2 transition-colors ${
                  selectedMethod === 'email'
                    ? 'border-brand-accent bg-brand-cream dark:bg-brand-surface/30'
                    : 'border-brand-border dark:border-earth-700 hover:border-brand-accent'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-brand-accent flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-brand-dark dark:text-earth-50">Email Support</p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                      We'll respond within 24 hours
                    </p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setSelectedMethod('phone')}
                className={`text-left p-4 rounded-xl border-2 transition-colors ${
                  selectedMethod === 'phone'
                    ? 'border-brand-accent bg-brand-cream dark:bg-brand-surface/30'
                    : 'border-brand-border dark:border-earth-700 hover:border-brand-accent'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-brand-accent flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-brand-dark dark:text-earth-50">Phone Support</p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                      Call (555) 867-5309 ext. 5
                    </p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setSelectedMethod('visit')}
                className={`text-left p-4 rounded-xl border-2 transition-colors ${
                  selectedMethod === 'visit'
                    ? 'border-brand-accent bg-brand-cream dark:bg-brand-surface/30'
                    : 'border-brand-border dark:border-earth-700 hover:border-brand-accent'
                }`}
              >
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-brand-accent flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-brand-dark dark:text-earth-50">Visit In Person</p>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                      Tech Help Desk - Mon, Wed, Fri 2-4 PM
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Form */}
          {selectedMethod && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Your name"
                  className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="your.email@example.com"
                  className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                />
              </div>

              {selectedMethod === 'phone' && (
                <div>
                  <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="(555) 867-5309"
                    className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-brand-dark dark:text-earth-50 mb-1">
                  Describe Your Issue *
                </label>
                <textarea
                  value={formData.issue}
                  onChange={(e) => setFormData({ ...formData, issue: e.target.value })}
                  placeholder={t('components.escalation.pleaseDescribeWhatYouRe')}
                  rows={4}
                  className="w-full px-4 py-2 rounded-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-earth-50 placeholder-earth-500 dark:placeholder-earth-500 focus:ring-2 focus:ring-brand-accent focus:border-transparent resize-none"
                />
              </div>

              <div className="bg-brand-cream dark:bg-brand-surface/20 rounded-lg p-4">
                <p className="text-sm text-brand-dark dark:text-brand-cream">
                  <strong>Reference:</strong> You are on Step {stepNumber} of {totalSteps} for {guideTitle}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-brand-border dark:border-earth-700 p-6 flex gap-3 justify-end">
          <button
            onClick={() => {
              setShowModal(false)
              setSelectedMethod(null)
              setFormData({ name: '', email: '', phone: '', issue: '' })
            }}
            className="px-6 py-2 rounded-lg border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!selectedMethod || isSubmitting}
            className="px-6 py-2 rounded-lg bg-brand-accent hover:bg-brand-accent/90 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Request'}
          </button>
        </div>
      </div>
    </div>
  )
}
