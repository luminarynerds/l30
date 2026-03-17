import { useNavigate } from 'react-router-dom'
import { BookOpen, Search, Bookmark, Calendar, ArrowRight } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useOnboarding } from '@/contexts/OnboardingContext'
import { API_BASE } from '@/api/types'
import { libraryConfig } from '@/config/library'

const VALUE_PROPS = [
  { icon: Search, label: 'Search our entire catalog' },
  { icon: Bookmark, label: 'Hold & borrow with ease' },
  { icon: BookOpen, label: 'Track your reading journey' },
  { icon: Calendar, label: 'Discover events & programs' },
]

export default function WelcomePage(): React.ReactElement {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { skipWelcomeWizard } = useOnboarding()

  const handleContinue = async () => {
    try {
      const { api } = await import('@/lib/api-client')
      await api.post(`${API_BASE}/patrons/me/onboarding/step`, { step: 1 })
    } catch {
      // Continue even if tracking fails
    }
    navigate('/onboarding/preferences')
  }

  const handleSkip = async () => {
    try {
      const { api } = await import('@/lib/api-client')
      await api.post(`${API_BASE}/patrons/me/onboarding/skip`, { current_step: 1 })
    } catch {
      // Continue even if tracking fails
    }
    skipWelcomeWizard()
    navigate('/catalog')
  }

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark flex flex-col">
      {/* Hero area */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full text-center space-y-8">
          {/* Library icon */}
          <div className="mx-auto w-20 h-20 rounded-2xl bg-brand-accent/10 dark:bg-brand-accent/20 flex items-center justify-center">
            <BookOpen className="w-10 h-10 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
          </div>

          {/* Welcome heading */}
          <div className="space-y-3">
            <h1 className="font-serif text-3xl md:text-4xl font-bold text-brand-dark dark:text-brand-cream">
              Welcome{user?.first_name ? `, ${user.first_name}` : ''}!
            </h1>
            <p className="text-lg text-brand-dark/70 dark:text-brand-cream/80">
              Welcome to the {libraryConfig.city}
            </p>
          </div>

          {/* Value propositions */}
          <div className="grid grid-cols-2 gap-3">
            {VALUE_PROPS.map((prop) => (
              <div
                key={prop.label}
                className="flex items-center gap-3 bg-white dark:bg-earth-800 rounded-xl p-4 border border-brand-border dark:border-earth-700 text-left"
              >
                <div className="w-9 h-9 rounded-lg bg-brand-cream dark:bg-brand-surface flex items-center justify-center flex-shrink-0">
                  <prop.icon className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
                </div>
                <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">{prop.label}</span>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className="space-y-3 pt-4">
            <button
              onClick={handleContinue}
              className="w-full flex items-center justify-center gap-2 bg-brand-accent hover:bg-brand-accent/90 text-white font-semibold py-3 px-6 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 dark:focus:ring-offset-brand-dark"
            >
              Let&apos;s set up your experience
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              onClick={handleSkip}
              className="text-sm text-brand-dark/60 dark:text-brand-cream/70 hover:text-brand-accent dark:hover:text-brand-accent-light transition-colors underline decoration-brand-dark/20 dark:decoration-brand-cream/20 hover:decoration-brand-accent"
            >
              Skip to homepage
            </button>
          </div>

          {/* Progress dots */}
          <div className="flex items-center justify-center gap-2 pt-2" aria-label="Step 1 of 5">
            <div className="w-2.5 h-2.5 rounded-full bg-brand-accent" />
            <div className="w-2 h-2 rounded-full bg-brand-dark/20 dark:bg-brand-cream/20" />
            <div className="w-2 h-2 rounded-full bg-brand-dark/20 dark:bg-brand-cream/20" />
            <div className="w-2 h-2 rounded-full bg-brand-dark/20 dark:bg-brand-cream/20" />
            <div className="w-2 h-2 rounded-full bg-brand-dark/20 dark:bg-brand-cream/20" />
          </div>
        </div>
      </div>
    </div>
  )
}