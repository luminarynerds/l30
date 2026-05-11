/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Reusable form field component with consistent styling
 * Enhanced with inline validation, success states, and accessibility improvements
 */

import React from 'react'
import { AlertCircle, Check } from 'lucide-react'
import { t } from '@/i18n'

interface FormFieldProps {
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
  // New props for enhanced validation
  showSuccessState?: boolean
  showCharacterCount?: boolean
}

export function FormField({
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
  showSuccessState = false,
  showCharacterCount = false,
}: FormFieldProps): React.ReactElement {
  // Determine if field is valid (has value and no error)
  const isValid = showSuccessState && value.length > 0 && !error

  const describedBy = [
    error && `${id}-error`,
    helperText && `${id}-helper`,
    showCharacterCount && maxLength && `${id}-count`,
    ariaDescribedBy
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div>
      <label htmlFor={id} className="block text-base font-medium text-lsc-dark dark:text-lsc-cream mb-2">
        {label}
        {required && <span className="text-status-danger-500 ml-1" aria-label={t('aria.addRoleModal.required')}>*</span>}
      </label>

      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          pattern={pattern}
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={describedBy || undefined}
          className={`w-full px-4 py-3 text-base border-2 rounded-lg focus:ring-2 focus:ring-lsc-rose focus:border-transparent bg-lsc-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream transition-all duration-200 ${
            error
              ? 'border-status-danger-500 dark:border-status-danger-500 pr-10'
              : isValid
              ? 'border-status-success-500 dark:border-status-success-500 pr-10'
              : 'border-lsc-border dark:border-earth-700'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        />

        {/* Success indicator */}
        {isValid && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <Check className="w-5 h-5 text-status-success-500" aria-hidden="true" />
            <span className="sr-only">Valid input</span>
          </div>
        )}

        {/* Error indicator */}
        {error && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <AlertCircle className="w-5 h-5 text-status-danger-500" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Character count */}
      {showCharacterCount && maxLength && (
        <p
          id={`${id}-count`}
          className={`mt-1 text-xs text-right ${
            value.length > maxLength * 0.9
              ? 'text-status-warning-600 dark:text-status-warning-400 font-medium'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70'
          }`}
          aria-live="polite"
        >
          {value.length} / {maxLength} characters
        </p>
      )}

      {/* Error message */}
      {error && (
        <div
          id={`${id}-error`}
          role="alert"
          aria-live="polite"
          className="mt-2 flex items-start gap-2 text-sm text-status-danger-600 dark:text-status-danger-400"
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Helper text */}
      {helperText && !error && (
        <p id={`${id}-helper`} className="mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          {helperText}
        </p>
      )}
    </div>
  )
}

export default FormField
