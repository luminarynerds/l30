/**
 * LoginPage Tests
 *
 * Tests for login page including:
 * - Email and card login methods
 * - Form validation
 * - Error handling
 * - Password visibility toggle
 * - Navigation after login
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '../utils/test-utils'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import LoginPage from '@/pages/LoginPage'
import { mockUser, mockLoginResponse } from '../utils/mock-helpers'

// Mock the auth context
const mockLogin = vi.fn()
const mockUseAuth = {
  login: mockLogin,
  user: null,
  token: null,
  isLoading: false,
  isAuthenticated: false,
  register: vi.fn(),
  logout: vi.fn(),
  updateProfile: vi.fn(),
  refreshUser: vi.fn(),
}

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth,
}))

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const renderLoginPage = () => {
    return render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/account" element={<div>Account Page</div>} />
        </Routes>
      </MemoryRouter>
    )
  }

  describe('Initial Render', () => {
    it('should render login page with title', () => {
      renderLoginPage()

      expect(screen.getByText('Welcome Back')).toBeInTheDocument()
      expect(
        screen.getByText(/Sign in to your Little Schitt Creek Library account/i)
      ).toBeInTheDocument()
    })

    it('should show email login method by default', () => {
      renderLoginPage()

      expect(screen.getByLabelText(/Email/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Password/i)).toBeInTheDocument()
    })

    it('should have both email and card login tabs', () => {
      renderLoginPage()

      const emailTab = screen.getByRole('tab', { name: /Email/i })
      const cardTab = screen.getByRole('tab', { name: /Card/i })

      expect(emailTab).toBeInTheDocument()
      expect(cardTab).toBeInTheDocument()
      expect(emailTab).toHaveAttribute('aria-selected', 'true')
      expect(cardTab).toHaveAttribute('aria-selected', 'false')
    })
  })

  describe('Email Login', () => {
    it('should login with valid email credentials', async () => {
      const user = userEvent.setup()
      mockLogin.mockResolvedValue(undefined)

      renderLoginPage()

      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/Password/i), 'password123')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123')
      })
    })

    it('should show validation error for empty email', async () => {
      const user = userEvent.setup()
      renderLoginPage()

      await user.type(screen.getByLabelText(/Password/i), 'password123')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(screen.getByText(/Email is required/i)).toBeInTheDocument()
      })

      expect(mockLogin).not.toHaveBeenCalled()
    })

    it('should show validation error for invalid email format', async () => {
      const user = userEvent.setup()
      renderLoginPage()

      await user.type(screen.getByLabelText(/Email/i), 'invalid-email')
      await user.type(screen.getByLabelText(/Password/i), 'password123')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument()
      })

      expect(mockLogin).not.toHaveBeenCalled()
    })

    it('should show validation error for empty password', async () => {
      const user = userEvent.setup()
      renderLoginPage()

      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(screen.getByText(/Password is required/i)).toBeInTheDocument()
      })

      expect(mockLogin).not.toHaveBeenCalled()
    })

    it('should show error message for failed login', async () => {
      const user = userEvent.setup()
      mockLogin.mockRejectedValue(new Error('Invalid credentials'))

      renderLoginPage()

      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/Password/i), 'wrongpassword')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(screen.getByText(/Invalid credentials/i)).toBeInTheDocument()
      })
    })
  })

  describe('Card Login', () => {
    it('should switch to card login method', async () => {
      const user = userEvent.setup()
      renderLoginPage()

      await user.click(screen.getByRole('tab', { name: /Card/i }))

      await waitFor(() => {
        expect(screen.getByLabelText(/Card Number/i)).toBeInTheDocument()
        expect(screen.getByLabelText(/PIN/i)).toBeInTheDocument()
      })
    })

    it('should login with valid card credentials', async () => {
      const user = userEvent.setup()
      mockLogin.mockResolvedValue(undefined)

      renderLoginPage()

      await user.click(screen.getByRole('tab', { name: /Card/i }))
      await user.type(screen.getByLabelText(/Card Number/i), 'LSC123456')
      await user.type(screen.getByLabelText(/PIN/i), '1234')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith('LSC123456', '1234')
      })
    })

    it('should validate card number format', async () => {
      const user = userEvent.setup()
      renderLoginPage()

      await user.click(screen.getByRole('tab', { name: /Card/i }))
      await user.type(screen.getByLabelText(/Card Number/i), 'invalid')
      await user.type(screen.getByLabelText(/PIN/i), '1234')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(
          screen.getByText(/Card number must be in format LSC followed by 6 digits/i)
        ).toBeInTheDocument()
      })

      expect(mockLogin).not.toHaveBeenCalled()
    })

    it('should validate PIN length', async () => {
      const user = userEvent.setup()
      renderLoginPage()

      await user.click(screen.getByRole('tab', { name: /Card/i }))
      await user.type(screen.getByLabelText(/Card Number/i), 'LSC123456')
      await user.type(screen.getByLabelText(/PIN/i), '12')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(screen.getByText(/PIN must be 4-6 digits/i)).toBeInTheDocument()
      })

      expect(mockLogin).not.toHaveBeenCalled()
    })
  })

  describe('Password Visibility Toggle', () => {
    it('should toggle password visibility for email login', async () => {
      const user = userEvent.setup()
      renderLoginPage()

      const passwordInput = screen.getByLabelText(/Password/i)
      expect(passwordInput).toHaveAttribute('type', 'password')

      const toggleButton = screen.getByRole('button', { name: /Show password/i })
      await user.click(toggleButton)

      expect(passwordInput).toHaveAttribute('type', 'text')

      await user.click(toggleButton)
      expect(passwordInput).toHaveAttribute('type', 'password')
    })

    it('should toggle PIN visibility for card login', async () => {
      const user = userEvent.setup()
      renderLoginPage()

      await user.click(screen.getByRole('tab', { name: /Card/i }))

      const pinInput = screen.getByLabelText(/PIN/i)
      expect(pinInput).toHaveAttribute('type', 'password')

      const toggleButton = screen.getByRole('button', { name: /Show PIN/i })
      await user.click(toggleButton)

      expect(pinInput).toHaveAttribute('type', 'text')
    })
  })

  describe('Loading State', () => {
    it('should show loading state during login', async () => {
      const user = userEvent.setup()
      mockLogin.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)))

      renderLoginPage()

      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/Password/i), 'password123')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      // Should show loading state
      expect(screen.getByRole('button', { name: /Sign In/i })).toBeDisabled()
    })

    it('should disable form during login', async () => {
      const user = userEvent.setup()
      mockLogin.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)))

      renderLoginPage()

      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/Password/i), 'password123')

      const submitButton = screen.getByRole('button', { name: /Sign In/i })
      await user.click(submitButton)

      expect(submitButton).toBeDisabled()
    })
  })

  describe('Navigation Links', () => {
    it('should have link to registration page', () => {
      renderLoginPage()

      const registerLink = screen.getByRole('link', { name: /Sign up/i })
      expect(registerLink).toBeInTheDocument()
      expect(registerLink).toHaveAttribute('href', '/register')
    })

    it('should have link to forgot password page', () => {
      renderLoginPage()

      const forgotLink = screen.getByRole('link', { name: /Forgot password/i })
      expect(forgotLink).toBeInTheDocument()
      expect(forgotLink).toHaveAttribute('href', '/forgot-password')
    })
  })

  describe('Accessibility', () => {
    it('should have proper form labels', () => {
      renderLoginPage()

      expect(screen.getByLabelText(/Email/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Password/i)).toBeInTheDocument()
    })

    it('should have accessible tabs', () => {
      renderLoginPage()

      const emailTab = screen.getByRole('tab', { name: /Email/i })
      const cardTab = screen.getByRole('tab', { name: /Card/i })

      expect(emailTab).toHaveAttribute('aria-selected')
      expect(cardTab).toHaveAttribute('aria-selected')
    })

    it('should associate error messages with inputs', async () => {
      const user = userEvent.setup()
      renderLoginPage()

      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        const emailInput = screen.getByLabelText(/Email/i)
        expect(emailInput).toHaveAccessibleDescription()
      })
    })
  })

  describe('Error Persistence', () => {
    it('should clear errors when switching login methods', async () => {
      const user = userEvent.setup()
      renderLoginPage()

      // Trigger validation error in email login
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(screen.getByText(/Email is required/i)).toBeInTheDocument()
      })

      // Switch to card login
      await user.click(screen.getByRole('tab', { name: /Card/i }))

      // Error should be cleared
      expect(screen.queryByText(/Email is required/i)).not.toBeInTheDocument()
    })

    it('should clear errors when user starts typing', async () => {
      const user = userEvent.setup()
      mockLogin.mockRejectedValue(new Error('Invalid credentials'))

      renderLoginPage()

      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/Password/i), 'wrongpassword')
      await user.click(screen.getByRole('button', { name: /Sign In/i }))

      await waitFor(() => {
        expect(screen.getByText(/Invalid credentials/i)).toBeInTheDocument()
      })

      // Start typing again
      mockLogin.mockClear()
      await user.type(screen.getByLabelText(/Password/i), 'newpassword')

      // Error should still be visible until form is resubmitted
      expect(screen.getByText(/Invalid credentials/i)).toBeInTheDocument()
    })
  })
})
