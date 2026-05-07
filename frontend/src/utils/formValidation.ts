/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Form validation utilities with brand-aligned messaging
 * Provides consistent, friendly error messages across all forms
 */

/**
 * Validate email format
 */
export function validateEmail(email: string): string | null {
  if (!email || !email.trim()) {
    return "We'll need your email to keep you updated on your account"
  }

  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/
  if (!emailRegex.test(email)) {
    return "That email doesn't look quite right. It should look something like: name@example.com"
  }

  return null
}

/**
 * Validate required text field
 */
export function validateRequired(value: string, fieldName: string): string | null {
  if (!value || !value.trim()) {
    return `Please enter ${fieldName}`
  }
  return null
}

/**
 * Validate name fields
 */
export function validateName(name: string, fieldType: 'first' | 'last' = 'first'): string | null {
  if (!name || !name.trim()) {
    if (fieldType === 'first') {
      return "What should we call you? Your first name helps us personalize your experience"
    }
    return "We'll need your last name too"
  }

  if (name.trim().length < 2) {
    return `${fieldType === 'first' ? 'First' : 'Last'} name should be at least 2 characters`
  }

  return null
}

/**
 * Validate phone number
 */
export function validatePhone(phone: string, isRequired = false): string | null {
  if (!phone || !phone.trim()) {
    if (isRequired) {
      return "Please enter your phone number"
    }
    return null // Phone is optional
  }

  // Remove all non-digit characters
  const digitsOnly = phone.replace(/\D/g, '')

  // Must have between 10-15 digits
  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    return "That phone number doesn't look quite right. It should have 10 to 15 digits."
  }

  return null
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): string | null {
  if (!password) {
    return "Please enter your password"
  }

  if (password.length < 8) {
    return "Your password needs to be at least 8 characters - a bit longer for better security!"
  }

  if (!/\d/.test(password)) {
    return "Add a number to your password (0-9) to make it stronger"
  }

  // Check for common passwords
  const commonPasswords = ['password', 'password123', '12345678', 'qwerty', 'abc123', 'letmein']
  if (commonPasswords.includes(password.toLowerCase())) {
    return "That password is too easy to guess. Try something more unique that only you would know!"
  }

  return null
}

/**
 * Validate password confirmation
 */
export function validatePasswordMatch(password: string, confirmPassword: string): string | null {
  if (!confirmPassword) {
    return "Please confirm your password"
  }

  if (password !== confirmPassword) {
    return "Those passwords don't match. Try typing them both again?"
  }

  return null
}

/**
 * Validate URL
 */
export function validateUrl(url: string, isRequired = false): string | null {
  if (!url || !url.trim()) {
    if (isRequired) {
      return "Please enter a URL"
    }
    return null
  }

  try {
    new URL(url)
    return null
  } catch {
    return "That doesn't look like a valid URL. It should start with http:// or https://"
  }
}

/**
 * Validate date (not in the past)
 */
export function validateFutureDate(dateString: string, fieldName = 'date'): string | null {
  if (!dateString) {
    return `Please select a ${fieldName}`
  }

  const selectedDate = new Date(dateString)
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (selectedDate < today) {
    return `The ${fieldName} can't be in the past. Please choose today or a future date`
  }

  return null
}

/**
 * Validate text length
 */
export function validateLength(
  text: string,
  min: number,
  max: number,
  fieldName = 'field'
): string | null {
  const length = text.trim().length

  if (length < min) {
    return `Your ${fieldName} needs to be at least ${min} characters`
  }

  if (length > max) {
    return `Your ${fieldName} can't be longer than ${max} characters`
  }

  return null
}

/**
 * Validate number range
 */
export function validateNumberRange(
  value: string | number,
  min: number,
  max: number,
  fieldName = 'value'
): string | null {
  const num = typeof value === 'string' ? parseFloat(value) : value

  if (isNaN(num)) {
    return `Please enter a valid number for ${fieldName}`
  }

  if (num < min || num > max) {
    return `${fieldName} must be between ${min} and ${max}`
  }

  return null
}

/**
 * Validate file upload
 */
export function validateFile(
  file: File | null,
  options: {
    required?: boolean
    maxSizeMB?: number
    allowedTypes?: string[]
  } = {}
): string | null {
  const { required = false, maxSizeMB = 10, allowedTypes = [] } = options

  if (!file) {
    if (required) {
      return "Please select a file"
    }
    return null
  }

  // Check file size
  const fileSizeMB = file.size / (1024 * 1024)
  if (fileSizeMB > maxSizeMB) {
    return `File is too large. Maximum size is ${maxSizeMB}MB`
  }

  // Check file type
  if (allowedTypes.length > 0) {
    const fileExtension = file.name.split('.').pop()?.toLowerCase()
    if (!fileExtension || !allowedTypes.includes(fileExtension)) {
      return `Please upload a ${allowedTypes.join(', ')} file`
    }
  }

  return null
}

/**
 * Validate checkbox agreement
 */
export function validateCheckbox(checked: boolean, message: string): string | null {
  if (!checked) {
    return message
  }
  return null
}
