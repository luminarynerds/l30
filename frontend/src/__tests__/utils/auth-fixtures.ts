/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { vi } from 'vitest'
import type { useAuth } from '@/contexts/AuthContext'
import { mockUser } from './mock-helpers'

type AuthState = ReturnType<typeof useAuth>

export function createMockAuth(overrides: Partial<AuthState> = {}): AuthState {
  return {
    user: null,
    token: null,
    isLoading: false,
    isAuthenticated: false,
    sessionExpired: false,
    sessionStartTime: null,
    login: vi.fn<AuthState['login']>().mockResolvedValue(undefined),
    loginWithMagicLink: vi.fn<AuthState['loginWithMagicLink']>().mockResolvedValue(undefined),
    completeLogin: vi.fn<AuthState['completeLogin']>().mockResolvedValue(undefined),
    register: vi.fn<AuthState['register']>().mockResolvedValue({ ...mockUser }),
    logout: vi.fn<AuthState['logout']>().mockResolvedValue(undefined),
    updateProfile: vi.fn<AuthState['updateProfile']>().mockResolvedValue(undefined),
    refreshUser: vi.fn<AuthState['refreshUser']>().mockResolvedValue(undefined),
    clearSessionExpired: vi.fn<AuthState['clearSessionExpired']>(),
    getSessionDuration: vi.fn<AuthState['getSessionDuration']>().mockReturnValue(null),
    ...overrides,
  }
}
