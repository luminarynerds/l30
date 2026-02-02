/**
 * OrganizationFeaturesContext Tests
 *
 * Tests for organization features context including:
 * - Feature loading from API
 * - Error handling with fallback defaults
 * - Feature flag checking
 * - Refetch functionality
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { ReactNode } from 'react'
import {
  OrganizationFeaturesProvider,
  useOrganizationFeatures,
} from '@/contexts/OrganizationFeaturesContext'
import api from '@/services/api'
import { mockOrganizationFeatures } from '../utils/mock-helpers'

// Mock the API module
vi.mock('@/services/api', () => ({
  default: {
    get: vi.fn(),
  },
}))

describe('OrganizationFeaturesContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrapper = ({ children }: { children: ReactNode }) => (
    <OrganizationFeaturesProvider>{children}</OrganizationFeaturesProvider>
  )

  describe('Initial Loading', () => {
    it('should start in loading state', () => {
      vi.mocked(api.get).mockImplementation(() => new Promise(() => {})) // Never resolves

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      expect(result.current.loading).toBe(true)
      expect(result.current.features).toBeNull()
      expect(result.current.error).toBeNull()
    })

    it('should fetch organization features on mount', async () => {
      vi.mocked(api.get).mockResolvedValue(mockOrganizationFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      expect(api.get).toHaveBeenCalledWith('/api/v1/organization-features')
      expect(result.current.features).toEqual(mockOrganizationFeatures)
      expect(result.current.error).toBeNull()
    })
  })

  describe('Successful Feature Loading', () => {
    it('should load features successfully', async () => {
      vi.mocked(api.get).mockResolvedValue(mockOrganizationFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.features).toEqual(mockOrganizationFeatures)
        expect(result.current.loading).toBe(false)
      })
    })

    it('should expose all feature flags', async () => {
      vi.mocked(api.get).mockResolvedValue(mockOrganizationFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.features?.gamification_enabled).toBe(true)
        expect(result.current.features?.reading_programs_enabled).toBe(true)
        expect(result.current.features?.board_features_enabled).toBe(true)
        expect(result.current.features?.training_modules_enabled).toBe(true)
      })
    })

    it('should expose configuration arrays', async () => {
      vi.mocked(api.get).mockResolvedValue(mockOrganizationFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.features?.enabled_focus_modes).toEqual([
          'deep_dive',
          'pomodoro',
        ])
        expect(result.current.features?.enabled_themes).toContain('light')
        expect(result.current.features?.enabled_fonts).toContain('dyslexic')
      })
    })

    it('should expose numeric limits', async () => {
      vi.mocked(api.get).mockResolvedValue(mockOrganizationFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.features?.max_holds_per_patron).toBe(10)
        expect(result.current.features?.max_checkouts_per_patron).toBe(5)
        expect(result.current.features?.default_daily_goal_minutes).toBe(30)
      })
    })
  })

  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      const error = new Error('Network error')
      vi.mocked(api.get).mockRejectedValue(error)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      expect(result.current.error).toBeTruthy()
    })

    it('should provide default features on error', async () => {
      vi.mocked(api.get).mockRejectedValue(new Error('Network error'))

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.features).not.toBeNull()
      })

      // Should have default features enabled
      expect(result.current.features?.gamification_enabled).toBe(true)
      expect(result.current.features?.patron_portal_enabled).toBe(true)
      expect(result.current.features?.max_holds_per_patron).toBe(10)
    })

    it('should continue working even if API fails', async () => {
      vi.mocked(api.get).mockRejectedValue(new Error('Network error'))

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      // Should be able to check features even with defaults
      expect(result.current.isFeatureEnabled('gamification_enabled')).toBe(true)
    })
  })

  describe('Feature Checking', () => {
    it('should check if boolean features are enabled', async () => {
      vi.mocked(api.get).mockResolvedValue(mockOrganizationFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      expect(result.current.isFeatureEnabled('gamification_enabled')).toBe(true)
      expect(result.current.isFeatureEnabled('reading_programs_enabled')).toBe(true)
    })

    it('should return false for disabled features', async () => {
      const disabledFeatures = {
        ...mockOrganizationFeatures,
        gamification_enabled: false,
      }
      vi.mocked(api.get).mockResolvedValue(disabledFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      expect(result.current.isFeatureEnabled('gamification_enabled')).toBe(false)
    })

    it('should return false for non-boolean features', async () => {
      vi.mocked(api.get).mockResolvedValue(mockOrganizationFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      // max_holds_per_patron is a number, not boolean
      expect(result.current.isFeatureEnabled('max_holds_per_patron' as unknown as keyof typeof mockOrganizationFeatures)).toBe(false)
    })

    it('should return false when features not loaded', () => {
      vi.mocked(api.get).mockImplementation(() => new Promise(() => {}))

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      expect(result.current.isFeatureEnabled('gamification_enabled')).toBe(false)
    })
  })

  describe('Refetch Functionality', () => {
    it('should refetch features when refetch is called', async () => {
      vi.mocked(api.get).mockResolvedValue(mockOrganizationFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      expect(api.get).toHaveBeenCalledTimes(1)

      // Refetch with updated features
      const updatedFeatures = {
        ...mockOrganizationFeatures,
        gamification_enabled: false,
      }
      vi.mocked(api.get).mockResolvedValue(updatedFeatures)

      await act(async () => {
        await result.current.refetch()
      })

      await waitFor(() => {
        expect(api.get).toHaveBeenCalledTimes(2)
        expect(result.current.features?.gamification_enabled).toBe(false)
      })
    })

    it('should set loading state during refetch', async () => {
      vi.mocked(api.get).mockResolvedValue(mockOrganizationFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.loading).toBe(false)
      })

      // Start refetch but don't await
      const refetchPromise = act(async () => {
        await result.current.refetch()
      })

      // Should be loading
      expect(result.current.loading).toBe(true)

      await refetchPromise
      expect(result.current.loading).toBe(false)
    })

    it('should clear previous errors on successful refetch', async () => {
      // First call fails
      vi.mocked(api.get).mockRejectedValueOnce(new Error('Network error'))

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.error).toBeTruthy()
      })

      // Second call succeeds
      vi.mocked(api.get).mockResolvedValue(mockOrganizationFeatures)

      await act(async () => {
        await result.current.refetch()
      })

      await waitFor(() => {
        expect(result.current.error).toBeNull()
        expect(result.current.features).toEqual(mockOrganizationFeatures)
      })
    })
  })

  describe('Hook Error Handling', () => {
    it('should throw error if used outside provider', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

      expect(() => {
        renderHook(() => useOrganizationFeatures())
      }).toThrow('useOrganizationFeatures must be used within OrganizationFeaturesProvider')

      consoleError.mockRestore()
    })
  })

  describe('Configuration Values', () => {
    it('should expose array configuration values', async () => {
      const customFeatures = {
        ...mockOrganizationFeatures,
        enabled_focus_modes: ['deep_dive', 'pomodoro', 'calm'],
        enabled_themes: ['light', 'dark', 'forest', 'ocean'],
      }
      vi.mocked(api.get).mockResolvedValue(customFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.features?.enabled_focus_modes).toHaveLength(3)
        expect(result.current.features?.enabled_themes).toHaveLength(4)
      })
    })

    it('should handle empty configuration arrays', async () => {
      const emptyArrayFeatures = {
        ...mockOrganizationFeatures,
        enabled_focus_modes: [],
        enabled_themes: [],
        enabled_fonts: [],
      }
      vi.mocked(api.get).mockResolvedValue(emptyArrayFeatures)

      const { result } = renderHook(() => useOrganizationFeatures(), { wrapper })

      await waitFor(() => {
        expect(result.current.features?.enabled_focus_modes).toEqual([])
        expect(result.current.features?.enabled_themes).toEqual([])
      })
    })
  })
})
