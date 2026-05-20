/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '../../__tests__/utils/test-utils'

const mockRegister = vi.fn()

// Per-file override of the global AuthContext mock (setup.ts) so we can
// observe the args register() is called with. See
// feedback_l30_authcontext_global_mock_override.
vi.mock('@/contexts/AuthContext', async () => {
  const React = await import('react')
  return {
    AuthProvider: ({ children }: { children: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    useAuth: () => ({
      register: mockRegister,
      isLoading: false,
      isAuthenticated: false,
    }),
  }
})

// TurnstileWidget — fire onVerify('test-token') on mount (deferred via
// useEffect to avoid setState-in-render) so the parent submit button
// becomes enabled and the token is in component state.
vi.mock('@/components/TurnstileWidget', async () => {
  const React = await import('react')
  return {
    TurnstileWidget: ({ onVerify }: { onVerify: (t: string) => void }) => {
      React.useEffect(() => onVerify('test-token'), [onVerify])
      return null
    },
  }
})

// Stub the duplicate / address hooks so the form doesn't try real API calls.
vi.mock('@/hooks/useEmailDuplicateCheck', () => ({
  useEmailDuplicateCheck: () => ({ duplicateError: null, duplicateChecking: false }),
}))
vi.mock('@/hooks/useAddressAutocomplete', () => ({
  useAddressAutocomplete: () => ({
    suggestions: [],
    showSuggestions: false,
    setShowSuggestions: vi.fn(),
  }),
}))
vi.mock('@/hooks/useJourneyTracker', () => ({
  useJourneyTracker: () => ({ trackStage: vi.fn() }),
}))

import RegisterPage from '../RegisterPage'

function renderPage() {
  return render(<RegisterPage />)
}

describe('RegisterPage Turnstile wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRegister.mockResolvedValue({ library_card: 'TEMP-XYZ' })
  })

  it('passes the Turnstile token through register() on submit', async () => {
    renderPage()

    // Fill required Step 1 fields and advance to Step 2.
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Ada' } })
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Lovelace' } })
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'ada@example.com' } })
    fireEvent.change(screen.getByLabelText(/create a password/i), { target: { value: 'CorrectHorseBatteryStaple1!' } })

    fireEvent.click(screen.getByRole('button', { name: /^continue$/i }))

    // Submit on Step 2. Turnstile widget mock auto-verifies, enabling the
    // submit button.
    const submitBtn = await screen.findByRole('button', { name: /create account|register/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledTimes(1)
    })
    const arg = mockRegister.mock.calls[0][0]
    expect(arg).toMatchObject({
      email: 'ada@example.com',
      first_name: 'Ada',
      last_name: 'Lovelace',
      turnstile_token: 'test-token',
    })
  })
})
