/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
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
        <Search className="absolute left-3 top-3 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
        <input
          type="text"
          value={query}
          onChange={e => onQueryChange(e.target.value)}
          placeholder={t('components.knowledgeBase.knowledgeBaseSearch.searchPoliciesProceduresHowTo')}
          aria-label={t('components.knowledgeBase.knowledgeBaseSearch.searchPoliciesProceduresHowTo2')}
          className="w-full pl-10 pr-10 py-2 border border-lsc-border dark:border-earth-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-lsc-orange dark:focus:ring-lsc-orange-light bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
        />
        {query && (
          <button
            onClick={() => onQueryChange('')}
            className="absolute right-3 top-3 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-earth-600 dark:hover:text-earth-300"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
