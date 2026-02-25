import React, { useState } from 'react';
import { Search, BookOpen, HelpCircle, Video, CheckSquare2, MessageSquare, Bookmark, Flag } from 'lucide-react';
import KnowledgeBaseSearch from '../components/knowledge-base/KnowledgeBaseSearch';
import ArticleList from '../components/knowledge-base/ArticleList';
import DecisionTreeBrowser from '../components/knowledge-base/DecisionTreeBrowser';
import VideoTutorials from '../components/knowledge-base/VideoTutorials';
import OnboardingChecklist from '../components/knowledge-base/OnboardingChecklist';
import StaffQA from '../components/knowledge-base/StaffQA';
import BookmarkedArticles from '../components/knowledge-base/BookmarkedArticles';

type Tab = 'articles' | 'decision-trees' | 'videos' | 'onboarding' | 'qa' | 'bookmarks';

export default function StaffKnowledgeBase() {
  const [activeTab, setActiveTab] = useState<Tab>('articles');
  const [searchQuery, setSearchQuery] = useState('');

  const tabs = [
    { id: 'articles', label: 'Articles & Policies', icon: BookOpen },
    { id: 'decision-trees', label: 'Decision Trees', icon: HelpCircle },
    { id: 'videos', label: 'Video Tutorials', icon: Video },
    { id: 'onboarding', label: 'Onboarding', icon: CheckSquare2 },
    { id: 'qa', label: 'Ask a Colleague', icon: MessageSquare },
    { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
  ] as const;

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      {/* Header */}
      <div className="bg-white dark:bg-earth-800 border-b border-earth-200 dark:border-earth-700 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-6">
            <BookOpen className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50">Staff Knowledge Base</h1>
          </div>

          {activeTab === 'articles' && (
            <KnowledgeBaseSearch
              query={searchQuery}
              onQueryChange={setSearchQuery}
            />
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white dark:bg-earth-800 border-b border-earth-200 dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex overflow-x-auto gap-1">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSearchQuery('');
                  }}
                  className={`flex items-center gap-2 px-4 py-4 border-b-2 font-medium text-sm whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-earth-600 hover:text-earth-900 dark:text-earth-50 dark:hover:text-earth-100 hover:border-earth-300 dark:border-earth-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === 'articles' && (
          <ArticleList searchQuery={searchQuery} />
        )}
        {activeTab === 'decision-trees' && (
          <DecisionTreeBrowser />
        )}
        {activeTab === 'videos' && (
          <VideoTutorials />
        )}
        {activeTab === 'onboarding' && (
          <OnboardingChecklist />
        )}
        {activeTab === 'qa' && (
          <StaffQA />
        )}
        {activeTab === 'bookmarks' && (
          <BookmarkedArticles />
        )}
      </div>
    </div>
  );
}
