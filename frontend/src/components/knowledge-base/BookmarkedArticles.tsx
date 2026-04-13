/* eslint-disable jsx-a11y/click-events-have-key-events */
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Eye, ThumbsUp, Trash2 } from 'lucide-react';
import api from '../../api/api';
import ArticleViewer from './ArticleViewer';
import toast from 'react-hot-toast';
import { useTranslation} from '@/i18n'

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
  const { t } = useTranslation()
  const [selectedArticle, setSelectedArticle] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { data: articles, isLoading } = useQuery({
    queryKey: ['bookmarks'],
    queryFn: async () => {
      const response = await api.get('/staff-knowledge/bookmarks');
      return response.data as Article[];
    },
  });

  const removeBookmarkMutation = useMutation({
    mutationFn: async (articleId: number) => {
      await api.delete(`/staff-knowledge/bookmarks/${articleId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] });
      toast.success(t('toast.knowledge-base.bookmarkRemovedSuccessfully'));
    },
    onError: (error: Error) => {
      toast.error(error?.message || t('toast.knowledge-base.failedToRemoveBookmark'));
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
        <div className="inline-block motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-lsc-orange"></div>
      </div>
    );
  }

  if (!articles || articles.length === 0) {
    return (
      <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 rounded-lg border border-earth-200 dark:border-earth-700">
        <p className="text-earth-600 dark:text-earth-300 mb-4">{t('components.knowledgeBase.bookmarkedArticles.noBookmarkedArticlesYet')}</p>
        <p className="text-sm text-earth-600 dark:text-earth-300">
          Visit the Articles section and click the bookmark icon on any article to save it here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-6">
        Bookmarked Articles ({articles.length})
      </h2>

      {articles.map(article => (
        <div
          key={article.id}
          className="bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 rounded-lg p-5 hover:shadow-lg transition"
        >
          <div className="flex items-start justify-between gap-4">
            {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
            <div
              onClick={() => setSelectedArticle(article.id)}
              className="flex-1 min-w-0 cursor-pointer"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-1 bg-earth-100 dark:bg-earth-800/30 text-earth-800 dark:text-lsc-orange-light text-xs font-medium rounded">
                  {article.content_type.replace('_', ' ')}
                </span>
                <span className="px-2 py-1 bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100 text-xs font-medium rounded">
                  {article.category}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50 mb-1 hover:text-lsc-orange truncate" title={article.title}>
                {article.title}
              </h3>
              {article.description && (
                <p className="text-earth-600 dark:text-earth-300 text-sm line-clamp-2" title={article.description}>
                  {article.description}
                </p>
              )}
            </div>

            <button
              onClick={() => removeBookmarkMutation.mutate(article.id)}
              disabled={removeBookmarkMutation.isPending}
              className="flex-shrink-0 p-2 text-earth-600 dark:text-earth-300 hover:text-red-600 hover:bg-red-50 dark:bg-red-900/20 rounded-lg transition disabled:opacity-50"
              title="Remove bookmark"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-6 mt-4 pt-4 border-t border-earth-100 dark:border-earth-700 text-sm text-earth-600 dark:text-earth-300">
            <div className="flex items-center gap-1">
              <Eye className="w-4 h-4" />
              {article.view_count} views
            </div>
            <div className="flex items-center gap-1">
              <ThumbsUp className="w-4 h-4" />
              {article.helpful_count} helpful
            </div>
            <div className="text-xs text-earth-600 dark:text-earth-300 ml-auto">
              Added on {new Date(article.created_at).toLocaleDateString()}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
