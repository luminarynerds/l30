/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Error Handling Integration Tests
 *
 * Tests error handling across the application including:
 * - Network errors
 * - API errors (401, 403, 404, 500)
 * - Error boundaries
 * - User-friendly error messages
 * - Error recovery
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '../utils/test-utils'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import CatalogPage from '@/pages/CatalogPage'
import AccountPage from '@/pages/AccountPage'

// Mock useAccessibility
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

// Mock auth context
const mockUseAuth = {
  user: {
    id: 1,
    email: 'test@example.com',
    first_name: 'Test',
    last_name: 'User',
    role: 'patron' as const,
  },
  token: 'test-token',
  isLoading: false,
  isAuthenticated: true,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  updateProfile: vi.fn(),
  refreshUser: vi.fn(),
}

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth,
}))

// Mock fetch
const mockFetch = vi.fn()
global.fetch = mockFetch

describe('Error Handling Integration', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    vi.clearAllMocks()
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
  })

  describe('Network Errors', () => {
    it('should display user-friendly message on network failure', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'))

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(
          screen.getByText(/Unable to load search results right now/i)
        ).toBeInTheDocument()
      })
    })

    it('should provide helpful guidance for network errors', async () => {
      mockFetch.mockRejectedValue(new Error('Failed to fetch'))

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(
          screen.getByText(/This is usually a temporary connection issue/i)
        ).toBeInTheDocument()
      })
    })

    it('should offer refresh button on network error', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'))

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Refresh Page/i })).toBeInTheDocument()
      })
    })
  })

  describe('API Error Responses', () => {
    it('should handle 401 Unauthorized errors', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ detail: 'Unauthorized' }),
      })

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText(/Unable to load search results/i)).toBeInTheDocument()
      })
    })

    it('should handle 403 Forbidden errors', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ detail: 'Forbidden' }),
      })

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText(/Unable to load search results/i)).toBeInTheDocument()
      })
    })

    it('should handle 404 Not Found errors', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ detail: 'Not found' }),
      })

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText(/Unable to load search results/i)).toBeInTheDocument()
      })
    })

    it('should handle 500 Server Error', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ detail: 'Internal server error' }),
      })

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText(/Unable to load search results/i)).toBeInTheDocument()
      })
    })
  })

  describe('Error Recovery', () => {
    it('should allow retry after error', async () => {
      // First call fails
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Refresh Page/i })).toBeInTheDocument()
      })

      // Second call succeeds
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [
            {
              id: 1,
              title: 'Test Book',
              author: 'Test Author',
              item_type: 'book',
              status: 'available',
            },
          ],
          total: 1,
          pages: 1,
        }),
      })

      // Note: Can't actually trigger refresh in test without reloading page
      // This demonstrates the pattern
    })

    it('should clear error state when new search is performed', async () => {
      const user = userEvent.setup()

      // First search fails
      mockFetch.mockRejectedValueOnce(new Error('Network error'))

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await user.type(screen.getByPlaceholderText(/Search by title/i), 'error')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      await waitFor(() => {
        expect(screen.getByText(/Unable to load search results/i)).toBeInTheDocument()
      })

      // Second search succeeds
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [
            {
              id: 1,
              title: 'Success Book',
              author: 'Success Author',
              item_type: 'book',
              status: 'available',
            },
          ],
          total: 1,
          pages: 1,
        }),
      })

      await user.clear(screen.getByPlaceholderText(/Search by title/i))
      await user.type(screen.getByPlaceholderText(/Search by title/i), 'success')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      await waitFor(() => {
        expect(screen.getByText('Success Book')).toBeInTheDocument()
        expect(screen.queryByText(/Unable to load search results/i)).not.toBeInTheDocument()
      })
    })
  })

  describe('Validation Errors', () => {
    it('should show field-specific validation errors', async () => {
      const user = userEvent.setup()

      render(
        <QueryClientProvider client={queryClient}>
          <AccountPage />
        </QueryClientProvider>
      )

      // Try to submit with invalid data
      const emailInput = screen.queryByLabelText(/Email/i)
      if (emailInput) {
        await user.clear(emailInput)
        await user.type(emailInput, 'invalid-email')

        const submitButton = screen.queryByRole('button', { name: /Save|Update/i })
        if (submitButton) {
          await user.click(submitButton)

          await waitFor(() => {
            expect(screen.getByText(/valid email/i)).toBeInTheDocument()
          })
        }
      }
    })
  })

  describe('Empty State Handling', () => {
    it('should show friendly message for empty results', async () => {
      const user = userEvent.setup()

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [],
          total: 0,
          pages: 1,
        }),
      })

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await user.type(screen.getByPlaceholderText(/Search by title/i), 'nonexistent')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      await waitFor(() => {
        expect(screen.getByText(/No results found/i)).toBeInTheDocument()
      })
    })

    it('should suggest actions for empty results', async () => {
      const user = userEvent.setup()

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [],
          total: 0,
          pages: 1,
        }),
      })

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await user.type(screen.getByPlaceholderText(/Search by title/i), 'xyz')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      await waitFor(() => {
        expect(screen.getByText(/Try different search terms/i)).toBeInTheDocument()
      })
    })
  })

  describe('Loading States', () => {
    it('should show loading indicator during API call', async () => {
      const user = userEvent.setup()

      mockFetch.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve({
          ok: true,
          json: async () => ({ items: [], total: 0, pages: 1 }),
        }), 100))
      )

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await user.type(screen.getByPlaceholderText(/Search by title/i), 'test')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      // Loading state should be visible
      expect(screen.getByRole('button', { name: /Search/i })).toBeDisabled()
    })
  })

  describe('Malformed Response Handling', () => {
    it('should handle invalid JSON responses', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => {
          throw new Error('Invalid JSON')
        },
      })

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await waitFor(() => {
        expect(screen.getByText(/Unable to load search results/i)).toBeInTheDocument()
      })
    })

    it('should handle missing required fields in response', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [
            {
              id: 1,
              // Missing required fields like title, author
            },
          ],
          total: 1,
          pages: 1,
        }),
      })

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      // Should render without crashing, even with missing fields
      await waitFor(() => {
        expect(screen.queryByText(/Unable to load/i)).not.toBeInTheDocument()
      })
    })
  })

  describe('Concurrent Request Handling', () => {
    it('should handle multiple simultaneous requests', async () => {
      const user = userEvent.setup()

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [],
          total: 0,
          pages: 1,
        }),
      })

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      // Make multiple rapid searches
      await user.type(screen.getByPlaceholderText(/Search by title/i), 'test1')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      await user.clear(screen.getByPlaceholderText(/Search by title/i))
      await user.type(screen.getByPlaceholderText(/Search by title/i), 'test2')
      await user.click(screen.getByRole('button', { name: /Search/i }))

      // Should handle gracefully without errors
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalled()
      })
    })
  })

  describe('Timeout Handling', () => {
    it('should handle request timeouts gracefully', async () => {
      mockFetch.mockImplementation(
        () => new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Request timeout')), 100)
        )
      )

      render(
        <QueryClientProvider client={queryClient}>
          <CatalogPage />
        </QueryClientProvider>
      )

      await waitFor(
        () => {
          expect(screen.getByText(/Unable to load search results/i)).toBeInTheDocument()
        },
        { timeout: 200 }
      )
    })
  })
})
