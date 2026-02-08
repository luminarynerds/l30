import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, ThumbsUp, Bookmark, Flag } from 'lucide-react';
import { apiClient } from '../../api/api';
import ArticleViewer from './ArticleViewer';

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
  const [selectedArticle, setSelectedArticle] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('');

  const { data: articles, isLoading, error } = useQuery({
    queryKey: ['articles', searchQuery, selectedCategory, selectedType],
    queryFn: async () => {
      if (searchQuery.trim()) {
        const response = await apiClient.get('/staff-knowledge/articles/search', {
          params: { q: searchQuery },
        });
        return response.data.results;
      } else {
        const response = await apiClient.get('/staff-knowledge/articles', {
          params: {
            category: selectedCategory || undefined,
            content_type: selectedType || undefined,
          },
        });
        return response.data;
      }
    },
  });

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
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Sidebar Filters */}
      <div className="lg:col-span-1">
        <div className="bg-white rounded-lg border border-earth-200 p-4 sticky top-20">
          <h3 className="font-semibold text-earth-900 mb-4">Filters</h3>

          {/* Category Filter */}
          <div className="mb-6">
            <label className="text-sm font-medium text-earth-700 block mb-2">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Content Type Filter */}
          <div className="mb-6">
            <label className="text-sm font-medium text-earth-700 block mb-2">
              Content Type
            </label>
            <select
              value={selectedType}
              onChange={e => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            <div className="inline-block motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-earth-600">Loading articles...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
            Error loading articles. Please try again.
          </div>
        )}

        {articles && articles.length === 0 && (
          <div className="text-center py-12 bg-earth-50 rounded-lg border border-earth-200">
            <p className="text-earth-600">No articles found. Try adjusting your filters.</p>
          </div>
        )}

        <div className="space-y-4">
          {articles?.map(article => (
            <div
              key={article.id}
              onClick={() => setSelectedArticle(article.id)}
              className="bg-white border border-earth-200 rounded-lg p-5 hover:shadow-lg transition cursor-pointer"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">
                      {article.content_type.replace('_', ' ')}
                    </span>
                    <span className="px-2 py-1 bg-earth-100 text-earth-800 text-xs font-medium rounded">
                      {article.category}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-earth-900 mb-1 truncate">
                    {article.title}
                  </h3>
                  {article.description && (
                    <p className="text-earth-600 text-sm line-clamp-2">
                      {article.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center gap-6 mt-4 pt-4 border-t border-earth-100 text-sm text-earth-600">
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
  );
}
