/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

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

const setRole = (role: string) => {
  vi.mocked(useAuth).mockReturnValue({
    user: { id: 1, role, is_board_member: false } as any,
    token: 't', isLoading: false, isAuthenticated: true, sessionExpired: false,
    clearSessionExpired: vi.fn(), login: vi.fn(), register: vi.fn(),
    logout: vi.fn(), refreshUser: vi.fn(),
  } as any)
}

const store = new Map<string, string>()

beforeEach(() => {
  store.clear()
  clearUIStateCache()
  vi.mocked(localStorage.getItem).mockImplementation((k) => store.get(k) ?? null)
  vi.mocked(localStorage.setItem).mockImplementation((k, v) => { store.set(k, v) })
  vi.mocked(localStorage.removeItem).mockImplementation((k) => { store.delete(k) })
  vi.mocked(localStorage.clear).mockImplementation(() => { store.clear() })
})

describe('UnifiedStaffSidebar aria-current', () => {
  it('marks every link to the active path with aria-current="page"', async () => {
    setRole('staff')
    const { container } = render(
      <MemoryRouter initialEntries={['/staff/patrons']}>
        <UnifiedStaffSidebar />
      </MemoryRouter>,
    )
    await waitFor(() => {
      const activeLinks = Array.from(container.querySelectorAll('a[href="/staff/patrons"]'))
      expect(activeLinks.length).toBeGreaterThan(0)
      for (const link of activeLinks) {
        expect(link).toHaveAttribute('aria-current', 'page')
      }
    })
  })

  it('does not mark inactive links with aria-current', async () => {
    setRole('staff')
    const { container } = render(
      <MemoryRouter initialEntries={['/staff/patrons']}>
        <UnifiedStaffSidebar />
      </MemoryRouter>,
    )
    await waitFor(() => {
      const inactiveLinks = Array.from(container.querySelectorAll('a[href="/staff/circulation"]'))
      expect(inactiveLinks.length).toBeGreaterThan(0)
      for (const link of inactiveLinks) {
        expect(link).not.toHaveAttribute('aria-current')
      }
    })
  })
})
