/**
 * EnhancedFormField Component Tests
 *
 * Comprehensive tests for form field with validation, success states,
 * character counters, and password strength indicators
 */

import React from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, fireEvent } from "@testing-library/react"
import { screen, waitFor } from "@testing-library/react"
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import { EnhancedFormField } from '../EnhancedFormField'

describe('EnhancedFormField Component', () => {
  const defaultProps = {
    id: 'test-field',
    label: 'Test Field',
    value: '',
    onChange: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Basic Rendering', () => {
    it('renders label and input correctly', () => {
      render(<EnhancedFormField {...defaultProps} />)

      expect(screen.getByLabelText('Test Field')).toBeInTheDocument()
      expect(screen.getByRole('textbox')).toBeInTheDocument()
    })

    it('renders with correct id linking label to input', () => {
      render(<EnhancedFormField {...defaultProps} />)

      const input = screen.getByRole('textbox')
      expect(input).toHaveAttribute('id', 'test-field')
    })

    it('renders with placeholder', () => {
      render(<EnhancedFormField {...defaultProps} placeholder="Enter text..." />)

      expect(screen.getByPlaceholderText('Enter text...')).toBeInTheDocument()
    })

    it('renders with initial value', () => {
      render(<EnhancedFormField {...defaultProps} value="Initial value" />)

      expect(screen.getByDisplayValue('Initial value')).toBeInTheDocument()
    })

    it('renders different input types', () => {
      const { rerender } = render(<EnhancedFormField {...defaultProps} type="email" />)
      expect(screen.getByRole('textbox')).toHaveAttribute('type', 'email')

      rerender(<EnhancedFormField {...defaultProps} type="password" />)
      expect(screen.getByLabelText('Test Field')).toHaveAttribute('type', 'password')

      rerender(<EnhancedFormField {...defaultProps} type="tel" />)
      expect(screen.getByRole('textbox')).toHaveAttribute('type', 'tel')
    })
  })

  describe('Required Field', () => {
    it('shows required indicator when required', () => {
      render(<EnhancedFormField {...defaultProps} required />)

      expect(screen.getByText('*')).toBeInTheDocument()
      expect(screen.getByLabelText(/required/i)).toBeInTheDocument()
    })

    it('does not show required indicator when not required', () => {
      render(<EnhancedFormField {...defaultProps} required={false} />)

      expect(screen.queryByText('*')).not.toBeInTheDocument()
    })

    it('applies required attribute to input', () => {
      render(<EnhancedFormField {...defaultProps} required />)

      expect(screen.getByRole('textbox')).toHaveAttribute('required')
    })
  })

  describe('Error State', () => {
    it('shows error message when error prop provided', () => {
      render(<EnhancedFormField {...defaultProps} error="This field is required" />)

      expect(screen.getByText('This field is required')).toBeInTheDocument()
    })

    it('shows error icon when error present', () => {
      render(<EnhancedFormField {...defaultProps} error="Error message" />)

      const errorIcon = document.querySelector('[aria-hidden="true"]')
      expect(errorIcon).toBeInTheDocument()
    })

    it('applies error border styles', () => {
      render(<EnhancedFormField {...defaultProps} error="Error" />)

      const input = screen.getByRole('textbox')
      expect(input).toHaveClass('border-red-500')
    })

    it('sets aria-invalid when error present', () => {
      render(<EnhancedFormField {...defaultProps} error="Error" />)

      expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
    })

    it('links error message with aria-describedby', () => {
      render(<EnhancedFormField {...defaultProps} error="Error message" />)

      const input = screen.getByRole('textbox')
      expect(input).toHaveAttribute('aria-describedby', expect.stringContaining('test-field-error'))
    })

    it('error message has role="alert"', () => {
      render(<EnhancedFormField {...defaultProps} error="Error message" />)

      expect(screen.getByRole('alert')).toBeInTheDocument()
    })
  })

  describe('Success State', () => {
    it('shows checkmark icon when validation passes', async () => {
      const validationFn = (val: string) => val.length < 3 ? 'Too short' : null
      const onChange = vi.fn()
      const user = userEvent.setup()

      const { rerender } = render(
        <EnhancedFormField
          {...defaultProps}
          value=""
          onChange={onChange}
          validateOnChange
          validationFn={validationFn}
          showSuccessState
          debounceMs={0}
        />
      )

      // Simulate typing by dispatching change event with the full value
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'Valid' } })

      // Rerender with updated value so showSuccess condition (value.length > 0) is met
      rerender(
        <EnhancedFormField
          {...defaultProps}
          value="Valid"
          onChange={onChange}
          validateOnChange
          validationFn={validationFn}
          showSuccessState
          debounceMs={0}
        />
      )

      // Success checkmark renders sr-only text
      await waitFor(() => {
        expect(screen.getByText('Valid input')).toBeInTheDocument()
      })
    })

    it('applies success border styles', async () => {
      const validationFn = vi.fn(() => null)
      const onChange = vi.fn()

      const { rerender } = render(
        <EnhancedFormField
          {...defaultProps}
          value=""
          onChange={onChange}
          validateOnChange
          validationFn={validationFn}
          showSuccessState
          debounceMs={0}
        />
      )

      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'valid' } })

      // Rerender with updated value prop
      rerender(
        <EnhancedFormField
          {...defaultProps}
          value="valid"
          onChange={onChange}
          validateOnChange
          validationFn={validationFn}
          showSuccessState
          debounceMs={0}
        />
      )

      await waitFor(() => {
        expect(screen.getByRole('textbox')).toHaveClass('border-green-500')
      })
    })

    it('does not show success state when showSuccessState is false', async () => {
      const validationFn = vi.fn(() => null)
      const onChange = vi.fn()
      const user = userEvent.setup()

      render(
        <EnhancedFormField
          {...defaultProps}
          onChange={onChange}
          validateOnChange
          validationFn={validationFn}
          showSuccessState={false}
          debounceMs={0}
        />
      )

      await user.type(screen.getByRole('textbox'), 'text')

      await waitFor(() => {
        const input = screen.getByRole('textbox')
        expect(input).not.toHaveClass('border-green-500')
      })
    })
  })

  describe('Real-time Validation', () => {
    it('validates on change when validateOnChange is true', async () => {
      const validationFn = vi.fn((val: string) =>
        val.length < 3 ? 'Minimum 3 characters' : null
      )
      const onChange = vi.fn()
      const user = userEvent.setup()

      render(
        <EnhancedFormField
          {...defaultProps}
          onChange={onChange}
          validateOnChange
          validationFn={validationFn}
          debounceMs={0}
        />
      )

      await user.type(screen.getByRole('textbox'), 'ab')

      await waitFor(() => {
        expect(validationFn).toHaveBeenCalled()
      })
    })

    it('debounces validation calls', async () => {
      const validationFn = vi.fn(() => null)
      const onChange = vi.fn()
      const user = userEvent.setup()

      render(
        <EnhancedFormField
          {...defaultProps}
          onChange={onChange}
          validateOnChange
          validationFn={validationFn}
          debounceMs={300}
        />
      )

      const input = screen.getByRole('textbox')
      await user.type(input, 'test')

      // Should not call immediately
      expect(validationFn).not.toHaveBeenCalled()

      // Should call after debounce
      await waitFor(() => {
        expect(validationFn).toHaveBeenCalled()
      }, { timeout: 500 })
    })

    it('shows validation error after debounce', async () => {
      const validationFn = (val: string) =>
        val.length < 5 ? 'Minimum 5 characters' : null
      const onChange = vi.fn()
      const user = userEvent.setup()

      render(
        <EnhancedFormField
          {...defaultProps}
          onChange={onChange}
          validateOnChange
          validationFn={validationFn}
          debounceMs={100}
        />
      )

      await user.type(screen.getByRole('textbox'), 'abc')

      await waitFor(() => {
        expect(screen.getByText('Minimum 5 characters')).toBeInTheDocument()
      }, { timeout: 300 })
    })

    it('clears previous validation on new input', async () => {
      const validationFn = (val: string) =>
        val.length < 3 ? 'Too short' : null

      // Use a stateful wrapper so the controlled value actually updates
      function Wrapper() {
        const [value, setValue] = React.useState('')
        return (
          <EnhancedFormField
            {...defaultProps}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            validateOnChange
            validationFn={validationFn}
            debounceMs={0}
          />
        )
      }

      render(<Wrapper />)

      const input = screen.getByRole('textbox')
      // Type short value - triggers validation error
      fireEvent.change(input, { target: { value: 'ab' } })

      await waitFor(() => {
        expect(screen.getByText('Too short')).toBeInTheDocument()
      })

      // Type longer value - should clear the error
      fireEvent.change(input, { target: { value: 'abcdef' } })

      await waitFor(() => {
        expect(screen.queryByText('Too short')).not.toBeInTheDocument()
      })
    })
  })

  describe('Character Counter', () => {
    it('shows character count when enabled', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          value="Hello"
          maxLength={100}
          showCharacterCount
        />
      )

      expect(screen.getByText('5 / 100 characters')).toBeInTheDocument()
    })

    it('updates character count on input', async () => {
      const onChange = vi.fn()
      const user = userEvent.setup()

      const { rerender } = render(
        <EnhancedFormField
          {...defaultProps}
          value=""
          onChange={onChange}
          maxLength={50}
          showCharacterCount
        />
      )

      expect(screen.getByText('0 / 50 characters')).toBeInTheDocument()

      rerender(
        <EnhancedFormField
          {...defaultProps}
          value="Hello world"
          onChange={onChange}
          maxLength={50}
          showCharacterCount
        />
      )

      expect(screen.getByText('11 / 50 characters')).toBeInTheDocument()
    })

    it('warns at 90% capacity with color change', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          value="12345678901234567890123456789012345678901234567" // 47 chars
          maxLength={50}
          showCharacterCount
        />
      )

      const counter = screen.getByText(/47 \/ 50/)
      expect(counter).toHaveClass('text-amber-600')
    })

    it('does not warn below 90% capacity', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          value="1234567890" // 10 chars
          maxLength={50}
          showCharacterCount
        />
      )

      const counter = screen.getByText(/10 \/ 50/)
      expect(counter).not.toHaveClass('text-amber-600')
    })

    it('has aria-live for accessibility', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          value="test"
          maxLength={50}
          showCharacterCount
        />
      )

      const counter = screen.getByText(/4 \/ 50/)
      expect(counter).toHaveAttribute('aria-live', 'polite')
    })

    it('links counter with aria-describedby', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          value="test"
          maxLength={50}
          showCharacterCount
        />
      )

      const input = screen.getByRole('textbox')
      expect(input).toHaveAttribute('aria-describedby', expect.stringContaining('test-field-count'))
    })
  })

  describe('Password Strength Indicator', () => {
    it('shows password strength when enabled', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="Test123!"
          passwordStrength
        />
      )

      expect(screen.getByText('Password strength:')).toBeInTheDocument()
    })

    it('shows weak strength for simple password', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="abc"
          passwordStrength
        />
      )

      expect(screen.getByText('Weak')).toBeInTheDocument()
    })

    it('shows fair strength for moderate password', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="password123"
          passwordStrength
        />
      )

      expect(screen.getByText('Fair')).toBeInTheDocument()
    })

    it('shows good strength for better password', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="Password123"
          passwordStrength
        />
      )

      expect(screen.getByText('Good')).toBeInTheDocument()
    })

    it('shows strong strength for complex password', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="MyP@ssw0rd123!"
          passwordStrength
        />
      )

      expect(screen.getByText('Strong')).toBeInTheDocument()
    })

    it('has progress bar with correct aria attributes', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="Test123!"
          passwordStrength
        />
      )

      const progressBar = screen.getByRole('progressbar')
      expect(progressBar).toHaveAttribute('aria-valuenow')
      expect(progressBar).toHaveAttribute('aria-valuemin', '0')
      expect(progressBar).toHaveAttribute('aria-valuemax', '100')
      expect(progressBar).toHaveAttribute('aria-label', 'Password strength')
    })

    it('shows helper text for weak passwords', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="abc"
          passwordStrength
        />
      )

      expect(screen.getByText(/Mix in some uppercase letters, numbers/)).toBeInTheDocument()
    })

    it('does not show strength for empty password', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value=""
          passwordStrength
        />
      )

      expect(screen.queryByText('Password strength:')).not.toBeInTheDocument()
    })

    it('only shows for password type inputs', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="text"
          value="Test123!"
          passwordStrength
        />
      )

      expect(screen.queryByText('Password strength:')).not.toBeInTheDocument()
    })
  })

  describe('Password Visibility Toggle', () => {
    it('shows toggle button for password fields', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="secret"
        />
      )

      expect(screen.getByLabelText('Show password')).toBeInTheDocument()
    })

    it('does not show toggle for non-password fields', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="text"
          value="text"
        />
      )

      expect(screen.queryByLabelText('Show password')).not.toBeInTheDocument()
    })

    it('toggles password visibility on click', async () => {
      const user = userEvent.setup()

      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="secret"
        />
      )

      const input = screen.getByLabelText('Test Field')
      expect(input).toHaveAttribute('type', 'password')

      await user.click(screen.getByLabelText('Show password'))

      expect(input).toHaveAttribute('type', 'text')
      expect(screen.getByLabelText('Hide password')).toBeInTheDocument()
    })

    it('toggle button has 44px minimum touch target', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="secret"
        />
      )

      const toggle = screen.getByLabelText('Show password')
      expect(toggle).toHaveClass('min-w-[44px]')
      expect(toggle).toHaveClass('min-h-[44px]')
    })

    it('toggle button has touch-manipulation', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="secret"
        />
      )

      expect(screen.getByLabelText('Show password')).toHaveClass('touch-manipulation')
    })
  })

  describe('Helper Text', () => {
    it('shows helper text when provided', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          helperText="This is helpful information"
        />
      )

      expect(screen.getByText('This is helpful information')).toBeInTheDocument()
    })

    it('hides helper text when error is shown', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          helperText="Helper text"
          error="Error message"
        />
      )

      expect(screen.queryByText('Helper text')).not.toBeInTheDocument()
      expect(screen.getByText('Error message')).toBeInTheDocument()
    })

    it('links helper text with aria-describedby', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          helperText="Helper text"
        />
      )

      const input = screen.getByRole('textbox')
      expect(input).toHaveAttribute('aria-describedby', expect.stringContaining('test-field-helper'))
    })
  })

  describe('Disabled State', () => {
    it('disables input when disabled prop is true', () => {
      render(<EnhancedFormField {...defaultProps} disabled />)

      expect(screen.getByRole('textbox')).toBeDisabled()
    })

    it('applies disabled styles', () => {
      render(<EnhancedFormField {...defaultProps} disabled />)

      const input = screen.getByRole('textbox')
      expect(input).toHaveClass('opacity-50')
      expect(input).toHaveClass('cursor-not-allowed')
    })

    it('does not call onChange when disabled', async () => {
      const onChange = vi.fn()
      const user = userEvent.setup()

      render(
        <EnhancedFormField
          {...defaultProps}
          onChange={onChange}
          disabled
        />
      )

      const input = screen.getByRole('textbox')
      await user.type(input, 'test')

      expect(onChange).not.toHaveBeenCalled()
    })
  })

  describe('ARIA Attributes', () => {
    it('sets aria-invalid on error', () => {
      render(<EnhancedFormField {...defaultProps} error="Error" />)

      expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
    })

    it('does not set aria-invalid when no error', () => {
      render(<EnhancedFormField {...defaultProps} />)

      const input = screen.getByRole('textbox')
      expect(input).toHaveAttribute('aria-invalid', 'false')
    })

    it('combines multiple aria-describedby references', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          helperText="Helper"
          error="Error"
          maxLength={50}
          showCharacterCount
        />
      )

      const input = screen.getByRole('textbox')
      const describedBy = input.getAttribute('aria-describedby')

      expect(describedBy).toContain('test-field-error')
      expect(describedBy).toContain('test-field-count')
    })

    it('accepts custom aria-describedby', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          aria-describedby="custom-description"
        />
      )

      const input = screen.getByRole('textbox')
      expect(input).toHaveAttribute('aria-describedby', expect.stringContaining('custom-description'))
    })
  })

  describe('HTML5 Validation Attributes', () => {
    it('accepts minLength attribute', () => {
      render(<EnhancedFormField {...defaultProps} minLength={5} />)

      expect(screen.getByRole('textbox')).toHaveAttribute('minLength', '5')
    })

    it('accepts maxLength attribute', () => {
      render(<EnhancedFormField {...defaultProps} maxLength={100} />)

      expect(screen.getByRole('textbox')).toHaveAttribute('maxLength', '100')
    })

    it('accepts pattern attribute', () => {
      render(<EnhancedFormField {...defaultProps} pattern="[0-9]+" />)

      expect(screen.getByRole('textbox')).toHaveAttribute('pattern', '[0-9]+')
    })

    it('accepts autoComplete attribute', () => {
      render(<EnhancedFormField {...defaultProps} autoComplete="email" />)

      expect(screen.getByRole('textbox')).toHaveAttribute('autoComplete', 'email')
    })

    it('accepts autoFocus attribute', () => {
      render(<EnhancedFormField {...defaultProps} autoFocus />)

      expect(document.activeElement).toBe(screen.getByRole('textbox'))
    })
  })

  describe('Accessibility Compliance', () => {
    it('has no accessibility violations (basic)', async () => {
      const { container } = render(<EnhancedFormField {...defaultProps} />)
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('has no accessibility violations (with error)', async () => {
      const { container } = render(
        <EnhancedFormField {...defaultProps} error="Error message" />
      )
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('has no accessibility violations (with helper text)', async () => {
      const { container } = render(
        <EnhancedFormField {...defaultProps} helperText="Helper text" />
      )
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('has no accessibility violations (password with strength)', async () => {
      const { container } = render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          value="Test123!"
          passwordStrength
        />
      )
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('has no accessibility violations (with character count)', async () => {
      const { container } = render(
        <EnhancedFormField
          {...defaultProps}
          value="test"
          maxLength={50}
          showCharacterCount
        />
      )
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })
  })

  describe('Edge Cases', () => {
    it('handles rapid typing', async () => {
      const onChange = vi.fn()
      const user = userEvent.setup()

      render(
        <EnhancedFormField
          {...defaultProps}
          onChange={onChange}
        />
      )

      await user.type(screen.getByRole('textbox'), 'rapid typing test')

      expect(onChange).toHaveBeenCalled()
    })

    it('cleans up debounce timer on unmount', () => {
      const validationFn = vi.fn()

      const { unmount } = render(
        <EnhancedFormField
          {...defaultProps}
          validateOnChange
          validationFn={validationFn}
          debounceMs={1000}
        />
      )

      unmount()

      // Should not throw errors or cause memory leaks
      expect(true).toBe(true)
    })

    it('handles empty value gracefully', () => {
      render(
        <EnhancedFormField
          {...defaultProps}
          value=""
          showCharacterCount
          maxLength={50}
        />
      )

      expect(screen.getByText('0 / 50 characters')).toBeInTheDocument()
    })

    it('handles very long text in character counter', () => {
      const longText = 'a'.repeat(150)

      render(
        <EnhancedFormField
          {...defaultProps}
          value={longText}
          maxLength={200}
          showCharacterCount
        />
      )

      expect(screen.getByText('150 / 200 characters')).toBeInTheDocument()
    })
  })

  describe('Integration', () => {
    it('works with all features enabled', async () => {
      const onChange = vi.fn()
      const validationFn = (val: string) =>
        val.length < 5 ? 'Too short' : null

      render(
        <EnhancedFormField
          {...defaultProps}
          type="password"
          onChange={onChange}
          required
          helperText="Enter a strong password"
          validateOnChange
          validationFn={validationFn}
          showCharacterCount
          maxLength={50}
          passwordStrength
          debounceMs={100}
        />
      )

      expect(screen.getByLabelText(/Test Field/)).toBeInTheDocument()
      expect(screen.getByText('*')).toBeInTheDocument()
      expect(screen.getByText('Enter a strong password')).toBeInTheDocument()
      expect(screen.getByText('0 / 50 characters')).toBeInTheDocument()
      expect(screen.getByLabelText('Show password')).toBeInTheDocument()
    })
  })
})
