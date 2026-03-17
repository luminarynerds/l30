import React from 'react';
import { Search, X } from 'lucide-react';
import { useTranslation } from '@/i18n'

interface KnowledgeBaseSearchProps {
  query: string;
  onQueryChange: (query: string) => void;
}

export default function KnowledgeBaseSearch({
  query,
  onQueryChange,
}: KnowledgeBaseSearchProps) {
  const { t } = useTranslation()
  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-3 w-5 h-5 text-earth-500 dark:text-earth-300" />
        <input
          type="text"
          value={query}
          onChange={e => onQueryChange(e.target.value)}
          placeholder={t('components.knowledgeBase.knowledgeBaseSearch.searchPoliciesProceduresHowTo')}
          aria-label={t('components.knowledgeBase.knowledgeBaseSearch.searchPoliciesProceduresHowTo2')}
          className="w-full pl-10 pr-10 py-2 border border-earth-300 dark:border-earth-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-accent dark:focus:ring-brand-accent-light bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-50"
        />
        {query && (
          <button
            onClick={() => onQueryChange('')}
            className="absolute right-3 top-3 text-earth-500 dark:text-earth-300 hover:text-earth-600 dark:hover:text-earth-300"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
