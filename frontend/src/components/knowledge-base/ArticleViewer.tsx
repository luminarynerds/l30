/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ArrowLeft, Bookmark, Flag, ThumbsUp, ThumbsDown, History, AlertCircle } from 'lucide-react';
import api from '../../api/api';
import { useTranslation } from '@/i18n'

interface ArticleViewerProps {
  articleId: number;
  onBack: () => void;
}

interface Article {
  id: number;
  title: string;
  description: string;
  content: string;
  content_type: string;
  category: string;
  subcategory: string;
  current_version: number;
  view_count: number;
  bookmark_count: number;
  helpful_count: number;
  unhelpful_count: number;
  created_at: string;
  updated_at: string;
  versions: Version[];
}

interface Version {
  id: number;
  version_number: number;
  title: string;
  change_notes: string;
  created_at: string;
}

export default function ArticleViewer({ articleId, onBack }: ArticleViewerProps) {
  const { t } = useTranslation()
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [showFlagForm, setShowFlagForm] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [flagReason, setFlagReason] = useState('');
  const [flagDescription, setFlagDescription] = useState('');

  const { data: article, isLoading } = useQuery({
    queryKey: ['article', articleId],
    queryFn: async () => {
      const response = await api.get(`/staff-knowledge/articles/${articleId}`);
      return response.data as Article;
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: async () => {
      if (isBookmarked) {
        await api.delete(`/staff-knowledge/bookmarks/${articleId}`);
      } else {
        await api.post('/staff-knowledge/bookmarks', { article_id: articleId });
      }
    },
    onSuccess: () => setIsBookmarked(!isBookmarked),
  });

  const flagMutation = useMutation({
    mutationFn: async () => {
      await api.post('/staff-knowledge/flags', {
        article_id: articleId,
        reason: flagReason,
        description: flagDescription,
      });
    },
    onSuccess: () => {
      setShowFlagForm(false);
      setFlagReason('');
      setFlagDescription('');
      alert('Content flagged for review. Thank you!');
    },
  });

  const helpfulMutation = useMutation({
    mutationFn: async (helpful: boolean) => {
      await api.post(`/staff-knowledge/articles/${articleId}/helpful?helpful=${helpful}`);
    },
  });

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-lsc-rose"></div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-lg p-4 text-status-danger-800 dark:text-status-danger-300">
        Article not found.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={onBack}
          className="p-2 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 rounded-lg transition"
        >
          <ArrowLeft className="w-6 h-6 text-lsc-dark/70 dark:text-lsc-cream/70" />
        </button>
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">{article.title}</h1>
      </div>

      {/* Metadata */}
      <div className="bg-earth-50 dark:bg-earth-900 rounded-lg border border-lsc-border dark:border-earth-700 p-4 mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Category</p>
            <p className="font-medium text-lsc-dark dark:text-lsc-cream">{article.category}</p>
          </div>
          <div>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Type</p>
            <p className="font-medium text-lsc-dark dark:text-lsc-cream">{article.content_type.replace('_', ' ')}</p>
          </div>
          <div>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Version</p>
            <p className="font-medium text-lsc-dark dark:text-lsc-cream">v{article.current_version}</p>
          </div>
          <div>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Last Updated</p>
            <p className="font-medium text-lsc-dark dark:text-lsc-cream">
              {new Date(article.updated_at).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-8 mb-6">
        {article.description && (
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-6 text-lg">{article.description}</p>
        )}
        <div className="prose prose-sm max-w-none">
          {article.content.split('\n').map((paragraph, index) => (
            <p key={index} className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4 whitespace-pre-wrap">
              {paragraph}
            </p>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-6 mb-6">
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Found this helpful?</h3>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => helpfulMutation.mutate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-status-success-50 dark:bg-status-success-900/20 hover:bg-status-success-100 border border-status-success-200 dark:border-status-success-800 rounded-lg text-status-success-700 dark:text-status-success-300 font-medium transition"
          >
            <ThumbsUp className="w-4 h-4" />
            Yes ({article.helpful_count})
          </button>
          <button
            onClick={() => helpfulMutation.mutate(false)}
            className="flex items-center gap-2 px-4 py-2 bg-status-danger-50 dark:bg-status-danger-900/20 hover:bg-status-danger-100 border border-status-danger-200 dark:border-status-danger-800 rounded-lg text-status-danger-700 dark:text-status-danger-300 font-medium transition"
          >
            <ThumbsDown className="w-4 h-4" />
            No ({article.unhelpful_count})
          </button>
          <button
            onClick={() => bookmarkMutation.mutate()}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
              isBookmarked
                ? 'bg-status-warning-100 dark:bg-status-warning-900/30 hover:bg-status-warning-200 border border-status-warning-300 dark:border-status-warning-700 text-status-warning-700 dark:text-status-warning-300'
                : 'bg-earth-100 dark:bg-earth-700 hover:bg-earth-200 dark:hover:bg-earth-600 border border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            {isBookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>
          <button
            onClick={() => setShowFlagForm(!showFlagForm)}
            className="flex items-center gap-2 px-4 py-2 bg-status-warning-50 dark:bg-status-warning-900/20 hover:bg-status-warning-100 border border-status-warning-200 dark:border-status-warning-800 rounded-lg text-status-warning-700 dark:text-status-warning-300 font-medium transition"
          >
            <Flag className="w-4 h-4" />
            Flag
          </button>
        </div>
      </div>

      {/* Flag Form */}
      {showFlagForm && (
        <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-lg p-6 mb-6">
          <div className="flex items-center gap-2 mb-4 text-status-warning-800 dark:text-status-warning-300">
            <AlertCircle className="w-5 h-5" />
            <h4 className="font-serif font-semibold">Flag for Review</h4>
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Reason
              </label>
              <select
                value={flagReason}
                onChange={e => setFlagReason(e.target.value)}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-status-warning-500 dark:bg-earth-800 dark:text-earth-50"
              >
                <option value="">Select a reason...</option>
                <option value="outdated">Outdated Information</option>
                <option value="incorrect">Incorrect Information</option>
                <option value="unclear">Unclear or Confusing</option>
                <option value="incomplete">Incomplete</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Description
              </label>
              <textarea
                value={flagDescription}
                onChange={e => setFlagDescription(e.target.value)}
                placeholder={t('components.knowledgeBase.articleViewer.pleaseDescribeTheIssue')}
                rows={4}
                className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-status-warning-500 dark:bg-earth-800 dark:text-earth-50"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => flagMutation.mutate()}
                disabled={!flagReason || !flagDescription || flagMutation.isPending}
                className="px-4 py-2 bg-status-warning-600 hover:bg-status-warning-700 disabled:bg-earth-400 text-white rounded-lg font-medium transition"
              >
                Submit Flag
              </button>
              <button
                onClick={() => setShowFlagForm(false)}
                className="px-4 py-2 bg-earth-200 dark:bg-earth-600 hover:bg-earth-300 dark:hover:bg-earth-500 text-lsc-dark/70 dark:text-lsc-cream/70 rounded-lg font-medium transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Version History */}
      <div className="bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 p-6">
        <button
          onClick={() => setShowVersionHistory(!showVersionHistory)}
          className="flex items-center gap-2 font-semibold text-lsc-dark dark:text-lsc-cream hover:text-lsc-rose transition"
        >
          <History className="w-5 h-5" />
          Version History
        </button>

        {showVersionHistory && article.versions && (
          <div className="mt-4 space-y-3">
            {article.versions.map(version => (
              <div key={version.id} className="border-l-4 border-lsc-border dark:border-earth-600 pl-4 py-2">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-lsc-dark dark:text-lsc-cream">v{version.version_number}</span>
                  <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {new Date(version.created_at).toLocaleDateString()}
                  </span>
                </div>
                {version.change_notes && (
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{version.change_notes}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
