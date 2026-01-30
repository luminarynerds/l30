import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  searchGutenbergBooks,
  getPopularBooks,
  getPatronDashboard,
  getGutenbergBook,
  addFavorite,
  removeFavorite,
  recordDownload,
  GutenbergBookSummary,
  GutenbergBookDetail,
  GutenbergPatronDashboard,
  GutenbergFormat,
  formatDownloadCount,
  getFormatLabel,
  getLanguageName,
} from '../services/gutenberg-api'
import {
  Search,
  BookOpen,
  Download,
  Heart,
  Star,
  ExternalLink,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Globe,
  User,
  Calendar,
  FileText,
  Smartphone,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'

type TabType = 'browse' | 'favorites' | 'downloads'

export default function GutenbergPage() {
  const { token, isAuthenticated } = useAuth()
  const [activeTab, setActiveTab] = useState<TabType>('browse')
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<GutenbergBookSummary[]>([])
  const [popularBooks, setPopularBooks] = useState<GutenbergBookSummary[]>([])
  const [dashboard, setDashboard] = useState<GutenbergPatronDashboard | null>(null)
  const [totalResults, setTotalResults] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [isSearching, setIsSearching] = useState(false)
  const [selectedBook, setSelectedBook] = useState<GutenbergBookDetail | null>(null)
  const [showBookModal, setShowBookModal] = useState(false)
  const [loadingBook, setLoadingBook] = useState(false)

  // Fetch popular books on mount
  const fetchPopularBooks = useCallback(async () => {
    try {
      const books = await getPopularBooks(token, { limit: 20 })
      setPopularBooks(books)
    } catch (error) {
      console.error('Failed to fetch popular books:', error)
    }
  }, [token])

  // Fetch dashboard for authenticated users
  const fetchDashboard = useCallback(async () => {
    if (!token) return
    try {
      const data = await getPatronDashboard(token)
      setDashboard(data)
    } catch (error) {
      console.error('Failed to fetch dashboard:', error)
    }
  }, [token])

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      await fetchPopularBooks()
      if (isAuthenticated) {
        await fetchDashboard()
      }
      setLoading(false)
    }
    init()
  }, [fetchPopularBooks, fetchDashboard, isAuthenticated])

  // Search books
  const handleSearch = async (page: number = 1) => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      setTotalResults(0)
      return
    }

    setIsSearching(true)
    try {
      const result = await searchGutenbergBooks(token, {
        q: searchQuery,
        page,
        source: 'api',
      })
      setSearchResults(result.books)
      setTotalResults(result.count)
      setCurrentPage(result.page)
      setTotalPages(result.total_pages)
    } catch (error) {
      console.error('Search failed:', error)
      toast.error('Search failed. Please try again.')
    } finally {
      setIsSearching(false)
    }
  }

  // Open book detail modal
  const openBookDetail = async (book: GutenbergBookSummary) => {
    setLoadingBook(true)
    setShowBookModal(true)
    try {
      const detail = await getGutenbergBook(token, book.id)
      setSelectedBook(detail)
    } catch (error) {
      // If book not in local DB, fetch by Gutenberg ID
      try {
        const response = await fetch(
          `https://gutendex.com/books/${book.gutenberg_id}`
        )
        if (response.ok) {
          // Show basic info from API response
          setSelectedBook({
            id: book.id,
            gutenberg_id: book.gutenberg_id,
            title: book.title,
            authors: null,
            subjects: null,
            bookshelves: null,
            languages: book.languages,
            copyright_status: false,
            media_type: 'Text',
            download_count: book.download_count,
            formats: null,
            cover_url: book.cover_url,
            catalog_item_id: null,
            last_synced_at: new Date().toISOString(),
            created_at: new Date().toISOString(),
            epub_url: `https://www.gutenberg.org/ebooks/${book.gutenberg_id}.epub.images`,
            kindle_url: `https://www.gutenberg.org/ebooks/${book.gutenberg_id}.kf8.images`,
            html_url: `https://www.gutenberg.org/ebooks/${book.gutenberg_id}`,
            text_url: `https://www.gutenberg.org/ebooks/${book.gutenberg_id}.txt.utf-8`,
            pdf_url: null,
            is_favorited: false,
            download_history: null,
          })
        }
      } catch {
        toast.error('Failed to load book details')
        setShowBookModal(false)
      }
    } finally {
      setLoadingBook(false)
    }
  }

  // Handle download
  const handleDownload = async (url: string, format: GutenbergFormat) => {
    if (selectedBook && token) {
      try {
        await recordDownload(token, selectedBook.id, format)
        toast.success('Download recorded!')
      } catch {
        // Continue with download even if recording fails
      }
    }
    window.open(url, '_blank')
  }

  // Handle favorite toggle
  const handleToggleFavorite = async () => {
    if (!token || !selectedBook) {
      toast.error('Please sign in to save favorites')
      return
    }

    try {
      if (selectedBook.is_favorited) {
        await removeFavorite(token, selectedBook.id)
        setSelectedBook({ ...selectedBook, is_favorited: false })
        toast.success('Removed from favorites')
      } else {
        await addFavorite(token, selectedBook.id)
        setSelectedBook({ ...selectedBook, is_favorited: true })
        toast.success('Added to favorites!')
      }
      fetchDashboard()
    } catch (error) {
      toast.error('Failed to update favorites')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
      </div>
    )
  }

  const displayBooks = searchResults.length > 0 ? searchResults : popularBooks
  const isShowingSearch = searchResults.length > 0

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-600 to-orange-600 text-white">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="flex items-center gap-3 mb-2">
            <BookOpen className="w-8 h-8" />
            <h1 className="text-3xl font-bold">Project Gutenberg</h1>
          </div>
          <p className="text-amber-100 mb-6">
            Over 70,000 free public domain ebooks - read classics for free!
          </p>

          {/* Search Bar */}
          <div className="max-w-2xl">
            <div className="relative">
              <input
                type="text"
                placeholder="Search books, authors, subjects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full px-4 py-3 pl-12 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <button
                onClick={() => handleSearch()}
                disabled={isSearching}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 bg-amber-600 text-white rounded-md hover:bg-amber-700 disabled:opacity-50"
              >
                {isSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Search'
                )}
              </button>
            </div>
          </div>

          {/* Stats */}
          {dashboard && (
            <div className="flex gap-6 mt-6 text-sm">
              <div className="bg-white/10 backdrop-blur rounded-lg px-4 py-2">
                <span className="font-semibold">{dashboard.total_downloads}</span>{' '}
                downloads
              </div>
              <div className="bg-white/10 backdrop-blur rounded-lg px-4 py-2">
                <span className="font-semibold">{dashboard.total_favorites}</span>{' '}
                favorites
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs (for authenticated users) */}
      {isAuthenticated && (
        <div className="bg-white border-b sticky top-0 z-10">
          <div className="max-w-6xl mx-auto px-4">
            <div className="flex gap-6">
              {[
                { id: 'browse', label: 'Browse', icon: Search },
                { id: 'favorites', label: 'My Favorites', icon: Heart },
                { id: 'downloads', label: 'My Downloads', icon: Download },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`flex items-center gap-2 py-4 border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-amber-600 text-amber-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        {activeTab === 'browse' && (
          <>
            {/* Section Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                {isShowingSearch
                  ? `Search Results (${formatDownloadCount(totalResults)})`
                  : 'Popular Books'}
              </h2>
              {isShowingSearch && (
                <button
                  onClick={() => {
                    setSearchQuery('')
                    setSearchResults([])
                  }}
                  className="text-sm text-amber-600 hover:text-amber-700"
                >
                  Clear search
                </button>
              )}
            </div>

            {/* Books Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {displayBooks.map((book) => (
                <button
                  key={`${book.gutenberg_id}-${book.id}`}
                  onClick={() => openBookDetail(book)}
                  className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden text-left group"
                >
                  <div className="aspect-[2/3] bg-gray-100 relative">
                    {book.cover_url ? (
                      <img
                        src={book.cover_url}
                        alt={book.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-100 to-orange-100">
                        <BookOpen className="w-12 h-12 text-amber-400" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium text-gray-900 text-sm line-clamp-2 mb-1">
                      {book.title}
                    </h3>
                    {book.primary_author && (
                      <p className="text-xs text-gray-500 line-clamp-1">
                        {book.primary_author}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                      <Download className="w-3 h-3" />
                      {formatDownloadCount(book.download_count)}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Pagination */}
            {isShowingSearch && totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-8">
                <button
                  onClick={() => handleSearch(currentPage - 1)}
                  disabled={currentPage <= 1 || isSearching}
                  className="flex items-center gap-1 px-4 py-2 text-sm bg-white border rounded-md hover:bg-gray-50 disabled:opacity-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => handleSearch(currentPage + 1)}
                  disabled={currentPage >= totalPages || isSearching}
                  className="flex items-center gap-1 px-4 py-2 text-sm bg-white border rounded-md hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}

        {activeTab === 'favorites' && dashboard && (
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              My Favorites ({dashboard.favorites.length})
            </h2>
            {dashboard.favorites.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg">
                <Heart className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500">No favorites yet</p>
                <p className="text-sm text-gray-400 mt-1">
                  Click the heart icon on any book to save it here
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {dashboard.favorites.map((fav) =>
                  fav.book ? (
                    <button
                      key={fav.id}
                      onClick={() => openBookDetail(fav.book!)}
                      className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden text-left"
                    >
                      <div className="aspect-[2/3] bg-gray-100 relative">
                        {fav.book.cover_url ? (
                          <img
                            src={fav.book.cover_url}
                            alt={fav.book.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-amber-100 to-orange-100">
                            <BookOpen className="w-12 h-12 text-amber-400" />
                          </div>
                        )}
                      </div>
                      <div className="p-3">
                        <h3 className="font-medium text-gray-900 text-sm line-clamp-2">
                          {fav.book.title}
                        </h3>
                      </div>
                    </button>
                  ) : null
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'downloads' && dashboard && (
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              Recent Downloads ({dashboard.recent_downloads.length})
            </h2>
            {dashboard.recent_downloads.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg">
                <Download className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500">No downloads yet</p>
                <p className="text-sm text-gray-400 mt-1">
                  Download a book to see it here
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50 text-left text-sm text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Book</th>
                      <th className="px-4 py-3">Format</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {dashboard.recent_downloads.map((dl) => (
                      <tr key={dl.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{dl.book_title}</td>
                        <td className="px-4 py-3 text-gray-500">
                          {getFormatLabel(dl.format)}
                        </td>
                        <td className="px-4 py-3 text-gray-500">
                          {new Date(dl.downloaded_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Book Detail Modal */}
      {showBookModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {loadingBook ? (
              <div className="p-12 flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
              </div>
            ) : selectedBook ? (
              <>
                <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-gray-900 line-clamp-1">
                    {selectedBook.title}
                  </h2>
                  <button
                    onClick={() => setShowBookModal(false)}
                    className="p-2 hover:bg-gray-100 rounded-full"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-6">
                  <div className="flex gap-6 mb-6">
                    {/* Cover */}
                    <div className="w-32 flex-shrink-0">
                      {selectedBook.cover_url ? (
                        <img
                          src={selectedBook.cover_url}
                          alt={selectedBook.title}
                          className="w-full rounded-lg shadow-md"
                        />
                      ) : (
                        <div className="w-full aspect-[2/3] bg-gradient-to-br from-amber-100 to-orange-100 rounded-lg flex items-center justify-center">
                          <BookOpen className="w-12 h-12 text-amber-400" />
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 mb-2">
                        {selectedBook.title}
                      </h3>

                      {selectedBook.authors && selectedBook.authors.length > 0 && (
                        <div className="flex items-center gap-2 text-gray-600 mb-2">
                          <User className="w-4 h-4" />
                          {selectedBook.authors.map((a) => a.name).join(', ')}
                        </div>
                      )}

                      {selectedBook.languages && (
                        <div className="flex items-center gap-2 text-gray-500 text-sm mb-2">
                          <Globe className="w-4 h-4" />
                          {selectedBook.languages
                            .split(',')
                            .map(getLanguageName)
                            .join(', ')}
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-gray-500 text-sm mb-4">
                        <Download className="w-4 h-4" />
                        {formatDownloadCount(selectedBook.download_count)} downloads
                      </div>

                      {/* Favorite Button */}
                      {isAuthenticated && (
                        <button
                          onClick={handleToggleFavorite}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                            selectedBook.is_favorited
                              ? 'bg-red-50 text-red-600 hover:bg-red-100'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              selectedBook.is_favorited ? 'fill-current' : ''
                            }`}
                          />
                          {selectedBook.is_favorited
                            ? 'Remove from Favorites'
                            : 'Add to Favorites'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Subjects */}
                  {selectedBook.subjects && selectedBook.subjects.length > 0 && (
                    <div className="mb-6">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">
                        Subjects
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedBook.subjects.slice(0, 8).map((subject, i) => (
                          <span
                            key={i}
                            className="px-2 py-1 bg-amber-50 text-amber-700 text-xs rounded-full"
                          >
                            {subject}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Download Options */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-3">
                      Download Formats
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {selectedBook.epub_url && (
                        <button
                          onClick={() =>
                            handleDownload(selectedBook.epub_url!, 'epub')
                          }
                          className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <Smartphone className="w-5 h-5 text-amber-600" />
                          <div className="text-left">
                            <div className="font-medium text-sm">EPUB</div>
                            <div className="text-xs text-gray-500">
                              For e-readers
                            </div>
                          </div>
                          <Download className="w-4 h-4 ml-auto text-gray-400" />
                        </button>
                      )}

                      {selectedBook.kindle_url && (
                        <button
                          onClick={() =>
                            handleDownload(selectedBook.kindle_url!, 'kindle')
                          }
                          className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <BookOpen className="w-5 h-5 text-amber-600" />
                          <div className="text-left">
                            <div className="font-medium text-sm">Kindle</div>
                            <div className="text-xs text-gray-500">
                              For Kindle devices
                            </div>
                          </div>
                          <Download className="w-4 h-4 ml-auto text-gray-400" />
                        </button>
                      )}

                      {selectedBook.html_url && (
                        <button
                          onClick={() =>
                            handleDownload(selectedBook.html_url!, 'html')
                          }
                          className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <Globe className="w-5 h-5 text-amber-600" />
                          <div className="text-left">
                            <div className="font-medium text-sm">Read Online</div>
                            <div className="text-xs text-gray-500">
                              In your browser
                            </div>
                          </div>
                          <ExternalLink className="w-4 h-4 ml-auto text-gray-400" />
                        </button>
                      )}

                      {selectedBook.text_url && (
                        <button
                          onClick={() =>
                            handleDownload(selectedBook.text_url!, 'plain_text')
                          }
                          className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          <FileText className="w-5 h-5 text-amber-600" />
                          <div className="text-left">
                            <div className="font-medium text-sm">Plain Text</div>
                            <div className="text-xs text-gray-500">
                              Universal format
                            </div>
                          </div>
                          <Download className="w-4 h-4 ml-auto text-gray-400" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* View on Gutenberg */}
                  <div className="mt-6 pt-6 border-t">
                    <a
                      href={`https://www.gutenberg.org/ebooks/${selectedBook.gutenberg_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 text-amber-600 hover:text-amber-700"
                    >
                      <ExternalLink className="w-4 h-4" />
                      View on Project Gutenberg
                    </a>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}
