/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { BookOpen, Library } from 'lucide-react'
import type { SearchMode } from './types'

export const SOURCE_CONFIG: Record<string, { label: string; color: string }> = {
  local: { label: 'Catalog', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  gutenberg: { label: 'Gutenberg', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  palace: { label: 'Palace', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
}

export const EXAMPLE_QUERIES: Record<SearchMode, string[]> = {
  hybrid: [
    'mystery novels set in Japan',
    'Stephen King horror',
    'books about climate change',
  ],
  semantic: [
    'books about finding purpose in life',
    'cozy mysteries with strong female leads',
    'coming of age during wartime',
    'novels that explore memory and grief',
  ],
  'cross-collection': [
    'classic science fiction space opera',
    'Victorian detective fiction',
    'ancient Greek philosophy',
  ],
  'hidden-gems': ['science fiction', 'historical fiction', 'poetry', 'nature writing'],
  'similar-authors': ['Isaac Asimov', 'Ursula K. Le Guin', 'Terry Pratchett', 'Agatha Christie'],
}

export const COLLECTION_OPTIONS = [
  { id: 'local', label: 'Library Catalog', icon: Library },
  { id: 'gutenberg', label: 'Gutenberg', icon: BookOpen },
]
