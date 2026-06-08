/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('@/contexts/OrganizationFeaturesContext', () => ({
  useOrganizationFeatures: () => ({
    features: {}, loading: false, isFeatureEnabled: () => true, fetchFeatures: vi.fn(),
  }),
}))

import { useAuth } from '@/contexts/AuthContext'
import { clearUIStateCache } from '@/hooks/usePersistedState'
import { UnifiedStaffSidebar } from '../UnifiedStaffSidebar'
import { DEFAULT_FAVORITES_BY_ROLE } from '../staffSidebarMenu'

const renderSidebar = () => render(
  <MemoryRouter initialEntries={['/staff']}><UnifiedStaffSidebar /></MemoryRouter>,
)

const setRole = (role: string) => {
  vi.mocked(useAuth).mockReturnValue({
    user: { id: 1, role, is_board_member: false } as any,
    token: 't', isLoading: false, isAuthenticated: true,
  } as any)
}

const store = new Map<string, string>()
beforeEach(() => {
  store.clear(); clearUIStateCache()
  vi.mocked(localStorage.getItem).mockImplementation((k) => store.get(k) ?? null)
  vi.mocked(localStorage.setItem).mockImplementation((k, v) => { store.set(k, v) })
  vi.mocked(localStorage.removeItem).mockImplementation((k) => { store.delete(k) })
})

describe('UnifiedStaffSidebar favorites seeding', () => {
  it('seeds the role default favorites into localStorage on first mount', async () => {
    setRole('staff')
    renderSidebar()
    await waitFor(() => {
      const raw = store.get('staff-sidebar-favorites-staff')
      expect(raw).toBeTruthy()
      expect(JSON.parse(raw as string)).toEqual(DEFAULT_FAVORITES_BY_ROLE.staff)
    })
  })
})
