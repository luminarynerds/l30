/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

// Per-file AuthContext override (global mock returns null user)
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}))

vi.mock('@/contexts/OrganizationFeaturesContext', () => ({
  useOrganizationFeatures: () => ({
    features: {},
    loading: false,
    isFeatureEnabled: () => true,
    fetchFeatures: vi.fn(),
  }),
}))

import { useAuth } from '@/contexts/AuthContext'
import { clearUIStateCache } from '@/hooks/usePersistedState'
import { UnifiedStaffSidebar } from '../UnifiedStaffSidebar'
import { DEFAULT_FAVORITES_BY_ROLE } from '../staffSidebarMenu'

const renderSidebar = () => render(
  <MemoryRouter initialEntries={['/staff']}>
    <UnifiedStaffSidebar />
  </MemoryRouter>
)

const setRole = (role: string) => {
  vi.mocked(useAuth).mockReturnValue({
    user: { id: 1, role, is_board_member: false } as any,
    token: 't', isLoading: false, isAuthenticated: true, sessionExpired: false,
    clearSessionExpired: vi.fn(), login: vi.fn(), register: vi.fn(),
    logout: vi.fn(), refreshUser: vi.fn(),
  } as any)
}

// The global test setup mounts a vi.fn()-based localStorage mock that doesn't
// actually store values. Wire up a real in-memory store so these tests can
// observe what usePersistedState writes.
const store = new Map<string, string>()

beforeEach(() => {
  store.clear()
  clearUIStateCache()
  vi.mocked(localStorage.getItem).mockClear()
  vi.mocked(localStorage.setItem).mockClear()
  vi.mocked(localStorage.removeItem).mockClear()
  vi.mocked(localStorage.clear).mockClear()
  vi.mocked(localStorage.getItem).mockImplementation((k) => store.get(k) ?? null)
  vi.mocked(localStorage.setItem).mockImplementation((k, v) => { store.set(k, v) })
  vi.mocked(localStorage.removeItem).mockImplementation((k) => { store.delete(k) })
  vi.mocked(localStorage.clear).mockImplementation(() => { store.clear() })
})

const readSeeded = (): boolean => JSON.parse(store.get('staff-sidebar-favorites-seeded') || 'false')

describe('UnifiedStaffSidebar default favorites seeder', () => {
  it('seeds defaults when localStorage is fresh', async () => {
    setRole('staff')
    renderSidebar()
    await waitFor(() => expect(readSeeded()).toBe(true))
    // Verify setItem was called with the full defaults at some point during seeding.
    // (A subsequent prune effect may narrow the list if sub-group items are not
    // included in the prune's validPaths scan, so we check call history.)
    const favCalls = vi.mocked(localStorage.setItem).mock.calls
      .filter(([k]) => k === 'staff-sidebar-favorites')
      .map(([, v]) => JSON.parse(v as string))
    expect(favCalls).toContainEqual(DEFAULT_FAVORITES_BY_ROLE.staff)
  })

  it('does not re-seed once the sentinel is set, even if favorites are empty', async () => {
    store.set('staff-sidebar-favorites-seeded', 'true')
    store.set('staff-sidebar-favorites', '[]')
    setRole('staff')
    renderSidebar()
    await waitFor(() => expect(readSeeded()).toBe(true))
    // Seeder must NOT write defaults — check no setItem call wrote the staff defaults
    const favCalls = vi.mocked(localStorage.setItem).mock.calls
      .filter(([k]) => k === 'staff-sidebar-favorites')
      .map(([, v]) => JSON.parse(v as string))
    expect(favCalls).not.toContainEqual(DEFAULT_FAVORITES_BY_ROLE.staff)
  })

  it('writes the sentinel even for roles with no defaults', async () => {
    setRole('unknown_role')
    renderSidebar()
    await waitFor(() => expect(readSeeded()).toBe(true))
    // No defaults for unknown_role — no favorites write from seeder
    const favCalls = vi.mocked(localStorage.setItem).mock.calls
      .filter(([k]) => k === 'staff-sidebar-favorites')
    expect(favCalls).toHaveLength(0)
  })
})
