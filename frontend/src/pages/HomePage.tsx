import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEvents } from '@/api/api'
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CreditCard,
  Laptop,
  Monitor,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useOnboarding } from '@/contexts/OnboardingContext'

type TodayEvent = {
  id?: number | string
  title?: string
  start_time?: string
  location?: string
  description?: string
}

const yearlyStats = [
  { value: '42,000', label: 'Items borrowed', icon: BookOpen },
  { value: '3,200', label: 'Program attendees', icon: Calendar },
  { value: '870', label: 'Tech help sessions', icon: Laptop },
  { value: '120', label: 'New library cards issued', icon: CreditCard },
]

const primaryActions = [
  {
    title: 'Browse the Catalog',
    description: 'Find books, movies, and more.',
    href: '/catalog',
    icon: BookOpen,
  },
  {
    title: 'Get a Library Card',
    description: 'Sign up in minutes.',
    href: '/account',
    icon: CreditCard,
  },
  {
    title: 'Events This Week',
    description: "See what's happening.",
    href: '/events',
    icon: Calendar,
  },
  {
    title: 'Digital Library',
    description: 'Read or listen from home.',
    href: '/digital',
    icon: Monitor,
  },
]

const gettingStarted = [
  'Get a library card',
  'Download the reading app',
  'Borrow your first book',
  'Join a program',
]

function formatEventTime(startTime?: string): string {
  if (!startTime) return 'Today'
  return new Date(startTime).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function HomePage(): React.ReactElement {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { shouldShowPatronOnboarding } = useOnboarding()

  useEffect(() => {
    if (shouldShowPatronOnboarding) {
      navigate('/onboarding/welcome', { replace: true })
    }
  }, [shouldShowPatronOnboarding, navigate])

  const { data: eventsData } = useQuery({
    queryKey: ['events', { upcoming: true, per_page: 3 }],
    queryFn: () => getEvents({ upcoming: true, per_page: 3 }),
  })

  const todaysEvents: TodayEvent[] = eventsData?.data?.slice(0, 3) ?? []

  return (
    <div className="space-y-10 pb-10">
      <section className="rounded-3xl border border-lsc-border bg-lsc-white px-6 py-12 text-center shadow-sm sm:px-12 dark:border-earth-700 dark:bg-earth-800">
        <p className="mx-auto mb-5 inline-flex rounded-full border border-lsc-border bg-lsc-cream px-4 py-1 text-xs font-semibold uppercase tracking-wider text-lsc-dark dark:border-earth-700 dark:bg-earth-700 dark:text-lsc-cream">
          Little Schitt Creek Regional Library
        </p>
        <h1 className="font-serif text-4xl font-bold text-lsc-dark sm:text-5xl dark:text-lsc-cream">
          Good books. Fast Wi-Fi. Real help.
        </h1>
        <p className="mt-4 text-xl text-lsc-dark/70 dark:text-lsc-cream/80">
          All free with your library card.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/account"
            className="rounded-xl bg-sage-700 px-8 py-3 text-base font-semibold text-white transition-colors hover:bg-sage-800"
          >
            Get a Library Card
          </Link>
          <Link
            to="/catalog"
            className="rounded-xl border border-lsc-border bg-lsc-white px-8 py-3 text-base font-semibold text-lsc-dark transition-colors hover:bg-lsc-cream dark:border-earth-700 dark:bg-earth-900 dark:text-lsc-cream dark:hover:bg-earth-700"
          >
            Search the Catalog
          </Link>
        </div>
      </section>

      <section className="rounded-3xl border border-lsc-border bg-lsc-white p-6 shadow-sm dark:border-earth-700 dark:bg-earth-800">
        <h2 className="mb-6 text-center font-serif text-4xl font-semibold text-lsc-dark dark:text-lsc-cream">This year at your library:</h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {yearlyStats.map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-lsc-border p-5 dark:border-earth-700">
              <div className="mb-3 inline-flex rounded-xl bg-lsc-cream p-2 dark:bg-earth-700">
                <stat.icon className="h-5 w-5 text-lsc-orange" aria-hidden="true" />
              </div>
              <p className="text-4xl font-bold text-lsc-dark dark:text-lsc-cream">{stat.value}</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-lsc-border bg-lsc-cream/60 p-6 dark:border-earth-700 dark:bg-earth-900">
        <h2 className="text-center font-serif text-5xl font-semibold text-lsc-dark dark:text-lsc-cream">Real help, right here.</h2>
        <p className="mt-3 text-center text-xl text-lsc-dark/70 dark:text-lsc-cream/80">Supporting workforce development, digital access, and lifelong learning.</p>
        <div className="mt-7 grid gap-4 lg:grid-cols-2">
          {primaryActions.map((action) => (
            <Link
              key={action.title}
              to={action.href}
              className="group flex items-center gap-4 rounded-2xl border border-lsc-border bg-lsc-white px-5 py-4 shadow-sm transition hover:shadow-md dark:border-earth-700 dark:bg-earth-800"
            >
              <div className="rounded-xl bg-lsc-cream p-2 dark:bg-earth-700">
                <action.icon className="h-5 w-5 text-lsc-orange" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <h3 className="text-3xl font-semibold text-lsc-dark dark:text-lsc-cream">{action.title}</h3>
                <p className="text-base text-lsc-dark/70 dark:text-lsc-cream/80">{action.description}</p>
              </div>
              <ArrowRight className="h-5 w-5 text-lsc-dark/40 group-hover:text-lsc-orange dark:text-lsc-cream/50" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-serif text-5xl font-semibold text-lsc-dark dark:text-lsc-cream">Today at the library...</h2>
        <div className="rounded-2xl border border-lsc-border bg-lsc-white dark:border-earth-700 dark:bg-earth-800">
          {todaysEvents.length > 0 ? (
            <div className="grid divide-y divide-lsc-border md:grid-cols-3 md:divide-x md:divide-y-0 dark:divide-earth-700">
              {todaysEvents.map((event, index) => (
                <Link key={event.id ?? `${event.title}-${index}`} to="/events" className="group flex items-center justify-between px-5 py-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-lsc-dark/60 dark:text-lsc-cream/70">{formatEventTime(event.start_time)}</p>
                    <p className="text-2xl font-semibold text-lsc-dark group-hover:text-lsc-orange dark:text-lsc-cream">{event.title ?? 'Community Event'}</p>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">{event.location || event.description || 'Main Library'}</p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-lsc-dark/40 group-hover:text-lsc-orange dark:text-lsc-cream/50" aria-hidden="true" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="px-5 py-6">
              <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No events are scheduled today. Check the full calendar for upcoming programs.</p>
            </div>
          )}
        </div>
        <Link
          to="/events"
          className="mt-3 inline-flex items-center gap-2 rounded-xl border border-lsc-border bg-lsc-white px-4 py-2 text-sm font-semibold text-sage-700 hover:bg-lsc-cream dark:border-earth-700 dark:bg-earth-800 dark:text-sage-300"
        >
          See all events <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>

      <section className="rounded-3xl border border-lsc-border bg-lsc-white p-6 dark:border-earth-700 dark:bg-earth-800">
        <h2 className="mb-4 font-serif text-5xl font-semibold text-lsc-dark dark:text-lsc-cream">New here?</h2>
        <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-4">
          {gettingStarted.map((step, index) => (
            <div key={step} className="flex items-center gap-3 rounded-xl border border-lsc-border px-4 py-3 dark:border-earth-700">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-lsc-cream text-xs font-semibold text-lsc-dark dark:bg-earth-700 dark:text-lsc-cream">{index + 1}</span>
              <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{step}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-lsc-border pt-8 text-sm text-lsc-dark/80 dark:border-earth-700 dark:text-lsc-cream/80">
        <p className="mb-4 text-base">Free access to knowledge, tools, and support for everyone in Little Schitt Creek.</p>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Link to="/hours" className="hover:text-lsc-orange">Hours</Link>
          <Link to="/branches" className="hover:text-lsc-orange">Locations</Link>
          <Link to="/contact" className="hover:text-lsc-orange">Contact</Link>
          <Link to="/accessibility" className="hover:text-lsc-orange">Accessibility</Link>
          <Link to="/privacy" className="hover:text-lsc-orange">Privacy</Link>
        </div>
        {isAuthenticated && user?.first_name && (
          <p className="mt-3 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">Signed in as {user.first_name}.</p>
        )}
      </section>
    </div>
  )
}
