import { useState, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { StaffLayout } from '../components/staff/StaffLayout'
import { API_BASE } from '@/api/types';
import {
  Tag,
  Search,
  Loader2,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  Copy,
  BookOpen,
  ArrowUpRight,
  ArrowDownRight,
  Link2,
} from "lucide-react"
import toast from "react-hot-toast"
import { useTranslation } from '@/i18n'

interface LCSHSubject {
  uri: string
  label: string
  authority_id?: string
  broader_terms?: Array<{ uri: string; label: string }>
  narrower_terms?: Array<{ uri: string; label: string }>
  related_terms?: Array<{ uri: string; label: string }>
  scope_note?: string
  variants?: string[]
}

export default function StaffLCSHPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<LCSHSubject[]>([])
  const [selectedSubject, setSelectedSubject] = useState<LCSHSubject | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    broader: true,
    narrower: true,
    related: true,
  })

  const handleSearch = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return

    setIsSearching(true)
    setSearchResults([])
    setSelectedSubject(null)

    try {
      const response = await fetch(
        `${API_BASE}/lcsh/search?q=${encodeURIComponent(searchQuery)}&limit=20`
      )
      if (!response.ok) throw new Error("Search failed")
      const data = await response.json()
      setSearchResults(data.results || [])
      if (data.results?.length === 0) {
        toast("No results found", { icon: "🔍" })
      }
    } catch (error: unknown) {
      toast.error("Search failed")
    } finally {
      setIsSearching(false)
    }
  }, [searchQuery])

  const handleSelectSubject = useCallback(async (subject: LCSHSubject) => {
    setIsLoadingDetails(true)
    try {
      // Try to get detailed info from LCSH API
      const authorityId = subject.uri.split("/").pop()
      const response = await fetch(`${API_BASE}/lcsh/subject/${authorityId}`)
      if (response.ok) {
        const data = await response.json()
        setSelectedSubject(data)
      } else {
        // Fallback to basic info
        setSelectedSubject(subject)
      }
    } catch (error: unknown) {
      setSelectedSubject(subject)
    } finally {
      setIsLoadingDetails(false)
    }
  }, [])

  const handleCopyUri = (uri: string) => {
    navigator.clipboard.writeText(uri)
    toast.success(t('staffLCSH.uriCopiedToClipboard'))
  }

  const handleCopyLabel = (label: string) => {
    navigator.clipboard.writeText(label)
    toast.success(t('staffLCSH.labelCopiedToClipboard'))
  }

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }))
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
      </div>
    )
  }

  if (!user || !["STAFF", "ADMIN", "SUPER_ADMIN"].includes(user.role)) {
    navigate("/account")
    return <></>
  }

  return (
    <StaffLayout title={t('staffLCSH.lcshSubjectHeadingLookup')}>
          {/* Header */}
          <div>
            <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">
              LCSH Subject Heading Lookup
            </h1>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">
              Search Library of Congress Subject Headings for cataloging
            </p>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/50 dark:text-brand-cream/70" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('staffLCSH.searchSubjectHeadingsEG')}
                aria-label="Search subject headings"
                className="w-full pl-10 pr-4 py-3 border border-brand-border dark:border-earth-700 rounded-xl bg-white dark:bg-earth-900 text-brand-dark dark:text-brand-cream"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="flex items-center gap-2 px-6 py-3 bg-brand-accent text-white rounded-xl hover:bg-brand-accent/90 disabled:opacity-50"
            >
              {isSearching ? <Loader2 className="w-5 h-5 motion-safe:animate-spin" /> : <Search className="w-5 h-5" />}
              Search
            </button>
          </form>

          {/* Results Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Search Results */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-brand-border dark:border-earth-700">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                  Search Results
                </h3>
              </div>
              {searchResults.length === 0 ? (
                <div className="p-8 text-center">
                  <BookOpen className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                  <p className="text-brand-dark/70 dark:text-brand-cream/80">
                    {isSearching ? "Searching..." : "Search for subject headings to see results"}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-brand-border dark:divide-earth-700 max-h-[600px] overflow-y-auto">
                  {searchResults.map((subject, index) => (
                    <button
                      key={index}
                      onClick={() => handleSelectSubject(subject)}
                      className={`w-full p-4 flex items-center justify-between hover:bg-brand-cream/50 dark:hover:bg-brand-surface/20 transition-colors text-left ${
                        selectedSubject?.uri === subject.uri ? "bg-brand-cream dark:bg-brand-surface/30" : ""
                      }`}
                    >
                      <div>
                        <p className="font-medium text-brand-dark dark:text-brand-cream">
                          {subject.label}
                        </p>
                        {subject.authority_id && (
                          <p className="text-xs text-brand-dark/50 dark:text-brand-cream/70 mt-1">
                            {subject.authority_id}
                          </p>
                        )}
                      </div>
                      <ChevronRight className="w-5 h-5 text-brand-dark/50 dark:text-brand-cream/70 flex-shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Subject Details */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-brand-border dark:border-earth-700">
                <h3 className="font-semibold text-brand-dark dark:text-brand-cream">
                  Subject Details
                </h3>
              </div>
              {isLoadingDetails ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent" />
                </div>
              ) : !selectedSubject ? (
                <div className="p-8 text-center">
                  <Tag className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-4" />
                  <p className="text-brand-dark/70 dark:text-brand-cream/80">
                    Select a subject heading to view details
                  </p>
                </div>
              ) : (
                <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
                  {/* Main Label */}
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
                        {selectedSubject.label}
                      </h4>
                      <button
                        onClick={() => handleCopyLabel(selectedSubject.label)}
                        className="p-1.5 text-brand-dark/50 dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface/30 rounded"
                        title="Copy label"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                    {selectedSubject.authority_id && (
                      <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                        ID: {selectedSubject.authority_id}
                      </p>
                    )}
                  </div>

                  {/* URI */}
                  <div className="flex items-center gap-2 p-2 bg-brand-cream/50 dark:bg-earth-700 rounded-lg">
                    <Link2 className="w-4 h-4 text-brand-dark/50 dark:text-brand-cream/70 flex-shrink-0" />
                    <a
                      href={selectedSubject.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-brand-accent hover:underline truncate flex-1"
                    >
                      {selectedSubject.uri}
                    </a>
                    <button
                      onClick={() => handleCopyUri(selectedSubject.uri)}
                      className="p-1 text-brand-dark/50 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <a
                      href={selectedSubject.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 text-brand-dark/50 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>

                  {/* Scope Note */}
                  {selectedSubject.scope_note && (
                    <div>
                      <p className="text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                        Scope Note
                      </p>
                      <p className="text-sm text-brand-dark dark:text-brand-cream bg-brand-cream/50 dark:bg-earth-700 p-3 rounded-lg">
                        {selectedSubject.scope_note}
                      </p>
                    </div>
                  )}

                  {/* Variants */}
                  {selectedSubject.variants && selectedSubject.variants.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-1">
                        Variant Terms (USE FROM)
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selectedSubject.variants.map((variant, index) => (
                          <span
                            key={index}
                            className="text-sm px-2 py-1 bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-300 rounded"
                          >
                            {variant}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Broader Terms */}
                  {selectedSubject.broader_terms && selectedSubject.broader_terms.length > 0 && (
                    <div>
                      <button
                        onClick={() => toggleSection("broader")}
                        className="flex items-center gap-2 text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-2 hover:text-brand-dark dark:hover:text-brand-cream"
                      >
                        {expandedSections.broader ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        <ArrowUpRight className="w-4 h-4" />
                        Broader Terms ({selectedSubject.broader_terms.length})
                      </button>
                      {expandedSections.broader && (
                        <div className="space-y-1 ml-6">
                          {selectedSubject.broader_terms.map((term, index) => (
                            <button
                              key={index}
                              onClick={() => handleSelectSubject(term as LCSHSubject)}
                              className="block text-sm text-brand-accent hover:underline"
                            >
                              {term.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Narrower Terms */}
                  {selectedSubject.narrower_terms && selectedSubject.narrower_terms.length > 0 && (
                    <div>
                      <button
                        onClick={() => toggleSection("narrower")}
                        className="flex items-center gap-2 text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-2 hover:text-brand-dark dark:hover:text-brand-cream"
                      >
                        {expandedSections.narrower ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        <ArrowDownRight className="w-4 h-4" />
                        Narrower Terms ({selectedSubject.narrower_terms.length})
                      </button>
                      {expandedSections.narrower && (
                        <div className="space-y-1 ml-6">
                          {selectedSubject.narrower_terms.map((term, index) => (
                            <button
                              key={index}
                              onClick={() => handleSelectSubject(term as LCSHSubject)}
                              className="block text-sm text-brand-accent hover:underline"
                            >
                              {term.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Related Terms */}
                  {selectedSubject.related_terms && selectedSubject.related_terms.length > 0 && (
                    <div>
                      <button
                        onClick={() => toggleSection("related")}
                        className="flex items-center gap-2 text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 mb-2 hover:text-brand-dark dark:hover:text-brand-cream"
                      >
                        {expandedSections.related ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        <Link2 className="w-4 h-4" />
                        Related Terms ({selectedSubject.related_terms.length})
                      </button>
                      {expandedSections.related && (
                        <div className="space-y-1 ml-6">
                          {selectedSubject.related_terms.map((term, index) => (
                            <button
                              key={index}
                              onClick={() => handleSelectSubject(term as LCSHSubject)}
                              className="block text-sm text-brand-accent hover:underline"
                            >
                              {term.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
          </div>
      </div>
    </StaffLayout>
  )
}