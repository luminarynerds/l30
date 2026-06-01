/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  HelpCircle,
  Video,
  CheckSquare2,
  MessageSquare,
  Bookmark,
  Flag,
  Zap,
} from 'lucide-react';
import KnowledgeBaseSearch from '../components/knowledge-base/KnowledgeBaseSearch';
import ArticleList from '../components/knowledge-base/ArticleList';
import DecisionTreeBrowser from '../components/knowledge-base/DecisionTreeBrowser';
import VideoTutorials from '../components/knowledge-base/VideoTutorials';
import OnboardingChecklist from '../components/knowledge-base/OnboardingChecklist';
import StaffQA from '../components/knowledge-base/StaffQA';
import BookmarkedArticles from '../components/knowledge-base/BookmarkedArticles';
import QuickAnswers from '../components/knowledge-base/QuickAnswers';
import ContentFlagsReview from '../components/knowledge-base/ContentFlagsReview';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/api';
import { AdminShell } from '../components/shells/AdminShell'
import { t } from '@/i18n'

type Tab =
  | 'quick-answers'
  | 'articles'
  | 'decision-trees'
  | 'videos'
  | 'onboarding'
  | 'qa'
  | 'bookmarks'
  | 'flags';

export default function StaffKnowledgeBase() {
  const [activeTab, setActiveTab] = useState<Tab>('quick-answers');
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();

  const isStaff =
    user?.role === 'staff' ||
    user?.role === 'admin' ||
    user?.role === 'super_admin';

  const { data: stats } = useQuery({
    queryKey: ['kb-stats'],
    queryFn: async () => {
      try {
        const [_articlesRes, flagsRes, qaRes] = await Promise.all([
          api.get('/staff-knowledge/articles', { params: { limit: 1 } }),
          api.get('/staff-knowledge/flags', { params: { status: 'pending' } }).catch(() => ({ data: [] })),
          api.get('/staff-knowledge/qa', { params: { answered_only: false, limit: 100 } }).catch(() => ({ data: [] })),
        ]);
        const unanswered = Array.isArray(qaRes.data)
          ? qaRes.data.filter((q: { is_answered: boolean }) => !q.is_answered).length
          : 0;
        return {
          pendingFlags: Array.isArray(flagsRes.data) ? flagsRes.data.length : 0,
          unansweredQuestions: unanswered,
        };
      } catch {
        return { pendingFlags: 0, unansweredQuestions: 0 };
      }
    },
  });

  const tabs = [
    { id: 'quick-answers' as const, label: 'How Do I...?', icon: Zap },
    { id: 'articles' as const, label: 'Articles & Policies', icon: BookOpen },
    { id: 'decision-trees' as const, label: 'Decision Trees', icon: HelpCircle },
    { id: 'videos' as const, label: 'Videos', icon: Video },
    { id: 'onboarding' as const, label: 'Onboarding', icon: CheckSquare2 },
    { id: 'qa' as const, label: 'Ask a Colleague', icon: MessageSquare, badge: stats?.unansweredQuestions },
    { id: 'bookmarks' as const, label: 'Bookmarks', icon: Bookmark },
    ...(isStaff
      ? [{ id: 'flags' as const, label: 'Flagged Content', icon: Flag, badge: stats?.pendingFlags }]
      : []),
  ];

  return (
    <AdminShell title="Staff Knowledge Base">
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-lsc-rose dark:text-lsc-rose-light" />
              <div>
                {/* StaffLayout (via AdminShell title) already emits the page <h1>; this is a styled visual title only, demoted to avoid a duplicate h1. */}
                <p className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  Staff Knowledge Base
                </p>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">
                  Policies, procedures, how-tos, and answers all in one place
                </p>
              </div>
            </div>

            {/* Quick Stats */}
            {stats && (stats.pendingFlags > 0 || stats.unansweredQuestions > 0) && (
              <div className="hidden md:flex items-center gap-4">
                {stats.unansweredQuestions > 0 && (
                  <button
                    onClick={() => setActiveTab('qa')}
                    className="flex items-center gap-2 px-3 py-1.5 bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-lg text-sm text-lsc-rose dark:text-lsc-rose-light hover:bg-earth-100 dark:hover:bg-earth-800/30 transition"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {stats.unansweredQuestions} unanswered
                  </button>
                )}
                {stats.pendingFlags > 0 && isStaff && (
                  <button
                    onClick={() => setActiveTab('flags')}
                    className="flex items-center gap-2 px-3 py-1.5 bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-lg text-sm text-status-warning-700 dark:text-status-warning-300 hover:bg-status-warning-100 dark:hover:bg-status-warning-900/30 transition"
                  >
                    <Flag className="w-4 h-4" />
                    {stats.pendingFlags} flags pending
                  </button>
                )}
              </div>
            )}
          </div>

          {activeTab === 'articles' && (
            <div className="mt-4">
              <KnowledgeBaseSearch
                query={searchQuery}
                onQueryChange={setSearchQuery}
              />
            </div>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4">
          <nav className="flex overflow-x-auto gap-1" aria-label={t('aria.staffKnowledgeBase.knowledgeBaseSections')}>
            {tabs.map(tab => {
              const Icon = tab.icon;
              const badge = 'badge' in tab ? tab.badge : undefined;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSearchQuery('');
                  }}
                  className={`flex items-center gap-2 px-4 py-4 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                    activeTab === tab.id
                      ? 'border-lsc-rose text-lsc-rose dark:text-lsc-rose-light'
                      : 'border-transparent text-earth-600 hover:text-earth-900 dark:text-earth-300 dark:hover:text-earth-100 hover:border-lsc-border dark:hover:border-earth-600'
                  }`}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                  {badge !== undefined && badge > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 bg-status-danger-500 text-white text-xs font-bold rounded-full min-w-[20px] text-center">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === 'quick-answers' && <QuickAnswers />}
        {activeTab === 'articles' && <ArticleList searchQuery={searchQuery} />}
        {activeTab === 'decision-trees' && <DecisionTreeBrowser />}
        {activeTab === 'videos' && <VideoTutorials />}
        {activeTab === 'onboarding' && <OnboardingChecklist />}
        {activeTab === 'qa' && <StaffQA />}
        {activeTab === 'bookmarks' && <BookmarkedArticles />}
        {activeTab === 'flags' && isStaff && <ContentFlagsReview />}
      </div>
    </div>
    </AdminShell>
  );
}
