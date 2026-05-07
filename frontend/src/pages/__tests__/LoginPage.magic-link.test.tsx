/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import LoginPage from '../LoginPage'

const mockLogin = vi.fn()
const mockClearSessionExpired = vi.fn()
const mockNavigate = vi.fn()
const mockForgotPassword = vi.fn()

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    login: mockLogin,
    isAuthenticated: false,
    sessionExpired: false,
    clearSessionExpired: mockClearSessionExpired,
  }),
}))

vi.mock('../../api/api', () => ({
  forgotPassword: (...args: unknown[]) => mockForgotPassword(...args),
}))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

vi.mock('../../i18n/I18nContext', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        'auth.welcomeBack': 'Welcome back',
        'auth.signInToAccount': 'Sign in to your account',
        'auth.email': 'Email',
        'auth.libraryCard': 'Library Card',
        'auth.emailAddress': 'Email address',
        'auth.emailPlaceholder': 'you@example.com',
        'auth.password': 'Password',
        'auth.enterPassword': 'Enter password',
        'auth.loginButton': 'Sign In',
        'auth.signingIn': 'Signing in...',
        'auth.genericLoginError': 'Login failed',
        'auth.dontHaveAccount': "Don't have an account?",
        'auth.createAccountNow': 'Create account now',
        'auth.forgotPassword': 'Forgot password?',
        'auth.needHelp': 'Need help?',
        'auth.contactUs': 'Contact us',
      }
      return translations[key] || key
    },
  }),
}))

function renderLoginPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <LoginPage />
    </MemoryRouter>
  )
}

describe('LoginPage magic link', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows a magic link tab and sends forgot-password request', async () => {
    const user = userEvent.setup()
    mockForgotPassword.mockResolvedValue({ message: 'sent' })

    renderLoginPage()
    await user.click(screen.getByRole('tab', { name: /magic link/i }))
    await user.type(screen.getByLabelText(/email address/i), 'reader@example.com')
    await user.click(screen.getByRole('button', { name: /send magic link/i }))

    await waitFor(() => {
      expect(mockForgotPassword).toHaveBeenCalledWith('reader@example.com')
    })

    expect(screen.getByText(/check your inbox for a magic sign-in link/i)).toBeInTheDocument()
    expect(mockLogin).not.toHaveBeenCalled()
  })
})
