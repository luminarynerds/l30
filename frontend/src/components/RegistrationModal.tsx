import { useState, useRef, useEffect, useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { X, Loader2, CheckCircle } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import { registerForEvent, type Event, type RegistrationCreate, type Registration } from '@/services/api'

interface RegistrationModalProps {
  event: Event
  onClose: () => void
}

export default function RegistrationModal({ event, onClose }: RegistrationModalProps): React.ReactElement {
  const queryClient = useQueryClient()
  const [formData, setFormData] = useState<RegistrationCreate>({
    patron_name: '',
    patron_email: '',
    patron_phone: '',
  })
  const [success, setSuccess] = useState(false)
  const [registrationStatus, setRegistrationStatus] = useState<string>('')
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  // Handle Escape key
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    }
  }, [onClose])

  // Focus the name input when modal opens (unless showing success)
  useEffect(() => {
    if (!success) {
      nameInputRef.current?.focus()
    }
  }, [success])

  const mutation = useMutation({
    mutationFn: (data: RegistrationCreate) => registerForEvent(event.id, data),
    onSuccess: (data: Registration) => {
      setRegistrationStatus(data.status)
      setSuccess(true)
      queryClient.invalidateQueries({ queryKey: ['events'] })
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

  const dialogTitleId = 'registration-modal-title'

  return (
    <FocusTrap
      focusTrapOptions={{
        initialFocus: () => (success ? closeButtonRef.current : nameInputRef.current),
        allowOutsideClick: true,
        escapeDeactivates: false,
        fallbackFocus: () => closeButtonRef.current || document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        role="presentation"
        onKeyDown={handleKeyDown}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={dialogTitleId}
          className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-xl max-w-md w-full"
        >
          <div className="flex items-center justify-between p-4 border-b border-lsc-border dark:border-earth-700">
            <h2
              id={dialogTitleId}
              className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream"
            >
              {success ? 'Registration Confirmed' : 'Register for Event'}
            </h2>
            <button
              ref={closeButtonRef}
              onClick={onClose}
              className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-orange"
              aria-label="Close registration modal"
            >
              <X aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/80" />
            </button>
          </div>

          <div className="p-4">
            {success ? (
              <div className="text-center py-6">
                <CheckCircle aria-hidden="true" className="w-16 h-16 text-lsc-orange dark:text-lsc-orange-light mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
                  {registrationStatus === 'waitlisted' ? 'Added to Waitlist' : "You're Registered!"}
                </h3>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
                  {registrationStatus === 'waitlisted'
                    ? `This event is at capacity. We've added you to the waitlist for "${event.title}". We'll contact you if a spot opens up.`
                    : `You've successfully registered for "${event.title}". A confirmation has been sent to your email.`}
                </p>
                <button
                  onClick={onClose}
                  className="px-6 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-2xl transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="mb-4 p-3 bg-lsc-cream dark:bg-lsc-brown/30 rounded-2xl">
                  <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">
                    {event.title}
                  </h3>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                    {new Date(event.start_time).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </p>
                  {event.spots_remaining !== null && (
                    <p className="text-sm text-lsc-orange dark:text-lsc-orange-light mt-1">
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
                    Full Name <span className="text-red-600" aria-label="required">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    type="text"
                    id="patron_name"
                    name="patron_name"
                    required
                    aria-required="true"
                    value={formData.patron_name}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    placeholder="John Smith"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patron_email"
                    className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream/80 mb-1"
                  >
                    Email Address <span className="text-red-600" aria-label="required">*</span>
                  </label>
                  <input
                    type="email"
                    id="patron_email"
                    name="patron_email"
                    required
                    aria-required="true"
                    value={formData.patron_email}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    placeholder="john@example.com"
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
                    className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                    placeholder="(555) 123-4567"
                  />
                </div>

                {mutation.isError && (
                  <div
                    role="alert"
                    className="p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-2xl text-sm"
                  >
                    {mutation.error.message}
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-4 py-2 border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream/80 rounded-2xl hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={mutation.isPending}
                    className="flex-1 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange text-white rounded-2xl transition-colors flex items-center justify-center gap-2"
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
