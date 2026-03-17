/**
 * Enhanced FormField component with validation, success states, and character counters
 * Builds upon the base FormField with additional UX improvements
 */

import React, { useState, useEffect, useCallback } from 'react'
import { Check, AlertCircle, Eye, EyeOff } from 'lucide-react'

interface EnhancedFormFieldProps {
  id: string
  label: string
  type?: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  placeholder?: string
  required?: boolean
  autoFocus?: boolean
  autoComplete?: string
  minLength?: number
  maxLength?: number
  pattern?: string
  helperText?: string
  error?: string
  disabled?: boolean
  'aria-describedby'?: string

  // Enhanced features
  showSuccessState?: boolean
  validateOnChange?: boolean
  validationFn?: (value: string) => string | null
  showCharacterCount?: boolean
  debounceMs?: number
  passwordStrength?: boolean
}

// Password strength calculator
function calculatePasswordStrength(password: string): {
  strength: 'weak' | 'fair' | 'good' | 'strong'
  label: string
  color: string
  percentage: number
} {
  let score = 0
  if (password.length >= 8) score += 25
  if (password.length >= 12) score += 15
  if (/[a-z]/.test(password)) score += 15
  if (/[A-Z]/.test(password)) score += 15
  if (/[0-9]/.test(password)) score += 15
  if (/[^a-zA-Z0-9]/.test(password)) score += 15

  if (score < 40) return { strength: 'weak', label: 'Weak', color: 'bg-red-500', percentage: score }
  if (score < 60) return { strength: 'fair', label: 'Fair', color: 'bg-yellow-500', percentage: score }
  if (score < 80) return { strength: 'good', label: 'Good', color: 'bg-earth-500', percentage: score }
  return { strength: 'strong', label: 'Strong', color: 'bg-green-500', percentage: 100 }
}

export function EnhancedFormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  autoFocus = false,
  autoComplete,
  minLength,
  maxLength,
  pattern,
  helperText,
  error,
  disabled = false,
  'aria-describedby': ariaDescribedBy,
  showSuccessState = true,
  validateOnChange = false,
  validationFn,
  showCharacterCount = false,
  debounceMs = 300,
  passwordStrength = false,
}: EnhancedFormFieldProps): React.ReactElement {
  const [localError, setLocalError] = useState<string | null>(null)
  const [isValid, setIsValid] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null)

  const isPassword = type === 'password'
  const inputType = isPassword && showPassword ? 'text' : type

  // Debounced validation
  const validateField = useCallback((val: string) => {
    if (!validateOnChange || !validationFn) return

    const validationError = validationFn(val)
    setLocalError(validationError)
    setIsValid(!validationError && val.length > 0)
  }, [validateOnChange, validationFn])

  // Handle change with debounced validation
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e)

    if (validateOnChange && validationFn) {
      if (debounceTimer) clearTimeout(debounceTimer)

      const timer = setTimeout(() => {
        validateField(e.target.value)
      }, debounceMs)

      setDebounceTimer(timer)
    }
  }

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer) clearTimeout(debounceTimer)
    }
  }, [debounceTimer])

  // Calculate password strength if enabled
  const strength = passwordStrength && isPassword && value
    ? calculatePasswordStrength(value)
    : null

  const displayError = error || localError
  const showSuccess = showSuccessState && isValid && !displayError && value.length > 0

  const describedBy = [
    displayError && `${id}-error`,
    helperText && `${id}-helper`,
    showCharacterCount && maxLength && `${id}-count`,
    passwordStrength && `${id}-strength`,
    ariaDescribedBy
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div>
      <label htmlFor={id} className="block text-base font-medium text-brand-dark dark:text-brand-cream mb-2">
        {label}
        {required && <span className="text-red-500 ml-1" aria-label="required">*</span>}
      </label>

      <div className="relative">
        <input
          id={id}
          type={inputType}
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          required={required}
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          pattern={pattern}
          disabled={disabled}
          aria-invalid={!!displayError}
          aria-describedby={describedBy || undefined}
          className={`w-full px-4 py-3 text-base border-2 rounded-lg focus:ring-2 focus:ring-brand-accent focus:border-transparent bg-white dark:bg-brand-dark text-brand-dark dark:text-brand-cream transition-all ${
            displayError
              ? 'border-red-500 dark:border-red-500 pr-10'
              : showSuccess
              ? 'border-green-500 dark:border-green-500 pr-10'
              : 'border-brand-border dark:border-earth-700'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${isPassword && 'pr-12'}`}
        />

        {/* Success indicator */}
        {showSuccess && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <Check className="w-5 h-5 text-green-500" aria-hidden="true" />
            <span className="sr-only">Valid input</span>
          </div>
        )}

        {/* Error indicator */}
        {displayError && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <AlertCircle className="w-5 h-5 text-red-500" aria-hidden="true" />
          </div>
        )}

        {/* Password visibility toggle */}
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream rounded touch-manipulation"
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
          className={`mt-1 text-xs text-right ${
            value.length > maxLength * 0.9
              ? 'text-amber-600 dark:text-amber-400 font-medium'
              : 'text-brand-dark/70 dark:text-brand-cream/70'
          }`}
          aria-live="polite"
        >
          {value.length} / {maxLength} characters
        </p>
      )}

      {/* Password strength indicator */}
      {passwordStrength && isPassword && strength && value.length > 0 && (
        <div id={`${id}-strength`} className="mt-2" aria-live="polite">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70">Password strength:</span>
            <span className={`text-xs font-medium ${
              strength.strength === 'weak' ? 'text-red-600 dark:text-red-400' :
              strength.strength === 'fair' ? 'text-yellow-600 dark:text-yellow-400' :
              strength.strength === 'good' ? 'text-brand-accent dark:text-brand-accent-light' :
              'text-green-600 dark:text-green-400'
            }`}>
              {strength.label}
            </span>
          </div>
          <div className="h-2 bg-brand-cream dark:bg-brand-dark/30 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${strength.color}`}
              style={{ width: `${strength.percentage}%` }}
              role="progressbar"
              aria-valuenow={strength.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Password strength"
            />
          </div>
          {strength.strength === 'weak' && (
            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-1">
              Tip: Mix in some uppercase letters, numbers, and special characters for a stronger password
            </p>
          )}
        </div>
      )}

      {/* Error message */}
      {displayError && (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-start gap-1" role="alert">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{displayError}</span>
        </p>
      )}

      {/* Helper text */}
      {helperText && !displayError && (
        <p id={`${id}-helper`} className="mt-2 text-sm text-brand-dark/70 dark:text-brand-cream/70">
          {helperText}
        </p>
      )}
    </div>
  )
}

export default EnhancedFormField
