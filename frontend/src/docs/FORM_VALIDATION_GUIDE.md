# Form Validation Guide

This guide explains how to implement form validation in the Little Schitt Creek Library application with consistent UX and brand-aligned messaging.

## Table of Contents

1. [Overview](#overview)
2. [Validation Components](#validation-components)
3. [Validation Utilities](#validation-utilities)
4. [Usage Examples](#usage-examples)
5. [Accessibility Guidelines](#accessibility-guidelines)
6. [Brand Voice in Error Messages](#brand-voice-in-error-messages)

---

## Overview

The LSC application uses a comprehensive validation system that provides:

- **Inline validation** - Real-time feedback on field blur (not on every keystroke)
- **Success states** - Visual confirmation when fields are valid
- **Helpful error messages** - Friendly, specific, actionable messages following brand voice
- **Accessibility** - Proper ARIA attributes, screen reader support, keyboard navigation
- **Visual indicators** - Icons (checkmark, alert) for quick visual feedback

## Validation Components

### FormError

Displays error messages with proper accessibility attributes.

```tsx
import { FormError } from '@/components/ui/form-error'

<FormError
  id="email-error"
  error="That email doesn't look quite right. It should look something like: name@example.com"
/>
```

**Features:**
- Includes AlertCircle icon
- Has `role="alert"` and `aria-live="polite"`
- Consistent red styling with dark mode support

### FormHelper

Displays helpful hints and guidance text.

```tsx
import { FormHelper } from '@/components/ui/form-helper'

<FormHelper
  id="password-helper"
  text="Password requirements: at least 8 characters long, and must include at least one number (0-9)."
  showIcon={true}
/>
```

**Features:**
- Optional HelpCircle icon
- Subtle gray styling
- Does not announce to screen readers (not aria-live)

### FormSuccess

Shows success feedback for valid fields.

```tsx
import { FormSuccess } from '@/components/ui/form-success'

<FormSuccess
  id="email-success"
  message="Looks good!"
/>
```

**Features:**
- Includes CheckCircle icon
- Has `role="status"` and `aria-live="polite"`
- Green styling with dark mode support

### ValidatedInput

Complete input component with built-in validation support.

```tsx
import { ValidatedInput } from '@/components/ui/validated-input'
import { validateEmail } from '@/utils/formValidation'

<ValidatedInput
  id="email"
  label="Email Address"
  type="email"
  value={email}
  onChange={setEmail}
  validationFn={validateEmail}
  validateOnBlur={true}
  showSuccessState={true}
  helperText="We use this to send you important updates about your account"
  required
/>
```

**Features:**
- On-blur validation
- Success/error state indicators
- Password visibility toggle (for password fields)
- Character counter
- Proper ARIA attributes

### Enhanced FormField

Backward-compatible enhancement of the existing FormField component.

```tsx
import { FormField } from '@/components/FormField'

<FormField
  id="name"
  label="Full Name"
  value={name}
  onChange={(e) => setName(e.target.value)}
  error={nameError}
  showSuccessState={true}
  showCharacterCount={true}
  maxLength={100}
  required
/>
```

**Features:**
- Visual error/success indicators
- Character counter
- Accessible error messaging

## Validation Utilities

Located in `/opt/lsc/frontend/src/utils/formValidation.ts`

### Email Validation

```tsx
import { validateEmail } from '@/utils/formValidation'

const error = validateEmail(email)
if (error) {
  setEmailError(error)
}
```

**Returns:**
- `null` if valid
- Friendly error message string if invalid

### Name Validation

```tsx
import { validateName } from '@/utils/formValidation'

const firstNameError = validateName(firstName, 'first')
const lastNameError = validateName(lastName, 'last')
```

### Phone Validation

```tsx
import { validatePhone } from '@/utils/formValidation'

const phoneError = validatePhone(phone, false) // false = optional field
```

### Password Validation

```tsx
import { validatePassword, validatePasswordMatch } from '@/utils/formValidation'

const passwordError = validatePassword(password)
const confirmError = validatePasswordMatch(password, confirmPassword)
```

### Other Validators

- `validateRequired(value, fieldName)` - Generic required field
- `validateUrl(url, isRequired)` - URL validation
- `validateFutureDate(dateString, fieldName)` - Date not in past
- `validateLength(text, min, max, fieldName)` - Text length
- `validateNumberRange(value, min, max, fieldName)` - Number range
- `validateFile(file, options)` - File upload validation
- `validateCheckbox(checked, message)` - Checkbox agreement

## Usage Examples

### Basic Form with Inline Validation

```tsx
import { useState } from 'react'
import { ValidatedInput } from '@/components/ui/validated-input'
import { validateEmail, validateName } from '@/utils/formValidation'

function ContactForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Validate all fields before submission
    const nameError = validateName(name, 'first')
    const emailError = validateEmail(email)

    if (nameError || emailError) {
      // Show errors
      return
    }

    // Submit form
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ValidatedInput
        id="name"
        label="Your Name"
        value={name}
        onChange={setName}
        validationFn={(val) => validateName(val, 'first')}
        validateOnBlur={true}
        showSuccessState={true}
        required
      />

      <ValidatedInput
        id="email"
        label="Email Address"
        type="email"
        value={email}
        onChange={setEmail}
        validationFn={validateEmail}
        validateOnBlur={true}
        showSuccessState={true}
        helperText="We use this to send you important updates"
        required
      />

      <button type="submit" className="btn-primary">
        Send Message
      </button>
    </form>
  )
}
```

### Registration Form with Password Strength

```tsx
import { useState } from 'react'
import { EnhancedFormField } from '@/components/EnhancedFormField'

function RegistrationForm() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  return (
    <form className="space-y-5">
      <EnhancedFormField
        id="password"
        label="Create a Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="At least 8 characters"
        minLength={8}
        required
        passwordStrength={true}
        showSuccessState={true}
        helperText="Password requirements: at least 8 characters long, and must include at least one number (0-9)."
      />

      <EnhancedFormField
        id="confirm-password"
        label="Confirm Password"
        type="password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        required
        showSuccessState={true}
        validationFn={(val) => validatePasswordMatch(password, val)}
      />
    </form>
  )
}
```

### Manual Error Display

```tsx
import { FormField } from '@/components/FormField'
import { validateEmail } from '@/utils/formValidation'

function LoginForm() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)

  const handleEmailBlur = () => {
    const error = validateEmail(email)
    setEmailError(error)
  }

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value)
    // Clear error when user starts typing
    if (emailError) setEmailError(null)
  }

  return (
    <FormField
      id="email"
      label="Email Address"
      type="email"
      value={email}
      onChange={handleEmailChange}
      onBlur={handleEmailBlur}
      error={emailError || undefined}
      showSuccessState={true}
      required
    />
  )
}
```

## Accessibility Guidelines

### ARIA Attributes

All validation components include proper ARIA attributes:

```tsx
// Input with error
<input
  aria-invalid={true}
  aria-describedby="field-error field-helper"
/>

// Error message
<div
  id="field-error"
  role="alert"
  aria-live="polite"
>
  Error message
</div>

// Success message
<div
  role="status"
  aria-live="polite"
>
  <span className="sr-only">Valid input</span>
</div>
```

### Screen Reader Announcements

- **Errors** are announced via `role="alert"` and `aria-live="polite"`
- **Success states** include screen-reader-only text "Valid input"
- **Character counters** use `aria-live="polite"` to announce when approaching limit
- **Icons** are marked `aria-hidden="true"` to avoid redundant announcements

### Keyboard Navigation

- All interactive elements have visible focus states
- Password visibility toggles have minimum 44x44px touch targets
- Required fields are marked with both visual (*) and `aria-label="required"`

### Color Contrast

All validation states meet WCAG AA standards:

- **Error red:** `text-red-600 dark:text-red-400` (contrast ratio 4.5:1+)
- **Success green:** `text-green-600 dark:text-green-400` (contrast ratio 4.5:1+)
- **Helper text gray:** `text-lsc-dark/70 dark:text-lsc-cream/70` (contrast ratio 4.5:1+)

## Brand Voice in Error Messages

All error messages follow the LSC brand voice guidelines:

### Warm and Supportive

❌ "Invalid email"
✅ "That email doesn't look quite right. It should look something like: name@example.com"

❌ "Password too short"
✅ "Your password needs to be at least 8 characters - a bit longer for better security!"

### Non-Judgmental

❌ "You forgot to enter your name"
✅ "What should we call you? Your first name helps us personalize your experience"

❌ "Invalid phone number"
✅ "That phone number doesn't look quite right. It should have 10 to 15 digits - like (555) 123-4567"

### Actionable

❌ "Passwords don't match"
✅ "Those passwords don't match. Try typing them both again?"

❌ "Password weak"
✅ "That password is too easy to guess. Try something more unique that only you would know!"

### Examples from Brand Voice Guide

The error messages align with the BRAND_VOICE_GUIDE.md:

- **Structure:** Acknowledge what happened + Provide specific next steps
- **Tone:** Supportive, helpful, specific, non-blaming
- **Language:** Conversational "we/you" language, no corporate speak
- **Clarity:** Specific about what to expect and how to fix

## Testing Validation

### Manual Testing Checklist

- [ ] Error appears on blur (not on every keystroke)
- [ ] Error clears when user starts typing
- [ ] Success checkmark appears for valid fields
- [ ] Error icon appears for invalid fields
- [ ] Screen reader announces errors
- [ ] Character counter updates correctly
- [ ] Password visibility toggle works
- [ ] Focus states are visible
- [ ] Touch targets are at least 44x44px
- [ ] Color contrast meets WCAG AA
- [ ] Works in dark mode
- [ ] Works with keyboard only
- [ ] Works with screen reader (NVDA, JAWS, VoiceOver)

### Automated Testing

```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { ValidatedInput } from '@/components/ui/validated-input'
import { validateEmail } from '@/utils/formValidation'

test('shows error on blur with invalid email', async () => {
  const { getByLabelText, findByRole } = render(
    <ValidatedInput
      id="email"
      label="Email"
      value="invalid"
      onChange={() => {}}
      validationFn={validateEmail}
      validateOnBlur={true}
    />
  )

  const input = getByLabelText('Email')
  fireEvent.blur(input)

  const errorMessage = await findByRole('alert')
  expect(errorMessage).toHaveTextContent("That email doesn't look quite right")
})
```

---

## Additional Resources

- **Brand Voice Guide:** `/opt/lsc/frontend/src/docs/BRAND_VOICE_GUIDE.md`
- **Accessibility Context:** `/opt/lsc/frontend/src/features/accessibility/`
- **Auth Validation:** `/opt/lsc/frontend/src/utils/authValidation.ts`
- **UI Components:** `/opt/lsc/frontend/src/components/ui/`

---

*Last Updated: February 2026*
