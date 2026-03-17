/**
 * Browse Indie Authors Page
 * Staff-curated author lists + searchable author grid
 */
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Search,
  Users,
  BookMarked,
  ShieldCheck,
  Loader2,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  User,
  Heart,
  Star,
} from 'lucide-react'
import {
  browseIndieAuthors,
  getStaffAuthorLists,
  generateSlug,
  type AuthorBrief,
  type StaffAuthorListDetail,
} from '@/api/indie-api'

function AuthorCard({ author }: { author: AuthorBrief }): React.ReactElement {
  const slug = generateSlug(author.pen_name, author.id)

  return (
    <Link
      to={`/indie/author/${slug}`}
      className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 hover:shadow-md transition-shadow text-center group"
    >
      {/* Avatar */}
      <div className="w-20 h-20 mx-auto mb-3 bg-lsc-cream dark:bg-earth-700 rounded-full overflow-hidden">
        {author.profile_image_url ? (
          <img
            src={author.profile_image_url}
            alt={author.pen_name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-2xl font-serif font-bold text-lsc-orange">
            {author.pen_name?.charAt(0) ?? '?'}
          </div>
        )}
      </div>

      {/* Name + verified */}
      <div className="flex items-center justify-center gap-1 mb-1">
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream truncate">
          {author.pen_name}
        </h3>
        {author.trust_level >= 1 && (
          <ShieldCheck className="w-4 h-4 text-earth-500 flex-shrink-0" title="Verified" />
        )}
      </div>

      {/* Stats */}
      <div className="flex items-center justify-center gap-3 text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
        <span className="flex items-center gap-1">
          <BookMarked className="w-3 h-3" />
          {author.approved_books}
        </span>
        <span className="flex items-center gap-1">
          <Users className="w-3 h-3" />
          {author.total_borrows}
        </span>
      </div>

      {/* Bio snippet */}
      {author.bio && (
        <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/60 mt-2 line-clamp-2">
          {author.bio}
        </p>
      )}
    </Link>
  )
}

function CuratedListSection({ list }: { list: StaffAuthorListDetail }): React.ReactElement {
  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
            <Star className="w-5 h-5 text-lsc-orange" />
            {list.title}
          </h2>
          {list.description && (
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
              {list.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1 snap-x">
        {list.items.map((item) => (
          <div key={item.id} className="flex-shrink-0 w-44 snap-start">
            <AuthorCard author={item.author} />
            {item.staff_note && (
              <p className="text-xs text-lsc-orange italic mt-1 px-1 line-clamp-2">
                {item.staff_note}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

export default function IndieAuthorBrowsePage(): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [page, setPage] = useState(1)

  const { data: curatedLists } = useQuery({
    queryKey: ['indie-author-lists'],
    queryFn: getStaffAuthorLists,
  })

  const { data, isLoading, error } = useQuery({
    queryKey: ['indie-browse-authors', submittedQuery, page],
    queryFn: () => browseIndieAuthors({ q: submittedQuery || undefined, page, per_page: 24 }),
  })

  useEffect(() => {
    document.title = 'Browse Local Authors | Indie Authors'
    return () => { document.title = 'LSC Library' }
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmittedQuery(searchQuery)
    setPage(1)
  }

  const activeLists = curatedLists?.filter((l) => l.items.length > 0) ?? []

  return (
    <div className="space-y-10">
      {/* Hero */}
      <div className="text-center py-8 bg-gradient-to-b from-lsc-orange/10 to-transparent dark:from-lsc-orange/5 rounded-xl">
        <Users className="w-12 h-12 mx-auto mb-4 text-lsc-orange" />
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
          Local Authors
        </h1>
        <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80 max-w-2xl mx-auto mb-6">
          Meet the writers in your community. Every story starts with someone who lives near you.
        </p>
        <Link
          to="/indie/author/register"
          className="inline-flex items-center gap-2 px-6 py-3 border-2 border-lsc-orange text-lsc-orange rounded-xl font-medium hover:bg-lsc-orange/10"
        >
          <User className="w-5 h-5" />
          Become an Author
        </Link>
      </div>

      {/* Curated Lists */}
      {activeLists.map((list) => (
        <CuratedListSection key={list.id} list={list} />
      ))}

      {/* Search */}
      <div>
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
          <Search className="w-6 h-6 text-lsc-orange" />
          All Authors
        </h2>
        <form onSubmit={handleSearch} className="max-w-xl mb-6">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search authors by name..."
                aria-label="Search authors"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90"
            >
              Search
            </button>
          </div>
        </form>

        {/* Results */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
          </div>
        )}

        {error && (
          <div className="text-center py-8">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
              Unable to load authors. Please try again.
            </p>
          </div>
        )}

        {data && (
          <>
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mb-4">
              {data.total === 0 ? 'No authors found' : `${data.total} author${data.total !== 1 ? 's' : ''}`}
            </p>

            {data.items.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {data.items.map((author) => (
                  <AuthorCard key={author.id} author={author} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <User className="w-16 h-16 mx-auto mb-4 text-lsc-dark/20 dark:text-lsc-cream/20" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  No authors found. Try a different search.
                </p>
              </div>
            )}

            {/* Pagination */}
            {data.pages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-6">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50 flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
                  Page {page} of {data.pages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                  disabled={page === data.pages}
                  className="px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 disabled:opacity-50 flex items-center gap-1"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* CTA */}
      <div className="bg-lsc-cream dark:bg-earth-800 rounded-xl p-8 text-center">
        <Heart className="w-10 h-10 mx-auto mb-3 text-lsc-orange" />
        <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Got a Story to Tell?
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4 max-w-lg mx-auto">
          We're always looking for local voices. Apply to become an author and share your work with the community.
        </p>
        <Link
          to="/indie/author/register"
          className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange text-white rounded-xl font-medium hover:bg-lsc-orange/90"
        >
          <ShieldCheck className="w-5 h-5" />
          Apply Now
        </Link>
      </div>
    </div>
  )
}
