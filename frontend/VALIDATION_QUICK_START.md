<!--
  SPDX-FileCopyrightText: 2026 Luminary Nerds
  SPDX-License-Identifier: AGPL-3.0-or-later
-->
# Form Validation Quick Start Guide

Quick reference for implementing form validation in LSC Library application.

## Installation

All components are already available. Just import and use:

```tsx
import { ValidatedInput } from '@/components/ui/validated-input'
import { FormError, FormHelper, FormSuccess } from '@/components/ui'
import { validateEmail, validatePassword } from '@/utils/formValidation'
```

## Common Patterns

### 1. Simple Email Field with Validation

```tsx
import { ValidatedInput } from '@/components/ui/validated-input'
import { validateEmail } from '@/utils/formValidation'

const [email, setEmail] = useState('')

<ValidatedInput
  id="email"
  label="Email Address"
  type="email"
  value={email}
  onChange={setEmail}
  validationFn={validateEmail}
  validateOnBlur={true}
  showSuccessState={true}
  required
/>
```

### 2. Password Field with Strength Indicator

```tsx
import { EnhancedFormField } from '@/components/EnhancedFormField'

const [password, setPassword] = useState('')

<EnhancedFormField
  id="password"
  label="Password"
  type="password"
  value={password}
  onChange={(e) => setPassword(e.target.value)}
  minLength={8}
  passwordStrength={true}
  showSuccessState={true}
  required
/>
```

### 3. Name Field with Character Counter

```tsx
import { ValidatedInput } from '@/components/ui/validated-input'
import { validateName } from '@/utils/formValidation'

const [name, setName] = useState('')

<ValidatedInput
  id="name"
  label="Full Name"
  value={name}
  onChange={setName}
  validationFn={(val) => validateName(val, 'first')}
  validateOnBlur={true}
  showSuccessState={true}
  showCharacterCount={true}
  maxLength={100}
  required
/>
```

### 4. Phone Number (Optional)

```tsx
import { ValidatedInput } from '@/components/ui/validated-input'
import { validatePhone } from '@/utils/formValidation'

const [phone, setPhone] = useState('')

<ValidatedInput
  id="phone"
  label="Phone Number"
  type="tel"
  value={phone}
  onChange={setPhone}
  validationFn={(val) => validatePhone(val, false)} // false = optional
  validateOnBlur={true}
  showSuccessState={true}
  helperText="Optional - we only use this to text you when your holds are ready"
  placeholder="(555) 123-4567"
/>
```

### 5. Manual Validation (More Control)

```tsx
import { FormField } from '@/components/FormField'
import { validateEmail } from '@/utils/formValidation'

const [email, setEmail] = useState('')
const [emailError, setEmailError] = useState<string | null>(null)

const handleBlur = () => {
  const error = validateEmail(email)
  setEmailError(error)
}

const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  setEmail(e.target.value)
  if (emailError) setEmailError(null) // Clear error when typing
}

<FormField
  id="email"
  label="Email Address"
  type="email"
  value={email}
  onChange={handleChange}
  onBlur={handleBlur}
  error={emailError || undefined}
  showSuccessState={true}
  required
/>
```

## Available Validators

```tsx
import {
  validateEmail,           // Email format
  validateName,            // First/last name
  validatePhone,           // Phone number
  validatePassword,        // Password strength
  validatePasswordMatch,   // Password confirmation
  validateRequired,        // Required field
  validateUrl,             // URL format
  validateFutureDate,      // Date not in past
  validateLength,          // Text length
  validateNumberRange,     // Number range
  validateFile,            // File upload
  validateCheckbox,        // Checkbox agreement
} from '@/utils/formValidation'
```

## Error Message Examples

All validators return brand-aligned messages:

| Validator | Error Message |
|-----------|---------------|
| `validateEmail('')` | "We'll need your email to keep you updated on your account" |
| `validateEmail('invalid')` | "That email doesn't look quite right. It should look something like: name@example.com" |
| `validatePassword('short')` | "Your password needs to be at least 8 characters - a bit longer for better security!" |
| `validatePassword('password')` | "That password is too easy to guess. Try something more unique that only you would know!" |
| `validateName('', 'first')` | "What should we call you? Your first name helps us personalize your experience" |
| `validatePhone('123')` | "That phone number doesn't look quite right. It should have 10 to 15 digits - like (555) 123-4567" |

## Accessibility Features

✅ **Automatic ARIA attributes** - All components include proper `aria-invalid`, `aria-describedby`, `role="alert"`
✅ **Screen reader announcements** - Errors announced via `aria-live="polite"`
✅ **Keyboard navigation** - All elements accessible via keyboard
✅ **Visual + text indicators** - Icons + text ensure color is not only differentiator
✅ **Touch targets** - Password toggles, buttons at least 44x44px
✅ **WCAG AA contrast** - All colors tested for 4.5:1 contrast ratio

## Component Props Quick Reference

### ValidatedInput

```tsx
<ValidatedInput
  // Required
  id="unique-id"
  label="Field Label"
  value={value}
  onChange={setValue}

  // Validation
  validationFn={(val) => validateSomething(val)}
  validateOnBlur={true}
  error="External error message"
  showSuccessState={true}

  // Display
  helperText="Helpful context"
  showCharacterCount={true}
  placeholder="Hint text"

  // Standard input props
  type="text"
  required={true}
  maxLength={100}
  disabled={false}
  autoComplete="email"
  autoFocus={false}
/>
```

## Full Form Example

```tsx
import { useState } from 'react'
import { ValidatedInput } from '@/components/ui/validated-input'
import { validateEmail, validateName, validatePhone } from '@/utils/formValidation'

function ContactForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Validate all fields
    const nameError = validateName(formData.name, 'first')
    const emailError = validateEmail(formData.email)
    const phoneError = validatePhone(formData.phone, false)

    if (nameError || emailError || phoneError) {
      // Handle errors
      return
    }

    // Submit form
    console.log('Valid!', formData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ValidatedInput
        id="name"
        label="Your Name"
        value={formData.name}
        onChange={(val) => setFormData({ ...formData, name: val })}
        validationFn={(val) => validateName(val, 'first')}
        validateOnBlur={true}
        showSuccessState={true}
        required
      />

      <ValidatedInput
        id="email"
        label="Email Address"
        type="email"
        value={formData.email}
        onChange={(val) => setFormData({ ...formData, email: val })}
        validationFn={validateEmail}
        validateOnBlur={true}
        showSuccessState={true}
        helperText="We use this to send you important updates"
        required
      />

      <ValidatedInput
        id="phone"
        label="Phone Number"
        type="tel"
        value={formData.phone}
        onChange={(val) => setFormData({ ...formData, phone: val })}
        validationFn={(val) => validatePhone(val, false)}
        validateOnBlur={true}
        showSuccessState={true}
        helperText="Optional - we only use this to text you when your holds are ready"
        placeholder="(555) 123-4567"
      />

      <button
        type="submit"
        className="px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors"
      >
        Send Message
      </button>
    </form>
  )
}
```

## See Also

- **Full Documentation:** `/opt/l30/frontend/src/docs/FORM_VALIDATION_GUIDE.md`
- **Live Examples:** `/opt/l30/frontend/src/components/examples/FormValidationExamples.tsx`
- **Complete Report:** `/opt/l30/frontend/FORM_VALIDATION_IMPROVEMENTS_REPORT.md`
- **Brand Voice Guide:** `/opt/l30/frontend/src/docs/BRAND_VOICE_GUIDE.md`

---

**Need Help?** Check the full documentation or view the examples component for working code samples.
