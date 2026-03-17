import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { API_BASE } from '@/api/types';
import {
  BookOpen, Wand2, Rocket, Heart, User, History,
  Baby, Palette, Globe, FlaskConical, Swords, Music,
  Book, Headphones, Tablet, Newspaper,
  ArrowRight, ArrowLeft, Check,
} from 'lucide-react'
import api from '@/lib/api-client'
import { useOnboarding } from '@/contexts/OnboardingContext'

const GENRES = [
  { id: 'fiction', label: 'Fiction', icon: BookOpen },
  { id: 'mystery', label: 'Mystery & Thriller', icon: Wand2 },
  { id: 'sci-fi', label: 'Sci-Fi & Fantasy', icon: Rocket },
  { id: 'romance', label: 'Romance', icon: Heart },
  { id: 'biography', label: 'Biography & Memoir', icon: User },
  { id: 'history', label: 'History', icon: History },
  { id: 'children', label: "Children's", icon: Baby },
  { id: 'art', label: 'Art & Design', icon: Palette },
  { id: 'travel', label: 'Travel & Culture', icon: Globe },
  { id: 'science', label: 'Science & Nature', icon: FlaskConical },
  { id: 'adventure', label: 'Action & Adventure', icon: Swords },
  { id: 'music', label: 'Music & Film', icon: Music },
]

const FORMATS = [
  { id: 'book', label: 'Book', icon: Book },
  { id: 'ebook', label: 'eBook', icon: Tablet },
  { id: 'audiobook', label: 'Audiobook', icon: Headphones },
  { id: 'magazine', label: 'Magazine', icon: Newspaper },
]

const GOALS = [
  { id: 'casual', label: 'Casual', desc: '1-2 per month' },
  { id: 'regular', label: 'Regular', desc: '3-4 per month' },
  { id: 'avid', label: 'Avid', desc: '5+ per month' },
]

export default function PreferencesPage(): React.ReactElement {
  const navigate = useNavigate()
  const { skipWelcomeWizard } = useOnboarding()
  const [selectedGenres, setSelectedGenres] = useState<string[]>([])
  const [selectedFormats, setSelectedFormats] = useState<string[]>([])
  const [readingGoal, setReadingGoal] = useState<string>('')
  const [saving, setSaving] = useState(false)

  const toggleGenre = (id: string) => {
    setSelectedGenres((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    )
  }

  const toggleFormat = (id: string) => {
    setSelectedFormats((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    )
  }

  const canContinue = selectedGenres.length >= 3 && selectedFormats.length >= 1 && readingGoal

  const handleContinue = async () => {
    if (!canContinue) return
    setSaving(true)
    try {
      await api.patch(`${API_BASE}/patrons/me/preferences`, {
        preferred_genres: selectedGenres,
        preferred_formats: selectedFormats,
        reading_goal: readingGoal,
      })
    } catch {
      // Continue even if save fails
    }
    setSaving(false)
    navigate('/onboarding/branch')
  }

  const handleSkip = async () => {
    try {
      await api.post(`${API_BASE}/patrons/me/onboarding/skip`, { current_step: 2 })
    } catch {
      // ignore
    }
    skipWelcomeWizard()
    navigate('/catalog')
  }

  return (
    <div className="min-h-screen bg-brand-cream dark:bg-brand-dark">
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-brand-dark dark:text-brand-cream">
            What do you enjoy reading?
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/80">
            Pick at least 3 genres so we can personalize your recommendations.
          </p>
        </div>

        {/* Genre selection */}
        <section>
          <h2 className="font-serif font-semibold text-lg text-brand-dark dark:text-brand-cream mb-3">
            Genres <span className="text-sm font-normal text-brand-dark/50 dark:text-brand-cream/70">({selectedGenres.length} selected, 3 min)</span>
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {GENRES.map((genre) => {
              const selected = selectedGenres.includes(genre.id)
              return (
                <button
                  key={genre.id}
                  onClick={() => toggleGenre(genre.id)}
                  className={`relative flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                    selected
                      ? 'border-brand-accent bg-brand-accent/5 dark:bg-brand-accent/10'
                      : 'border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 hover:border-brand-accent/50'
                  }`}
                  aria-pressed={selected}
                >
                  {selected && (
                    <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-brand-accent flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" aria-hidden="true" />
                    </div>
                  )}
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    selected ? 'bg-brand-accent/10 dark:bg-brand-accent/20' : 'bg-brand-cream dark:bg-brand-surface'
                  }`}>
                    <genre.icon className={`w-4 h-4 ${selected ? 'text-brand-accent' : 'text-brand-dark/50 dark:text-brand-cream/70'}`} aria-hidden="true" />
                  </div>
                  <span className={`text-sm font-medium ${selected ? 'text-brand-accent' : 'text-brand-dark dark:text-brand-cream'}`}>
                    {genre.label}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Format selection */}
        <section>
          <h2 className="font-serif font-semibold text-lg text-brand-dark dark:text-brand-cream mb-3">
            How do you prefer to read?
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {FORMATS.map((fmt) => {
              const selected = selectedFormats.includes(fmt.id)
              return (
                <button
                  key={fmt.id}
                  onClick={() => toggleFormat(fmt.id)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all ${
                    selected
                      ? 'border-brand-accent bg-brand-accent/5 dark:bg-brand-accent/10'
                      : 'border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 hover:border-brand-accent/50'
                  }`}
                  aria-pressed={selected}
                >
                  <fmt.icon className={`w-6 h-6 ${selected ? 'text-brand-accent' : 'text-brand-dark/50 dark:text-brand-cream/70'}`} aria-hidden="true" />
                  <span className={`text-sm font-medium ${selected ? 'text-brand-accent' : 'text-brand-dark dark:text-brand-cream'}`}>
                    {fmt.label}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Reading goal */}
        <section>
          <h2 className="font-serif font-semibold text-lg text-brand-dark dark:text-brand-cream mb-3">
            What&apos;s your reading goal?
          </h2>
          <div className="grid grid-cols-3 gap-3">
            {GOALS.map((goal) => {
              const selected = readingGoal === goal.id
              return (
                <button
                  key={goal.id}
                  onClick={() => setReadingGoal(goal.id)}
                  className={`flex flex-col items-center gap-1 p-4 rounded-xl border-2 transition-all ${
                    selected
                      ? 'border-brand-accent bg-brand-accent/5 dark:bg-brand-accent/10'
                      : 'border-brand-border dark:border-earth-700 bg-white dark:bg-earth-800 hover:border-brand-accent/50'
                  }`}
                  aria-pressed={selected}
                >
                  <span className={`text-base font-semibold ${selected ? 'text-brand-accent' : 'text-brand-dark dark:text-brand-cream'}`}>
                    {goal.label}
                  </span>
                  <span className="text-xs text-brand-dark/50 dark:text-brand-cream/70">{goal.desc}</span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Navigation */}
        <div className="flex items-center justify-between pt-4">
          <button
            onClick={() => navigate('/onboarding/welcome')}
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
              disabled={!canContinue || saving}
              className="flex items-center gap-2 bg-brand-accent hover:bg-brand-accent/90 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-2.5 px-5 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 dark:focus:ring-offset-brand-dark"
            >
              {saving ? 'Saving...' : 'Continue'}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2" aria-label="Step 2 of 5">
          <div className="w-2 h-2 rounded-full bg-brand-accent/40" />
          <div className="w-2.5 h-2.5 rounded-full bg-brand-accent" />
          <div className="w-2 h-2 rounded-full bg-brand-dark/20 dark:bg-brand-cream/20" />
          <div className="w-2 h-2 rounded-full bg-brand-dark/20 dark:bg-brand-cream/20" />
          <div className="w-2 h-2 rounded-full bg-brand-dark/20 dark:bg-brand-cream/20" />
        </div>
      </div>
    </div>
  )
}