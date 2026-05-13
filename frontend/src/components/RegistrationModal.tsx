/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { X, Loader2, CheckCircle } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { useAuth } from '@/contexts/AuthContext'
import { registerForEvent, type Registration, type RegistrationCreate } from '@/api/events-api'
import type { Event } from '@/services/api'
import { t } from '@/i18n'

interface RegistrationModalProps {
  event: Event
  onClose: () => void
}

export default function RegistrationModal({ event, onClose }: RegistrationModalProps): React.ReactElement {
  const queryClient = useQueryClient()
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { user, token: _token } = useAuth()
  const previousActiveElement = useRef<HTMLElement | null>(null)

  // Store trigger element and restore focus on close
  useEffect(() => {
    previousActiveElement.current = document.activeElement as HTMLElement
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
      previousActiveElement.current?.focus()
    }
  }, [])
  const [formData, setFormData] = useState<RegistrationCreate>({
    patron_name: user?.first_name && user?.last_name ? `${user.first_name} ${user.last_name}` : '',
    patron_email: user?.email || '',
    patron_phone: user?.phone || '',
  })
  const [success, setSuccess] = useState(false)
  const [registrationStatus, setRegistrationStatus] = useState<string>('')

  const mutation = useMutation({
    mutationFn: (data: RegistrationCreate) => registerForEvent(event.id, data),
    onSuccess: (data: Registration) => {
      setRegistrationStatus(data.status)
      setSuccess(true)
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['my-registrations'] })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    mutation.mutate(formData)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev: RegistrationCreate) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }))
  }

  return (
    <FocusTrap focusTrapOptions={{ escapeDeactivates: false, allowOutsideClick: true, returnFocusOnDeactivate: false, fallbackFocus: () => document.body }}>
      <div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        role="presentation"
        onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}
      >
      <div
        className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full"
        role="dialog"
        aria-modal="true"
        aria-labelledby="registration-modal-title"
      >
        <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
          <h2 id="registration-modal-title" className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
            {success ? 'Registration Confirmed' : 'Register for Event'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors"
            aria-label={t('aria.authModals.close')}
          >
            <X aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          </button>
        </div>

        <div className="p-4">
          {success ? (
            <div className="text-center py-6">
              <CheckCircle aria-hidden="true" className="w-16 h-16 text-lsc-rose dark:text-lsc-rose mx-auto mb-4" />
              <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                {registrationStatus === 'waitlisted' ? 'Added to Waitlist' : "You're Registered!"}
              </h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                {registrationStatus === 'waitlisted'
                  ? `This event is at capacity. We've added you to the waitlist for "${event.title}". We'll contact you if a spot opens up.`
                  : `You've successfully registered for "${event.title}". A confirmation has been sent to your email.`}
              </p>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-lsc-rose hover:bg-lsc-rose text-white rounded-xl transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <div className="mb-4 p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl">
                <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                  {event.title}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {new Date(event.start_time).toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
                {event.spots_remaining !== null && (
                  <p className="text-sm text-lsc-rose dark:text-lsc-rose mt-1">
                    {event.spots_remaining > 0
                      ? `${event.spots_remaining} spots remaining`
                      : 'Event is full - join waitlist'}
                  </p>
                )}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="patron_name"
                    className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
                  >
                    Full Name *
                  </label>
                  <input
                    type="text"
                    id="patron_name"
                    name="patron_name"
                    required
                    value={formData.patron_name}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                    placeholder={t('placeholder.registrationModal.johnSmith')}
                  />
                </div>

                <div>
                  <label
                    htmlFor="patron_email"
                    className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
                  >
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="patron_email"
                    name="patron_email"
                    required
                    value={formData.patron_email}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                    placeholder={t('placeholder.registrationModal.johnexamplecom')}
                  />
                </div>

                <div>
                  <label
                    htmlFor="patron_phone"
                    className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
                  >
                    Phone Number (optional)
                  </label>
                  <input
                    type="tel"
                    id="patron_phone"
                    name="patron_phone"
                    value={formData.patron_phone}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                    placeholder={t('placeholder.guestPassForm.5551234567')}
                  />
                </div>

                {mutation.isError && (
                  <div className="p-3 bg-status-danger-50 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300 rounded-xl text-sm">
                    {mutation.error.message}
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={mutation.isPending}
                    className="flex-1 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose disabled:bg-lsc-rose text-white rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    {mutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                        Registering...
                      </>
                    ) : event.spots_remaining === 0 ? (
                      'Join Waitlist'
                    ) : (
                      'Register'
                    )}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
      </div>
    </FocusTrap>
  )
}
