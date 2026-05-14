/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import React, { useState } from 'react'
import {
  CheckCircle,
  ChevronRight,
  ChevronLeft,
  Calendar,
  Clock,
  MessageSquare,
  Send,
  AlertCircle,
} from 'lucide-react'

interface ReopeningWizardProps {
  closureEndDate: string
  onScheduleReopening?: (announcement: string, scheduledFor: string) => Promise<void>
  isLoading?: boolean
}

type WizardStep = 'message' | 'timing' | 'preview' | 'confirm'

export const ReopeningWizard: React.FC<ReopeningWizardProps> = ({
  closureEndDate,
  onScheduleReopening,
  isLoading,
}) => {
  const [step, setStep] = useState<WizardStep>('message')
  const [announcement, setAnnouncement] = useState(
    'We are pleased to announce that we have reopened our doors! Thank you for your patience during our closure. We look forward to welcoming you back.'
  )
  const [scheduledTime, setScheduledTime] = useState('09:00')
  const [isCompleted, setIsCompleted] = useState(false)

  const endDateObj = new Date(closureEndDate)
  const reopeningDateTime = new Date(closureEndDate)
  reopeningDateTime.setHours(parseInt(scheduledTime.split(':')[0] ?? '0'))
  reopeningDateTime.setMinutes(parseInt(scheduledTime.split(':')[1] ?? '0'))

  const steps: { id: WizardStep; label: string; icon: React.ReactNode }[] = [
    { id: 'message', label: 'Message', icon: <MessageSquare className="w-5 h-5" /> },
    { id: 'timing', label: 'Timing', icon: <Clock className="w-5 h-5" /> },
    { id: 'preview', label: 'Preview', icon: <Calendar className="w-5 h-5" /> },
    { id: 'confirm', label: 'Confirm', icon: <CheckCircle className="w-5 h-5" /> },
  ]

  const templates = [
    {
      label: 'Standard',
      text: 'We are pleased to announce that we have reopened our doors! Thank you for your patience during our closure. We look forward to welcoming you back.',
    },
    {
      label: 'Extended',
      text: 'We are happy to announce that we are now reopened and ready to serve you! We want to thank you for your patience and understanding during our unexpected closure. Our full range of services is available. Visit us today!',
    },
    {
      label: 'Brief',
      text: 'We are now open! Thank you for your patience.',
    },
    {
      label: 'Emergency Recovery',
      text: 'Thanks to our community\'s support, we are proud to announce our reopening! We are grateful for your patience as we worked through this challenge. Welcome back!',
    },
  ]

  const handleNext = () => {
    const stepOrder: WizardStep[] = ['message', 'timing', 'preview', 'confirm']
    const currentIndex = stepOrder.indexOf(step)
    if (currentIndex < stepOrder.length - 1) {
      setStep(stepOrder[currentIndex + 1]!)
    }
  }

  const handlePrev = () => {
    const stepOrder: WizardStep[] = ['message', 'timing', 'preview', 'confirm']
    const currentIndex = stepOrder.indexOf(step)
    if (currentIndex > 0) {
      setStep(stepOrder[currentIndex - 1]!)
    }
  }

  const handleSchedule = async () => {
    try {
      await onScheduleReopening?.(
        announcement,
        reopeningDateTime.toISOString()
      )
      setIsCompleted(true)
    } catch (err: unknown) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)))
    }
  }

  if (isCompleted) {
    return (
      <div className="text-center py-12">
        <CheckCircle className="w-16 h-16 text-status-success-600 mx-auto mb-4" />
        <h3 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Reopening Scheduled!</h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6">
          Your reopening announcement is scheduled for{' '}
          <span className="font-medium">
            {reopeningDateTime.toLocaleDateString()} at{' '}
            {reopeningDateTime.toLocaleTimeString()}
          </span>
        </p>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-6 max-w-md mx-auto">
          Patrons will be notified via email, SMS, and social media when your
          library reopens.
        </p>
        <button
          onClick={() => {
            setStep('message')
            setIsCompleted(false)
          }}
          className="px-6 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded font-medium transition"
        >
          Schedule Another
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Progress Indicator */}
      <div>
        <div className="flex items-center justify-between mb-4">
          {steps.map((s, index) => (
            <React.Fragment key={s.id}>
              <button
                onClick={() => setStep(s.id)}
                className={`flex flex-col items-center gap-2 transition ${
                  step === s.id
                    ? 'text-lsc-rose dark:text-lsc-rose-light'
                    : s.id === 'confirm'
                    ? 'text-lsc-dark/70 dark:text-lsc-cream/70'
                    : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-earth-900 dark:hover:text-earth-100'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
                    step === s.id
                      ? 'bg-lsc-rose text-white'
                      : 'bg-earth-200 dark:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70'
                  }`}
                >
                  {s.icon}
                </div>
                <span className="text-xs font-medium">{s.label}</span>
              </button>

              {index < steps.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-2 ${
                    step === s.id ? 'bg-earth-300 dark:bg-earth-600' : 'bg-earth-200 dark:bg-earth-600'
                  }`}
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="min-h-96">
        {step === 'message' && (
          <div className="space-y-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                Craft Your Reopening Message
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                Let your patrons know you're back and ready to serve them!
              </p>
            </div>

            {/* Templates */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                Start with a template:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {templates.map((template) => (
                  <button
                    key={template.label}
                    onClick={() => setAnnouncement(template.text)}
                    className="text-left px-3 py-2 border border-lsc-border dark:border-earth-700 rounded hover:bg-earth-50 dark:bg-earth-800/20 dark:hover:bg-earth-800/20 hover:border-lsc-border transition text-sm"
                  >
                    <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                      {template.label}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Message Editor */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                Your announcement:
              </label>
              <textarea
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                rows={6}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-800 dark:text-earth-50"
                placeholder={'Write your reopening announcement here...'}
              />
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
                {announcement.length} characters
              </p>
            </div>
          </div>
        )}

        {step === 'timing' && (
          <div className="space-y-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                When to Announce Reopening?
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                Choose when your reopening announcement should be sent out.
              </p>
            </div>

            <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-lg p-4">
              <p className="text-sm text-earth-900 dark:text-lsc-rose-light/80">
                <strong>Closure ends:</strong> {endDateObj.toLocaleDateString()}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                Send announcement at:
              </label>
              <div className="flex gap-3 items-center">
                <input
                  type="date"
                  value={closureEndDate}
                  disabled
                  className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded bg-earth-50 dark:bg-earth-900 text-lsc-dark/70 dark:text-lsc-cream/70"
                />
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">at</span>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="px-3 py-2 border border-lsc-border dark:border-earth-700 rounded focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-800 dark:text-earth-50"
                />
              </div>
            </div>

            <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-lg p-4">
              <div className="flex gap-2">
                <AlertCircle className="w-5 h-5 text-status-warning-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-status-warning-800 dark:text-status-warning-300">
                  <p className="font-medium">Scheduled for:</p>
                  <p className="mt-1">
                    {reopeningDateTime.toLocaleDateString()} at{' '}
                    {reopeningDateTime.toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 'preview' && (
          <div className="space-y-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                Preview
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                Here's how your announcement will appear to patrons:
              </p>
            </div>

            {/* Email Preview */}
            <div>
              <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">Email:</p>
              <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-4 space-y-2 max-h-64 overflow-y-auto">
                <p className="font-bold text-lsc-dark dark:text-lsc-cream text-sm">
                  Subject: We're Reopened!
                </p>
                <div className="border-t border-lsc-border dark:border-earth-700 pt-3 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  <p className="mb-3">Dear Valued Patron,</p>
                  <p className="whitespace-pre-wrap mb-3">{announcement}</p>
                  <p>{'Visit us during our regular business hours.'}</p>
                  <p className="mt-3">Best regards,<br />Your Library Team</p>
                </div>
              </div>
            </div>

            {/* SMS Preview */}
            <div>
              <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">SMS:</p>
              <div className="bg-earth-900 text-white rounded-lg p-4 max-w-xs text-sm">
                <p>We're reopened! {announcement.substring(0, 80)}...</p>
              </div>
            </div>
          </div>
        )}

        {step === 'confirm' && (
          <div className="space-y-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream mb-2">
                Confirm Reopening Schedule
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                Review your reopening announcement details:
              </p>
            </div>

            <div className="bg-earth-50 dark:bg-earth-900 border border-lsc-border dark:border-earth-700 rounded-lg space-y-4 p-4">
              <div>
                <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">Message:</p>
                <p className="text-sm text-lsc-dark dark:text-lsc-cream mt-1">{announcement}</p>
              </div>

              <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
                <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                  Scheduled for:
                </p>
                <p className="text-sm text-lsc-dark dark:text-lsc-cream mt-1">
                  {reopeningDateTime.toLocaleDateString()} at{' '}
                  {reopeningDateTime.toLocaleTimeString()}
                </p>
              </div>

              <div className="border-t border-lsc-border dark:border-earth-700 pt-4">
                <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                  Notifications:
                </p>
                <ul className="text-sm text-lsc-dark dark:text-lsc-cream mt-2 space-y-1">
                  <li>✓ Email to all patrons</li>
                  <li>✓ SMS to opted-in patrons</li>
                  <li>✓ Social media post</li>
                  <li>✓ Website announcement</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
        <button
          onClick={handlePrev}
          disabled={step === 'message'}
          className="flex items-center gap-2 px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 bg-earth-100 dark:bg-earth-700 hover:bg-earth-200 dark:hover:bg-earth-600 rounded font-medium transition disabled:opacity-50"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>

        <button
          onClick={handleNext}
          disabled={step === 'confirm'}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 bg-earth-100 dark:bg-earth-700 hover:bg-earth-200 dark:hover:bg-earth-600 rounded font-medium transition disabled:opacity-50"
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>

        {step === 'confirm' && (
          <button
            onClick={handleSchedule}
            disabled={isLoading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-status-success-600 hover:bg-status-success-700 text-white rounded font-medium transition disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {isLoading ? 'Scheduling...' : 'Schedule Reopening'}
          </button>
        )}
      </div>
    </div>
  )
}
