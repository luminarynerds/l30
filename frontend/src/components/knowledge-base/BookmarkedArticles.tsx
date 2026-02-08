import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Eye, ThumbsUp, Trash2 } from 'lucide-react';
import { apiClient } from '../../api/api';
import ArticleViewer from './ArticleViewer';
import toast from 'react-hot-toast';

interface Article {
  id: number;
  title: string;
  description: string;
  content_type: string;
  category: string;
  view_count: number;
  helpful_count: number;
  created_at: string;
}

export default function BookmarkedArticles() {
  const [selectedArticle, setSelectedArticle] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { data: articles, isLoading } = useQuery({
    queryKey: ['bookmarks'],
    queryFn: async () => {
      const response = await apiClient.get('/staff-knowledge/bookmarks');
      return response.data as Article[];
    },
  });

  const removeBookmarkMutation = useMutation({
    mutationFn: async (articleId: number) => {
      await apiClient.delete(`/staff-knowledge/bookmarks/${articleId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] });
      toast.success('Bookmark removed successfully');
    },
    onError: (error: any) => {
      toast.error(error?.message || 'Failed to remove bookmark');
    },
  });

  if (selectedArticle) {
    return (
      <ArticleViewer
        articleId={selectedArticle}
        onBack={() => setSelectedArticle(null)}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!articles || articles.length === 0) {
    return (
      <div className="text-center py-12 bg-earth-50 rounded-lg border border-earth-200">
        <p className="text-earth-600 mb-4">No bookmarked articles yet.</p>
        <p className="text-sm text-earth-500">
          Visit the Articles section and click the bookmark icon on any article to save it here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-earth-900 mb-6">
        Bookmarked Articles ({articles.length})
      </h2>

      {articles.map(article => (
        <div
          key={article.id}
          className="bg-white border border-earth-200 rounded-lg p-5 hover:shadow-lg transition"
        >
          <div className="flex items-start justify-between gap-4">
            <div
              onClick={() => setSelectedArticle(article.id)}
              className="flex-1 min-w-0 cursor-pointer"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">
                  {article.content_type.replace('_', ' ')}
                </span>
                <span className="px-2 py-1 bg-earth-100 text-earth-800 text-xs font-medium rounded">
                  {article.category}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-earth-900 mb-1 hover:text-blue-600 truncate">
                {article.title}
              </h3>
              {article.description && (
                <p className="text-earth-600 text-sm line-clamp-2">
                  {article.description}
                </p>
              )}
            </div>

            <button
              onClick={() => removeBookmarkMutation.mutate(article.id)}
              disabled={removeBookmarkMutation.isPending}
              className="flex-shrink-0 p-2 text-earth-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-50"
              title="Remove bookmark"
            >
              <Trash2 className="w-5 h-5" />
            </button>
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
            <div className="text-xs text-earth-500 ml-auto">
              Added on {new Date(article.created_at).toLocaleDateString()}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
