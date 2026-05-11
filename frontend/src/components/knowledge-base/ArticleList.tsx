/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, ThumbsUp, Bookmark } from 'lucide-react'
import api from '../../api/api';
import ArticleViewer from './ArticleViewer';
import { useTranslation } from '@/i18n'

interface Article {
  id: number;
  title: string;
  description: string;
  content_type: string;
  category: string;
  view_count: number;
  bookmark_count: number;
  helpful_count: number;
  created_at: string;
}

interface ArticleListProps {
  searchQuery: string;
}

export default function ArticleList({ searchQuery }: ArticleListProps) {
  const { t } = useTranslation()
  const [selectedArticle, setSelectedArticle] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('');
  const hasInteracted = useRef(false);
  const [announcement, setAnnouncement] = useState('');

  const { data: articles, isLoading, error } = useQuery<Article[]>({
    queryKey: ['articles', searchQuery, selectedCategory, selectedType],
    queryFn: async () => {
      if (searchQuery.trim()) {
        const response = await api.get('/staff-knowledge/articles/search', {
          params: { q: searchQuery },
        });
        return response.data.results;
      } else {
        const response = await api.get('/staff-knowledge/articles', {
          params: {
            category: selectedCategory || undefined,
            content_type: selectedType || undefined,
          },
        });
        return response.data;
      }
    },
  });

  // Track when user initiates a search or filter change
  useEffect(() => {
    if (searchQuery || selectedCategory || selectedType) {
      hasInteracted.current = true;
    }
  }, [searchQuery, selectedCategory, selectedType]);

  // Announce results to screen readers after data loads (only for user-initiated actions)
  useEffect(() => {
    if (!hasInteracted.current || isLoading) return;
    if (!articles) return;

    if (articles.length === 0) {
      const suffix = searchQuery ? ` for "${searchQuery}"` : '';
      // eslint-disable-next-line react-hooks/set-state-in-effect -- screen reader announcement requires setState from effect
      setAnnouncement(`No articles found${suffix}`);
    } else {
      setAnnouncement(`${articles.length} ${articles.length === 1 ? 'article' : 'articles'} found`);
    }
  }, [articles, isLoading, searchQuery]);

  const categories = [
    'Circulation',
    'Patron Services',
    'Cataloging',
    'Reference',
    'Technology',
    'Staff Management',
    'Safety & Security',
    'Facilities',
  ];

  const contentTypes = [
    { value: 'policy', label: 'Policies' },
    { value: 'procedure', label: 'Procedures' },
    { value: 'how_to', label: 'How-To Guides' },
    { value: 'faq', label: 'FAQs' },
  ];

  if (selectedArticle) {
    return (
      <ArticleViewer
        articleId={selectedArticle}
        onBack={() => setSelectedArticle(null)}
      />
    );
  }

  return (
    <>
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {announcement}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Sidebar Filters */}
      <div className="lg:col-span-1">
        <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-4 sticky top-20">
          <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Filters</h2>

          {/* Category Filter */}
          <div className="mb-6">
            <label className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 block mb-2">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-800 dark:text-earth-50"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Content Type Filter */}
          <div className="mb-6">
            <label className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 block mb-2">
              Content Type
            </label>
            <select
              value={selectedType}
              onChange={e => setSelectedType(e.target.value)}
              aria-label="Filter by type"
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-800 dark:text-earth-50"
            >
              <option value="">All Types</option>
              {contentTypes.map(type => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Articles */}
      <div className="lg:col-span-3">
        {isLoading && (
          <div className="text-center py-12">
            <div className="inline-block motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-lsc-rose"></div>
            <p className="mt-4 text-lsc-dark/70 dark:text-lsc-cream/70">Loading articles...</p>
          </div>
        )}

        {error && (
          <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-lg p-4 text-status-danger-800 dark:text-status-danger-300">
            Error loading articles. Please try again.
          </div>
        )}

        {articles && articles.length === 0 && (
          <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 rounded-lg border border-lsc-border dark:border-earth-700">
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('components.knowledgeBase.articleList.noArticlesFoundTryAdjusting')}</p>
          </div>
        )}

        <div className="space-y-4">
          {articles?.map((article: Article) => (
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <div
              key={article.id}
              onClick={() => setSelectedArticle(article.id)}
              className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-5 hover:shadow-lg transition cursor-pointer"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-1 bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-rose-light text-xs font-medium rounded">
                      {article.content_type.replace('_', ' ')}
                    </span>
                    <span className="px-2 py-1 bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100 text-xs font-medium rounded">
                      {article.category}
                    </span>
                  </div>
                  <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-1 truncate" title={article.title}>
                    {article.title}
                  </h2>
                  {article.description && (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm line-clamp-2" title={article.description}>
                      {article.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center gap-6 mt-4 pt-4 border-t border-earth-100 dark:border-earth-700 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                <div className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  {article.view_count} views
                </div>
                <div className="flex items-center gap-1">
                  <ThumbsUp className="w-4 h-4" />
                  {article.helpful_count} helpful
                </div>
                <div className="flex items-center gap-1">
                  <Bookmark className="w-4 h-4" />
                  {article.bookmark_count} bookmarks
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
    </>
  );
}
