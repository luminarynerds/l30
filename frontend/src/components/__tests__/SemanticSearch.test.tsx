/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * SemanticSearch Component Tests
 *
 * Tests for the main SemanticSearch component including:
 * - Rendering search modes
 * - Mode switching
 * - Search execution
 * - Autocomplete behavior
 * - Result display
 * - Error handling
 * - Badge components
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from "@testing-library/react"
import { screen, waitFor } from "@testing-library/react"
import userEvent from '@testing-library/user-event'

// Mock the semantic search API
vi.mock('@/api/domains/catalog/semantic-search-api', () => ({
  semanticSearch: vi.fn(),
  hybridSearch: vi.fn(),
  autocomplete: vi.fn(),
  findSimilarAuthors: vi.fn(),
  getHiddenGems: vi.fn(),
  findSimilarItems: vi.fn(),
  getConfidenceColor: vi.fn((c: string) => {
    const colors: Record<string, string> = {
      high: 'text-status-success-700 dark:text-status-success-300 bg-status-success-100 dark:bg-status-success-900/30',
      medium: 'text-status-warning-700 dark:text-status-warning-300 bg-status-warning-100 dark:bg-status-warning-900/30',
      low: 'text-earth-600 dark:text-earth-300 bg-earth-100 dark:bg-earth-700',
    }
    return colors[c] || 'text-earth-600 dark:text-earth-300 bg-earth-100 dark:bg-earth-700'
  }),
  getConfidenceLabel: vi.fn((c: string) => {
    const labels: Record<string, string> = {
      high: 'Strong match',
      medium: 'Good match',
      low: 'Possible match',
    }
    return labels[c] || c
  }),
  getMatchTypeLabel: vi.fn((m: string) => {
    const labels: Record<string, string> = {
      semantic: 'AI Match',
      keyword: 'Keyword',
      both: 'AI + Keyword',
    }
    return labels[m] || m
  }),
  getSimilarityColor: vi.fn(() => 'text-status-success-600'),
}))

// Import after mocking
import { SemanticSearch } from '../catalog/SemanticSearch'
import * as searchApi from '@/api/domains/catalog/semantic-search-api'

describe('SemanticSearch', () => {
  const user = userEvent.setup()

  beforeEach(() => {
    vi.clearAllMocks()
    // Default mock implementations
    vi.mocked(searchApi.autocomplete).mockResolvedValue({
      query: '',
      suggestions: [],
      search_time_ms: 0,
      total_suggestions: 0,
      strategy: 'trigram+prefix',
    })
    vi.mocked(searchApi.hybridSearch).mockResolvedValue({
      query: '',
      total_results: 0,
      merged_results: [],
      search_time_ms: 0,
      semantic_time_ms: 0,
      keyword_time_ms: 0,
      merge_strategy: 'rrf',
      has_more: false,
    })
    vi.mocked(searchApi.semanticSearch).mockResolvedValue({
      query: '',
      search_type: 'semantic',
      total_results: 0,
      results: [],
      search_time_ms: 0,
      embedding_time_ms: 0,
      was_cached: false,
      has_more: false,
    })
    vi.mocked(searchApi.getHiddenGems).mockResolvedValue({
      gems: [],
      total: 0,
      filters: {},
      search_time_ms: 0,
    })
    vi.mocked(searchApi.findSimilarAuthors).mockResolvedValue({
      author: '',
      author_book_count: 0,
      author_genres: [],
      similar_authors: [],
      search_time_ms: 0,
    })
  })

  // ==================== Rendering ====================

  describe('Rendering', () => {
    it('should render all search mode buttons', () => {
      render(<SemanticSearch />)

      expect(screen.getByText('AI Search')).toBeInTheDocument()
      expect(screen.getByText('Hybrid')).toBeInTheDocument()
      expect(screen.getByText('Hidden Gems')).toBeInTheDocument()
      expect(screen.getByText('Similar Authors')).toBeInTheDocument()
    })

    it('should render search input', () => {
      render(<SemanticSearch />)

      const input = screen.getByRole('textbox')
      expect(input).toBeInTheDocument()
    })

    it('should render search button', () => {
      render(<SemanticSearch />)

      expect(screen.getByText('Search')).toBeInTheDocument()
    })

    it('should default to hybrid mode', () => {
      render(<SemanticSearch />)

      // Hybrid button should be active (has indigo bg)
      const hybridButton = screen.getByText('Hybrid')
      expect(hybridButton.closest('button')).toHaveClass('bg-lsc-rose')
    })
  })

  // ==================== Mode Switching ====================

  describe('Mode Switching', () => {
    it('should switch to AI Search mode', async () => {
      render(<SemanticSearch />)

      await user.click(screen.getByText('AI Search'))

      const aiButton = screen.getByText('AI Search')
      expect(aiButton.closest('button')).toHaveClass('bg-lsc-rose')
    })

    it('should switch to Hidden Gems mode', async () => {
      render(<SemanticSearch />)

      await user.click(screen.getByText('Hidden Gems'))

      const gemsButton = screen.getByText('Hidden Gems')
      expect(gemsButton.closest('button')).toHaveClass('bg-lsc-rose')
    })

    it('should switch to Similar Authors mode', async () => {
      render(<SemanticSearch />)

      await user.click(screen.getByText('Similar Authors'))

      const authorsButton = screen.getByText('Similar Authors')
      expect(authorsButton.closest('button')).toHaveClass('bg-lsc-rose')
    })

    it('should clear results when switching modes', async () => {
      // First do a search that returns results
      vi.mocked(searchApi.hybridSearch).mockResolvedValue({
        query: 'test',
        total_results: 1,
        merged_results: [{
          id: '1',
          source: 'local',
          source_id: '1',
          title: 'Result Book',
          author: 'Author',
          description: null,
          cover_url: null,
          format: 'book',
          subjects: null,
          is_available: true,
          relevance_score: 0.9,
          similarity_score: 0.9,
          search_confidence: 'high',
          matched_by: 'semantic',
        }],
        search_time_ms: 10,
        semantic_time_ms: 5,
        keyword_time_ms: 5,
        merge_strategy: 'rrf',
        has_more: false,
      })

      render(<SemanticSearch />)

      // Type and search
      const input = screen.getByRole('textbox')
      await user.type(input, 'test')
      await user.click(screen.getByText('Search'))

      await waitFor(() => {
        expect(screen.getByText('Result Book')).toBeInTheDocument()
      })

      // Switch mode should clear
      await user.click(screen.getByText('Hidden Gems'))

      expect(screen.queryByText('Result Book')).not.toBeInTheDocument()
    })
  })

  // ==================== Search Execution ====================

  describe('Search Execution', () => {
    it('should execute hybrid search on button click', async () => {
      render(<SemanticSearch />)

      const input = screen.getByRole('textbox')
      await user.type(input, 'space exploration')
      await user.click(screen.getByText('Search'))

      await waitFor(() => {
        expect(searchApi.hybridSearch).toHaveBeenCalledWith(
          expect.objectContaining({ query: 'space exploration' })
        )
      })
    })

    it('should execute semantic search in AI Search mode', async () => {
      render(<SemanticSearch />)

      await user.click(screen.getByText('AI Search'))

      const input = screen.getByRole('textbox')
      await user.type(input, 'philosophy books')
      await user.click(screen.getByText('Search'))

      await waitFor(() => {
        expect(searchApi.semanticSearch).toHaveBeenCalledWith(
          expect.objectContaining({ query: 'philosophy books' })
        )
      })
    })

    it('should execute hidden gems search', async () => {
      render(<SemanticSearch />)

      await user.click(screen.getByText('Hidden Gems'))

      const input = screen.getByRole('textbox')
      await user.type(input, 'science fiction')
      await user.click(screen.getByText('Search'))

      await waitFor(() => {
        expect(searchApi.getHiddenGems).toHaveBeenCalled()
      })
    })

    it('should execute similar authors search', async () => {
      render(<SemanticSearch />)

      await user.click(screen.getByText('Similar Authors'))

      const input = screen.getByRole('textbox')
      await user.type(input, 'Isaac Asimov')
      await user.click(screen.getByText('Search'))

      await waitFor(() => {
        expect(searchApi.findSimilarAuthors).toHaveBeenCalledWith('Isaac Asimov', 10)
      })
    })

    it('should search on Enter key', async () => {
      render(<SemanticSearch />)

      const input = screen.getByRole('textbox')
      await user.type(input, 'test query{Enter}')

      await waitFor(() => {
        expect(searchApi.hybridSearch).toHaveBeenCalled()
      })
    })

    it('should not search with empty query in semantic mode', async () => {
      render(<SemanticSearch />)

      await user.click(screen.getByText('Search'))

      expect(searchApi.hybridSearch).not.toHaveBeenCalled()
    })
  })

  // ==================== Error Handling ====================

  describe('Error Handling', () => {
    it('should display error message on search failure', async () => {
      vi.mocked(searchApi.hybridSearch).mockRejectedValue(new Error('Search failed'))

      render(<SemanticSearch />)

      const input = screen.getByRole('textbox')
      await user.type(input, 'test')
      await user.click(screen.getByText('Search'))

      await waitFor(() => {
        expect(screen.getByText('Search failed')).toBeInTheDocument()
      })
    })

    it('should clear error when switching modes', async () => {
      vi.mocked(searchApi.hybridSearch).mockRejectedValue(new Error('Search failed'))

      render(<SemanticSearch />)

      const input = screen.getByRole('textbox')
      await user.type(input, 'test')
      await user.click(screen.getByText('Search'))

      await waitFor(() => {
        expect(screen.getByText('Search failed')).toBeInTheDocument()
      })

      await user.click(screen.getByText('AI Search'))

      expect(screen.queryByText('Search failed')).not.toBeInTheDocument()
    })
  })

  // ==================== Result Display ====================

  describe('Result Display', () => {
    it('should display search results', async () => {
      vi.mocked(searchApi.hybridSearch).mockResolvedValue({
        query: 'test',
        total_results: 1,
        merged_results: [{
          id: 'local:1',
          source: 'local',
          source_id: '1',
          title: 'Test Book Title',
          author: 'Test Author Name',
          description: 'A book about testing',
          cover_url: null,
          format: 'book',
          subjects: ['testing'],
          is_available: true,
          relevance_score: 0.9,
          similarity_score: 0.85,
          search_confidence: 'high',
          matched_by: 'semantic',
        }],
        search_time_ms: 50,
        semantic_time_ms: 30,
        keyword_time_ms: 20,
        merge_strategy: 'rrf',
        has_more: false,
      })

      render(<SemanticSearch />)

      const input = screen.getByRole('textbox')
      await user.type(input, 'test')
      await user.click(screen.getByText('Search'))

      await waitFor(() => {
        expect(screen.getByText('Test Book Title')).toBeInTheDocument()
        expect(screen.getByText('Test Author Name')).toBeInTheDocument()
        expect(screen.getByText('A book about testing')).toBeInTheDocument()
        expect(screen.getByText('Available')).toBeInTheDocument()
      })
    })

    it('should show search metadata after search', async () => {
      vi.mocked(searchApi.hybridSearch).mockResolvedValue({
        query: 'test',
        total_results: 5,
        merged_results: [],
        search_time_ms: 42,
        semantic_time_ms: 30,
        keyword_time_ms: 12,
        merge_strategy: 'rrf',
        has_more: false,
      })

      render(<SemanticSearch />)

      const input = screen.getByRole('textbox')
      await user.type(input, 'test')
      await user.click(screen.getByText('Search'))

      await waitFor(() => {
        expect(screen.getByText('42ms')).toBeInTheDocument()
        expect(screen.getByText('5 results')).toBeInTheDocument()
      })
    })

    it('should show empty state when no results', async () => {
      vi.mocked(searchApi.hybridSearch).mockResolvedValue({
        query: 'nothing',
        total_results: 0,
        merged_results: [],
        search_time_ms: 10,
        semantic_time_ms: 5,
        keyword_time_ms: 5,
        merge_strategy: 'rrf',
        has_more: false,
      })

      render(<SemanticSearch />)

      const input = screen.getByRole('textbox')
      await user.type(input, 'nothing')
      await user.click(screen.getByText('Search'))

      await waitFor(() => {
        expect(screen.getByText(/no results found/i)).toBeInTheDocument()
      })
    })

    it('should show checked out status for unavailable items', async () => {
      vi.mocked(searchApi.hybridSearch).mockResolvedValue({
        query: 'test',
        total_results: 1,
        merged_results: [{
          id: 'local:2',
          source: 'local',
          source_id: '2',
          title: 'Checked Out Book',
          author: null,
          description: null,
          cover_url: null,
          format: 'book',
          subjects: null,
          is_available: false,
          relevance_score: 0.7,
          similarity_score: 0.7,
          search_confidence: 'medium',
          matched_by: 'keyword',
        }],
        search_time_ms: 10,
        semantic_time_ms: 5,
        keyword_time_ms: 5,
        merge_strategy: 'rrf',
        has_more: false,
      })

      render(<SemanticSearch />)

      const input = screen.getByRole('textbox')
      await user.type(input, 'test')
      await user.click(screen.getByText('Search'))

      await waitFor(() => {
        expect(screen.getByText('Checked Out')).toBeInTheDocument()
      })
    })
  })

  // ==================== Autocomplete ====================

  describe('Autocomplete', () => {
    it('should trigger autocomplete after typing', async () => {
      vi.mocked(searchApi.autocomplete).mockResolvedValue({
        query: 'har',
        suggestions: [{
          id: 'local:1',
          title: 'Harry Potter',
          author: 'J.K. Rowling',
          format: 'book',
          source: 'local',
          cover_url: null,
          match_type: 'prefix',
          similarity_score: 1.0,
        }],
        search_time_ms: 5,
        total_suggestions: 1,
        strategy: 'trigram+prefix',
      })

      render(<SemanticSearch />)

      const input = screen.getByRole('textbox')
      await user.type(input, 'har')

      // Wait for debounced autocomplete
      await waitFor(() => {
        expect(searchApi.autocomplete).toHaveBeenCalledWith(
          expect.objectContaining({ query: 'har' })
        )
      }, { timeout: 500 })
    })

    it('should not trigger autocomplete for single character', async () => {
      render(<SemanticSearch />)

      const input = screen.getByRole('textbox')
      await user.type(input, 'h')

      // Wait a bit and verify autocomplete was not called
      await new Promise(resolve => setTimeout(resolve, 300))
      expect(searchApi.autocomplete).not.toHaveBeenCalled()
    })
  })
})
