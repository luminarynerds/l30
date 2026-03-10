/**
 * Form Validation Examples
 * Demonstrates proper usage of validation components and utilities
 * Use this as a reference for implementing validation in your forms
 */

import React, { useState } from 'react'
import { ValidatedInput } from '@/components/ui/validated-input'
import { FormField } from '@/components/FormField'
import { EnhancedFormField } from '@/components/EnhancedFormField'
import { FormError, FormHelper, FormSuccess } from '@/components/ui'
import {
  validateEmail,
  validateName,
  validatePhone,
  validatePassword,
  validatePasswordMatch,
  validateUrl,
} from '@/utils/formValidation'

export function FormValidationExamples(): React.ReactElement {
  // Basic example state
  const [basicEmail, setBasicEmail] = useState('')
  const [basicName, setBasicName] = useState('')

  // Manual validation example state
  const [manualEmail, setManualEmail] = useState('')
  const [manualEmailError, setManualEmailError] = useState<string | null>(null)

  // Full form example state
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    website: '',
  })

  // Handle manual email validation
  const handleManualEmailBlur = () => {
    const error = validateEmail(manualEmail)
    setManualEmailError(error)
  }

  const handleManualEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setManualEmail(e.target.value)
    if (manualEmailError) setManualEmailError(null)
  }

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-12">
      <div>
        <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Form Validation Examples
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Reference implementations for validation components and patterns
        </p>
      </div>

      {/* Example 1: ValidatedInput with Auto-Validation */}
      <section className="space-y-4">
        <h2 className="text-2xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
          1. ValidatedInput with Auto-Validation
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          The ValidatedInput component handles validation automatically on blur.
        </p>

        <div className="bg-lsc-cream dark:bg-earth-800 p-6 rounded-lg space-y-4">
          <ValidatedInput
            id="basic-email"
            label="Email Address"
            type="email"
            value={basicEmail}
            onChange={setBasicEmail}
            validationFn={validateEmail}
            validateOnBlur={true}
            showSuccessState={true}
            helperText="We use this to send you important updates about your account"
            placeholder="your.email@example.com"
            required
          />

          <ValidatedInput
            id="basic-name"
            label="Full Name"
            value={basicName}
            onChange={setBasicName}
            validationFn={(val) => validateName(val, 'first')}
            validateOnBlur={true}
            showSuccessState={true}
            showCharacterCount={true}
            maxLength={100}
            placeholder="Jane Doe"
            required
          />
        </div>

        <details className="bg-earth-100 dark:bg-earth-900 p-4 rounded-lg">
          <summary className="cursor-pointer font-medium text-lsc-dark dark:text-lsc-cream">
            View Code
          </summary>
          <pre className="mt-4 p-4 bg-white dark:bg-lsc-dark rounded overflow-x-auto text-sm">
{`<ValidatedInput
  id="basic-email"
  label="Email Address"
  type="email"
  value={basicEmail}
  onChange={setBasicEmail}
  validationFn={validateEmail}
  validateOnBlur={true}
  showSuccessState={true}
  helperText="We use this to send you important updates"
  required
/>`}
          </pre>
        </details>
      </section>

      {/* Example 2: Manual Validation */}
      <section className="space-y-4">
        <h2 className="text-2xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
          2. Manual Validation with FormField
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Use FormField when you need more control over validation timing.
        </p>

        <div className="bg-lsc-cream dark:bg-earth-800 p-6 rounded-lg">
          <FormField
            id="manual-email"
            label="Email Address"
            type="email"
            value={manualEmail}
            onChange={handleManualEmailChange}
            error={manualEmailError || undefined}
            showSuccessState={true}
            helperText="We'll send a confirmation to this address"
            placeholder="your.email@example.com"
            required
          />
        </div>

        <details className="bg-earth-100 dark:bg-earth-900 p-4 rounded-lg">
          <summary className="cursor-pointer font-medium text-lsc-dark dark:text-lsc-cream">
            View Code
          </summary>
          <pre className="mt-4 p-4 bg-white dark:bg-lsc-dark rounded overflow-x-auto text-sm">
{`const [email, setEmail] = useState('')
const [emailError, setEmailError] = useState<string | null>(null)

const handleEmailBlur = () => {
  const error = validateEmail(email)
  setEmailError(error)
}

const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  setEmail(e.target.value)
  if (emailError) setEmailError(null)
}

<FormField
  id="email"
  label="Email Address"
  type="email"
  value={email}
  onChange={handleEmailChange}
  error={emailError || undefined}
  showSuccessState={true}
  required
/>`}
          </pre>
        </details>
      </section>

      {/* Example 3: Password with Strength Indicator */}
      <section className="space-y-4">
        <h2 className="text-2xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
          3. Password Field with Strength Indicator
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          EnhancedFormField includes a built-in password strength indicator.
        </p>

        <div className="bg-lsc-cream dark:bg-earth-800 p-6 rounded-lg space-y-4">
          <EnhancedFormField
            id="password-example"
            label="Create a Password"
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            placeholder="At least 8 characters"
            minLength={8}
            required
            passwordStrength={true}
            showSuccessState={true}
            helperText="Password requirements: at least 8 characters long, and must include at least one number (0-9)."
          />

          <EnhancedFormField
            id="confirm-password-example"
            label="Confirm Password"
            type="password"
            value={formData.confirmPassword}
            onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
            required
            showSuccessState={true}
            validationFn={(val) => validatePasswordMatch(formData.password, val)}
          />
        </div>
      </section>

      {/* Example 4: Complete Form */}
      <section className="space-y-4">
        <h2 className="text-2xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
          4. Complete Registration Form
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Example of a full form with multiple validated fields.
        </p>

        <form className="bg-lsc-cream dark:bg-earth-800 p-6 rounded-lg space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <ValidatedInput
              id="first-name"
              label="First Name"
              value={formData.firstName}
              onChange={(val) => setFormData({ ...formData, firstName: val })}
              validationFn={(val) => validateName(val, 'first')}
              validateOnBlur={true}
              showSuccessState={true}
              placeholder="Jane"
              required
            />

            <ValidatedInput
              id="last-name"
              label="Last Name"
              value={formData.lastName}
              onChange={(val) => setFormData({ ...formData, lastName: val })}
              validationFn={(val) => validateName(val, 'last')}
              validateOnBlur={true}
              showSuccessState={true}
              placeholder="Doe"
              required
            />
          </div>

          <ValidatedInput
            id="form-email"
            label="Email Address"
            type="email"
            value={formData.email}
            onChange={(val) => setFormData({ ...formData, email: val })}
            validationFn={validateEmail}
            validateOnBlur={true}
            showSuccessState={true}
            helperText="We use this to send you important updates about your account"
            placeholder="your.email@example.com"
            required
          />

          <ValidatedInput
            id="form-phone"
            label="Phone Number"
            type="tel"
            value={formData.phone}
            onChange={(val) => setFormData({ ...formData, phone: val })}
            validationFn={(val) => validatePhone(val, false)}
            validateOnBlur={true}
            showSuccessState={true}
            helperText="Optional - we only use this to text you when your holds are ready"
            placeholder="(555) 867-5309"
          />

          <ValidatedInput
            id="form-website"
            label="Website"
            type="url"
            value={formData.website}
            onChange={(val) => setFormData({ ...formData, website: val })}
            validationFn={(val) => validateUrl(val, false)}
            validateOnBlur={true}
            showSuccessState={true}
            helperText="Optional - your personal or professional website"
            placeholder="https://example.com"
          />

          <div className="pt-4">
            <button
              type="submit"
              className="px-6 py-3 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg font-medium transition-colors"
              onClick={(e) => e.preventDefault()}
            >
              Create Account
            </button>
          </div>
        </form>
      </section>

      {/* Example 5: Individual Validation Components */}
      <section className="space-y-4">
        <h2 className="text-2xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
          5. Individual Validation Components
        </h2>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Use these components separately when building custom form layouts.
        </p>

        <div className="bg-lsc-cream dark:bg-earth-800 p-6 rounded-lg space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
              FormError
            </h3>
            <FormError
              id="example-error"
              error="That email doesn't look quite right. It should look something like: name@example.com"
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
              FormHelper
            </h3>
            <FormHelper
              id="example-helper"
              text="We use this to send you important updates about your account and items you have on hold."
              showIcon={true}
            />
          </div>

          <div>
            <h3 className="text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
              FormSuccess
            </h3>
            <FormSuccess
              id="example-success"
              message="Looks good!"
            />
          </div>
        </div>
      </section>

      {/* Accessibility Features */}
      <section className="space-y-4">
        <h2 className="text-2xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
          Accessibility Features
        </h2>
        <div className="bg-lsc-cream dark:bg-earth-800 p-6 rounded-lg">
          <ul className="space-y-3 text-lsc-dark dark:text-lsc-cream">
            <li className="flex items-start gap-3">
              <span className="text-green-600 dark:text-green-400 font-bold">✓</span>
              <span>Error messages use <code>role="alert"</code> and <code>aria-live="polite"</code> for screen reader announcements</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-green-600 dark:text-green-400 font-bold">✓</span>
              <span>Success states include screen-reader-only text "Valid input"</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-green-600 dark:text-green-400 font-bold">✓</span>
              <span>Required fields marked with both visual (*) and <code>aria-label="required"</code></span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-green-600 dark:text-green-400 font-bold">✓</span>
              <span>Inputs use <code>aria-invalid</code> and <code>aria-describedby</code> to link errors</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-green-600 dark:text-green-400 font-bold">✓</span>
              <span>Password visibility toggles have 44x44px touch targets</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-green-600 dark:text-green-400 font-bold">✓</span>
              <span>All color contrasts meet WCAG AA standards (4.5:1+)</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-green-600 dark:text-green-400 font-bold">✓</span>
              <span>Validation triggers on blur, not on every keystroke (reduces cognitive load)</span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  )
}

export default FormValidationExamples
