import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useBranding, DEFAULT_COLORS, normalizeHex, resolveColors } from '../use-branding'
import { getWhiteLabelByDomain } from '@/api/consortium-api'

vi.mock('@/api/consortium-api', () => ({
  getWhiteLabelByDomain: vi.fn(),
}))

describe('useBranding', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('uses tenant white-label colors when available', async () => {
    vi.mocked(getWhiteLabelByDomain).mockResolvedValue({
      primary_color: '#123456',
      secondary_color: '#abcdef',
      accent_color: '#654321',
      background_color: '#ffffff',
      text_color: '#111111',
    } as any)

    const { result } = renderHook(() => useBranding())

    await waitFor(() => {
      expect(result.current.colors.primary).toBe('#123456')
      expect(result.current.colors.primary_light).toBe('#abcdef')
      expect(result.current.colors.primary_dark).toBe('#654321')
      expect(result.current.colors.text).toBe('#111111')
    })
  })

  it('falls back to defaults when fetch fails', async () => {
    vi.mocked(getWhiteLabelByDomain).mockRejectedValue(new Error('network'))

    const { result } = renderHook(() => useBranding())

    await waitFor(() => {
      expect(result.current.colors).toEqual(DEFAULT_COLORS)
    })
  })
})

describe('branding helpers', () => {
  it('normalizeHex validates and normalizes values', () => {
    expect(normalizeHex('abc123')).toBe('#abc123')
    expect(normalizeHex('#fff')).toBe('#fff')
    expect(normalizeHex('invalid')).toBeNull()
  })

  it('resolveColors maps config values with defaults', () => {
    expect(resolveColors({ primary_color: '123456' } as any).primary).toBe('#123456')
    expect(resolveColors({ primary_color: 'nope' } as any).primary).toBe(DEFAULT_COLORS.primary)
  })
})
