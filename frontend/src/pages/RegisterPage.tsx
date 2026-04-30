import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { validateRegistration } from '../utils/authValidation'
import { normalizeAuthError } from '../utils/authErrors'
import { AUTH_CONFIG } from '../constants/authConfig'
import { useTranslation } from '../i18n/I18nContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { getAccessToken } from '@/utils/tokenStore'
import { PatronWelcomeWizard } from '../components/onboarding'
import { resendVerification, saveRegistrationPreferences } from '@/api/auth-api'
import StepIndicator from './register/StepIndicator'
import RegistrationSuccess from './register/RegistrationSuccess'
import Step1AccountForm from './register/Step1AccountForm'
import Step2PreferencesForm from './register/Step2PreferencesForm'
import { useRegistrationForm } from './register/useRegistrationForm'
import { useDuplicateChecks } from './register/useDuplicateChecks'
import { useAddressAutocomplete } from './register/useAddressAutocomplete'

const DUPLICATE_EMAIL_GUIDANCE =
  'This email is already registered. Please log in or use "Forgot Password" to reset your account.'

export default function RegisterPage(): React.ReactElement {
  usePageTitle('Register for a Library Card')
  const navigate = useNavigate()
  const { register } = useAuth()
  const { t } = useTranslation()

  const form = useRegistrationForm()
  const { formData, fieldErrors, validateStep1, markAllStep1Touched, setFieldErrors } = form

  const [showPassword, setShowPassword] = useState(false)
  const [registrationStep, setRegistrationStep] = useState<1 | 2>(1)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [libraryCard, setLibraryCard] = useState('')
  const [showWelcomeWizard, setShowWelcomeWizard] = useState(false)
  const [resendingEmail, setResendingEmail] = useState(false)
  const [resendSuccess, setResendSuccess] = useState(false)
  const [cardDelivery, setCardDelivery] = useState<'print' | 'text' | null>(null)
  const [licenseData] = useState<Record<string, string> | null>(null)

  const errorRef = useRef<HTMLDivElement>(null)
  const firstNameRef = useRef<HTMLInputElement>(null)
  const lastNameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const fieldRefs = {
    first_name: firstNameRef,
    last_name: lastNameRef,
    email: emailRef,
    password: passwordRef,
  } as const

  const { duplicateChecking, duplicateError } = useDuplicateChecks({
    email: formData.email,
    emailError: fieldErrors.email,
    phone: formData.phone,
    phoneError: fieldErrors.phone,
  })
  const {
    suggestions: addressSuggestions,
    showSuggestions: showAddressSuggestions,
    setShowSuggestions: setShowAddressSuggestions,
  } = useAddressAutocomplete(formData.address)

  // Focus the error summary when errors appear so screen readers announce it.
  useEffect(() => {
    if (error && errorRef.current) errorRef.current.focus()
  }, [error])

  // Show welcome wizard after successful registration.
  useEffect(() => {
    if (success && !showWelcomeWizard) {
      const timer = setTimeout(() => setShowWelcomeWizard(true), AUTH_CONFIG.TIMEOUTS.PAGE_SUCCESS)
      return () => clearTimeout(timer)
    }
  }, [success, showWelcomeWizard])

  // Clear stale "couldn't find" status announcements (e.g., from 404 navigation).
  useEffect(() => {
    const statusEl = document.querySelector('[role="status"]')
    if (statusEl && statusEl.textContent?.includes("couldn't find")) {
      statusEl.textContent = ''
    }
  }, [])

  const focusFirstError = (errors: Record<string, string>) => {
    const fieldOrder = ['first_name', 'last_name', 'email', 'password'] as const
    for (const field of fieldOrder) {
      if (errors[field] && fieldRefs[field]?.current) {
        fieldRefs[field].current?.focus()
        fieldRefs[field].current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        break
      }
    }
  }

  const handleStepContinue = () => {
    setError('')
    const errors = validateStep1()

    if (duplicateError) {
      setError(DUPLICATE_EMAIL_GUIDANCE)
      return
    }

    if (Object.keys(errors).length > 0) {
      setError(Object.values(errors)[0]!)
      focusFirstError(errors)
      return
    }

    setRegistrationStep(2)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (duplicateError) {
      setError(DUPLICATE_EMAIL_GUIDANCE)
      return
    }

    markAllStep1Touched()

    const validationResult = validateRegistration(formData)
    if (!validationResult.isValid) {
      setFieldErrors(validationResult.errors)
      setError(Object.values(validationResult.errors)[0] || t('auth.genericRegisterError'))
      focusFirstError(validationResult.errors)
      return
    }

    setIsLoading(true)
    try {
      const newUser = await register(formData)
      setLibraryCard(newUser.library_card || '')
      sessionStorage.setItem('cardDelivery', cardDelivery || 'print')
      sessionStorage.setItem('registrationData', JSON.stringify({ cardDelivery, licenseData }))
      setSuccess(true)
    } catch (err) {
      const authError = normalizeAuthError(err)
      const lower = authError.message.toLowerCase()
      if (lower.includes('email already registered') || lower.includes('email already exists')) {
        setError(
          'An account with this email already exists. Try logging in instead, or use "Forgot Password" if you need to reset your password.',
        )
      } else {
        setError(authError.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleResendVerification = async () => {
    if (resendingEmail || !formData.email) return
    setResendingEmail(true)
    setResendSuccess(false)
    try {
      await resendVerification(formData.email)
      setResendSuccess(true)
    } catch {
      // Silent fail - API always returns success for security.
    } finally {
      setResendingEmail(false)
    }
  }

  const handleWelcomeWizardClose = async () => {
    try {
      const token = getAccessToken()
      if (token) await saveRegistrationPreferences(token, cardDelivery || 'print', true)
    } catch {
      console.debug('Failed to save registration preferences')
    }
    setShowWelcomeWizard(false)
    navigate('/account')
  }

  return (
    <main className="min-h-screen bg-lsc-cream dark:bg-lsc-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
            {success ? t('auth.welcome') : t('auth.joinOurLibrary')}
          </h1>
          <p className="text-lg text-lsc-dark/70 dark:text-earth-300">
            {success
              ? t('auth.accountCreated')
              : registrationStep === 1
                ? t('auth.createFreeAccount')
                : 'Almost done! Set your preferences.'}
          </p>
        </div>

        {success ? (
          <RegistrationSuccess
            libraryCard={libraryCard}
            email={formData.email}
            resendingEmail={resendingEmail}
            resendSuccess={resendSuccess}
            onResend={handleResendVerification}
            showWelcomeWizard={showWelcomeWizard}
          />
        ) : (
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-8">
            <StepIndicator step={registrationStep} />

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

              {registrationStep === 1 ? (
                <Step1AccountForm
                  form={form}
                  firstNameRef={firstNameRef}
                  lastNameRef={lastNameRef}
                  emailRef={emailRef}
                  passwordRef={passwordRef}
                  showPassword={showPassword}
                  onTogglePassword={() => setShowPassword(p => !p)}
                  duplicateChecking={duplicateChecking}
                  duplicateError={duplicateError}
                  error={error}
                  errorRef={errorRef}
                  onContinue={handleStepContinue}
                />
              ) : (
                <Step2PreferencesForm
                  form={form}
                  cardDelivery={cardDelivery}
                  onCardDeliveryChange={setCardDelivery}
                  addressSuggestions={addressSuggestions}
                  showAddressSuggestions={showAddressSuggestions}
                  setShowAddressSuggestions={setShowAddressSuggestions}
                  isLoading={isLoading}
                  error={error}
                  errorRef={errorRef}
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

      <PatronWelcomeWizard isOpen={showWelcomeWizard} onClose={handleWelcomeWizardClose} />
    </main>
  )
}
