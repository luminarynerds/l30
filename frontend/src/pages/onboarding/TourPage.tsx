import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_BASE } from '@/api/types';
import {
  Search, Bookmark, User, Calendar,
  ArrowRight, ArrowLeft, ExternalLink,
} from 'lucide-react'
import api from '@/lib/api-client'
import { useOnboarding } from '@/contexts/OnboardingContext'

const TOUR_PANELS = [
  {
    id: 'search',
    icon: Search,
    title: 'Search',
    headline: 'Find anything in our catalog',
    description:
      'Search for books, eBooks, audiobooks, movies, and more. Use filters to narrow down results by format, availability, and genre.',
    tryItLabel: 'Try searching',
    tryItRoute: '/catalog',
  },
  {
    id: 'holds',
    icon: Bookmark,
    title: 'Holds',
    headline: 'Reserve items and pick up at your branch',
    description:
      "Place a hold on any item and we'll notify you when it's ready for pickup at your chosen branch. You can manage all your holds from your account.",
    tryItLabel: 'Browse to hold',
    tryItRoute: '/catalog',
  },
  {
    id: 'account',
    icon: User,
    title: 'Account',
    headline: 'Track your checkouts and reading history',
    description:
      'View your current checkouts, due dates, fines, and reading history all in one place. Set up notifications so you never miss a due date.',
    tryItLabel: 'View account',
    tryItRoute: '/account',
  },
  {
    id: 'events',
    icon: Calendar,
    title: 'Events',
    headline: 'Discover programs and events',
    description:
      'From book clubs to maker workshops, storytimes to tech classes - find programs for all ages at your local branch.',
    tryItLabel: 'See events',
    tryItRoute: '/events',
  },
]

export default function TourPage(): React.ReactElement {
  const navigate = useNavigate()
  const { skipWelcomeWizard } = useOnboarding()
  const [activePanel, setActivePanel] = useState(0)

  const handleContinue = async () => {
    try {
      await api.post(`${API_BASE}/patrons/me/onboarding/step`, { step: 4 })
    } catch {
      // Continue even if tracking fails
    }
    navigate('/onboarding/complete')
  }

  const handleSkip = async () => {
    try {
      await api.post(`${API_BASE}/patrons/me/onboarding/skip`, { current_step: 4 })
    } catch {
      // ignore
    }
    skipWelcomeWizard()
    navigate('/catalog')
  }

  const panel = TOUR_PANELS[activePanel]

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-brand-dark dark:text-brand-cream">
            Quick Tour
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80">
            Here&apos;s what you can do with your library account.
          </p>
        </div>

        {/* Panel tabs */}
        <div className="flex gap-2">
          {TOUR_PANELS.map((p, i) => (
            <button
              key={p.id}
              onClick={() => setActivePanel(i)}
              className={`flex-1 flex flex-col items-center gap-1 py-3 px-2 rounded-xl border-2 transition-all ${
                i === activePanel
                  ? 'border-brand-accent bg-brand-accent/5 dark:bg-brand-accent/10'
                  : 'border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 hover:border-brand-accent/50'
              }`}
              aria-pressed={i === activePanel}
            >
              <p.icon className={`w-5 h-5 ${i === activePanel ? 'text-brand-accent' : 'text-brand-dark/40 dark:text-brand-cream/70'}`} aria-hidden="true" />
              <span className={`text-xs font-medium ${i === activePanel ? 'text-brand-accent' : 'text-brand-dark/60 dark:text-brand-cream/70'}`}>
                {p.title}
              </span>
            </button>
          ))}
        </div>

        {/* Active panel content */}
        <div className="bg-white dark:bg-earth-800 rounded-2xl border border-brand-border dark:border-earth-700 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-brand-accent/10 dark:bg-brand-accent/20 flex items-center justify-center">
              <panel.icon className="w-6 h-6 text-brand-accent dark:text-brand-accent-light" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-xl font-bold text-brand-dark dark:text-brand-cream">
              {panel.headline}
            </h2>
          </div>
          <p className="text-brand-dark/70 dark:text-brand-cream/80 leading-relaxed">
            {panel.description}
          </p>
          <button
            onClick={() => navigate(panel.tryItRoute)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-accent hover:text-brand-accent/80 dark:text-brand-accent-light transition-colors"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            {panel.tryItLabel}
          </button>
        </div>

        {/* Panel navigation dots */}
        <div className="flex items-center justify-center gap-2">
          {TOUR_PANELS.map((_, i) => (
            <button
              key={i}
              onClick={() => setActivePanel(i)}
              className={`rounded-full transition-all ${
                i === activePanel ? 'w-6 h-2 bg-brand-accent' : 'w-2 h-2 bg-brand-dark/20 dark:bg-brand-cream/20 hover:bg-brand-accent/50'
              }`}
              aria-label={`Go to panel ${i + 1}`}
            />
          ))}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between pt-4">
          <button
            onClick={() => navigate('/onboarding/branch')}
            className="flex items-center gap-1 text-sm text-brand-dark/60 dark:text-brand-cream/70 hover:text-brand-accent transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={handleSkip}
              className="text-sm text-brand-dark/60 dark:text-brand-cream/70 hover:text-brand-accent transition-colors underline"
            >
              Skip to homepage
            </button>
            <button
              onClick={handleContinue}
              className="flex items-center gap-2 bg-brand-accent hover:bg-brand-accent/90 text-white font-semibold py-2.5 px-5 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 dark:focus:ring-offset-brand-dark"
            >
              Continue
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2" aria-label="Step 4 of 5">
          <div className="w-2 h-2 rounded-full bg-brand-accent/40" />
          <div className="w-2 h-2 rounded-full bg-brand-accent/40" />
          <div className="w-2 h-2 rounded-full bg-brand-accent/40" />
          <div className="w-2.5 h-2.5 rounded-full bg-brand-accent" />
          <div className="w-2 h-2 rounded-full bg-brand-dark/20 dark:bg-brand-cream/20" />
        </div>
      </div>
    </div>
  )
}