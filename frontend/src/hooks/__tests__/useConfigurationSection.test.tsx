/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import type { OrganizationFeatures } from '@/api/organization-features-api'
import api from '@/lib/api-client'
import { useConfigurationSection } from '../useConfigurationSection'

vi.mock('@/contexts/OrganizationFeaturesContext', () => ({ useOrganizationFeatures: vi.fn() }))
vi.mock('@/lib/api-client', () => ({ default: { patch: vi.fn() } }))
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }))

type TestConfig = { enabled: boolean; label: string }
const defaults: TestConfig = { enabled: false, label: 'default' }
const featureState = (configuration: Record<string, unknown>) => ({
  configuration,
} as unknown as OrganizationFeatures)

let context: {
  features: OrganizationFeatures | null
  loading: boolean
  refetch: () => Promise<void>
}

beforeEach(() => {
  vi.resetAllMocks()
  context = {
    features: featureState({ settings: defaults }),
    loading: false,
    refetch: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  }
  vi.mocked(useOrganizationFeatures).mockImplementation(() => ({
    ...context,
    isFeatureEnabled: vi.fn().mockReturnValue(true),
  }))
})

describe('useConfigurationSection', () => {
  it('preserves unsaved edits when organization features refresh', async () => {
    const { result, rerender } = renderHook(() => useConfigurationSection('settings', defaults))
    await waitFor(() => expect(result.current.value).toEqual(defaults))

    act(() => { result.current.setField('enabled', true) })
    expect(result.current.dirty).toBe(true)

    context = {
      ...context,
      features: featureState({ settings: { enabled: false, label: 'refreshed' } }),
    }
    rerender()

    expect(result.current.value).toEqual({ enabled: true, label: 'default' })
    expect(result.current.dirty).toBe(true)
  })

  it('hydrates stored values before exposing the section as clean', async () => {
    context = {
      ...context,
      features: featureState({ settings: { enabled: true, label: 'stored' } }),
    }
    const { result } = renderHook(() => useConfigurationSection('settings', defaults))

    await waitFor(() => expect(result.current.value).toEqual({ enabled: true, label: 'stored' }))
    expect(result.current.initialValue).toEqual({ enabled: true, label: 'stored' })
    expect(result.current.dirty).toBe(false)
  })

  it('resets edits to the hydrated baseline', async () => {
    const { result } = renderHook(() => useConfigurationSection('settings', defaults))
    await waitFor(() => expect(result.current.value).toEqual(defaults))
    act(() => { result.current.setField('label', 'edited') })

    act(() => { result.current.reset() })

    expect(result.current.value).toEqual(defaults)
    expect(result.current.dirty).toBe(false)
  })

  it('saves the current value and updates the baseline', async () => {
    vi.mocked(api.patch).mockResolvedValue({ data: {} })
    const { result } = renderHook(() => useConfigurationSection('settings', defaults))
    await waitFor(() => expect(result.current.value).toEqual(defaults))
    act(() => { result.current.setField('enabled', true) })

    await act(async () => { await result.current.save('test save') })

    expect(api.patch).toHaveBeenCalledWith(expect.stringContaining('/organization-features'), expect.objectContaining({
      configuration: expect.objectContaining({ settings: { enabled: true, label: 'default' } }),
      reason: 'test save',
    }))
    expect(result.current.dirty).toBe(false)
  })
})
