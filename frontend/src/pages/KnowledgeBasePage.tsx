/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useMemo } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  BookOpen,
  Search,
  HelpCircle,
  FileText,
  Lightbulb,
  ThumbsUp,
  Tag,
  ChevronRight,
  Loader2,
  X,
  GitFork,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  getKnowledgeBaseEntries,
  getKnowledgeBaseEntry,
  markEntryHelpful,
  getReadAlikes,
  getFAQs,
  type KnowledgeBaseEntry,
} from '@/api/knowledge-base-api'
import { useTranslation} from '@/i18n'
import DecisionTreeBrowser from '@/components/knowledge-base/DecisionTreeBrowser'
import { useOrganizationFeatures, type OrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

const ENTRY_TYPE_KEYS = [
  { value: 'faq', labelKey: 'knowledgeBase.entryType.faq', icon: HelpCircle },
  { value: 'guide', labelKey: 'knowledgeBase.entryType.guide', icon: BookOpen },
  { value: 'policy', labelKey: 'knowledgeBase.entryType.policy', icon: FileText },
  { value: 'how-to', labelKey: 'knowledgeBase.entryType.howTo', icon: Lightbulb },
  { value: 'read-alike', labelKey: 'knowledgeBase.entryType.readAlike', icon: BookOpen },
] as const

// Maps backend entry_type values to translation keys for rendering localized labels
const ENTRY_TYPE_LABEL_KEYS: Record<string, string> = {
  'faq': 'knowledgeBase.entryType.faq',
  'guide': 'knowledgeBase.entryType.guide',
  'policy': 'knowledgeBase.entryType.policy',
  'how-to': 'knowledgeBase.entryType.howTo',
  'read-alike': 'knowledgeBase.entryType.readAlike',
}

const CATEGORY_DEFINITIONS: { value: string; featureFlag?: keyof OrganizationFeatures }[] = [
  { value: 'Account & Membership' },
  { value: 'Borrowing & Returns' },
  { value: 'Digital Resources' },
  { value: 'Events & Programs', featureFlag: 'events_enabled' },
  { value: 'Services' },
  { value: 'Policies' },
  { value: 'Technology Help' },
  { value: 'Reading Programs', featureFlag: 'reading_programs_enabled' },
  { value: 'AI Tools', featureFlag: 'ai_tools_enabled' },
  { value: 'Learning & Courses', featureFlag: 'learning_platform_enabled' },
  { value: 'Indie Catalog', featureFlag: 'indie_platform_enabled' },
]

// Maps backend category values to translation keys for rendering localized labels
const CATEGORY_LABEL_KEYS: Record<string, string> = {
  'Account & Membership': 'knowledgeBase.category.accountMembership',
  'Borrowing & Returns': 'knowledgeBase.category.borrowingReturns',
  'Digital Resources': 'knowledgeBase.category.digitalResources',
  'Events & Programs': 'knowledgeBase.category.eventsPrograms',
  'Services': 'knowledgeBase.category.services',
  'Policies': 'knowledgeBase.category.policies',
  'Technology Help': 'knowledgeBase.category.technologyHelp',
  'Reading Programs': 'knowledgeBase.category.readingPrograms',
  'AI Tools': 'knowledgeBase.category.aiTools',
  'Learning & Courses': 'knowledgeBase.category.learningCourses',
  'Indie Catalog': 'knowledgeBase.category.indieCatalog',
}

export default function KnowledgeBasePage(): React.ReactElement {
  const { t } = useTranslation()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const filteredCategories = useMemo(
    () => CATEGORY_DEFINITIONS.filter(c => !c.featureFlag || isFeatureEnabled(c.featureFlag)).map(c => c.value),
    [isFeatureEnabled]
  )
  const [activeTab, setActiveTab] = useState<'all' | 'faqs' | 'read-alikes' | 'troubleshooting'>('all')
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

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center justify-center gap-3">
            <BookOpen aria-hidden="true" className="w-8 h-8 text-lsc-orange" />
            {t('knowledgeBase.title')}
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">{t('knowledgeBase.findAnswersGuidesAndRecommendations')}</p>
        </div>

        {/* Search */}
        {activeTab === 'all' && (
          <div className="max-w-2xl mx-auto mb-8">
            <div className="relative">
              <Search aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1) }}
                placeholder={t('placeholder.adminLibraryAgents.searchKnowledgeBase')}
                aria-label={t('aria.adminLibraryAgents.searchKnowledgeBase')}
                className="w-full pl-12 pr-4 py-3 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              />
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex justify-center gap-2 mb-6">
          {[
            { id: 'all' as const, label: t('knowledgeBase.tabs.allArticles'), icon: FileText },
            { id: 'faqs' as const, label: t('knowledgeBase.tabs.faqs'), icon: HelpCircle },
            { id: 'read-alikes' as const, label: t('knowledgeBase.tabs.readAlikes'), icon: BookOpen },
            { id: 'troubleshooting' as const, label: t('knowledgeBase.tabs.troubleshooting'), icon: GitFork },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-lsc-orange text-white'
                  : 'bg-lsc-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-100 dark:hover:bg-earth-700'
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
                className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              >
                <option value="">{t('knowledgeBase.allCategories')}</option>
                {filteredCategories.map((cat) => (
                  <option key={cat} value={cat}>{t(CATEGORY_LABEL_KEYS[cat] ?? cat)}</option>
                ))}
              </select>
              <select
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }}
                className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              >
                <option value="">{t('knowledgeBase.allTypes')}</option>
                {ENTRY_TYPE_KEYS.map((type) => (
                  <option key={type.value} value={type.value}>{t(type.labelKey)}</option>
                ))}
              </select>
            </div>

            {/* Articles Grid */}
            {loadingEntries ? (
              <div className="flex items-center justify-center h-64" role="status" aria-label={t('aria.knowledgeBase.loadingArticles')}>
                <Loader2 aria-hidden="true" className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {entriesData?.items.map((entry) => (
                  <div
                    key={entry.id}
                    onClick={() => setSelectedEntry(entry)} tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() => setSelectedEntry(entry))(); } }}
                    className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-5 cursor-pointer hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getTypeBadge(entry.entry_type ?? 'guide')}`}>
                        {ENTRY_TYPE_LABEL_KEYS[entry.entry_type ?? 'guide'] ? t(ENTRY_TYPE_LABEL_KEYS[entry.entry_type ?? 'guide']!) : entry.entry_type}
                      </span>
                      <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">{CATEGORY_LABEL_KEYS[entry.category] ? t(CATEGORY_LABEL_KEYS[entry.category]!) : entry.category}</span>
                    </div>
                    <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2 line-clamp-2" title={entry.title}>{entry.title}</h3>
                    {entry.summary && (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 line-clamp-2" title={entry.summary}>{entry.summary}</p>
                    )}
                    <div className="mt-3 flex items-center justify-between text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                      <div className="flex items-center gap-1">
                        <ThumbsUp aria-hidden="true" className="w-3 h-3" />
                        {t('knowledgeBase.foundHelpful', { count: entry.helpful_count })}
                      </div>
                      <ChevronRight aria-hidden="true" className="w-4 h-4" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {entriesData?.items.length === 0 && (
              <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
                <FileText aria-hidden="true" className="w-12 h-12 text-earth-300 dark:text-earth-300 mx-auto mb-4" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('knowledgeBase.noArticlesFound')}</p>
              </div>
            )}

            {/* Pagination */}
            {entriesData && entriesData.total > 12 && (
              <div className="mt-6 flex items-center justify-center gap-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="px-3 py-1 rounded bg-lsc-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70 disabled:opacity-50"
                >
                  {t('knowledgeBase.previous')}
                </button>
                <span className="px-3 py-1 text-lsc-dark/70 dark:text-lsc-cream/70">
                  {t('knowledgeBase.pageOf', { page, total: Math.ceil(entriesData.total / 12) })}
                </span>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page * 12 >= entriesData.total}
                  className="px-3 py-1 rounded bg-lsc-white dark:bg-earth-800 text-lsc-dark/70 dark:text-lsc-cream/70 disabled:opacity-50"
                >
                  {t('knowledgeBase.next')}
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
                className="px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              >
                <option value="">{t('knowledgeBase.allCategories')}</option>
                {filteredCategories.map((cat) => (
                  <option key={cat} value={cat}>{t(CATEGORY_LABEL_KEYS[cat] ?? cat)}</option>
                ))}
              </select>
            </div>

            {loadingFaqs ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : (
              <div className="space-y-3">
                {faqsData?.map((faq: KnowledgeBaseEntry) => (
                  <details
                    key={faq.id}
                    className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 group"
                  >
                    <summary className="p-4 cursor-pointer flex items-center justify-between list-none">
                      <div className="flex items-center gap-3">
                        <HelpCircle className="w-5 h-5 text-lsc-orange flex-shrink-0" />
                        <span className="font-medium text-lsc-dark dark:text-lsc-cream">{faq.title}</span>
                      </div>
                      <ChevronRight className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70 transition-transform group-open:rotate-90" />
                    </summary>
                    <div className="px-4 pb-4 pl-12">
                      <p className="text-lsc-dark/70 dark:text-lsc-cream/70 whitespace-pre-wrap">{faq.content}</p>
                      <button
                        onClick={() => helpfulMutation.mutate(faq.id)}
                        disabled={helpfulMutation.isPending}
                        className="mt-3 flex items-center gap-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange"
                      >
                        <ThumbsUp className="w-4 h-4" />
                        {t('knowledgeBase.helpfulCount', { count: faq.helpful_count })}
                      </button>
                    </div>
                  </details>
                ))}
              </div>
            )}

            {faqsData?.length === 0 && (
              <div className="text-center py-12 bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700">
                <HelpCircle className="w-12 h-12 text-earth-300 dark:text-earth-300 mx-auto mb-4" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('knowledgeBase.noFaqsFound')}</p>
              </div>
            )}
          </>
        )}

        {/* Read-Alikes Tab */}
        {activeTab === 'read-alikes' && (
          <>
            <div className="max-w-xl mx-auto mb-8 bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-6">
              <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4">{t('knowledgeBase.findSimilarBooks')}</h3>
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
                {t('knowledgeBase.lovedABook')}
              </p>
              <div className="space-y-3">
                <input
                  type="text"
                  value={readAlikeSearch.title}
                  onChange={(e) => setReadAlikeSearch({ ...readAlikeSearch, title: e.target.value })}
                  placeholder={t('placeholder.knowledgeBase.bookTitle')}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
                <input
                  type="text"
                  value={readAlikeSearch.author}
                  onChange={(e) => setReadAlikeSearch({ ...readAlikeSearch, author: e.target.value })}
                  placeholder={t('placeholder.knowledgeBase.authorName')}
                  className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream"
                />
              </div>
            </div>

            {loadingReadAlikes ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
              </div>
            ) : readAlikesData?.items && readAlikesData.items.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {readAlikesData.items.map((rec, index: number) => (
                  <div
                    key={index}
                    className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-sm border border-lsc-border dark:border-earth-700 p-5"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-16 bg-lsc-orange/20 rounded flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-6 h-6 text-lsc-orange" />
                      </div>
                      <div>
                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                          {t('knowledgeBase.ifYouLiked', { title: rec.if_you_liked, author: rec.if_you_liked_author })}
                        </p>
                        <h4 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{rec.then_try}</h4>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('knowledgeBase.byAuthor', { author: rec.then_try_author })}</p>
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">{rec.reason}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (readAlikeSearch.title || readAlikeSearch.author) && !loadingReadAlikes ? (
              <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">
                {t('knowledgeBase.noRecommendationsFound')}
              </div>
            ) : null}
          </>
        )}

        {/* Troubleshooting Tab */}
        {activeTab === 'troubleshooting' && (
          <DecisionTreeBrowser />
        )}

        {/* Entry Detail Modal */}
        {selectedEntry && (
          <ModalBackdrop onClose={() => setSelectedEntry(null)} title={selectedEntry.title}>
            <div className="bg-lsc-white dark:bg-earth-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden">
              <div className="p-4 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getTypeBadge(selectedEntry.entry_type ?? 'guide')}`}>
                    {ENTRY_TYPE_LABEL_KEYS[selectedEntry.entry_type ?? 'guide'] ? t(ENTRY_TYPE_LABEL_KEYS[selectedEntry.entry_type ?? 'guide']!) : selectedEntry.entry_type}
                  </span>
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{CATEGORY_LABEL_KEYS[selectedEntry.category] ? t(CATEGORY_LABEL_KEYS[selectedEntry.category]!) : selectedEntry.category}</span>
                </div>
                <button onClick={() => setSelectedEntry(null)} className="text-earth-600 hover:text-lsc-dark/70 dark:text-lsc-cream/70 dark:hover:text-earth-200" aria-label={t('aria.responseComposerDialog.closeDialog')}>
                  <X aria-hidden="true" className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto max-h-[70vh]">
                <h2 id="modal-title" className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">{selectedEntry.title}</h2>
                <div className="prose dark:prose-invert max-w-none">
                  <p className="whitespace-pre-wrap text-lsc-dark/70 dark:text-lsc-cream/70">
                    {entryDetail?.content || selectedEntry.content}
                  </p>
                </div>
                {selectedEntry.tags && (Array.isArray(selectedEntry.tags) ? selectedEntry.tags : [selectedEntry.tags]).length > 0 && (
                  <div className="mt-6 flex items-center gap-2 flex-wrap">
                    <Tag aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    {(Array.isArray(selectedEntry.tags) ? selectedEntry.tags : [selectedEntry.tags]).map((tag: string) => (
                      <span key={tag} className="px-2 py-0.5 bg-earth-100 dark:bg-earth-700 rounded text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-6 pt-4 border-t border-lsc-border dark:border-earth-700 flex items-center justify-between">
                  <button
                    onClick={() => helpfulMutation.mutate(selectedEntry.id)}
                    disabled={helpfulMutation.isPending}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-200 dark:hover:bg-earth-600"
                  >
                    <ThumbsUp aria-hidden="true" className="w-4 h-4" />
                    {t('knowledgeBase.helpfulCount', { count: entryDetail?.helpful_count ?? selectedEntry.helpful_count })}
                  </button>
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {t('knowledgeBase.viewsCount', { count: selectedEntry.view_count })}
                  </span>
                </div>
              </div>
            </div>
          </ModalBackdrop>
        )}
      </div>
    </div>
  )
}
