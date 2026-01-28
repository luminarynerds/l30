/**
 * Reusable form field component with consistent styling
 */

import React from 'react'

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
}: FormFieldProps): React.ReactElement {
  const describedBy = [error && `${id}-error`, helperText && `${id}-helper`, ariaDescribedBy]
    .filter(Boolean)
    .join(' ')

  return (
    <div>
      <label htmlFor={id} className="block text-base font-medium text-lsc-dark dark:text-lsc-cream mb-2">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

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
        className={`w-full px-4 py-3 text-base border-2 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream transition-colors ${
          error
            ? 'border-red-500 dark:border-red-500'
            : 'border-lsc-border dark:border-earth-700 '
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      />

      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      {helperText && !error && (
        <p id={`${id}-helper`} className="mt-2 text-sm text-lsc-dark/70 dark:text-lsc-dark/40 dark:text-lsc-cream/40">
          {helperText}
        </p>
      )}
    </div>
  )
}

export default FormField
