import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { API_BASE } from '@/api/types';
import {
  PartyPopper, Search, Bookmark, Calendar, CreditCard,
  CheckCircle2, ArrowRight, BookOpen,
} from 'lucide-react'
import api from '@/lib/api-client'
import { useAuth } from '@/contexts/AuthContext'
import { useOnboarding } from '@/contexts/OnboardingContext'
import { libraryConfig } from '@/config/library'

const GENRE_LABELS: Record<string, string> = {
  fiction: 'Fiction',
  mystery: 'Mystery & Thriller',
  'sci-fi': 'Sci-Fi & Fantasy',
  romance: 'Romance',
  biography: 'Biography & Memoir',
  history: 'History',
  children: "Children's",
  art: 'Art & Design',
  travel: 'Travel & Culture',
  science: 'Science & Nature',
  adventure: 'Action & Adventure',
  music: 'Music & Film',
}

const CHECKLIST_ITEMS = [
  { id: 'search', icon: Search, label: 'Search the catalog', route: '/catalog' },
  { id: 'hold', icon: Bookmark, label: 'Place your first hold', route: '/catalog' },
  { id: 'event', icon: Calendar, label: 'Join a program or event', route: '/events' },
]

interface OnboardingStatus {
  preferred_genres?: string[]
  preferred_formats?: string[]
  reading_goal?: string
  home_branch_name?: string
}

export default function CompletePage(): React.ReactElement {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { completeWelcomeWizard } = useOnboarding()
  const [completed, setCompleted] = useState(false)

  const { data: status } = useQuery<OnboardingStatus>({
    queryKey: ['onboarding-status'],
    queryFn: () => api.get(`${API_BASE}/patrons/me/onboarding-status`),
  })

  useEffect(() => {
    if (completed) return
    setCompleted(true)
    const markDone = async () => {
      try {
        await api.post(`${API_BASE}/patrons/me/onboarding/step`, { step: 5 })
        completeWelcomeWizard()
      } catch {
        // Non-blocking
      }
    }
    markDone()
  }, [completed, completeWelcomeWizard])

  const genres = status?.preferred_genres ?? []
  const displayGenres = genres.slice(0, 4).map((g) => GENRE_LABELS[g] || g)

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
        {/* Success header */}
        <div className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-sage-100 dark:bg-sage-900 flex items-center justify-center">
            <PartyPopper className="w-8 h-8 text-sage-600 dark:text-sage-400" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-brand-dark dark:text-brand-cream">
            You&apos;re all set{user?.first_name ? `, ${user.first_name}` : ''}!
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80">
            Your library experience is personalized and ready to go.
          </p>
        </div>

        {/* Digital library card preview */}
        <div className="bg-gradient-to-br from-brand-surface to-brand-dark rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-white/60 uppercase tracking-wider">{libraryConfig.city}</p>
              <p className="text-xl font-serif font-bold mt-1">
                {user?.first_name} {user?.last_name}
              </p>
            </div>
            <CreditCard className="w-8 h-8 text-white/40" aria-hidden="true" />
          </div>
          <div className="mt-4 flex items-end justify-between">
            <div>
              <p className="text-xs text-white/60">Card Number</p>
              <p className="font-mono text-sm">{user?.library_card || 'Pending'}</p>
            </div>
            {status?.home_branch_name && (
              <div className="text-right">
                <p className="text-xs text-white/60">Home Branch</p>
                <p className="text-sm">{status.home_branch_name}</p>
              </div>
            )}
          </div>
        </div>

        {/* Personalized recommendations based on genres */}
        {displayGenres.length > 0 && (
          <div className="bg-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5">
            <h2 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-brand-accent" aria-hidden="true" />
              Recommended for you
            </h2>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
              Based on your interest in {displayGenres.join(', ')}:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {displayGenres.map((genre) => (
                <Link
                  key={genre}
                  to={`/catalog?genre=${encodeURIComponent(genre)}`}
                  className="flex items-center gap-2 p-2.5 rounded-lg bg-brand-cream dark:bg-brand-surface hover:bg-brand-accent/10 dark:hover:bg-brand-accent/10 transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-brand-accent" aria-hidden="true" />
                  <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                    Browse {genre}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Things to try checklist */}
        <div className="bg-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5">
          <h2 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-3">
            Things to try
          </h2>
          <div className="space-y-2">
            {CHECKLIST_ITEMS.map((item) => (
              <Link
                key={item.id}
                to={item.route}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors group"
              >
                <div className="w-8 h-8 rounded-full bg-brand-cream dark:bg-brand-surface flex items-center justify-center group-hover:bg-brand-accent/10">
                  <item.icon className="w-4 h-4 text-brand-accent" aria-hidden="true" />
                </div>
                <span className="flex-1 text-sm font-medium text-brand-dark dark:text-brand-cream group-hover:text-brand-accent transition-colors">
                  {item.label}
                </span>
                <ArrowRight className="w-4 h-4 text-brand-dark/30 dark:text-brand-cream/30 group-hover:text-brand-accent transition-colors" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>

        {/* Reading goal */}
        {status?.reading_goal && (
          <div className="bg-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 p-5">
            <h2 className="font-serif font-semibold text-brand-dark dark:text-brand-cream mb-2 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-sage-600" aria-hidden="true" />
              Reading Goal
            </h2>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80">
              {status.reading_goal === 'casual' && 'Casual reader - 1-2 books per month'}
              {status.reading_goal === 'regular' && 'Regular reader - 3-4 books per month'}
              {status.reading_goal === 'avid' && 'Avid reader - 5+ books per month'}
            </p>
            <div className="mt-3 w-full h-2 bg-brand-cream dark:bg-brand-surface rounded-full">
              <div className="h-2 bg-brand-accent rounded-full w-0" />
            </div>
            <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-1">
              0 of {status.reading_goal === 'casual' ? '2' : status.reading_goal === 'regular' ? '4' : '5'} this month
            </p>
          </div>
        )}

        {/* Go to homepage */}
        <div className="text-center pt-4">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 bg-brand-accent hover:bg-brand-accent/90 text-white font-semibold py-3 px-8 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 dark:focus:ring-offset-brand-dark"
          >
            Go to homepage
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2" aria-label="Step 5 of 5 - Complete">
          <div className="w-2 h-2 rounded-full bg-brand-accent/40" />
          <div className="w-2 h-2 rounded-full bg-brand-accent/40" />
          <div className="w-2 h-2 rounded-full bg-brand-accent/40" />
          <div className="w-2 h-2 rounded-full bg-brand-accent/40" />
          <div className="w-2.5 h-2.5 rounded-full bg-brand-accent" />
        </div>
      </div>
    </div>
  )
}