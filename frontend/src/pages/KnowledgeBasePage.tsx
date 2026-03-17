import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Search,
  HelpCircle,
  FileText,
  Lightbulb,
  ThumbsUp,
  Tag,
  ChevronRight,
  Filter,
  Loader2,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getKnowledgeBaseEntries,
  getKnowledgeBaseEntry,
  markEntryHelpful,
  getReadAlikes,
  getFAQs,
  type KnowledgeBaseEntry,
  type _ReadAlike,
} from '@/api/knowledge-base-api'
import { useTranslation } from '@/i18n'

const ENTRY_TYPES = [
  { value: 'faq', label: 'FAQ', icon: HelpCircle },
  { value: 'guide', label: 'Guide', icon: BookOpen },
  { value: 'policy', label: 'Policy', icon: FileText },
  { value: 'how-to', label: 'How-To', icon: Lightbulb },
  { value: 'read-alike', label: 'Read-Alike', icon: BookOpen },
] as const

const CATEGORIES = [
  'Account & Membership',
  'Borrowing & Returns',
  'Digital Resources',
  'Events & Programs',
  'Services',
  'Policies',
  'Technology Help',
  'Reading Programs',
  'AI Tools',
  'Learning & Courses',
  'Indie Catalog',
]

export default function KnowledgeBasePage(): React.ReactElement {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<'all' | 'faqs' | 'read-alikes'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [page, setPage] = useState(1)
  const [selectedEntry, setSelectedEntry] = useState<KnowledgeBaseEntry | null>(null)
  const [readAlikeSearch, setReadAlikeSearch] = useState({ title: '', author: '' })

  // Queries
  const { data: entriesData, isLoading: loadingEntries } = useQuery({
    queryKey: ['knowledge-base', 'entries', page, searchQuery, categoryFilter, typeFilter],
    queryFn: () => getKnowledgeBaseEntries({
      ...(searchQuery ? { q: searchQuery } : {}),
      ...(categoryFilter ? { category: categoryFilter } : {}),
      ...(typeFilter ? { entry_type: typeFilter } : {}),
      page,
      per_page: 12,
    }),
    enabled: activeTab === 'all',
  })

  const { data: faqsData, isLoading: loadingFaqs } = useQuery({
    queryKey: ['knowledge-base', 'faqs', categoryFilter],
    queryFn: () => getFAQs({ ...(categoryFilter ? { category: categoryFilter } : {}),}),
    enabled: activeTab === 'faqs',
  })

  const { data: readAlikesData, isLoading: loadingReadAlikes } = useQuery({
    queryKey: ['knowledge-base', 'read-alikes', readAlikeSearch],
    queryFn: () => getReadAlikes(readAlikeSearch),
    enabled: activeTab === 'read-alikes' && (!!readAlikeSearch.title || !!readAlikeSearch.author),
  })

  const { data: entryDetail } = useQuery({
    queryKey: ['knowledge-base', 'entry', selectedEntry?.id],
    queryFn: () => getKnowledgeBaseEntry(selectedEntry!.id),
    enabled: !!selectedEntry,
  })

  // Mutations
  const helpfulMutation = useMutation({
    mutationFn: (id: number) => markEntryHelpful(id),
    onSuccess: () => toast.success(t('knowledgeBase.thanksForYourFeedback')),
    onError: () => toast.error(t('knowledgeBase.couldNotRecordFeedback')),
  })

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      faq: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
      guide: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light',
      policy: 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300',
      'how-to': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
      'read-alike': 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400',
    }
    return colors[type] || colors.guide
  }

  const _isLoading = loadingEntries || loadingFaqs || loadingReadAlikes

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-100 flex items-center justify-center gap-3">
            <BookOpen aria-hidden="true" className="w-8 h-8 text-lsc-orange" />
            Knowledge Base
          </h1>
          <p className="text-earth-600 dark:text-earth-300 mt-2">{t('knowledgeBase.findAnswersGuidesAndRecommendations')}</p>
        </div>

        {/* Search */}
        {activeTab === 'all' && (
          <div className="max-w-2xl mx-auto mb-8">
            <div className="relative">
              <Search aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-earth-500 dark:text-earth-300" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1) }}
                placeholder="Search knowledge base..."
                aria-label="Search knowledge base"
                className="w-full pl-12 pr-4 py-3 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100"
              />
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex justify-center gap-2 mb-6">
          {[
            { id: 'all' as const, label: 'All Articles', icon: FileText },
            { id: 'faqs' as const, label: 'FAQs', icon: HelpCircle },
            { id: 'read-alikes' as const, label: 'Read-Alikes', icon: BookOpen },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-lsc-orange text-white'
                  : 'bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300 hover:bg-earth-100 dark:hover:bg-earth-700'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* All Articles Tab */}
        {activeTab === 'all' && (
          <>
            {/* Filters */}
            <div className="flex flex-wrap gap-4 mb-6">
              <select
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setPage(1) }}
                className="px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <select
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}
                className="px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100"
              >
                <option value="">All Types</option>
                {ENTRY_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>

            {/* Articles Grid */}
            {loadingEntries ? (
              <div className="flex items-center justify-center h-64" role="status" aria-label="Loading articles">
                <Loader2 aria-hidden="true" className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {entriesData?.items.map((entry: { id: number; title: string; content_type?: string; category?: string; summary?: string; tags?: string[]; view_count?: number }) => (
                  <div
                    key={entry.id}
                    onClick={() => setSelectedEntry(entry)} tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() => setSelectedEntry(entry))(); } }}
                    className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-5 cursor-pointer hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getTypeBadge(entry.entry_type)}`}>
                        {entry.entry_type}
                      </span>
                      <span className="text-xs text-earth-600 dark:text-earth-300">{entry.category}</span>
                    </div>
                    <h3 className="font-semibold text-earth-900 dark:text-earth-100 mb-2 line-clamp-2">{entry.title}</h3>
                    {entry.summary && (
                      <p className="text-sm text-earth-600 dark:text-earth-300 line-clamp-2">{entry.summary}</p>
                    )}
                    <div className="mt-3 flex items-center justify-between text-xs text-earth-600 dark:text-earth-300">
                      <div className="flex items-center gap-1">
                        <ThumbsUp aria-hidden="true" className="w-3 h-3" />
                        {entry.helpful_count} found helpful
                      </div>
                      <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {entriesData?.items.length === 0 && (
              <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
                <FileText aria-hidden="true" className="w-12 h-12 text-earth-300 dark:text-earth-300 mx-auto mb-4" />
                <p className="text-earth-600 dark:text-earth-300">No articles found.</p>
              </div>
            )}

            {/* Pagination */}
            {entriesData && entriesData.total > 12 && (
              <div className="mt-6 flex items-center justify-center gap-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="px-3 py-1 rounded bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="px-3 py-1 text-earth-600 dark:text-earth-300">
                  Page {page} of {Math.ceil(entriesData.total / 12)}
                </span>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page * 12 >= entriesData.total}
                  className="px-3 py-1 rounded bg-white dark:bg-earth-800 text-earth-600 dark:text-earth-300 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}

        {/* FAQs Tab */}
        {activeTab === 'faqs' && (
          <>
            <div className="mb-6">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-100"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            {loadingFaqs ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : (
              <div className="space-y-3">
                {faqsData?.items.map((faq: { id: number; question: string; answer: string; category?: string }) => (
                  <details
                    key={faq.id}
                    className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 group"
                  >
                    <summary className="p-4 cursor-pointer flex items-center justify-between list-none">
                      <div className="flex items-center gap-3">
                        <HelpCircle className="w-5 h-5 text-lsc-orange flex-shrink-0" />
                        <span className="font-medium text-earth-900 dark:text-earth-100">{faq.title}</span>
                      </div>
                      <ChevronRight className="w-5 h-5 text-earth-500 dark:text-earth-300 transition-transform group-open:rotate-90" />
                    </summary>
                    <div className="px-4 pb-4 pl-12">
                      <p className="text-earth-600 dark:text-earth-300 whitespace-pre-wrap">{faq.content}</p>
                      <button
                        onClick={() => helpfulMutation.mutate(faq.id)}
                        disabled={helpfulMutation.isPending}
                        className="mt-3 flex items-center gap-1 text-sm text-earth-600 dark:text-earth-300 hover:text-lsc-orange"
                      >
                        <ThumbsUp className="w-4 h-4" />
                        Helpful ({faq.helpful_count})
                      </button>
                    </div>
                  </details>
                ))}
              </div>
            )}

            {faqsData?.items.length === 0 && (
              <div className="text-center py-12 bg-white dark:bg-earth-800 rounded-lg border border-earth-200 dark:border-earth-700">
                <HelpCircle className="w-12 h-12 text-earth-300 dark:text-earth-300 mx-auto mb-4" />
                <p className="text-earth-600 dark:text-earth-300">No FAQs found.</p>
              </div>
            )}
          </>
        )}

        {/* Read-Alikes Tab */}
        {activeTab === 'read-alikes' && (
          <>
            <div className="max-w-xl mx-auto mb-8 bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-6">
              <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-100 mb-4">Find Similar Books</h3>
              <p className="text-earth-600 dark:text-earth-300 mb-4">
                Loved a book? Enter its title or author to find similar reads.
              </p>
              <div className="space-y-3">
                <input
                  type="text"
                  value={readAlikeSearch.title}
                  onChange={(e) => setReadAlikeSearch({ ...readAlikeSearch, title: e.target.value })}
                  placeholder="Book title..."
                  className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                />
                <input
                  type="text"
                  value={readAlikeSearch.author}
                  onChange={(e) => setReadAlikeSearch({ ...readAlikeSearch, author: e.target.value })}
                  placeholder="Author name..."
                  className="w-full px-3 py-2 rounded-lg border border-earth-300 dark:border-earth-500 bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-100"
                />
              </div>
            </div>

            {loadingReadAlikes ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : readAlikesData?.items && readAlikesData.items.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {readAlikesData.items.map((rec: { title: string; author?: string; reason?: string }, index: number) => (
                  <div
                    key={index}
                    className="bg-white dark:bg-earth-800 rounded-lg shadow-sm border border-earth-200 dark:border-earth-700 p-5"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-16 bg-lsc-orange/20 rounded flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-6 h-6 text-lsc-orange" />
                      </div>
                      <div>
                        <p className="text-xs text-earth-600 dark:text-earth-300 mb-1">
                          If you liked "{rec.source_title}" by {rec.source_author}
                        </p>
                        <h4 className="font-semibold text-earth-900 dark:text-earth-100">{rec.recommended_title}</h4>
                        <p className="text-sm text-earth-600 dark:text-earth-300">by {rec.recommended_author}</p>
                        <p className="text-sm text-earth-600 dark:text-earth-300 mt-2">{rec.reason}</p>
                        {rec.catalog_item_id && (
                          <Link
                            to={`/catalog/${rec.catalog_item_id}`}
                            className="inline-flex items-center gap-1 mt-2 text-sm text-lsc-orange hover:underline"
                          >
                            View in Catalog <ChevronRight className="w-4 h-4" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (readAlikeSearch.title || readAlikeSearch.author) && !loadingReadAlikes ? (
              <div className="text-center py-8 text-earth-600 dark:text-earth-300">
                No recommendations found. Try a different search.
              </div>
            ) : null}
          </>
        )}

        {/* Entry Detail Modal */}
        {selectedEntry && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="modal-title" onKeyDown={(e) => { if (e.key === 'Escape') setSelectedEntry(null) }}>
            <div className="bg-white dark:bg-earth-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden">
              <div className="p-4 border-b border-earth-200 dark:border-earth-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getTypeBadge(selectedEntry.entry_type)}`}>
                    {selectedEntry.entry_type}
                  </span>
                  <span className="text-sm text-earth-600 dark:text-earth-300">{selectedEntry.category}</span>
                </div>
                <button onClick={() => setSelectedEntry(null)} className="text-earth-600 hover:text-earth-700 dark:text-earth-200 dark:hover:text-earth-200" aria-label="Close dialog">
                  <X aria-hidden="true" className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto max-h-[70vh]">
                <h2 id="modal-title" className="text-2xl font-bold text-earth-900 dark:text-earth-100 mb-4">{selectedEntry.title}</h2>
                <div className="prose dark:prose-invert max-w-none">
                  <p className="whitespace-pre-wrap text-earth-700 dark:text-earth-300">
                    {entryDetail?.content || selectedEntry.content}
                  </p>
                </div>
                {selectedEntry.tags && (Array.isArray(selectedEntry.tags) ? selectedEntry.tags : [selectedEntry.tags]).length > 0 && (
                  <div className="mt-6 flex items-center gap-2 flex-wrap">
                    <Tag aria-hidden="true" className="w-4 h-4 text-earth-500 dark:text-earth-300" />
                    {(Array.isArray(selectedEntry.tags) ? selectedEntry.tags : [selectedEntry.tags]).map((tag: string) => (
                      <span key={tag} className="px-2 py-0.5 bg-earth-100 dark:bg-earth-700 rounded text-sm text-earth-600 dark:text-earth-300">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-6 pt-4 border-t border-earth-200 dark:border-earth-700 flex items-center justify-between">
                  <button
                    onClick={() => helpfulMutation.mutate(selectedEntry.id)}
                    disabled={helpfulMutation.isPending}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-300 hover:bg-earth-200 dark:hover:bg-earth-600"
                  >
                    <ThumbsUp aria-hidden="true" className="w-4 h-4" />
                    Helpful ({entryDetail?.helpful_count ?? selectedEntry.helpful_count})
                  </button>
                  <span className="text-sm text-earth-600 dark:text-earth-300">
                    {selectedEntry.view_count} views
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
