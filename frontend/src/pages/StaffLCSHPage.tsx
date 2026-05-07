/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { AdminShell } from '../components/shells/AdminShell'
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
import { useTranslation} from '@/i18n'

const API_BASE = import.meta.env.VITE_API_BASE || '/api/v1'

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
    } catch (_error: unknown) {
      toast.error(t('toast.selectionList.searchFailed'))
    } finally {
      setIsSearching(false)
    }
  }, [searchQuery, t])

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
    } catch (_error: unknown) {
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
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    )
  }

  if (!user || !["staff", "admin", "super_admin"].includes(user.role)) {
    navigate("/account")
    return <></>
  }

  return (
    <AdminShell title={t('staffLCSH.lcshSubjectHeadingLookup')}>
          {/* Header */}
          <div>
            <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              LCSH Subject Heading Lookup
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
              Search Library of Congress Subject Headings for cataloging
            </p>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('staffLCSH.searchSubjectHeadingsEG')}
                aria-label={t('aria.staffLCSH.searchSubjectHeadings')}
                className="w-full pl-10 pr-4 py-3 border border-lsc-border dark:border-earth-700 rounded-xl bg-lsc-white dark:bg-earth-900 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="flex items-center gap-2 px-6 py-3 bg-lsc-orange text-white rounded-xl hover:bg-lsc-orange/90 disabled:opacity-50"
            >
              {isSearching ? <Loader2 className="w-5 h-5 motion-safe:animate-spin" /> : <Search className="w-5 h-5" />}
              Search
            </button>
          </form>

          {/* Results Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Search Results */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                  Search Results
                </h3>
              </div>
              {searchResults.length === 0 ? (
                <div className="p-8 text-center">
                  <BookOpen className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-4" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                    {isSearching ? "Searching..." : "Search for subject headings to see results"}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-lsc-border dark:divide-earth-700 max-h-[600px] overflow-y-auto">
                  {searchResults.map((subject, index) => (
                    <button
                      key={index}
                      onClick={() => handleSelectSubject(subject)}
                      className={`w-full p-4 flex items-center justify-between hover:bg-lsc-cream/50 dark:hover:bg-lsc-brown/20 transition-colors text-left ${
                        selectedSubject?.uri === subject.uri ? "bg-lsc-cream dark:bg-lsc-brown/30" : ""
                      }`}
                    >
                      <div>
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                          {subject.label}
                        </p>
                        {subject.authority_id && (
                          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                            {subject.authority_id}
                          </p>
                        )}
                      </div>
                      <ChevronRight className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70 flex-shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Subject Details */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-lsc-border dark:border-earth-700">
                <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                  Subject Details
                </h3>
              </div>
              {isLoadingDetails ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
                </div>
              ) : !selectedSubject ? (
                <div className="p-8 text-center">
                  <Tag className="w-12 h-12 mx-auto text-lsc-dark/30 dark:text-lsc-cream/60 mb-4" />
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                    Select a subject heading to view details
                  </p>
                </div>
              ) : (
                <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
                  {/* Main Label */}
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                        {selectedSubject.label}
                      </h4>
                      <button
                        onClick={() => handleCopyLabel(selectedSubject.label)}
                        className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 rounded"
                        title="Copy label"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                    {selectedSubject.authority_id && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                        ID: {selectedSubject.authority_id}
                      </p>
                    )}
                  </div>

                  {/* URI */}
                  <div className="flex items-center gap-2 p-2 bg-lsc-cream/50 dark:bg-earth-700 rounded-lg">
                    <Link2 className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70 flex-shrink-0" />
                    <a
                      href={selectedSubject.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-lsc-orange hover:underline truncate flex-1"
                    >
                      {selectedSubject.uri}
                    </a>
                    <button
                      onClick={() => handleCopyUri(selectedSubject.uri)}
                      className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <a
                      href={selectedSubject.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>

                  {/* Scope Note */}
                  {selectedSubject.scope_note && (
                    <div>
                      <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        Scope Note
                      </p>
                      <p className="text-sm text-lsc-dark dark:text-lsc-cream bg-lsc-cream/50 dark:bg-earth-700 p-3 rounded-lg">
                        {selectedSubject.scope_note}
                      </p>
                    </div>
                  )}

                  {/* Variants */}
                  {selectedSubject.variants && selectedSubject.variants.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                        Variant Terms (USE FROM)
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selectedSubject.variants.map((variant, index) => (
                          <span
                            key={index}
                            className="text-sm px-2 py-1 bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 rounded"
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
                        className="flex items-center gap-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2 hover:text-lsc-dark dark:hover:text-lsc-cream"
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
                              className="block text-sm text-lsc-orange hover:underline"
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
                        className="flex items-center gap-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2 hover:text-lsc-dark dark:hover:text-lsc-cream"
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
                              className="block text-sm text-lsc-orange hover:underline"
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
                        className="flex items-center gap-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2 hover:text-lsc-dark dark:hover:text-lsc-cream"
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
                              className="block text-sm text-lsc-orange hover:underline"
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
    </AdminShell>
  )
}