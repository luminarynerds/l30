/**
 * ValidatedInput - Input component with inline validation feedback
 * Supports on-blur validation, success states, error messages, and helper text
 * Follows LSC brand voice guidelines for error messaging
 */

import React, { useState, useCallback } from 'react'
import { Check, AlertCircle, Eye, EyeOff } from 'lucide-react'
import { clsx as cn } from '@/utils/helpers'

interface ValidatedInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  onBlur?: (value: string) => void

  // Validation
  validationFn?: (value: string) => string | null
  error?: string
  showSuccessState?: boolean
  validateOnBlur?: boolean

  // Helper text
  helperText?: string

  // Character counter
  showCharacterCount?: boolean

  // Styling
  className?: string
  containerClassName?: string

  // Accessibility
  'aria-describedby'?: string
}

export function ValidatedInput({
  id,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  validationFn,
  error: externalError,
  showSuccessState = true,
  validateOnBlur = true,
  helperText,
  showCharacterCount = false,
  className,
  containerClassName,
  required = false,
  maxLength,
  disabled = false,
  placeholder,
  autoComplete,
  autoFocus = false,
  'aria-describedby': ariaDescribedBy,
  ...props
}: ValidatedInputProps): React.ReactElement {
  const [internalError, setInternalError] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const isPassword = type === 'password'
  const inputType = isPassword && showPassword ? 'text' : type

  const displayError = externalError || internalError
  const isValid = touched && !displayError && value.length > 0
  const showSuccess = showSuccessState && isValid

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value)

    // Clear error when user starts typing
    if (internalError) {
      setInternalError(null)
    }
  }

  const handleBlur = useCallback(() => {
    setTouched(true)

    if (validateOnBlur && validationFn) {
      const validationError = validationFn(value)
      setInternalError(validationError)
    }

    onBlur?.(value)
  }, [validateOnBlur, validationFn, value, onBlur])

  const describedBy = [
    displayError && `${id}-error`,
    helperText && `${id}-helper`,
    showCharacterCount && maxLength && `${id}-count`,
    ariaDescribedBy
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={containerClassName}>
      <label
        htmlFor={id}
        className="block text-base font-medium text-brand-dark dark:text-brand-cream mb-2"
      >
        {label}
        {required && (
          <span className="text-red-500 ml-1" aria-label="required">*</span>
        )}
      </label>

      <div className="relative">
        <input
          id={id}
          type={inputType}
          value={value}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          required={required}
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          maxLength={maxLength}
          disabled={disabled}
          aria-invalid={!!displayError}
          aria-describedby={describedBy || undefined}
          className={cn(
            'w-full px-4 py-3 text-base border-2 rounded-lg',
            'bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream',
            'focus:ring-2 focus:ring-brand-accent focus:border-transparent',
            'transition-all duration-200',
            displayError && 'border-red-500 dark:border-red-500 pr-10',
            showSuccess && 'border-green-500 dark:border-green-500 pr-10',
            !displayError && !showSuccess && 'border-brand-border dark:border-earth-700',
            disabled && 'opacity-50 cursor-not-allowed',
            isPassword && 'pr-12',
            className
          )}
          {...props}
        />

        {/* Success indicator */}
        {showSuccess && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <Check className="w-5 h-5 text-green-500" aria-hidden="true" />
            <span className="sr-only">Valid input</span>
          </div>
        )}

        {/* Error indicator */}
        {displayError && !isPassword && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <AlertCircle className="w-5 h-5 text-red-500" aria-hidden="true" />
          </div>
        )}

        {/* Password visibility toggle */}
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream rounded touch-manipulation focus:outline-none focus:ring-2 focus:ring-brand-accent"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? (
              <EyeOff className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Eye className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Character count */}
      {showCharacterCount && maxLength && (
        <p
          id={`${id}-count`}
          className={cn(
            'mt-1 text-xs text-right',
            value.length > maxLength * 0.9
              ? 'text-amber-600 dark:text-amber-400 font-medium'
              : 'text-brand-dark/70 dark:text-brand-cream/70'
          )}
          aria-live="polite"
        >
          {value.length} / {maxLength} characters
        </p>
      )}

      {/* Error message */}
      {displayError && (
        <div
          id={`${id}-error`}
          role="alert"
          aria-live="polite"
          className="mt-2 flex items-start gap-2 text-sm text-red-600 dark:text-red-400"
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{displayError}</span>
        </div>
      )}

      {/* Helper text */}
      {helperText && !displayError && (
        <p
          id={`${id}-helper`}
          className="mt-2 text-sm text-brand-dark/70 dark:text-brand-cream/70"
        >
          {helperText}
        </p>
      )}
    </div>
  )
}

export default ValidatedInput
