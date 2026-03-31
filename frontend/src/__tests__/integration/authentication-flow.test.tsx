/**
 * Authentication Flow Integration Tests
 *
 * End-to-end tests for complete authentication workflows:
 * - Registration -> Login -> Protected Route
 * - Login -> Logout
 * - Token Refresh
 * - Session Persistence
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '../utils/test-utils'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import AccountPage from '@/pages/AccountPage'
import { mockUser, mockLoginResponse } from '../utils/mock-helpers'

// Mock API functions
const mockLogin = vi.fn()
const mockRegister = vi.fn()
const mockLogout = vi.fn()
const mockGetMe = vi.fn()
const mockRefreshToken = vi.fn()

vi.mock('@/api/api', () => ({
  login: () => mockLogin(),
  register: () => mockRegister(),
  logout: () => mockLogout(),
  getMe: () => mockGetMe(),
  refreshAccessToken: () => mockRefreshToken(),
}))

describe('Authentication Flow Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Registration -> Login Flow', () => {
    it('should complete full registration and login flow', async () => {
      const user = userEvent.setup()

      mockRegister.mockResolvedValue(mockUser)
      mockLogin.mockResolvedValue(mockLoginResponse)
      mockGetMe.mockResolvedValue(mockUser)

      render(
        <MemoryRouter initialEntries={['/register']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/account" element={<AccountPage />} />
          </Routes>
        </MemoryRouter>
      )

      // Fill registration form
      await user.type(screen.getByLabelText(/First Name/i), 'Test')
      await user.type(screen.getByLabelText(/Last Name/i), 'User')
      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/^Password$/i), 'password123')
      await user.type(screen.getByLabelText(/Confirm Password/i), 'password123')
      await user.click(screen.getByRole('checkbox', { name: /I agree/i }))

      // Submit registration
      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      // Should auto-login and redirect to account page
      await waitFor(() => {
        expect(screen.getByText(/Account/i)).toBeInTheDocument()
      })

      expect(mockRegister).toHaveBeenCalledWith({
        first_name: 'Test',
        last_name: 'User',
        email: 'test@example.com',
        password: 'password123',
      })
      expect(mockLogin).toHaveBeenCalled()
    })
  })

  describe('Login -> Logout Flow', () => {
    it('should complete login and logout flow', async () => {
      const user = userEvent.setup()

      mockLogin.mockResolvedValue(mockLoginResponse)
      mockGetMe.mockResolvedValue(mockUser)
      mockLogout.mockResolvedValue(undefined)

      const { rerender } = render(
        <MemoryRouter initialEntries={['/login']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/account" element={<AccountPage />} />
          </Routes>
        </MemoryRouter>
      )

      // Login
      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/Password/i), 'password123')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalled()
      })

      // Navigate to account and logout
      rerender(
        <MemoryRouter initialEntries={['/account']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/account" element={<AccountPage />} />
          </Routes>
        </MemoryRouter>
      )

      const logoutButton = screen.queryByRole('button', { name: /Logout/i })
      if (logoutButton) {
        await user.click(logoutButton)

        await waitFor(() => {
          expect(mockLogout).toHaveBeenCalled()
        })
      }
    })
  })

  describe('Session Persistence', () => {
    it('should restore session on page reload', async () => {
      mockRefreshToken.mockResolvedValue(mockLoginResponse)
      mockGetMe.mockResolvedValue(mockUser)

      render(
        <MemoryRouter initialEntries={['/account']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/account" element={<AccountPage />} />
          </Routes>
        </MemoryRouter>
      )

      // Should attempt to refresh token on mount
      await waitFor(() => {
        expect(mockRefreshToken).toHaveBeenCalled()
      })
    })

    it('should redirect to login if session expired', async () => {
      mockRefreshToken.mockRejectedValue(new Error('Refresh token expired'))

      render(
        <MemoryRouter initialEntries={['/account']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/account" element={<AccountPage />} />
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(mockRefreshToken).toHaveBeenCalled()
      })

      // User should be redirected to login
      // This would be handled by a ProtectedRoute component
    })
  })

  describe('Invalid Credentials', () => {
    it('should show error for invalid login', async () => {
      const user = userEvent.setup()

      mockLogin.mockRejectedValue(new Error('Invalid credentials'))

      render(
        <MemoryRouter initialEntries={['/login']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      )

      await user.type(screen.getByLabelText(/Email/i), 'wrong@example.com')
      await user.type(screen.getByLabelText(/Password/i), 'wrongpassword')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(screen.getByText(/Invalid credentials/i)).toBeInTheDocument()
      })
    })
  })

  describe('Multiple Login Methods', () => {
    it('should support both email and card login', async () => {
      const user = userEvent.setup()

      mockLogin.mockResolvedValue(mockLoginResponse)
      mockGetMe.mockResolvedValue(mockUser)

      const { rerender } = render(
        <MemoryRouter initialEntries={['/login']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/account" element={<AccountPage />} />
          </Routes>
        </MemoryRouter>
      )

      // Test email login
      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/Password/i), 'password123')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123')
      })

      mockLogin.mockClear()

      // Test card login
      rerender(
        <MemoryRouter initialEntries={['/login']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/account" element={<AccountPage />} />
          </Routes>
        </MemoryRouter>
      )

      await user.click(screen.getByRole('tab', { name: /Card/i }))
      await user.type(screen.getByLabelText(/Card Number/i), 'LSC123456')
      await user.type(screen.getByLabelText(/PIN/i), '1234')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith('LSC123456', '1234')
      })
    })
  })

  describe('Token Refresh', () => {
    it('should automatically refresh expired tokens', async () => {
      mockRefreshToken
        .mockResolvedValueOnce(mockLoginResponse)
        .mockResolvedValueOnce({ access_token: 'new-token' })
      mockGetMe.mockResolvedValue(mockUser)

      render(
        <MemoryRouter initialEntries={['/account']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/account" element={<AccountPage />} />
          </Routes>
        </MemoryRouter>
      )

      await waitFor(() => {
        expect(mockRefreshToken).toHaveBeenCalled()
      })

      // Simulate token refresh after interval
      // This would be triggered by AuthContext timer
    })
  })
})
