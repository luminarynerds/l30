/* eslint-disable react-hooks/set-state-in-effect */
/**
 * Guided Demo Walkthrough — 6-step auto-play showing the Indie Author Platform
 * Search → Discover → Card → Breakdown → Author Payout → Library Growth
 */
import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronLeft, ChevronRight, Play, Pause, ArrowRight,
  Search, BookOpen, CreditCard, DollarSign, BarChart3, TrendingUp,
} from 'lucide-react'
import { usePageMeta } from '@/hooks/usePageMeta'
import { t } from '@/i18n'

type StepId = 'search' | 'discover' | 'card' | 'breakdown' | 'author' | 'library'

interface Step {
  id: StepId
  title: string
  description: string
  icon: React.ReactNode
}

const STEPS: Step[] = [
  {
    id: 'search',
    title: 'Patron searches the catalog',
    description: 'A patron types "local fiction" into the catalog search. Indie titles appear alongside the regular collection, with a subtle badge marking them as locally authored.',
    icon: <Search className="w-8 h-8" />,
  },
  {
    id: 'discover',
    title: 'They find an indie book',
    description: 'The book detail page shows the author bio, Creative Commons license, and a "Support This Author" section. The eBook is available instantly — no waitlist.',
    icon: <BookOpen className="w-8 h-8" />,
  },
  {
    id: 'card',
    title: 'They grab a collectible card',
    description: 'An Access It Now Card costs $25. The patron gets the eBook immediately plus a numbered physical card with original cover art, unique to this library.',
    icon: <CreditCard className="w-8 h-8" />,
  },
  {
    id: 'breakdown',
    title: 'Every dollar is transparent',
    description: 'The patron sees exactly where their $25 goes: $9 to the author, $9 to the library, $2.50 card printing, $1.75 shipping, $1.03 Stripe, $1.72 platform.',
    icon: <DollarSign className="w-8 h-8" />,
  },
  {
    id: 'author',
    title: 'The author sees the payout',
    description: 'The author dashboard shows real-time earnings. One library, ten cards sold this month — that\'s $90 in the author\'s pocket from a single title.',
    icon: <BarChart3 className="w-8 h-8" />,
  },
  {
    id: 'library',
    title: 'The library\'s collection grows',
    description: 'Card revenue funds new title purchases. 20 titles generating 2 card sales each per month = $4,320/year in self-sustaining collection growth. No budget impact.',
    icon: <TrendingUp className="w-8 h-8" />,
  },
]

export default function DemoWalkthroughPage(): React.ReactElement {
  usePageMeta({
    title: 'See How It Works',
    description: 'Watch a 60-second walkthrough of the Indie Author Platform — from patron search to author payout.',
    canonicalPath: '/demo/walkthrough',
  })

  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(true)
  const [progress, setProgress] = useState(0)
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const manuallyPaused = useRef(false)

  // Check for prefers-reduced-motion (SSR-safe)
  const prefersReducedMotion = typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Progress bar timer (100ms interval)
  useEffect(() => {
    if (!isPlaying || prefersReducedMotion) {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current)
      setProgress(0)
      return
    }

    progressIntervalRef.current = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          return 100 // will trigger step advance via separate effect
        }
        return prev + (100 / 80) // 8 seconds = 80 ticks
      })
    }, 100)

    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current)
    }
  }, [isPlaying, prefersReducedMotion])

  // Step advance when progress completes
  useEffect(() => {
    if (progress >= 100) {
      setCurrentStep(s => (s + 1) % STEPS.length)
      setProgress(0)
    }
  }, [progress])

  const handlePrevious = () => {
    setCurrentStep(s => (s - 1 + STEPS.length) % STEPS.length)
    setProgress(0)
  }

  const handleNext = () => {
    setCurrentStep(s => (s + 1) % STEPS.length)
    setProgress(0)
  }

  const handleTogglePlay = () => {
    setIsPlaying(prev => {
      manuallyPaused.current = prev // if was playing, now manually pausing
      return !prev
    })
    setProgress(0)
  }

  const handleStepClick = (index: number) => {
    setCurrentStep(index)
    setProgress(0)
  }

  const handleContentHover = (hovering: boolean) => {
    if (prefersReducedMotion) return
    if (hovering) {
      setIsPlaying(false)
    } else if (!manuallyPaused.current) {
      setIsPlaying(true)
    }
  }

  const step = STEPS[currentStep]!

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-12">
      <div className="max-w-5xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="font-serif text-4xl md:text-5xl text-lsc-dark dark:text-lsc-cream mb-4">
            See how it works
          </h1>
          <p className="text-lg text-earth-600 dark:text-earth-400 max-w-2xl mx-auto">
            A 60-second walkthrough of the indie author platform from patron discovery to author payout
          </p>
        </div>

        {/* Step Indicators */}
        <div className="flex justify-center gap-2 md:gap-3 mb-8 flex-wrap">
          {STEPS.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => handleStepClick(idx)}
              className={`relative flex items-center justify-center w-10 h-10 rounded-full text-sm font-semibold transition-all duration-300 ${
                idx === currentStep
                  ? 'bg-lsc-orange text-white shadow-lg scale-110'
                  : 'bg-earth-200 dark:bg-earth-700 text-earth-700 dark:text-earth-300 hover:bg-earth-300 dark:hover:bg-earth-600'
              }`}
              aria-label={`Step ${idx + 1}: ${s.title}`}
              aria-current={idx === currentStep ? 'step' : undefined}
            >
              {idx + 1}
              {idx === currentStep && (
                <div
                  className="absolute inset-0 rounded-full border-2 border-lsc-orange animate-pulse"
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Text Content - Left */}
          <div
            ref={contentRef}
            className="flex flex-col justify-center space-y-6 motion-safe:transition-all motion-safe:duration-500"
            onMouseEnter={() => handleContentHover(true)}
            onMouseLeave={() => handleContentHover(false)}
          >
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 text-lsc-orange pt-1">
                {step.icon}
              </div>
              <div>
                <h2 className="font-serif text-2xl md:text-3xl text-lsc-dark dark:text-lsc-cream mb-3">
                  {step.title}
                </h2>
                <p className="text-lg text-earth-700 dark:text-earth-300 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          </div>

          {/* Mockup Panel - Right */}
          <div className="flex items-center justify-center motion-safe:transition-all motion-safe:duration-500">
            <MockupPanel stepId={step.id} />
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-earth-200 dark:bg-earth-700 rounded-full overflow-hidden mb-8">
          <div
            className="h-full bg-lsc-orange transition-all duration-100"
            style={{ width: `${progress}%` }}
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t('aria.demoWalkthrough.stepProgress')}
          />
        </div>

        {/* Controls */}
        <div className="flex justify-center items-center gap-4 flex-wrap">
          <button
            onClick={handlePrevious}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-earth-200 dark:bg-earth-700 text-earth-700 dark:text-earth-300 rounded-lg hover:bg-earth-300 dark:hover:bg-earth-600 transition-colors"
            aria-label={t('aria.demoWalkthrough.previousStep')}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <button
            onClick={handleTogglePlay}
            className={`inline-flex items-center justify-center gap-2 px-6 py-2 rounded-lg font-semibold transition-colors ${
              isPlaying
                ? 'bg-lsc-orange text-white hover:bg-orange-600'
                : 'bg-earth-200 dark:bg-earth-700 text-earth-700 dark:text-earth-300 hover:bg-earth-300 dark:hover:bg-earth-600'
            }`}
            aria-label={isPlaying ? 'Pause walkthrough' : 'Play walkthrough'}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Play
              </>
            )}
          </button>

          <button
            onClick={handleNext}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-earth-200 dark:bg-earth-700 text-earth-700 dark:text-earth-300 rounded-lg hover:bg-earth-300 dark:hover:bg-earth-600 transition-colors"
            aria-label={t('aria.demoWalkthrough.nextStep')}
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* CTAs - Show on last step */}
        {currentStep === STEPS.length - 1 && (
          <div className="mt-16 pt-12 border-t border-earth-300 dark:border-earth-700">
            <div className="text-center mb-8">
              <h3 className="font-serif text-2xl text-lsc-dark dark:text-lsc-cream mb-3">
                Ready to get started?
              </h3>
            </div>
            <div className="flex justify-center gap-4 flex-wrap">
              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-lsc-orange text-white rounded-lg hover:bg-orange-600 font-semibold transition-colors"
              >
                I&apos;m a librarian
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/indie/author/register"
                className="inline-flex items-center justify-center gap-2 px-8 py-3 border-2 border-lsc-orange text-lsc-orange dark:text-lsc-orange rounded-lg hover:bg-orange-50 dark:hover:bg-orange-950 font-semibold transition-colors"
              >
                I&apos;m an author
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="/api/v1/library-pitch/pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-8 py-3 border-2 border-earth-300 dark:border-earth-600 text-earth-700 dark:text-earth-300 rounded-lg hover:bg-earth-100 dark:hover:bg-earth-800 font-semibold transition-colors"
              >
                Download overview (PDF)
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/**
 * Mockup panels for each step
 */
function MockupPanel({ stepId }: { stepId: StepId }): React.ReactElement {
  switch (stepId) {
    case 'search':
      return <SearchMockup />
    case 'discover':
      return <DiscoverMockup />
    case 'card':
      return <CardMockup />
    case 'breakdown':
      return <BreakdownMockup />
    case 'author':
      return <AuthorMockup />
    case 'library':
      return <LibraryMockup />
  }
}

function SearchMockup(): React.ReactElement {
  return (
    <div className="w-full rounded-xl border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 p-6 space-y-4">
      {/* Search bar */}
      <div className="flex items-center gap-2 bg-earth-100 dark:bg-earth-700 px-4 py-2 rounded-lg">
        <Search className="w-5 h-5 text-earth-600" />
        <span className="text-sm text-earth-600 dark:text-earth-400">local fiction</span>
      </div>

      {/* Result cards */}
      <div className="space-y-3">
        {[
          { title: 'The Midnight Library', author: 'Matt Haig', local: false },
          { title: 'Small Favors', author: 'Erin A. Craig', local: false },
          { title: 'The Glacial Protocol', author: 'Maya Chen', local: true },
        ].map((book, i) => (
          <div
            key={i}
            className="flex gap-3 p-3 bg-earth-50 dark:bg-earth-700 rounded-lg border border-earth-200 dark:border-earth-600"
          >
            <div className="w-12 h-16 bg-gradient-to-br from-amber-200 to-amber-400 rounded flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2 mb-1">
                <p className="font-semibold text-sm text-earth-900 dark:text-earth-100 truncate" title={book.title}>
                  {book.title}
                </p>
                {book.local && (
                  <span className="inline-block px-2 py-0.5 bg-lsc-orange text-white text-xs font-bold rounded-full flex-shrink-0">
                    Indie
                  </span>
                )}
              </div>
              <p className="text-xs text-earth-600 dark:text-earth-400">{book.author}</p>
              <div className="flex gap-1 mt-2">
                <span className="inline-block px-2 py-0.5 bg-earth-200 dark:bg-earth-600 text-xs text-earth-700 dark:text-earth-300 rounded">
                  eBook
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function DiscoverMockup(): React.ReactElement {
  return (
    <div className="w-full rounded-xl border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 p-6">
      <div className="flex gap-4">
        {/* Cover */}
        <div className="w-24 h-32 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex-shrink-0" />

        {/* Details */}
        <div className="flex-1 space-y-3">
          <div>
            <h3 className="font-serif text-lg font-bold text-earth-900 dark:text-earth-100 mb-1">
              The Glacial Protocol
            </h3>
            <p className="text-sm text-earth-600 dark:text-earth-400">by Maya Chen</p>
          </div>

          {/* Badges */}
          <div className="flex gap-2 flex-wrap">
            <span className="inline-block px-2 py-1 bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 text-xs font-semibold rounded">
              CC BY-NC
            </span>
            <span className="inline-block px-2 py-1 bg-lsc-orange text-white text-xs font-semibold rounded">
              Indie Author
            </span>
          </div>

          {/* Buttons */}
          <div className="space-y-2 pt-2">
            <button className="w-full bg-green-600 hover:bg-green-700 text-white text-sm font-semibold py-2 px-3 rounded-lg transition-colors">
              Borrow eBook
            </button>
            <button className="w-full bg-lsc-orange hover:bg-orange-600 text-white text-sm font-semibold py-2 px-3 rounded-lg transition-colors">
              Get Collector Card — $25
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CardMockup(): React.ReactElement {
  return (
    <div className="w-full rounded-xl border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 p-6">
      <div className="grid grid-cols-2 gap-4">
        {/* Card visual */}
        <div className="flex items-center justify-center">
          <div className="w-full aspect-[2.5/3.5] bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl shadow-lg p-4 flex flex-col justify-end text-white text-center">
            <p className="text-xs opacity-75 mb-2">COLLECTOR CARD</p>
            <p className="font-serif text-sm font-bold mb-2">The Glacial Protocol</p>
            <p className="text-xs opacity-75 mb-3">Maya Chen</p>
            <p className="text-lg font-bold">#047 of 100</p>
          </div>
        </div>

        {/* Confirmation */}
        <div className="flex flex-col justify-center space-y-3">
          <div className="text-center p-4 bg-green-50 dark:bg-green-900 rounded-lg">
            <p className="text-2xl mb-2">✓</p>
            <p className="font-semibold text-green-800 dark:text-green-200 text-sm">
              Added to cart
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-sm text-earth-600 dark:text-earth-400">Card + eBook Access</p>
            <p className="text-2xl font-bold text-lsc-orange">$25.00</p>
          </div>

          <button className="w-full bg-lsc-orange hover:bg-orange-600 text-white text-sm font-semibold py-2 px-3 rounded-lg transition-colors">
            Checkout
          </button>
        </div>
      </div>
    </div>
  )
}

function BreakdownMockup(): React.ReactElement {
  const items = [
    { label: 'Author', amount: 9, color: 'bg-green-500' },
    { label: 'Library', amount: 9, color: 'bg-blue-500' },
    { label: 'Card print', amount: 2.5, color: 'bg-amber-500' },
    { label: 'Shipping', amount: 1.75, color: 'bg-amber-600' },
    { label: 'Stripe fee', amount: 1.03, color: 'bg-gray-500' },
    { label: 'Platform', amount: 1.72, color: 'bg-lsc-orange' },
  ]
  const total = 25

  return (
    <div className="w-full rounded-xl border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 p-6 space-y-4">
      <h3 className="font-semibold text-earth-900 dark:text-earth-100 mb-4">How your $25 is split:</h3>

      {/* Stacked bar */}
      <div className="h-6 rounded-lg overflow-hidden flex bg-earth-200 dark:bg-earth-700 border border-earth-300 dark:border-earth-600">
        {items.map((item, i) => (
          <div
            key={i}
            className={`${item.color} transition-all duration-500`}
            style={{ width: `${(item.amount / total) * 100}%` }}
            title={`${item.label}: $${item.amount.toFixed(2)}`}
          />
        ))}
      </div>

      {/* Legend */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${item.color}`} />
            <span className="text-earth-700 dark:text-earth-300">
              {item.label}: ${item.amount.toFixed(2)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function AuthorMockup(): React.ReactElement {
  return (
    <div className="w-full rounded-xl border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 p-6 space-y-4">
      <h3 className="font-semibold text-earth-900 dark:text-earth-100 mb-4">Author Dashboard</h3>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-green-50 dark:bg-green-900 p-3 rounded-lg">
          <p className="text-xs text-green-700 dark:text-green-300 mb-1">This Month</p>
          <p className="font-bold text-lg text-green-800 dark:text-green-200">$90</p>
        </div>
        <div className="bg-green-50 dark:bg-green-900 p-3 rounded-lg">
          <p className="text-xs text-green-700 dark:text-green-300 mb-1">Year to Date</p>
          <p className="font-bold text-lg text-green-800 dark:text-green-200">$540</p>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900 p-3 rounded-lg col-span-2">
          <p className="text-xs text-blue-700 dark:text-blue-300 mb-1">Libraries Carrying Your Book</p>
          <p className="font-bold text-lg text-blue-800 dark:text-blue-200">1</p>
        </div>
      </div>

      {/* Mini chart */}
      <div className="pt-2">
        <p className="text-xs text-earth-600 dark:text-earth-400 mb-2">Monthly earnings</p>
        <div className="flex items-end gap-1 h-12">
          {[20, 25, 22, 30, 35, 40, 45, 50, 55, 60, 65, 90].map((val, i) => (
            <div
              key={i}
              className="flex-1 bg-green-500 rounded-t"
              style={{ height: `${(val / 90) * 100}%` }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function LibraryMockup(): React.ReactElement {
  return (
    <div className="w-full rounded-xl border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 p-6 space-y-4">
      <h3 className="font-semibold text-earth-900 dark:text-earth-100 mb-4">ROI Model</h3>

      {/* Flow */}
      <div className="space-y-3">
        <div className="bg-earth-50 dark:bg-earth-700 p-4 rounded-lg">
          <p className="text-xs text-earth-600 dark:text-earth-400 mb-1">Initial Investment</p>
          <p className="font-bold text-lg text-earth-900 dark:text-earth-100">$200</p>
        </div>

        <div className="flex justify-center py-2">
          <ArrowRight className="w-5 h-5 text-lsc-orange" />
        </div>

        <div className="bg-green-50 dark:bg-green-900 p-4 rounded-lg">
          <p className="text-xs text-green-700 dark:text-green-300 mb-1">Year 1 Card Revenue</p>
          <p className="font-bold text-lg text-green-800 dark:text-green-200">$4,320</p>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900 p-4 rounded-lg text-center">
          <p className="text-xs text-blue-700 dark:text-blue-300 mb-2">Reinvest in collection</p>
          <p className="font-semibold text-blue-800 dark:text-blue-200 text-sm">
            Add 432 new titles
          </p>
          <div className="flex justify-center mt-2">
            <TrendingUp className="w-4 h-4 text-blue-800 dark:text-blue-200" />
          </div>
        </div>
      </div>
    </div>
  )
}
