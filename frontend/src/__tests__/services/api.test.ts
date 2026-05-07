/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * API Service Tests
 *
 * Tests for API helper functions including:
 * - GET, POST, PUT, DELETE requests
 * - Authentication token handling
 * - Error handling
 * - Response parsing
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@/lib/api-client'
import * as tokenStore from '@/utils/tokenStore'

// Mock token store
vi.mock('@/utils/tokenStore', () => ({
  getAccessToken: vi.fn(),
  setAccessToken: vi.fn(),
  clearAccessToken: vi.fn(),
}))

// Mock fetch
const mockFetch = vi.fn()
global.fetch = mockFetch

describe('API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('GET Requests', () => {
    it('should make GET request without token', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue(null)
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: 'test' }),
      })

      await api.get('/api/test')

      expect(mockFetch).toHaveBeenCalledWith('/api/test', {
        headers: {},
      })
    })

    it('should make GET request with token', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('test-token')
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: 'test' }),
      })

      await api.get('/api/test')

      expect(mockFetch).toHaveBeenCalledWith('/api/test', {
        headers: { Authorization: 'Bearer test-token' },
      })
    })

    it('should return parsed JSON response', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue(null)
      const mockData = { id: 1, name: 'Test' }
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => mockData,
      })

      const result = await api.get('/api/test')

      expect(result).toEqual(mockData)
    })

    it('should throw error on failed request', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue(null)
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ detail: 'Not found' }),
      })

      await expect(api.get('/api/test')).rejects.toEqual({
        status: 404,
        message: 'Not found',
      })
    })

    it('should handle malformed error responses', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue(null)
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error('Invalid JSON')
        },
      })

      await expect(api.get('/api/test')).rejects.toEqual({
        status: 500,
        message: 'Request failed',
      })
    })
  })

  describe('POST Requests', () => {
    it('should make POST request with data', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('test-token')
      const postData = { name: 'Test', value: 123 }
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ id: 1, ...postData }),
      })

      await api.post('/api/test', postData)

      expect(mockFetch).toHaveBeenCalledWith('/api/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: JSON.stringify(postData),
      })
    })

    it('should make POST request without data', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('test-token')
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      })

      await api.post('/api/test')

      expect(mockFetch).toHaveBeenCalledWith('/api/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: null,
      })
    })

    it('should handle POST errors', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('test-token')
      mockFetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ detail: 'Invalid data' }),
      })

      await expect(api.post('/api/test', { bad: 'data' })).rejects.toEqual({
        status: 400,
        message: 'Invalid data',
      })
    })
  })

  describe('PUT Requests', () => {
    it('should make PUT request with data', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('test-token')
      const updateData = { name: 'Updated' }
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ id: 1, ...updateData }),
      })

      await api.put('/api/test/1', updateData)

      expect(mockFetch).toHaveBeenCalledWith('/api/test/1', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer test-token',
        },
        body: JSON.stringify(updateData),
      })
    })

    it('should handle PUT errors', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('test-token')
      mockFetch.mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ detail: 'Forbidden' }),
      })

      await expect(api.put('/api/test/1', { name: 'Updated' })).rejects.toEqual({
        status: 403,
        message: 'Forbidden',
      })
    })
  })

  describe('DELETE Requests', () => {
    it('should make DELETE request', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('test-token')
      mockFetch.mockResolvedValue({
        ok: true,
        status: 204,
      })

      const result = await api.delete('/api/test/1')

      expect(mockFetch).toHaveBeenCalledWith('/api/test/1', {
        method: 'DELETE',
        headers: { Authorization: 'Bearer test-token' },
      })
      expect(result).toBeNull()
    })

    it('should return JSON for non-204 responses', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('test-token')
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ message: 'Deleted' }),
      })

      const result = await api.delete('/api/test/1')

      expect(result).toEqual({ message: 'Deleted' })
    })

    it('should handle DELETE errors', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('test-token')
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ detail: 'Not found' }),
      })

      await expect(api.delete('/api/test/1')).rejects.toEqual({
        status: 404,
        message: 'Not found',
      })
    })
  })

  describe('Authentication', () => {
    it('should include Bearer token in all authenticated requests', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('test-token-123')
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({}),
      })

      await api.get('/api/test')
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: { Authorization: 'Bearer test-token-123' },
        })
      )

      await api.post('/api/test', {})
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer test-token-123',
          }),
        })
      )

      await api.put('/api/test', {})
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer test-token-123',
          }),
        })
      )

      await api.delete('/api/test')
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: { Authorization: 'Bearer test-token-123' },
        })
      )
    })

    it('should not include Authorization header when no token', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue(null)
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({}),
      })

      await api.get('/api/public')

      expect(mockFetch).toHaveBeenCalledWith('/api/public', {
        headers: {},
      })
    })
  })

  describe('Error Response Handling', () => {
    it('should handle 401 Unauthorized', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('expired-token')
      mockFetch.mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ detail: 'Unauthorized' }),
      })

      await expect(api.get('/api/protected')).rejects.toEqual({
        status: 401,
        message: 'Unauthorized',
      })
    })

    it('should handle 403 Forbidden', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue('test-token')
      mockFetch.mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ detail: 'Forbidden' }),
      })

      await expect(api.get('/api/admin')).rejects.toEqual({
        status: 403,
        message: 'Forbidden',
      })
    })

    it('should handle 500 Server Error', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue(null)
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ detail: 'Internal server error' }),
      })

      await expect(api.get('/api/test')).rejects.toEqual({
        status: 500,
        message: 'Internal server error',
      })
    })

    it('should handle network errors', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue(null)
      mockFetch.mockRejectedValue(new Error('Network error'))

      await expect(api.get('/api/test')).rejects.toThrow('Network error')
    })
  })

  describe('Response Parsing', () => {
    it('should parse JSON responses correctly', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue(null)

      const testCases = [
        { input: { id: 1 }, expected: { id: 1 } },
        { input: [], expected: [] },
        { input: { nested: { data: [1, 2, 3] } }, expected: { nested: { data: [1, 2, 3] } } },
        { input: null, expected: null },
      ]

      for (const { input, expected } of testCases) {
        mockFetch.mockResolvedValue({
          ok: true,
          json: async () => input,
        })

        const result = await api.get('/api/test')
        expect(result).toEqual(expected)
      }
    })
  })

  describe('Content-Type Headers', () => {
    it('should set Content-Type for POST requests', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue(null)
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({}),
      })

      await api.post('/api/test', { data: 'test' })

      expect(mockFetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      )
    })

    it('should set Content-Type for PUT requests', async () => {
      vi.mocked(tokenStore.getAccessToken).mockReturnValue(null)
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({}),
      })

      await api.put('/api/test', { data: 'test' })

      expect(mockFetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
        })
      )
    })
  })
})
