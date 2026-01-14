import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEvents } from '@/services/api'
import {
  Search, BookOpen, Calendar, Monitor, Briefcase,
  CreditCard, Clock, MapPin, Phone, Mail, ArrowRight,
  Cpu, Building2, Scale, Users, Laptop
} from 'lucide-react'
import HeroSection from '../components/HeroSection'
import DestinationsGrid from '../components/DestinationsGrid'
import BookCarousel from '../components/BookCarousel'
import InfoCard from '../components/InfoCard'

const quickLinks = [
  {
    icon: BookOpen,
    title: 'Browse Catalog',
    description: 'Books, movies, music, and more',
    link: '/catalog',
  },
  {
    icon: Calendar,
    title: 'Events & Programs',
    description: 'Storytime, workshops, book clubs',
    link: '/events',
  },
  {
    icon: Monitor,
    title: 'Digital Resources',
    description: 'Stream, read, learn from home',
    link: '/digital',
  },
  {
    icon: Cpu,
    title: 'Makerspace v3.0',
    description: '3D print your ideas (yes, really)',
    link: '/makerspace',
  },
  {
    icon: Briefcase,
    title: 'Business Services',
    description: 'We help local businesses succeed',
    link: '/business',
  },
  {
    icon: CreditCard,
    title: 'Get a Library Card',
    description: 'Free. Always has been.',
    link: '/account',
  },
]

const resourceCenters = [
  {
    icon: Building2,
    title: 'Business Resources',
    description: 'Start something. Grow it. We\'ll help.',
    link: '/business',
    bgColor: 'bg-lsc-cream dark:bg-lsc-brown/20',
  },
  {
    icon: Scale,
    title: 'Legal Help',
    description: 'Court forms, legal aid connections',
    link: '/legal',
    bgColor: 'bg-lsc-cream dark:bg-lsc-brown/20',
  },
  {
    icon: Laptop,
    title: 'Tech Support',
    description: 'Patient help with computers',
    link: '/tech',
    bgColor: 'bg-lsc-cream dark:bg-lsc-brown/20',
  },
  {
    icon: Users,
    title: 'Community Resources',
    description: 'Local services, all in one place',
    link: '/community',
    bgColor: 'bg-lsc-cream dark:bg-lsc-brown/20',
  },
]

export default function HomePage(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()

  // Fetch upcoming events for homepage
  const { data: eventsData } = useQuery({
    queryKey: ['events', { upcoming: true, per_page: 1 }],
    queryFn: () => getEvents({ upcoming: true, per_page: 1 })
  })

  const upcomingEvent = eventsData?.items?.[0]

  const handleSearch = (e: React.FormEvent): void => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/catalog?q=${encodeURIComponent(searchQuery)}`)
    }
  }

  return (
    <div className="space-y-10">
      {/* Welcome Section - Modern Heritage Hero */}
      <HeroSection
        onSearch={(query) => {
          setSearchQuery(query)
          navigate(`/catalog?q=${encodeURIComponent(query)}`)
        }}
      />

      {/* Hours & Location - Modern Heritage Cards */}
      <section className="grid md:grid-cols-2 gap-6">
        <InfoCard type="hours" isOpen={true} />
        <InfoCard type="location" />
      </section>

      {/* Quick Links */}
      <section>
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-6">
          Popular Destinations
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickLinks.map((item) => (
            <Link
              key={item.title}
              to={item.link}
              className="group flex items-center gap-4 bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange"
            >
              <div className="w-10 h-10 rounded-2xl bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center flex-shrink-0">
                <item.icon aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange transition-colors">
                  {item.title}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 truncate">
                  {item.description}
                </p>
              </div>
              <ArrowRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/30 dark:text-lsc-cream/40 group-hover:text-lsc-orange transition-colors" />
            </Link>
          ))}
        </div>
      </section>

      {/* Resource Centers */}
      <section>
        <h2 className="font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream mb-2">
          Free Help & Resources
        </h2>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
          More than books—we connect you to services that help.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {resourceCenters.map((item) => (
            <Link
              key={item.title}
              to={item.link}
              className="group bg-lsc-white dark:bg-earth-800 rounded-xl p-5 shadow-sm hover:shadow-md transition-all border border-lsc-border hover:border-lsc-orange dark:border-earth-700 dark:hover:border-lsc-orange"
            >
              <div className={clsx('w-12 h-12 rounded-xl flex items-center justify-center mb-4', item.bgColor)}>
                <item.icon aria-hidden="true" className="w-6 h-6 text-lsc-orange dark:text-lsc-orange" />
              </div>
              <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange transition-colors mb-1">
                {item.title}
              </h3>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                {item.description}
              </p>
              <div className="mt-3 flex items-center gap-1 text-sm text-lsc-orange dark:text-lsc-orange font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Learn more <ArrowRight aria-hidden="true" className="w-4 h-4" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured / What's New */}
      <section className="grid md:grid-cols-2 gap-6">
        {/* Upcoming Event */}
        <div className="bg-lsc-white dark:from-earth-800 dark:to-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-4">
            Coming Up
          </h2>
          {upcomingEvent ? (
            <div className="flex gap-4">
              <div className="text-center flex-shrink-0">
                <div className="w-14 h-14 bg-lsc-cream dark:bg-lsc-brown rounded-2xl flex flex-col items-center justify-center border border-lsc-border dark:border-earth-700">
                  <span className="text-xs text-lsc-orange dark:text-lsc-orange font-medium">
                    {new Date(upcomingEvent.start_time).toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                  <span className="text-xl font-bold text-lsc-orange dark:text-lsc-orange">
                    {new Date(upcomingEvent.start_time).getDate()}
                  </span>
                </div>
              </div>
              <div>
                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                  {upcomingEvent.title}
                </h3>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                  {new Date(upcomingEvent.start_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  {upcomingEvent.location && `• ${upcomingEvent.location}`}
                </p>
                <Link to="/events" className="text-sm text-lsc-orange dark:text-lsc-orange hover:text-lsc-orange/80 mt-2 inline-flex items-center gap-1">
                  See all events <ArrowRight aria-hidden="true" className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
              No upcoming events scheduled. <Link to="/events" className="text-lsc-orange dark:text-lsc-orange hover:underline">View all events</Link>
            </p>
          )}
        </div>

        {/* New in Catalog */}
        <div className="bg-lsc-white dark:from-earth-800 dark:to-earth-800 rounded-xl p-6 border border-lsc-border dark:border-earth-700">
          <h2 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream mb-4">
            Just Added to the Catalog
          </h2>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-10 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center border border-lsc-border dark:border-earth-700">
                <BookOpen aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange" />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-lsc-dark dark:text-lsc-cream text-sm truncate">The Great Gatsby</p>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">F. Scott Fitzgerald</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-10 bg-lsc-cream dark:bg-lsc-brown rounded flex items-center justify-center border border-lsc-border dark:border-earth-700">
                <BookOpen aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange" />
              </div>
              <div className="min-w-0">
                <p className="font-medium text-lsc-dark dark:text-lsc-cream text-sm truncate">Dune</p>
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">Frank Herbert</p>
              </div>
            </div>
          </div>
          <Link to="/catalog" className="text-sm text-lsc-orange dark:text-lsc-orange hover:text-lsc-orange/80 mt-4 inline-flex items-center gap-1">
            Browse the full catalog <ArrowRight aria-hidden="true" className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  )
}

function clsx(...classes: (string | boolean | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}
