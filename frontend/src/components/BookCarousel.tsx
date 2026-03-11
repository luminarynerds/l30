import React, { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, BookOpen } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface Book {
  id: string | number
  title: string
  author: string
  category?: string
  color?: string
  cover_url?: string | null
}

// Color palette for fallback book spines based on category/type
const CATEGORY_COLORS: Record<string, string> = {
  novel: 'bg-lsc-orange/90',
  fiction: 'bg-lsc-orange/90',
  history: 'bg-lsc-orange',
  'sci-fi': 'bg-earth-800',
  science: 'bg-earth-800',
  cooking: 'bg-earth-500',
  nature: 'bg-green-700',
  mystery: 'bg-purple-800',
  romance: 'bg-rose-400',
  biography: 'bg-amber-700',
  children: 'bg-teal-600',
  default: 'bg-earth-600',
}

function getColorForCategory(category?: string): string {
  const { t } = useTranslation()
  if (!category) return CATEGORY_COLORS.default
  const key = category.toLowerCase()
  return CATEGORY_COLORS[key] || CATEGORY_COLORS.default
}

const defaultBooks: Book[] = [
  {
    id: 'ocean',
    title: t('components.bookCarousel.theOceanAtNight'),
    author: 'A. Author',
    category: 'Novel',
    color: 'bg-lsc-orange/90',
  },
  {
    id: 'roots',
    title: 'Local Roots',
    author: 'B. Writer',
    category: 'History',
    color: 'bg-lsc-orange',
  },
  {
    id: 'robotics',
    title: 'Robotics 101',
    author: 'C. Engineer',
    category: 'Sci-Fi',
    color: 'bg-earth-800',
  },
  {
    id: 'cooking',
    title: 'Modern Cooking',
    author: 'D. Chef',
    category: 'Cooking',
    color: 'bg-earth-500',
  },
  {
    id: 'forest',
    title: 'The Silent Forest',
    author: 'D. Green',
    category: 'Nature',
    color: 'bg-green-700',
  },
]

// Book cover component with fallback
interface BookCoverProps {
  book: Book
}

function BookCover({ book }: BookCoverProps): React.ReactElement {
  const [imageError, setImageError] = useState(false)
  const hasCover = book.cover_url && !imageError

  if (hasCover) {
    return (
      <div className="book-cover h-48 w-full rounded-lg shadow-md group-hover:-translate-y-2 transition duration-300 overflow-hidden bg-lsc-cream dark:bg-earth-700">
        <img
          src={book.cover_url!}
          alt={`Cover of ${book.title}`}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
          loading="lazy"
        />
      </div>
    )
  }

  // Fallback: styled book spine
  const bgColor = book.color || getColorForCategory(book.category)
  return (
    <div
      className={`book-cover h-48 w-full rounded-r-md rounded-l-sm shadow-md group-hover:-translate-y-2 transition duration-300 relative ${bgColor} flex flex-col justify-between p-2 book-spine`}
      aria-hidden="true"
    >
      <div className="h-full border-l border-white/20 pl-1 flex flex-col justify-between">
        <div className="text-[10px] text-white/80 tracking-widest uppercase">
          {book.category || 'Book'}
        </div>
        <div className="font-serif text-white leading-tight text-sm text-center flex-1 flex items-center justify-center">
          <BookOpen className="w-8 h-8 opacity-60" />
        </div>
        <div className="text-[10px] text-white/90 text-center truncate">
          {book.author}
        </div>
      </div>
    </div>
  )
}

interface BookCarouselProps {
  title?: string
  subtitle?: string
  books?: Book[]
  viewAllLink?: string
}

const BookCarousel: React.FC<BookCarouselProps> = React.memo(({
  title = 'Fresh on the Shelves',
  subtitle = 'View All New Arrivals',
  books = defaultBooks,
  viewAllLink = '#',
}) => {
  const scrollContainer = useRef<HTMLDivElement>(null)

  return (
    <section id="new-arrivals" className="mb-20">
      <div className="flex items-center justify-between gap-2 mb-6">
        <h2 className="text-xl sm:text-2xl font-bold font-serif text-lsc-dark dark:text-lsc-cream">
          {title}
        </h2>
        {viewAllLink && viewAllLink !== '#' ? (
          <Link
            to={viewAllLink}
            className="text-sm font-bold text-lsc-orange dark:text-lsc-orange-light hover:underline decoration-2 flex items-center gap-1"
          >
            {subtitle} <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        ) : (
          <span className="text-sm font-bold text-lsc-orange dark:text-lsc-orange-light flex items-center gap-1">
            {subtitle} <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </span>
        )}
      </div>

      <div
        ref={scrollContainer}
        className="flex gap-3 sm:gap-4 md:gap-6 overflow-x-auto pb-6 scrollbar-hide scroll-snap-x -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {books.map((book) => (
          <Link
            key={book.id}
            to={`/catalog/${book.id}`}
            className="snap-start shrink-0 w-28 sm:w-32 group focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-orange focus-visible:ring-offset-2 rounded-lg"
            aria-label={`${book.title} by ${book.author}${book.category ? ` - ${book.category}` : ''}`}
          >
            <BookCover book={book} />
            <p className="mt-3 text-sm font-bold leading-tight text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:group-hover:text-lsc-orange-light transition truncate">
              {book.title}
            </p>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate">
              {book.author}
            </p>
          </Link>
        ))}
      </div>
    </section>
  )
})

export default BookCarousel
