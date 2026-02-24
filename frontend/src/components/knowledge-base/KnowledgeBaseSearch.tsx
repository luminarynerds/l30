import React from 'react';
import { Search, X } from 'lucide-react';

interface KnowledgeBaseSearchProps {
  query: string;
  onQueryChange: (query: string) => void;
}

export default function KnowledgeBaseSearch({
  query,
  onQueryChange,
}: KnowledgeBaseSearchProps) {
  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-3 w-5 h-5 text-earth-500" />
        <input
          type="text"
          value={query}
          onChange={e => onQueryChange(e.target.value)}
          placeholder="Search policies, procedures, how-to guides..."
          aria-label="Search policies, procedures, how-to guides"
          className="w-full pl-10 pr-10 py-2 border border-earth-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {query && (
          <button
            onClick={() => onQueryChange('')}
            className="absolute right-3 top-3 text-earth-500 hover:text-earth-600"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
