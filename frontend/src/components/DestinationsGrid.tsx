import React from 'react'
import { BookOpen, Tv, Lightbulb, Calendar } from 'lucide-react'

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
    description: 'Books, movies, music, and more',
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
  return (
    <div className="mb-16">
      <h2 className="text-2xl font-bold font-serif mb-6 text-[#2C241B]">
        {title}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {destinations.map((dest) => (
          <a
            key={dest.id}
            href={dest.href}
            className="group bg-white dark:bg-earth-800 p-6 rounded-xl shadow-sm border border-[#EAE4DB] hover:shadow-md hover:border-[#C67C48] transition flex flex-col items-center text-center gap-3"
          >
            <div className="shrink-0 p-3 bg-[#F9F6F0] rounded-full group-hover:bg-[#C67C48] group-hover:text-white transition text-[#2C241B]">
              {dest.icon}
            </div>
            <div>
              <h3 className="font-bold text-[#2C241B] font-serif">
                {dest.title}
              </h3>
              <p className="text-sm text-[#5D5448] mt-1">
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
