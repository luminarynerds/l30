/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { validateRegistration, validateEmail, validatePassword, validateName, validatePhone } from '../utils/authValidation'
import { normalizeAuthError } from '../utils/authErrors'
import { AUTH_CONFIG } from '../constants/authConfig'
import { useTranslation } from '../i18n/I18nContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { getAccessToken } from '@/utils/tokenStore'
import { PatronWelcomeWizard } from '../components/onboarding'
import { resendVerification, saveRegistrationPreferences } from '@/api/auth-api'
import { suggestEmailCorrection } from '@/utils/emailTypos'
import { useEmailDuplicateCheck } from '@/hooks/useEmailDuplicateCheck'
import { useAddressAutocomplete } from '@/hooks/useAddressAutocomplete'
import { useJourneyTracker } from '@/hooks/useJourneyTracker'
import { RegistrationStepIndicator } from '@/components/register/RegistrationStepIndicator'
import { RegistrationSuccess } from '@/components/register/RegistrationSuccess'
import { Step1AccountFields } from '@/components/register/Step1AccountFields'
import { Step2PreferencesFields, CardDelivery } from '@/components/register/Step2PreferencesFields'

const STEP1_FIELDS = ['first_name', 'last_name', 'email', 'password'] as const

function validateField(fieldName: string, value: string): string | undefined {
  let result: { isValid: boolean; error?: string }
  switch (fieldName) {
    case 'first_name': result = validateName(value, 'first'); break
    case 'last_name':  result = validateName(value, 'last');  break
    case 'email':      result = validateEmail(value);         break
    case 'password':   result = validatePassword(value);      break
    case 'phone':      result = validatePhone(value);         break
    default: return undefined
  }
  return result.isValid ? undefined : result.error
}

// eslint-disable-next-line complexity
export default function RegisterPage(): React.ReactElement {
  usePageTitle('Register for a Library Card')
  const { trackStage } = useJourneyTracker({ journeyType: 'register', isNewUser: true })
  const navigate = useNavigate()
  const { register } = useAuth()
  const { t } = useTranslation()

  const [showPassword, setShowPassword] = useState(false)
  const [registrationStep, setRegistrationStep] = useState<1 | 2>(1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [libraryCard, setLibraryCard] = useState('')
  const [showWelcomeWizard, setShowWelcomeWizard] = useState(false)
  const [resendingEmail, setResendingEmail] = useState(false)
  const [resendSuccess, setResendSuccess] = useState(false)
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null)
  const [cardDelivery, setCardDelivery] = useState<CardDelivery>(null)
  const [licenseData] = useState<Record<string, string> | null>(null)

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({})
  const [validFields, setValidFields] = useState<Record<string, boolean>>({})

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: '',
    address: '',
  })

  const errorRef = useRef<HTMLDivElement>(null)
  const fieldRefs = {
    first_name: useRef<HTMLInputElement>(null),
    last_name: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    password: useRef<HTMLInputElement>(null),
  }

  // Focus the error summary when errors appear so screen readers announce it
  useEffect(() => {
    if (error && errorRef.current) errorRef.current.focus()
  }, [error])

  // Journey tracking: registration started
  useEffect(() => { trackStage('registration_started') }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const { duplicateError, duplicateChecking } = useEmailDuplicateCheck({
    email: formData.email,
    phone: formData.phone,
    emailFieldError: fieldErrors.email,
    phoneFieldError: fieldErrors.phone,
  })

  const {
    suggestions: addressSuggestions,
    showSuggestions: showAddressSuggestions,
    setShowSuggestions: setShowAddressSuggestions,
  } = useAddressAutocomplete(formData.address)

  const updateFieldValidation = (fieldName: string, value: string): string | undefined => {
    const err = validateField(fieldName, value)
    setFieldErrors(prev => {
      if (err) return { ...prev, [fieldName]: err }
      const { [fieldName]: _removed, ...rest } = prev
      return rest
    })
    setValidFields(prev => ({ ...prev, [fieldName]: !err && value.length > 0 }))
    return err
  }

  const handleBlur = (fieldName: string) => {
    setTouchedFields(prev => ({ ...prev, [fieldName]: true }))
    const value = formData[fieldName as keyof typeof formData]
    const err = updateFieldValidation(fieldName, value)
    if (fieldName === 'email' && !err) {
      setEmailSuggestion(suggestEmailCorrection(value))
    }
  }

  const handleChange = (fieldName: string, value: string) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }))
    if (fieldName === 'email') setEmailSuggestion(null)
    if (touchedFields[fieldName]) updateFieldValidation(fieldName, value)
  }

  const acceptEmailSuggestion = () => {
    if (!emailSuggestion) return
    setFormData(prev => ({ ...prev, email: emailSuggestion }))
    setEmailSuggestion(null)
    setValidFields(prev => ({ ...prev, email: true }))
  }

  const handleResendVerification = async () => {
    if (resendingEmail || !formData.email) return
    setResendingEmail(true)
    setResendSuccess(false)
    try {
      await resendVerification(formData.email)
      setResendSuccess(true)
    } catch {
      // Silent fail - API always returns success for security
    } finally {
      setResendingEmail(false)
    }
  }

  const focusFirstError = (errors: Record<string, string>) => {
    for (const field of STEP1_FIELDS) {
      const ref = fieldRefs[field]?.current
      if (errors[field] && ref) {
        ref.focus()
        ref.scrollIntoView({ behavior: 'smooth', block: 'center' })
        break
      }
    }
  }

  const handleStepContinue = () => {
    setError('')
    const touched: Record<string, boolean> = {}
    const errors: Record<string, string> = {}

    for (const field of STEP1_FIELDS) {
      touched[field] = true
      const err = validateField(field, formData[field])
      if (err) errors[field] = err
    }
    setTouchedFields(prev => ({ ...prev, ...touched }))

    if (duplicateError) {
      setError('This email is already registered. Please log in or use "Forgot Password" to reset your account.')
      return
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(prev => ({ ...prev, ...errors }))
      setError(Object.values(errors)[0]!)
      focusFirstError(errors)
      return
    }

    setRegistrationStep(2)
    trackStage('personal_info_entered')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (duplicateError) {
      setError('This email is already registered. Please log in or use "Forgot Password" to reset your account.')
      return
    }

    setTouchedFields({ first_name: true, last_name: true, email: true, password: true })

    const validationResult = validateRegistration(formData)
    if (!validationResult.isValid) {
      setFieldErrors(validationResult.errors)
      setError(Object.values(validationResult.errors)[0] || t('auth.genericRegisterError'))
      focusFirstError(validationResult.errors)
      return
    }

    setIsLoading(true)
    try {
      trackStage('verification_sent')
      const newUser = await register(formData)
      setLibraryCard(newUser.library_card || '')
      sessionStorage.setItem('cardDelivery', cardDelivery || 'print')
      sessionStorage.setItem('registrationData', JSON.stringify({ cardDelivery, licenseData }))
      setSuccess(true)
      trackStage('registration_completed')
    } catch (err) {
      const authError = normalizeAuthError(err)
      const lower = authError.message.toLowerCase()
      if (lower.includes('email already registered') || lower.includes('email already exists')) {
        setError('An account with this email already exists. Try logging in instead, or use "Forgot Password" if you need to reset your password.')
      } else {
        setError(authError.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  // Show welcome wizard after successful registration
  useEffect(() => {
    if (success && !showWelcomeWizard) {
      const timer = setTimeout(() => setShowWelcomeWizard(true), AUTH_CONFIG.TIMEOUTS.PAGE_SUCCESS)
      return () => clearTimeout(timer)
    }
  }, [success, showWelcomeWizard])

  const handleWelcomeWizardClose = async () => {
    try {
      const token = getAccessToken()
      if (token) {
        await saveRegistrationPreferences(token, cardDelivery || 'print', true)
      }
    } catch {
      console.debug('Failed to save registration preferences')
    }
    setShowWelcomeWizard(false)
    navigate('/account')
  }

  // Clear any stale status announcements on mount (e.g., from 404 navigation)
  useEffect(() => {
    const statusEl = document.querySelector('[role="status"]')
    if (statusEl && statusEl.textContent?.includes("couldn't find")) {
      statusEl.textContent = ''
    }
  }, [])

  return (
    <main className="min-h-screen bg-lsc-cream dark:bg-lsc-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
            {success ? t('auth.welcome') : t('auth.joinOurLibrary')}
          </h1>
          <p className="text-lg text-lsc-dark/70 dark:text-earth-300">
            {success ? t('auth.accountCreated') : registrationStep === 1 ? t('auth.createFreeAccount') : 'Almost done! Set your preferences.'}
          </p>
        </div>

        {success ? (
          <RegistrationSuccess
            libraryCard={libraryCard}
            email={formData.email}
            resendingEmail={resendingEmail}
            resendSuccess={resendSuccess}
            showWelcomeWizard={showWelcomeWizard}
            onResendVerification={handleResendVerification}
          />
        ) : (
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-8">
            <RegistrationStepIndicator step={registrationStep} />

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="bg-earth-50 dark:bg-earth-800/30 border border-earth-200 dark:border-earth-700 rounded-lg p-3 text-sm text-earth-600 dark:text-earth-300 mb-4">
                <p className="mb-1">
                  <strong>Applied for a library card?</strong> Your application is reviewed separately (1-2 business days). You can create your account now and your card will be linked once approved.
                </p>
                <p>
                  <Link to="/card-application?tab=check" className="text-[#9B4B4B] dark:text-lsc-orange-light hover:text-[#9B4B4B]/80 dark:hover:text-lsc-orange-light/80 font-medium underline">
                    Check application status
                  </Link>
                  {' · '}
                  <Link to="/card-application" className="text-[#9B4B4B] dark:text-lsc-orange-light hover:text-[#9B4B4B]/80 dark:hover:text-lsc-orange-light/80 font-medium underline">
                    Apply for a card
                  </Link>
                  {' · '}
                  <Link to="/get-started" className="text-[#9B4B4B] dark:text-lsc-orange-light hover:text-[#9B4B4B]/80 dark:hover:text-lsc-orange-light/80 font-medium underline">
                    Full getting started guide
                  </Link>
                </p>
              </div>

              {registrationStep === 1 && (
                <Step1AccountFields
                  formData={formData}
                  fieldErrors={fieldErrors}
                  touchedFields={touchedFields}
                  validFields={validFields}
                  fieldRefs={fieldRefs}
                  emailSuggestion={emailSuggestion}
                  duplicateError={duplicateError}
                  duplicateChecking={duplicateChecking}
                  error={error}
                  errorRef={errorRef}
                  showPassword={showPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  onAcceptEmailSuggestion={acceptEmailSuggestion}
                  onTogglePassword={() => setShowPassword(p => !p)}
                  onContinue={handleStepContinue}
                />
              )}

              {registrationStep === 2 && (
                <Step2PreferencesFields
                  formData={formData}
                  fieldErrors={fieldErrors}
                  touchedFields={touchedFields}
                  validFields={validFields}
                  cardDelivery={cardDelivery}
                  setCardDelivery={setCardDelivery}
                  addressSuggestions={addressSuggestions}
                  showAddressSuggestions={showAddressSuggestions}
                  setShowAddressSuggestions={setShowAddressSuggestions}
                  selectAddressSuggestion={(suggestion) => {
                    setFormData(prev => ({ ...prev, address: suggestion.address }))
                    setShowAddressSuggestions(false)
                  }}
                  error={error}
                  errorRef={errorRef}
                  isLoading={isLoading}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  onBack={() => { setRegistrationStep(1); setError('') }}
                />
              )}
            </form>
          </div>
        )}

        <p className="text-center mt-6 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          {t('auth.byCreatingAccount')}{' '}
          <a href="/privacy" className="hover:underline text-[#9B4B4B] dark:text-lsc-orange-light">{t('auth.privacyPolicy')}</a>
        </p>
      </div>

      <PatronWelcomeWizard
        isOpen={showWelcomeWizard}
        onClose={handleWelcomeWizardClose}
      />
    </main>
  )
}
