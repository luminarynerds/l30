import React, { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

interface Book {
  id: string
  title: string
  author: string
  category: string
  color: string
}

const defaultBooks: Book[] = [
  {
    id: 'ocean',
    title: 'The Ocean at Night',
    author: 'A. Author',
    category: 'Novel',
    color: 'bg-[#4A6fa5]',
  },
  {
    id: 'roots',
    title: 'Local Roots',
    author: 'B. Writer',
    category: 'History',
    color: 'bg-[#C67C48]',
  },
  {
    id: 'robotics',
    title: 'Robotics 101',
    author: 'C. Engineer',
    category: 'Sci-Fi',
    color: 'bg-[#2C241B]',
  },
  {
    id: 'cooking',
    title: 'Modern Cooking',
    author: 'D. Chef',
    category: 'Cooking',
    color: 'bg-[#8C847B]',
  },
  {
    id: 'forest',
    title: 'The Silent Forest',
    author: 'D. Green',
    category: 'Nature',
    color: 'bg-[#6B8E23]',
  },
]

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
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold font-serif text-[#2C241B]">
          {title}
        </h2>
        {viewAllLink && viewAllLink !== '#' ? (
          <Link
            to={viewAllLink}
            className="text-sm font-bold text-[#C67C48] hover:underline decoration-2 flex items-center gap-1"
          >
            {subtitle} <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        ) : (
          <span className="text-sm font-bold text-[#C67C48] flex items-center gap-1">
            {subtitle} <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </span>
        )}
      </div>

      <div
        ref={scrollContainer}
        className="flex gap-6 overflow-x-auto pb-6 scrollbar-hide scroll-snap-x"
      >
        {books.map((book) => (
          <Link
            key={book.id}
            to={`/catalog/${book.id}`}
            className="snap-start shrink-0 w-32 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C67C48] focus-visible:ring-offset-2 rounded-lg"
            aria-label={`${book.title} by ${book.author} - ${book.category}`}
          >
            <div
              className={`book-cover h-48 w-full rounded-r-md rounded-l-sm shadow-md group-hover:-translate-y-2 transition duration-300 relative ${book.color} flex flex-col justify-between p-2 book-spine`}
              aria-hidden="true"
            >
              <div className="h-full border-l border-white/20 pl-1 flex flex-col justify-between">
                <div className="text-[10px] text-white/80 tracking-widest uppercase">
                  {book.category}
                </div>
                <div className="font-serif text-white leading-tight text-sm text-center">
                  {book.title}
                </div>
                <div className="text-[10px] text-white/90 text-center">
                  {book.author}
                </div>
              </div>
            </div>
            <p className="mt-3 text-sm font-bold leading-tight group-hover:text-[#C67C48] transition">
              {book.title}
            </p>
          </Link>
        ))}
      </div>
    </section>
  )
})

export default BookCarousel
