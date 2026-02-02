import { useState, useEffect, useCallback } from "react"
import { useAuth } from "../contexts/AuthContext"
import { Loader2, Calendar, BookOpen, Heart, Bell, Search, User, Baby, X, Plus } from "lucide-react"
import toast from "react-hot-toast"

const API_BASE = "/api/v1/releases"

interface Author {
  id: string
  name: string
  image_url: string | null
  follower_count: number
}

interface Book {
  id: string
  title: string
  subtitle: string | null
  release_date: string | null
  is_date_exact: boolean
  isbn_13: string | null
  age_rating: string
  cover_url: string | null
  publisher: string | null
  status: string
}

interface ReleaseFeedItem {
  book: Book
  author: Author
  days_until_release: number | null
  is_followed: boolean
}

interface FollowedAuthor {
  follow_id: number
  author: Author
  profile_type: string
  notify_on_release: boolean
}

interface AuthorSearchResult {
  id: string | null
  name: string
  source: string
  source_id?: string
  follower_count: number
  image_url: string | null
}

async function apiFetch<T>(token: string, endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(API_BASE + endpoint, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, ...options.headers },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Request failed" }))
    throw new Error(err.detail || "Request failed")
  }
  return res.json()
}

const formatDate = (d: string | null, isExact: boolean): string => {
  if (!d) return "Coming Soon"
  const date = new Date(d)
  if (!isExact) {
    const month = date.toLocaleDateString("en-US", { month: "long" })
    return `Coming ${month} ${date.getFullYear()}`
  }
  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })
}

const getDaysLabel = (days: number | null): string => {
  if (days === null) return ""
  if (days < 0) return "Released"
  if (days === 0) return "Today!"
  if (days === 1) return "Tomorrow"
  if (days <= 7) return `${days} days`
  if (days <= 30) return `${Math.ceil(days / 7)} weeks`
  return `${Math.ceil(days / 30)} months`
}

const getAgeIcon = (rating: string) => {
  if (rating === "child") return <Baby aria-hidden="true" className="w-4 h-4 text-green-600" />
  if (rating === "teen") return <User aria-hidden="true" className="w-4 h-4 text-blue-600" />
  return null
}

export default function ReleaseRadarPage(): React.ReactElement {
  const { token, isLoading: authLoading, isAuthenticated } = useAuth()
  const [activeTab, setActiveTab] = useState<"timeline" | "authors">("timeline")
  const [profileFilter, setProfileFilter] = useState<"parent" | "child">("parent")
  const [isLoading, setIsLoading] = useState(false)
  const [releases, setReleases] = useState<ReleaseFeedItem[]>([])
  const [followedAuthors, setFollowedAuthors] = useState<FollowedAuthor[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<AuthorSearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)

  const loadReleases = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      params.set("profile", profileFilter)
      const data = await apiFetch<{ items: ReleaseFeedItem[]; total: number }>(token, "/my-releases?" + params.toString())
      setReleases(data.items)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to load releases")
    } finally {
      setIsLoading(false)
    }
  }, [token, profileFilter])

  const loadAuthors = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const data = await apiFetch<{ items: FollowedAuthor[] }>(token, "/authors")
      setFollowedAuthors(data.items)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to load authors")
    } finally {
      setIsLoading(false)
    }
  }, [token])

  useEffect(() => {
    if (token && isAuthenticated) {
      if (activeTab === "timeline") {
        loadReleases()
      } else {
        loadAuthors()
      }
    }
  }, [token, isAuthenticated, activeTab, profileFilter, loadReleases, loadAuthors])

  const handleSearchAuthors = async () => {
    if (!token || !searchQuery.trim()) return
    setIsSearching(true)
    try {
      const data = await apiFetch<{ results: AuthorSearchResult[] }>(token, "/authors/search?q=" + encodeURIComponent(searchQuery))
      setSearchResults(data.results)
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Search failed")
    } finally {
      setIsSearching(false)
    }
  }

  const handleFollowAuthor = async (author: AuthorSearchResult) => {
    if (!token) return
    try {
      if (author.id) {
        // Local author - follow directly
        await apiFetch(token, `/authors/${author.id}/follow`, { method: "POST", body: JSON.stringify({ profile_type: profileFilter }) })
      } else {
        // External author - create and follow
        await apiFetch(token, `/authors/create-and-follow?name=${encodeURIComponent(author.name)}&google_id=${author.source_id || ""}&profile_type=${profileFilter}`, { method: "POST" })
      }
      toast.success(`Following ${author.name}`)
      setSearchResults([])
      setSearchQuery("")
      loadAuthors()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to follow")
    }
  }

  const handleUnfollowAuthor = async (authorId: string) => {
    if (!token) return
    try {
      await apiFetch(token, `/authors/${authorId}/follow`, { method: "DELETE" })
      toast.success("Unfollowed")
      loadAuthors()
    } catch (_err) {
      toast.error(_err instanceof Error ? _err.message : "Failed to unfollow")
    }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <Calendar aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-orange mb-4" />
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Release Radar</h1>
        <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">Track upcoming book releases from your favorite authors</p>
        <a href="/login" className="inline-flex items-center gap-2 px-6 py-3 bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl font-medium">
          Sign in to get started
        </a>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Release Radar</h1>
        <p className="text-lsc-dark/60 dark:text-lsc-cream/80">Track upcoming releases from authors you follow</p>
      </div>

      {/* Profile Toggle */}
      <div className="flex items-center justify-between mb-6">
        <div className="inline-flex rounded-2xl bg-lsc-cream dark:bg-lsc-brown p-1">
          <button
            onClick={() => setProfileFilter("parent")}
            className={"px-4 py-2 rounded-xl text-sm font-medium transition-colors " + (profileFilter === "parent" ? "bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream shadow-sm" : "text-lsc-dark/70 dark:text-lsc-cream/80")}
          >
            <User aria-hidden="true" className="w-4 h-4 inline mr-2" />My Books
          </button>
          <button
            onClick={() => setProfileFilter("child")}
            className={"px-4 py-2 rounded-xl text-sm font-medium transition-colors " + (profileFilter === "child" ? "bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream shadow-sm" : "text-lsc-dark/70 dark:text-lsc-cream/80")}
          >
            <Baby aria-hidden="true" className="w-4 h-4 inline mr-2" />Kid\u0027s Books
          </button>
        </div>

        <div className="inline-flex rounded-2xl border border-lsc-border dark:border-earth-700">
          <button
            onClick={() => setActiveTab("timeline")}
            className={"px-4 py-2 text-sm font-medium border-r border-lsc-border dark:border-earth-700 " + (activeTab === "timeline" ? "bg-lsc-orange text-white" : "text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown")}
          >
            <Calendar aria-hidden="true" className="w-4 h-4 inline mr-2" />Timeline
          </button>
          <button
            onClick={() => setActiveTab("authors")}
            className={"px-4 py-2 text-sm font-medium " + (activeTab === "authors" ? "bg-lsc-orange text-white" : "text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown")}
          >
            <Heart aria-hidden="true" className="w-4 h-4 inline mr-2" />Authors
          </button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
        </div>
      ) : activeTab === "timeline" ? (
        <div className="space-y-4">
          {releases.length === 0 ? (
            <div className="text-center py-12 bg-lsc-cream dark:bg-earth-800 rounded-xl">
              <BookOpen aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-dark/50 mb-4" />
              <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">No upcoming releases</h3>
              <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-4">Follow some authors to see their upcoming books</p>
              <button onClick={() => setActiveTab("authors")} className="text-lsc-orange hover:text-lsc-orange font-medium">
                Browse authors →
              </button>
            </div>
          ) : (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-lsc-cream dark:bg-lsc-brown" />

              {releases.map((item) => (
                <div key={item.book.id} className="relative pl-16 pb-8">
                  {/* Timeline dot */}
                  <div className={"absolute left-4 w-5 h-5 rounded-full border-4 border-white dark:border-lsc-dark " + (item.days_until_release !== null && item.days_until_release <= 7 ? "bg-lsc-cream0" : "bg-lsc-cream0")} />
                  
                  {/* Card */}
                  <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 overflow-hidden">
                    <div className="p-4 flex gap-4">
                      {/* Cover */}
                      {item.book.cover_url ? (
                        <img src={item.book.cover_url} alt={`Cover of ${item.book.title}`} className="w-20 h-28 object-cover rounded-2xl shadow-sm flex-shrink-0" />
                      ) : (
                        <div className="w-20 h-28 bg-lsc-cream dark:bg-lsc-brown rounded-2xl flex items-center justify-center flex-shrink-0">
                          <BookOpen aria-hidden="true" className="w-8 h-8 text-lsc-dark/50 dark:text-lsc-cream/50" />
                        </div>
                      )}

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream leading-tight">{item.book.title}</h3>
                            {item.book.subtitle && <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">{item.book.subtitle}</p>}
                            <p className="text-sm text-lsc-dark/70 mt-1">{item.author.name}</p>
                          </div>
                          {getAgeIcon(item.book.age_rating)}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                          <span className="text-lsc-dark/60 dark:text-lsc-cream/80">
                            {formatDate(item.book.release_date, item.book.is_date_exact)}
                          </span>
                          {item.days_until_release !== null && (
                            <span className={"px-2 py-0.5 rounded-full text-xs font-medium " + (item.days_until_release <= 7 ? "bg-lsc-cream text-lsc-orange dark:bg-lsc-dark/30 dark:text-lsc-orange-light" : "bg-lsc-cream text-lsc-dark/70 dark:bg-lsc-brown dark:text-lsc-cream/80")}>
                              {getDaysLabel(item.days_until_release)}
                            </span>
                          )}
                          {item.book.publisher && (
                            <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{item.book.publisher}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Search */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-4">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Find Authors to Follow</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearchAuthors()}
                placeholder="Search by author name..."
                className="flex-1 px-4 py-2 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream"
              />
              <button
                onClick={handleSearchAuthors}
                disabled={isSearching}
                className="px-4 py-2 bg-lsc-orange hover:bg-lsc-orange disabled:bg-lsc-orange text-white rounded-2xl font-medium flex items-center gap-2"
              >
                {isSearching ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : <Search aria-hidden="true" className="w-4 h-4" />}
                Search
              </button>
            </div>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="mt-4 border border-lsc-border dark:border-earth-700 rounded-2xl divide-y divide-lsc-border dark:divide-earth-700">
                {searchResults.map((author) => (
                  <div key={author.name + author.source} className="p-3 flex items-center justify-between hover:bg-lsc-cream dark:hover:bg-lsc-brown/30">
                    <div className="flex items-center gap-3">
                      {author.image_url ? (
                        <img src={author.image_url} alt={`Photo of ${author.name}`} className="w-10 h-10 rounded-full object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center">
                          <User aria-hidden="true" className="w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream">{author.name}</p>
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{author.source === "local" ? `${author.follower_count} followers` : "From Google Books"}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleFollowAuthor(author)}
                      className="px-3 py-1.5 bg-lsc-orange hover:bg-lsc-orange text-white text-sm rounded-2xl flex items-center gap-1"
                    >
                      <Plus aria-hidden="true" className="w-3 h-3" />Follow
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Following List */}
          <div>
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-3">Authors You Follow ({followedAuthors.length})</h3>
            {followedAuthors.length === 0 ? (
              <div className="text-center py-8 bg-lsc-cream dark:bg-earth-800 rounded-xl">
                <Heart aria-hidden="true" className="w-10 h-10 mx-auto text-lsc-dark/50 mb-3" />
                <p className="text-lsc-dark/60 dark:text-lsc-cream/80">You haven\u0027t followed any authors yet</p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {followedAuthors.map((follow) => (
                  <div key={follow.follow_id} className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {follow.author.image_url ? (
                          <img src={follow.author.image_url} alt={`Photo of ${follow.author.name}`} className="w-12 h-12 rounded-full object-cover" />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-lsc-cream dark:bg-lsc-brown flex items-center justify-center">
                            <User aria-hidden="true" className="w-6 h-6 text-lsc-dark/50 dark:text-lsc-cream/50" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream">{follow.author.name}</p>
                          <div className="flex items-center gap-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                            <span>{follow.author.follower_count} followers</span>
                            {follow.notify_on_release && <Bell aria-hidden="true" className="w-3 h-3" />}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleUnfollowAuthor(follow.author.id)}
                        className="p-2 text-lsc-dark/50 hover:text-red-600 rounded-2xl"
                        title="Unfollow"
                      >
                        <X aria-hidden="true" className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
