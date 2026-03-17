import React from 'react'
import { BookOpen, Tv, Lightbulb, Calendar } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface Destination {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  href: string
}

const defaultDestinations: Destination[] = [
  {
    id: 'catalog',
    title: 'Browse Catalog',
    description: 'Books, movies, music and more',
    icon: <BookOpen className="w-6 h-6" />,
    href: '/catalog',
  },
  {
    id: 'digital',
    title: 'Digital Resources',
    description: 'Stream, read, learn from home',
    icon: <Tv className="w-6 h-6" />,
    href: '/digital',
  },
  {
    id: 'makerspace',
    title: 'Makerspace v3.0',
    description: '3D print your ideas (yes, really)',
    icon: <Lightbulb className="w-6 h-6" />,
    href: '/makerspace',
  },
  {
    id: 'events',
    title: 'Events Calendar',
    description: 'Free community programs',
    icon: <Calendar className="w-6 h-6" />,
    href: '/events',
  },
]

interface DestinationsGridProps {
  title?: string
  destinations?: Destination[]
}

const DestinationsGrid: React.FC<DestinationsGridProps> = React.memo(({
  title = 'Popular Destinations',
  destinations = defaultDestinations,
}) => {
  const { t } = useTranslation()
  return (
    <div className="mb-16">
      <h2 className="text-2xl font-bold font-serif mb-6 text-brand-dark dark:text-brand-cream">
        {title}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {destinations.map((dest) => (
          <a
            key={dest.id}
            href={dest.href}
            className="group bg-white dark:bg-earth-800 p-6 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 hover:shadow-md hover:border-brand-accent dark:hover:border-brand-accent transition flex flex-col items-center text-center gap-3"
          >
            <div className="shrink-0 p-3 bg-brand-accent/10 dark:bg-brand-accent/20 rounded-full group-hover:bg-brand-accent group-hover:text-white transition text-brand-dark dark:text-brand-cream">
              {dest.icon}
            </div>
            <div>
              <h3 className="font-bold text-brand-dark dark:text-brand-cream font-serif">
                {dest.title}
              </h3>
              <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                {dest.description}
              </p>
            </div>
          </a>
        ))}
      </div>
    </div>
  )
})

export default DestinationsGrid
