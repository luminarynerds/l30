/**
 * RegisterPage Tests
 *
 * Tests for registration page including:
 * - Form validation
 * - Registration submission
 * - Error handling
 * - Password strength validation
 * - Terms acceptance
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '../utils/test-utils'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import RegisterPage from '@/pages/RegisterPage'
import { mockUser } from '../utils/mock-helpers'

// Mock the auth context
const mockRegister = vi.fn()
const mockUseAuth = {
  register: mockRegister,
  login: vi.fn(),
  user: null,
  token: null,
  isLoading: false,
  isAuthenticated: false,
  logout: vi.fn(),
  updateProfile: vi.fn(),
  refreshUser: vi.fn(),
}

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth,
}))

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const renderRegisterPage = () => {
    return render(
      <MemoryRouter initialEntries={['/register']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/account" element={<div>Account Page</div>} />
        </Routes>
      </MemoryRouter>
    )
  }

  describe('Initial Render', () => {
    it('should render registration page with title', () => {
      renderRegisterPage()

      expect(screen.getByText(/Create Account/i)).toBeInTheDocument()
      expect(
        screen.getByText(/Join the L\/30 Community Library/i)
      ).toBeInTheDocument()
    })

    it('should render all form fields', () => {
      renderRegisterPage()

      expect(screen.getByLabelText(/First Name/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Last Name/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Email/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Confirm Password/i)).toBeInTheDocument()
    })

    it('should have a submit button', () => {
      renderRegisterPage()

      expect(screen.getByRole('button', { name: /Create Account/i })).toBeInTheDocument()
    })

    it('should have terms and conditions checkbox', () => {
      renderRegisterPage()

      expect(
        screen.getByRole('checkbox', { name: /I agree to the Terms/i })
      ).toBeInTheDocument()
    })
  })

  describe('Form Validation', () => {
    it('should validate required fields', async () => {
      const user = userEvent.setup()
      renderRegisterPage()

      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      await waitFor(() => {
        expect(screen.getByText(/First name is required/i)).toBeInTheDocument()
        expect(screen.getByText(/Last name is required/i)).toBeInTheDocument()
        expect(screen.getByText(/Email is required/i)).toBeInTheDocument()
      })

      expect(mockRegister).not.toHaveBeenCalled()
    })

    it('should validate email format', async () => {
      const user = userEvent.setup()
      renderRegisterPage()

      await user.type(screen.getByLabelText(/Email/i), 'invalid-email')
      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      await waitFor(() => {
        expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument()
      })
    })

    it('should validate password length', async () => {
      const user = userEvent.setup()
      renderRegisterPage()

      await user.type(screen.getByLabelText(/^Password$/i), 'short')
      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      await waitFor(() => {
        expect(
          screen.getByText(/Password must be at least 8 characters/i)
        ).toBeInTheDocument()
      })
    })

    it('should validate password confirmation matches', async () => {
      const user = userEvent.setup()
      renderRegisterPage()

      await user.type(screen.getByLabelText(/^Password$/i), 'password123')
      await user.type(screen.getByLabelText(/Confirm Password/i), 'different123')
      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      await waitFor(() => {
        expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument()
      })
    })

    it('should require terms acceptance', async () => {
      const user = userEvent.setup()
      renderRegisterPage()

      await user.type(screen.getByLabelText(/First Name/i), 'Test')
      await user.type(screen.getByLabelText(/Last Name/i), 'User')
      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/^Password$/i), 'password123')
      await user.type(screen.getByLabelText(/Confirm Password/i), 'password123')

      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      await waitFor(() => {
        expect(
          screen.getByText(/You must accept the terms and conditions/i)
        ).toBeInTheDocument()
      })
    })
  })

  describe('Password Strength', () => {
    it('should show password strength indicator', async () => {
      const user = userEvent.setup()
      renderRegisterPage()

      await user.type(screen.getByLabelText(/^Password$/i), 'weak')

      await waitFor(() => {
        expect(screen.getByText(/Weak/i)).toBeInTheDocument()
      })
    })

    it('should show strong password indicator', async () => {
      const user = userEvent.setup()
      renderRegisterPage()

      await user.type(screen.getByLabelText(/^Password$/i), 'StrongP@ssw0rd!')

      await waitFor(() => {
        expect(screen.getByText(/Strong/i)).toBeInTheDocument()
      })
    })
  })

  describe('Successful Registration', () => {
    it('should register with valid data', async () => {
      const user = userEvent.setup()
      mockRegister.mockResolvedValue(mockUser)

      renderRegisterPage()

      await user.type(screen.getByLabelText(/First Name/i), 'Test')
      await user.type(screen.getByLabelText(/Last Name/i), 'User')
      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/^Password$/i), 'password123')
      await user.type(screen.getByLabelText(/Confirm Password/i), 'password123')
      await user.click(screen.getByRole('checkbox', { name: /I agree to the Terms/i }))

      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      await waitFor(() => {
        expect(mockRegister).toHaveBeenCalledWith({
          first_name: 'Test',
          last_name: 'User',
          email: 'test@example.com',
          password: 'password123',
        })
      })
    })

    it('should navigate to account page after successful registration', async () => {
      const user = userEvent.setup()
      mockRegister.mockResolvedValue(mockUser)

      renderRegisterPage()

      await user.type(screen.getByLabelText(/First Name/i), 'Test')
      await user.type(screen.getByLabelText(/Last Name/i), 'User')
      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/^Password$/i), 'password123')
      await user.type(screen.getByLabelText(/Confirm Password/i), 'password123')
      await user.click(screen.getByRole('checkbox', { name: /I agree to the Terms/i }))

      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      await waitFor(() => {
        expect(screen.getByText('Account Page')).toBeInTheDocument()
      })
    })
  })

  describe('Error Handling', () => {
    it('should display error when registration fails', async () => {
      const user = userEvent.setup()
      mockRegister.mockRejectedValue(new Error('Email already exists'))

      renderRegisterPage()

      await user.type(screen.getByLabelText(/First Name/i), 'Test')
      await user.type(screen.getByLabelText(/Last Name/i), 'User')
      await user.type(screen.getByLabelText(/Email/i), 'existing@example.com')
      await user.type(screen.getByLabelText(/^Password$/i), 'password123')
      await user.type(screen.getByLabelText(/Confirm Password/i), 'password123')
      await user.click(screen.getByRole('checkbox', { name: /I agree to the Terms/i }))

      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      await waitFor(() => {
        expect(screen.getByText(/Email already exists/i)).toBeInTheDocument()
      })
    })

    it('should display generic error for unexpected failures', async () => {
      const user = userEvent.setup()
      mockRegister.mockRejectedValue(new Error('Network error'))

      renderRegisterPage()

      await user.type(screen.getByLabelText(/First Name/i), 'Test')
      await user.type(screen.getByLabelText(/Last Name/i), 'User')
      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/^Password$/i), 'password123')
      await user.type(screen.getByLabelText(/Confirm Password/i), 'password123')
      await user.click(screen.getByRole('checkbox', { name: /I agree to the Terms/i }))

      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      await waitFor(() => {
        expect(screen.getByText(/Network error/i)).toBeInTheDocument()
      })
    })
  })

  describe('Loading State', () => {
    it('should disable form during registration', async () => {
      const user = userEvent.setup()
      mockRegister.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)))

      renderRegisterPage()

      await user.type(screen.getByLabelText(/First Name/i), 'Test')
      await user.type(screen.getByLabelText(/Last Name/i), 'User')
      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')
      await user.type(screen.getByLabelText(/^Password$/i), 'password123')
      await user.type(screen.getByLabelText(/Confirm Password/i), 'password123')
      await user.click(screen.getByRole('checkbox', { name: /I agree to the Terms/i }))

      const submitButton = screen.getByRole('button', { name: /Create Account/i })
      await user.click(submitButton)

      expect(submitButton).toBeDisabled()
    })
  })

  describe('Password Visibility Toggle', () => {
    it('should toggle password visibility', async () => {
      const user = userEvent.setup()
      renderRegisterPage()

      const passwordInput = screen.getByLabelText(/^Password$/i)
      expect(passwordInput).toHaveAttribute('type', 'password')

      const toggleButton = screen.getByRole('button', { name: /Show password/i })
      await user.click(toggleButton)

      expect(passwordInput).toHaveAttribute('type', 'text')

      await user.click(toggleButton)
      expect(passwordInput).toHaveAttribute('type', 'password')
    })
  })

  describe('Navigation Links', () => {
    it('should have link to login page', () => {
      renderRegisterPage()

      const loginLink = screen.getByRole('link', { name: /Sign in/i })
      expect(loginLink).toBeInTheDocument()
      expect(loginLink).toHaveAttribute('href', '/login')
    })
  })

  describe('Accessibility', () => {
    it('should have proper form labels', () => {
      renderRegisterPage()

      expect(screen.getByLabelText(/First Name/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Last Name/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Email/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/^Password$/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Confirm Password/i)).toBeInTheDocument()
    })

    it('should associate error messages with inputs', async () => {
      const user = userEvent.setup()
      renderRegisterPage()

      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      await waitFor(() => {
        const firstNameInput = screen.getByLabelText(/First Name/i)
        expect(firstNameInput).toHaveAccessibleDescription()
      })
    })

    it('should have accessible terms checkbox', () => {
      renderRegisterPage()

      const checkbox = screen.getByRole('checkbox', { name: /I agree to the Terms/i })
      expect(checkbox).toBeInTheDocument()
      expect(checkbox).toHaveAccessibleName()
    })
  })

  describe('Optional Fields', () => {
    it('should allow registration with optional phone number', async () => {
      const user = userEvent.setup()
      mockRegister.mockResolvedValue(mockUser)

      renderRegisterPage()

      await user.type(screen.getByLabelText(/First Name/i), 'Test')
      await user.type(screen.getByLabelText(/Last Name/i), 'User')
      await user.type(screen.getByLabelText(/Email/i), 'test@example.com')

      const phoneInput = screen.queryByLabelText(/Phone/i)
      if (phoneInput) {
        await user.type(phoneInput, '123-456-7890')
      }

      await user.type(screen.getByLabelText(/^Password$/i), 'password123')
      await user.type(screen.getByLabelText(/Confirm Password/i), 'password123')
      await user.click(screen.getByRole('checkbox', { name: /I agree to the Terms/i }))

      await user.click(screen.getByRole('button', { name: /Create Account/i }))

      await waitFor(() => {
        expect(mockRegister).toHaveBeenCalled()
      })
    })
  })
})
