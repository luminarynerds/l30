/**
 * CatalogPage Tests
 *
 * Tests for catalog page including:
 * - Search functionality
 * - Filter controls
 * - Keyboard shortcuts
 * - Results display
 * - Accessibility features (simplified view, TTS)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '../utils/test-utils'
import userEvent from '@testing-library/user-event'
import CatalogPage from '@/pages/CatalogPage'
import { mockCatalogItem, mockAudiobook, mockDVD } from '../utils/mock-helpers'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { API_BASE } from '@/api/types'

// Mock useAccessibility hook
const mockAccessibility = {
  quietMode: false,
  focusMode: false,
  simplifiedView: false,
  reduceMotion: false,
  showImages: true,
  preferPagination: false,
  noFOMO: false,
  announceToScreenReader: vi.fn(),
}

vi.mock('@/features/accessibility/hooks/useAccessibility', () => ({
  useAccessibility: () => mockAccessibility,
}))

// Mock fetch
const mockFetch = vi.fn()
global.fetch = mockFetch

describe('CatalogPage', () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  beforeEach(() => {
    vi.clearAllMocks()
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [],
        total: 0,
        pages: 1,
      }),
    })
  })

  const renderCatalogPage = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <CatalogPage />
      </QueryClientProvider>
    )
  }

  describe('Initial Render', () => {
    it('should render catalog page with title', () => {
      renderCatalogPage()

      expect(screen.getByText('Library Catalog')).toBeInTheDocument()
      expect(
        screen.getByText(/Search our collection of books, audiobooks, DVDs, and more/i)
      ).toBeInTheDocument()
    })

    it('should render search input', () => {
      renderCatalogPage()

      const searchInput = screen.getByPlaceholderText(/Search by title, author, ISBN/i)
      expect(searchInput).toBeInTheDocument()
    })

    it('should render search button', () => {
      renderCatalogPage()

      expect(screen.getByRole('button', { name: /Search/i })).toBeInTheDocument()
    })

    it('should render filters button', () => {
      renderCatalogPage()

      expect(screen.getByRole('button', { name: /Show filters/i })).toBeInTheDocument()
    })

    it('should show keyboard shortcuts hint', () => {
      renderCatalogPage()

      expect(screen.getByText(/Press/i)).toBeInTheDocument()
      expect(screen.getByText(/to search/i)).toBeInTheDocument()
    })
  })

  describe('Search Functionality', () => {
    it('should perform search when form is submitted', async () => {
      const user = userEvent.setup()
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockCatalogItem],
          total: 1,
          pages: 1,
        }),
      })

      renderCatalogPage()

      const searchInput = screen.getByPlaceholderText(/Search by title, author, ISBN/i)
      await user.type(searchInput, 'test book')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining(`${API_BASE}/catalog?q=test+book`)
        )
      })
    })

    it('should display search results', async () => {
      const user = userEvent.setup()
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockCatalogItem, mockAudiobook],
          total: 2,
          pages: 1,
        }),
      })

      renderCatalogPage()

      await user.type(screen.getByPlaceholderText(/Search by title, author, ISBN/i), 'test')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      await waitFor(() => {
        expect(screen.getByText('Test Book')).toBeInTheDocument()
        expect(screen.getByText('Test Audiobook')).toBeInTheDocument()
      })
    })

    it('should show gentle results message', async () => {
      const user = userEvent.setup()
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockCatalogItem],
          total: 1,
          pages: 1,
        }),
      })

      renderCatalogPage()

      await user.type(screen.getByPlaceholderText(/Search by title, author, ISBN/i), 'test')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      await waitFor(() => {
        expect(
          screen.getByText(/Found exactly what you might be looking for!/i)
        ).toBeInTheDocument()
      })
    })

    it('should show no results message', async () => {
      const user = userEvent.setup()
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [],
          total: 0,
          pages: 1,
        }),
      })

      renderCatalogPage()

      await user.type(screen.getByPlaceholderText(/Search by title, author, ISBN/i), 'xyz')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      await waitFor(() => {
        expect(screen.getByText(/No results found/i)).toBeInTheDocument()
      })
    })

    it('should clear search when clear button is clicked', async () => {
      const user = userEvent.setup()
      renderCatalogPage()

      const searchInput = screen.getByPlaceholderText(/Search by title, author, ISBN/i)
      await user.type(searchInput, 'test')

      const clearButton = screen.getByRole('button', { name: /Clear search/i })
      await user.click(clearButton)

      expect(searchInput).toHaveValue('')
    })
  })

  describe('Filter Controls', () => {
    it('should show filter panel when filter button is clicked', async () => {
      const user = userEvent.setup()
      renderCatalogPage()

      await user.click(screen.getByRole('button', { name: /Show filters/i }))

      await waitFor(() => {
        expect(screen.getByLabelText(/Format/i)).toBeInTheDocument()
        expect(screen.getByLabelText(/Availability/i)).toBeInTheDocument()
      })
    })

    it('should hide filter panel when filter button is clicked again', async () => {
      const user = userEvent.setup()
      renderCatalogPage()

      const filterButton = screen.getByRole('button', { name: /Show filters/i })
      await user.click(filterButton)
      await user.click(filterButton)

      expect(screen.queryByLabelText(/Format/i)).not.toBeInTheDocument()
    })

    it('should filter by item type', async () => {
      const user = userEvent.setup()
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockAudiobook],
          total: 1,
          pages: 1,
        }),
      })

      renderCatalogPage()

      await user.click(screen.getByRole('button', { name: /Show filters/i }))
      await user.selectOptions(screen.getByLabelText(/Format/i), 'audiobook')

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('item_type=audiobook')
        )
      })
    })

    it('should filter by availability status', async () => {
      const user = userEvent.setup()
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockCatalogItem],
          total: 1,
          pages: 1,
        }),
      })

      renderCatalogPage()

      await user.click(screen.getByRole('button', { name: /Show filters/i }))
      await user.selectOptions(screen.getByLabelText(/Availability/i), 'available')

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining('status=available'))
      })
    })

    it('should show advanced filters when More options is clicked', async () => {
      const user = userEvent.setup()
      renderCatalogPage()

      await user.click(screen.getByRole('button', { name: /Show filters/i }))
      await user.click(screen.getByRole('button', { name: /More options/i }))

      await waitFor(() => {
        expect(screen.getByLabelText(/Year From/i)).toBeInTheDocument()
        expect(screen.getByLabelText(/Year To/i)).toBeInTheDocument()
        expect(screen.getByLabelText(/Location/i)).toBeInTheDocument()
      })
    })

    it('should display active filter chips', async () => {
      const user = userEvent.setup()
      renderCatalogPage()

      await user.click(screen.getByRole('button', { name: /Show filters/i }))
      await user.selectOptions(screen.getByLabelText(/Format/i), 'book')

      await waitFor(() => {
        expect(screen.getByText('Book')).toBeInTheDocument()
      })
    })

    it('should clear all filters when Clear all is clicked', async () => {
      const user = userEvent.setup()
      renderCatalogPage()

      await user.click(screen.getByRole('button', { name: /Show filters/i }))
      await user.selectOptions(screen.getByLabelText(/Format/i), 'book')

      await waitFor(() => {
        expect(screen.getByText('Book')).toBeInTheDocument()
      })

      await user.click(screen.getByRole('button', { name: /Clear all/i }))

      expect(screen.queryByText('Book')).not.toBeInTheDocument()
    })
  })

  describe('Keyboard Shortcuts', () => {
    it('should focus search input when / key is pressed', async () => {
      const user = userEvent.setup()
      renderCatalogPage()

      const searchInput = screen.getByPlaceholderText(/Search by title, author, ISBN/i)

      await user.keyboard('/')

      expect(searchInput).toHaveFocus()
      expect(mockAccessibility.announceToScreenReader).toHaveBeenCalledWith(
        'Search field focused'
      )
    })

    it('should toggle filters when f key is pressed', async () => {
      const user = userEvent.setup()
      renderCatalogPage()

      await user.keyboard('f')

      await waitFor(() => {
        expect(screen.getByLabelText(/Format/i)).toBeInTheDocument()
      })

      expect(mockAccessibility.announceToScreenReader).toHaveBeenCalledWith('Filters shown')

      await user.keyboard('f')

      expect(mockAccessibility.announceToScreenReader).toHaveBeenCalledWith('Filters hidden')
    })

    it('should toggle simplified view when s key is pressed', async () => {
      const user = userEvent.setup()
      renderCatalogPage()

      await user.keyboard('s')

      expect(mockAccessibility.announceToScreenReader).toHaveBeenCalledWith(
        'Simplified view enabled'
      )
    })

    it('should not trigger shortcuts when typing in input', async () => {
      const user = userEvent.setup()
      renderCatalogPage()

      const searchInput = screen.getByPlaceholderText(/Search by title, author, ISBN/i)
      await user.click(searchInput)
      await user.keyboard('f')

      // Should type 'f' in input, not toggle filters
      expect(searchInput).toHaveValue('f')
      expect(screen.queryByLabelText(/Format/i)).not.toBeInTheDocument()
    })
  })

  describe('Catalog Item Display', () => {
    it('should display item title and author', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockCatalogItem],
          total: 1,
          pages: 1,
        }),
      })

      renderCatalogPage()

      await waitFor(() => {
        expect(screen.getByText('Test Book')).toBeInTheDocument()
        expect(screen.getByText('Test Author')).toBeInTheDocument()
      })
    })

    it('should display format badge', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockCatalogItem],
          total: 1,
          pages: 1,
        }),
      })

      renderCatalogPage()

      await waitFor(() => {
        expect(screen.getByText('Book')).toBeInTheDocument()
      })
    })

    it('should display availability status', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockCatalogItem],
          total: 1,
          pages: 1,
        }),
      })

      renderCatalogPage()

      await waitFor(() => {
        expect(screen.getByText('Available')).toBeInTheDocument()
      })
    })

    it('should show reading time estimate for books', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockCatalogItem],
          total: 1,
          pages: 1,
        }),
      })

      renderCatalogPage()

      await waitFor(() => {
        expect(screen.getByText(/read/i)).toBeInTheDocument()
      })
    })

    it('should show sensory warnings for DVDs', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockDVD],
          total: 1,
          pages: 1,
        }),
      })

      renderCatalogPage()

      await waitFor(() => {
        expect(screen.getByText(/Visual:/i)).toBeInTheDocument()
      })
    })
  })

  describe('Simplified View', () => {
    it('should toggle simplified view', async () => {
      const user = userEvent.setup()
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockCatalogItem],
          total: 1,
          pages: 1,
        }),
      })

      renderCatalogPage()

      const simplifiedButton = screen.getByRole('button', { name: /Simplified/i })
      await user.click(simplifiedButton)

      expect(simplifiedButton).toHaveAttribute('aria-pressed', 'true')
    })
  })

  describe('Error Handling', () => {
    it('should display error message when fetch fails', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'))

      renderCatalogPage()

      await waitFor(() => {
        expect(
          screen.getByText(/Unable to load search results right now/i)
        ).toBeInTheDocument()
      })
    })

    it('should show refresh button on error', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'))

      renderCatalogPage()

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Refresh Page/i })).toBeInTheDocument()
      })
    })
  })

  describe('Accessibility', () => {
    it('should announce search results to screen reader', async () => {
      const user = userEvent.setup()
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockCatalogItem],
          total: 1,
          pages: 1,
        }),
      })

      renderCatalogPage()

      await user.type(screen.getByPlaceholderText(/Search by title, author, ISBN/i), 'test')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      await waitFor(() => {
        expect(mockAccessibility.announceToScreenReader).toHaveBeenCalledWith(
          expect.stringContaining('Found exactly what you might be looking for!')
        )
      })
    })

    it('should have proper ARIA labels', () => {
      renderCatalogPage()

      const searchInput = screen.getByPlaceholderText(/Search by title, author, ISBN/i)
      expect(searchInput).toHaveAccessibleName()

      const filterButton = screen.getByRole('button', { name: /Show filters/i })
      expect(filterButton).toHaveAttribute('aria-expanded')
    })
  })

  describe('Pagination', () => {
    it('should show pagination when prefer pagination is enabled', async () => {
      mockAccessibility.preferPagination = true
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [mockCatalogItem],
          total: 50,
          pages: 3,
        }),
      })

      renderCatalogPage()

      await waitFor(() => {
        expect(screen.getByText(/Page 1 of 3/i)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Next page/i })).toBeInTheDocument()
      })

      mockAccessibility.preferPagination = false
    })
  })
})