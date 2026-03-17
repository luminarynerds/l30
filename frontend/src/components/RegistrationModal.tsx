import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { X, Loader2, CheckCircle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { registerForEvent } from '@/api/events-api'
import type { Event, RegistrationCreate, Registration } from '@/services/api'

interface RegistrationModalProps {
  event: Event
  onClose: () => void
}

export default function RegistrationModal({ event, onClose }: RegistrationModalProps): React.ReactElement {
  const queryClient = useQueryClient()
  const { user, token } = useAuth()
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
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-brand-white dark:bg-earth-800 rounded-2xl shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between p-4 border-b border-brand-border dark:border-earth-700">
          <h2 className="text-lg font-serif font-semibold text-brand-dark dark:text-brand-cream">
            {success ? 'Registration Confirmed' : 'Register for Event'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-brand-cream dark:hover:bg-brand-surface rounded-full transition-colors"
          >
            <X aria-hidden="true" className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80" />
          </button>
        </div>

        <div className="p-4">
          {success ? (
            <div className="text-center py-6">
              <CheckCircle aria-hidden="true" className="w-16 h-16 text-brand-accent dark:text-brand-accent mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-brand-dark dark:text-brand-cream mb-2">
                {registrationStatus === 'waitlisted' ? 'Added to Waitlist' : "You're Registered!"}
              </h3>
              <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-4">
                {registrationStatus === 'waitlisted'
                  ? `This event is at capacity. We've added you to the waitlist for "${event.title}". We'll contact you if a spot opens up.`
                  : `You've successfully registered for "${event.title}". A confirmation has been sent to your email.`}
              </p>
              <button
                onClick={onClose}
                className="px-6 py-2 bg-brand-accent hover:bg-brand-accent text-white rounded-2xl transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <div className="mb-4 p-3 bg-brand-cream dark:bg-brand-surface/30 rounded-2xl">
                <h3 className="font-medium text-brand-dark dark:text-brand-cream">
                  {event.title}
                </h3>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
                  {new Date(event.start_time).toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
                {event.spots_remaining !== null && (
                  <p className="text-sm text-brand-accent dark:text-brand-accent mt-1">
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
                    className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1"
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
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-2xl bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                    placeholder="John Smith"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patron_email"
                    className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1"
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
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-2xl bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                    placeholder="john@example.com"
                  />
                </div>

                <div>
                  <label
                    htmlFor="patron_phone"
                    className="block text-sm font-medium text-brand-dark dark:text-brand-cream/80 mb-1"
                  >
                    Phone Number (optional)
                  </label>
                  <input
                    type="tel"
                    id="patron_phone"
                    name="patron_phone"
                    value={formData.patron_phone}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-brand-border dark:border-earth-700 rounded-2xl bg-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                    placeholder="(555) 123-4567"
                  />
                </div>

                {mutation.isError && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-2xl text-sm">
                    {mutation.error.message}
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-4 py-2 border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream/80 rounded-2xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={mutation.isPending}
                    className="flex-1 px-4 py-2 bg-brand-accent hover:bg-brand-accent disabled:bg-brand-accent text-white rounded-2xl transition-colors flex items-center justify-center gap-2"
                  >
                    {mutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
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
  )
}
