/* eslint-disable jsx-a11y/click-events-have-key-events */
import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, Loader2, CheckCircle, Mail, Check, AlertCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { validateRegistration, validateEmail, validatePassword, validateName, validatePhone } from '../utils/authValidation'
import { normalizeAuthError } from '../utils/authErrors'
import { AUTH_CONFIG } from '../constants/authConfig'
import { useTranslation} from '../i18n/I18nContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import GoogleSignInButton from '@/components/GoogleSignInButton'
import { getAccessToken } from '@/utils/tokenStore'
import { PatronWelcomeWizard } from '../components/onboarding'
import { resendVerification, checkDuplicate, saveRegistrationPreferences, getAddressSuggestions, AddressSuggestion } from '@/api/auth-api'

// Common email domain typos and their corrections
const EMAIL_TYPO_CORRECTIONS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmal.com': 'gmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'hotmail.co': 'hotmail.com',
  'hitmail.com': 'hotmail.com',
  'outloo.com': 'outlook.com',
  'outlok.com': 'outlook.com',
  'outlook.co': 'outlook.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahoo.co': 'yahoo.com',
  'yhoo.com': 'yahoo.com',
  'icloud.co': 'icloud.com',
  'icoud.com': 'icloud.com',
}

// Calculate password strength (0-4)
const getPasswordStrength = (password: string): { score: number; label: string; color: string } => {
  if (!password) return { score: 0, label: '', color: '' }

  let score = 0

  // Length checks
  if (password.length >= 8) score++
  if (password.length >= 12) score++

  // Character variety checks
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/\d/.test(password)) score++
  if (/[^a-zA-Z0-9]/.test(password)) score++

  // Cap at 4
  score = Math.min(score, 4)

  const labels = ['Weak', 'Fair', 'Good', 'Strong', 'Excellent']
  const colors = [
    'bg-red-500',
    'bg-orange-500',
    'bg-yellow-500',
    'bg-green-500',
    'bg-green-600'
  ]

  return { score, label: labels[score] ?? '', color: colors[score] ?? '' }
}

export default function RegisterPage(): React.ReactElement {
  usePageTitle('Register for a Library Card')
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
  const [duplicateChecking, setDuplicateChecking] = useState(false)
  const [duplicateError, setDuplicateError] = useState<string | null>(null)
  const [cardDelivery, setCardDelivery] = useState<'print' | 'text' | null>(null)
  const [_scanningLicense, _setScanningLicense] = useState(false)
  const [licenseData, _setLicenseData] = useState<Record<string, string> | null>(null)
  const [addressSuggestions, setAddressSuggestions] = useState<AddressSuggestion[]>([])
  const [showAddressSuggestions, setShowAddressSuggestions] = useState(false)

  const errorRef = useRef<HTMLDivElement>(null)

  // Focus the error summary when errors appear so screen readers announce it
  useEffect(() => {
    if (error && errorRef.current) {
      errorRef.current.focus()
    }
  }, [error])

  // Field refs for auto-focus on error
  const fieldRefs = {
    first_name: useRef<HTMLInputElement>(null),
    last_name: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    password: useRef<HTMLInputElement>(null),
  }

  // Field-level errors for inline validation
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  // Track which fields have been touched (for showing errors only after interaction)
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({})
  // Track which fields are valid (for showing checkmarks)
  const [validFields, setValidFields] = useState<Record<string, boolean>>({})

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: '',
    address: '',
  })

  // Check for email typos
  const checkEmailTypo = (email: string): string | null => {
    const parts = email.split('@')
    if (parts.length !== 2) return null

    const domain = parts[1]!.toLowerCase()
    const correction = EMAIL_TYPO_CORRECTIONS[domain]

    if (correction) {
      return `${parts[0]}@${correction}`
    }
    return null
  }

  // Validate a single field and update fieldErrors
  const validateField = (fieldName: string, value: string): string | undefined => {
    let result: { isValid: boolean; error?: string }

    switch (fieldName) {
      case 'first_name':
        result = validateName(value, 'first')
        break
      case 'last_name':
        result = validateName(value, 'last')
        break
      case 'email':
        result = validateEmail(value)
        break
      case 'password':
        result = validatePassword(value)
        break
      case 'phone':
        result = validatePhone(value)
        break
      default:
        return undefined
    }

    return result.isValid ? undefined : result.error
  }

  // Handle field blur - validate and show error if touched
  const handleBlur = (fieldName: string) => {
    setTouchedFields(prev => ({ ...prev, [fieldName]: true }))
    const value = formData[fieldName as keyof typeof formData]
    const error = validateField(fieldName, value)

    setFieldErrors(prev => {
      if (error) {
        return { ...prev, [fieldName]: error }
      } else {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { [fieldName]: _, ...rest } = prev
        return rest
      }
    })

    // Update valid fields status
    setValidFields(prev => ({ ...prev, [fieldName]: !error && value.length > 0 }))

    // Check for email typos on blur
    if (fieldName === 'email' && !error) {
      const suggestion = checkEmailTypo(value)
      setEmailSuggestion(suggestion)
    }
  }

  // Handle field change - clear error if field becomes valid
  const handleChange = (fieldName: string, value: string) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }))

    // Clear email suggestion when user types
    if (fieldName === 'email') {
      setEmailSuggestion(null)
    }

    // Only validate if field was already touched
    if (touchedFields[fieldName]) {
      const error = validateField(fieldName, value)
      setFieldErrors(prev => {
        if (error) {
          return { ...prev, [fieldName]: error }
        } else {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { [fieldName]: _, ...rest } = prev
          return rest
        }
      })
      setValidFields(prev => ({ ...prev, [fieldName]: !error && value.length > 0 }))
    }

  }

  // Accept email suggestion
  const acceptEmailSuggestion = () => {
    if (emailSuggestion) {
      setFormData(prev => ({ ...prev, email: emailSuggestion }))
      setEmailSuggestion(null)
      setValidFields(prev => ({ ...prev, email: true }))
    }
  }

  // Debounced duplicate check for email
  useEffect(() => {
    if (!formData.email || fieldErrors.email) {
      setDuplicateError(null)
      return
    }

    const timer = setTimeout(async () => {
      setDuplicateChecking(true)
      try {
        await checkDuplicate(formData.email)
        setDuplicateError(null)
      } catch (err) {
        if (err instanceof Error) {
          setDuplicateError(err.message)
        }
      } finally {
        setDuplicateChecking(false)
      }
    }, 800) // Wait 800ms after user stops typing

    return () => clearTimeout(timer)
  }, [formData.email, fieldErrors.email])

  // Debounced duplicate check for phone (if entered)
  useEffect(() => {
    if (!formData.phone || fieldErrors.phone) {
      return
    }

    const timer = setTimeout(async () => {
      try {
        await checkDuplicate(undefined, formData.phone)
      } catch (_err) {
        // Phone duplicates are less critical, don't show error
      }
    }, 1000)

    return () => clearTimeout(timer)
  }, [formData.phone, fieldErrors.phone])

  // Debounced address autocomplete
  useEffect(() => {
    if (!formData.address || formData.address.length < 3) {
      setAddressSuggestions([])
      setShowAddressSuggestions(false)
      return
    }

    const timer = setTimeout(async () => {
      try {
        const result = await getAddressSuggestions(formData.address)
        setAddressSuggestions(result.suggestions)
        setShowAddressSuggestions(result.suggestions.length > 0)
      } catch (_err) {
        setAddressSuggestions([])
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [formData.address])

  // Handle resend verification email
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

  // Focus first field with error
  const focusFirstError = (errors: Record<string, string>) => {
    const fieldOrder = ['first_name', 'last_name', 'email', 'password']
    for (const field of fieldOrder) {
      if (errors[field] && fieldRefs[field as keyof typeof fieldRefs]?.current) {
        fieldRefs[field as keyof typeof fieldRefs]!.current?.focus()
        fieldRefs[field as keyof typeof fieldRefs]!.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        break
      }
    }
  }

  // Validate step 1 fields and advance to step 2
  const handleStepContinue = () => {
    setError('')
    const step1Fields = ['first_name', 'last_name', 'email', 'password'] as const
    const touched: Record<string, boolean> = {}
    const errors: Record<string, string> = {}

    for (const field of step1Fields) {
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
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Check if duplicate error exists
    if (duplicateError) {
      setError('This email is already registered. Please log in or use "Forgot Password" to reset your account.')
      return
    }

    // Mark all required fields as touched on submit
    const requiredTouched = {
      first_name: true,
      last_name: true,
      email: true,
      password: true,
    }
    setTouchedFields(requiredTouched)

    // Validate form before submission
    const validationResult = validateRegistration(formData)

    if (!validationResult.isValid) {
      setFieldErrors(validationResult.errors)
      setError(Object.values(validationResult.errors)[0] || t('auth.genericRegisterError'))
      focusFirstError(validationResult.errors)
      return
    }

    setIsLoading(true)

    try {
      const registrationData = formData
      const newUser = await register(registrationData)
      setLibraryCard(newUser.library_card || '')

      // Store card delivery preference and other registration data for use in wizard
      sessionStorage.setItem('cardDelivery', cardDelivery || 'print')
      sessionStorage.setItem('registrationData', JSON.stringify({ cardDelivery, licenseData }))

      setSuccess(true)
    } catch (_err) {
      const authError = normalizeAuthError(_err)
      // Check for duplicate email error and provide helpful guidance
      if (authError.message.toLowerCase().includes('email already registered') ||
          authError.message.toLowerCase().includes('email already exists')) {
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
      const timer = setTimeout(() => {
        setShowWelcomeWizard(true)
      }, AUTH_CONFIG.TIMEOUTS.PAGE_SUCCESS)
      return () => clearTimeout(timer)
    }
  }, [success, showWelcomeWizard])

  // Handle welcome wizard completion
  const handleWelcomeWizardClose = async () => {
    try {
      // Save registration preferences
      const token = getAccessToken()
      if (token) {
        await saveRegistrationPreferences(token, cardDelivery || 'print', true)
      }
    } catch (_err) {
      // Silently fail - preferences are nice to have but not critical
      console.debug('Failed to save registration preferences')
    }

    setShowWelcomeWizard(false)
    navigate('/account')
  }

  // Password strength calculation
  const passwordStrength = getPasswordStrength(formData.password)

  // Helper to get field styling based on validation state
  const getFieldClassName = (fieldName: string, baseClass: string = '') => {
    const hasError = fieldErrors[fieldName] && touchedFields[fieldName]
    const isValid = validFields[fieldName] && touchedFields[fieldName]

    if (hasError) {
      return `${baseClass} border-red-500 dark:border-red-500`
    } else if (isValid) {
      return `${baseClass} border-green-500 dark:border-green-500`
    }
    return `${baseClass} border-lsc-border dark:border-earth-700`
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
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3">
            {success ? t('auth.welcome') : t('auth.joinOurLibrary')}
          </h1>
          <p className="text-lg text-lsc-dark/70 dark:text-earth-300">
            {success ? t('auth.accountCreated') : registrationStep === 1 ? t('auth.createFreeAccount') : 'Almost done! Set your preferences.'}
          </p>
        </div>

        {/* Success State */}
        {success ? (
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-8 text-center space-y-6">
            <CheckCircle className="w-20 h-20 text-green-600 mx-auto" aria-hidden="true" />
            <div className="space-y-3">
              <p className="text-xl text-lsc-dark dark:text-lsc-cream/70">
                {t('auth.youreAllSet')}
              </p>
              <div className="bg-lsc-cream dark:bg-lsc-dark/20 p-6 rounded-lg border-2 border-earth-500">
                <p className="text-sm text-lsc-dark/70 dark:text-earth-300 mb-2">
                  {t('auth.yourLibraryCardNumber')}
                </p>
                <p className="text-3xl font-bold text-lsc-orange dark:text-lsc-orange-light font-mono tracking-wider">
                  {libraryCard}
                </p>
              </div>

              {/* Email verification notice */}
              <div className="bg-earth-50 dark:bg-earth-800/20 p-4 rounded-lg border border-earth-200 dark:border-earth-700">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Mail className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
                  <p className="text-sm font-medium text-earth-800 dark:text-lsc-orange-light/80">
                    Check your email
                  </p>
                </div>
                <p className="text-sm text-lsc-orange dark:text-lsc-orange-light mb-2">
                  We've sent a verification link to <strong>{formData.email}</strong>
                </p>
                <p className="text-xs text-lsc-orange dark:text-lsc-orange-light mb-3">
                  Can't find it? Check your spam or junk folder.
                </p>
                {resendSuccess ? (
                  <p className="text-sm text-green-600 dark:text-green-400">
                    Verification email sent!
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={resendingEmail}
                    className="text-sm text-[#9B4B4B] dark:text-lsc-orange-light hover:underline disabled:opacity-50"
                  >
                    {resendingEmail ? 'Sending...' : "Didn't receive it? Resend verification email"}
                  </button>
                )}
              </div>

              <p className="text-sm text-lsc-dark/70 dark:text-earth-300">
                {showWelcomeWizard ? t('auth.startingWelcomeTour') : t('auth.preparingWelcomeTour')}
              </p>
            </div>
          </div>
        ) : (
          /* Registration Form */
          <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg p-8">
            {/* Step Indicator */}
            <nav aria-label={t('aria.register.registrationProgress')} className="flex items-center justify-center gap-3 mb-6">
              <div
                className={`flex items-center gap-2 ${registrationStep === 1 ? 'text-lsc-orange font-medium' : 'text-green-600'}`}
                {...(registrationStep === 1 ? { 'aria-current': 'step' as const } : {})}
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium ${registrationStep === 1 ? 'bg-lsc-orange text-white' : 'bg-green-600 text-white'}`}>
                  {registrationStep > 1 ? <Check className="w-4 h-4" aria-hidden="true" /> : '1'}
                </div>
                <span className="text-sm"><span className="sr-only">Step 1: </span><span className="hidden sm:inline">Account</span></span>
              </div>
              <div className={`w-8 h-0.5 ${registrationStep >= 2 ? 'bg-lsc-orange' : 'bg-lsc-border dark:bg-earth-700'}`} aria-hidden="true" />
              <div
                className={`flex items-center gap-2 ${registrationStep === 2 ? 'text-lsc-orange font-medium' : 'text-lsc-dark/60 dark:text-lsc-cream/70'}`}
                {...(registrationStep === 2 ? { 'aria-current': 'step' as const } : {})}
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium ${registrationStep === 2 ? 'bg-lsc-orange text-white' : 'bg-lsc-border dark:bg-earth-700 text-lsc-dark/50 dark:text-lsc-cream/70'}`}>
                  2
                </div>
                <span className="text-sm"><span className="sr-only">Step 2: </span><span className="hidden sm:inline">Preferences</span></span>
              </div>
            </nav>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Cross-link: card application + timeline clarity */}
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

              {/* Step 1: Account Details */}
              {registrationStep === 1 && (<>
              <fieldset className="space-y-5">
              <legend className="sr-only">Account details</legend>
              {/* Name Fields */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="first-name" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-2">
                    {t('auth.firstName')} <span className="text-red-600" aria-label={t('aria.addRoleModal.required')}>*</span>
                  </label>
                  <div className="relative">
                    <input
                      ref={fieldRefs.first_name}
                      id="first-name"
                      type="text"
                      required
                      autoComplete="given-name"
                      aria-required="true"
                      aria-invalid={!!fieldErrors.first_name}
                      aria-describedby={fieldErrors.first_name ? 'first-name-error' : undefined}
                      autoFocus
                      value={formData.first_name}
                      onChange={(e) => handleChange('first_name', e.target.value)}
                      onBlur={() => handleBlur('first_name')}
                      className={`w-full px-4 py-3 pr-10 text-base border-2 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream ${getFieldClassName('first_name')}`}
                      placeholder={t('auth.firstNamePlaceholder')}
                      maxLength={100}
                    />
                    {validFields.first_name && touchedFields.first_name && (
                      <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-500" aria-hidden="true" />
                    )}
                  </div>
                  {fieldErrors.first_name && touchedFields.first_name && (
                    <p id="first-name-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
                      {fieldErrors.first_name}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="last-name" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-2">
                    {t('auth.lastName')} <span className="text-red-600" aria-label={t('aria.addRoleModal.required')}>*</span>
                  </label>
                  <div className="relative">
                    <input
                      ref={fieldRefs.last_name}
                      id="last-name"
                      type="text"
                      required
                      autoComplete="family-name"
                      aria-required="true"
                      aria-invalid={!!fieldErrors.last_name}
                      aria-describedby={fieldErrors.last_name ? 'last-name-error' : undefined}
                      value={formData.last_name}
                      onChange={(e) => handleChange('last_name', e.target.value)}
                      onBlur={() => handleBlur('last_name')}
                      className={`w-full px-4 py-3 pr-10 text-base border-2 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream ${getFieldClassName('last_name')}`}
                      placeholder={t('auth.lastNamePlaceholder')}
                      maxLength={100}
                    />
                    {validFields.last_name && touchedFields.last_name && (
                      <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-500" aria-hidden="true" />
                    )}
                  </div>
                  {fieldErrors.last_name && touchedFields.last_name && (
                    <p id="last-name-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
                      {fieldErrors.last_name}
                    </p>
                  )}
                </div>
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-2">
                  {t('auth.emailAddress')} <span className="text-red-600" aria-label={t('aria.addRoleModal.required')}>*</span>
                </label>
                <div className="relative">
                  <input
                    ref={fieldRefs.email}
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    aria-required="true"
                    aria-invalid={!!fieldErrors.email}
                    aria-describedby={fieldErrors.email ? 'email-error' : 'email-hint'}
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    onBlur={() => handleBlur('email')}
                    className={`w-full px-4 py-3 pr-10 text-base border-2 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream ${getFieldClassName('email')}`}
                    placeholder={t('auth.emailPlaceholder')}
                    maxLength={254}
                  />
                  {validFields.email && touchedFields.email && !emailSuggestion && (
                    <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-500" aria-hidden="true" />
                  )}
                </div>
                {fieldErrors.email && touchedFields.email ? (
                  <p id="email-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
                    {fieldErrors.email}
                  </p>
                ) : duplicateError ? (
                  <div className="mt-2 p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-sm text-red-800 dark:text-red-200">{duplicateError}</p>
                      <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                        <a href="/login" className="font-medium hover:underline">Log in</a> or <a href="/forgot-password" className="font-medium hover:underline">reset your password</a>
                      </p>
                    </div>
                  </div>
                ) : duplicateChecking ? (
                  <p className="mt-2 text-sm text-lsc-orange dark:text-lsc-orange-light flex items-center gap-1">
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Checking availability...
                  </p>
                ) : emailSuggestion ? (
                  <div className="mt-2 p-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      Did you mean{' '}
                      <button
                        type="button"
                        onClick={acceptEmailSuggestion}
                        className="font-medium text-amber-700 dark:text-amber-300 hover:underline"
                      >
                        {emailSuggestion}
                      </button>
                      ?
                    </p>
                  </div>
                ) : (
                  <p id="email-hint" className="mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    {t('auth.emailHint')}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-2">
                  {t('auth.createPassword')} <span className="text-red-600" aria-label={t('aria.addRoleModal.required')}>*</span>
                </label>
                <div className="relative">
                  <input
                    ref={fieldRefs.password}
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    aria-required="true"
                    aria-invalid={!!fieldErrors.password}
                    aria-describedby={[
                      fieldErrors.password && touchedFields.password ? 'password-error' : null,
                      'password-hint',
                      formData.password ? 'password-strength' : null,
                    ].filter(Boolean).join(' ')}
                    value={formData.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    onBlur={() => handleBlur('password')}
                    className={`w-full px-4 py-3 pr-12 text-base border-2 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream ${getFieldClassName('password')}`}
                    placeholder={t('auth.passwordPlaceholder')}
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream"
                    aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                  </button>
                </div>

                {/* Password Strength Indicator */}
                {formData.password && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1" aria-hidden="true">
                      {[0, 1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            level <= passwordStrength.score
                              ? passwordStrength.color
                              : 'bg-earth-200 dark:bg-earth-700'
                          }`}
                        />
                      ))}
                    </div>
                    <p id="password-strength" className={`text-xs ${
                      passwordStrength.score <= 1 ? 'text-red-600 dark:text-red-400' :
                      passwordStrength.score === 2 ? 'text-yellow-600 dark:text-yellow-400' :
                      'text-green-600 dark:text-green-400'
                    }`}>
                      Password strength: {passwordStrength.label}
                    </p>
                  </div>
                )}

                {fieldErrors.password && touchedFields.password && (
                  <p id="password-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
                    {fieldErrors.password}
                  </p>
                )}
                <p id="password-hint" className={`mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 ${formData.password ? 'sr-only' : ''}`}>
                  {t('auth.passwordHint')}
                </p>
              </div>
              </fieldset>

              {/* Step 1 Error */}
              {error && (
                <div
                  ref={errorRef}
                  tabIndex={-1}
                  className="p-4 bg-red-50 dark:bg-red-900/20 border-2 border-red-500 rounded-lg"
                  role="alert"
                >
                  <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
                </div>
              )}

              {/* Step 1 Continue Button */}
              <button
                type="button"
                onClick={handleStepContinue}
                className="w-full py-4 px-6 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium text-lg rounded-lg transition-colors flex items-center justify-center gap-2 focus:ring-4 focus:ring-lsc-border"
              >
                Continue
              </button>

              {/* Switch to Login */}
              <div className="text-center pt-4 border-t border-lsc-border dark:border-earth-700">
                <p className="text-lsc-dark/70 dark:text-earth-300">
                  {t('auth.alreadyHaveAccount')}{' '}
                  <a href="/login" className="text-[#9B4B4B] dark:text-lsc-orange-light font-medium hover:underline">
                    {t('auth.login')}
                  </a>
                </p>
              </div>

              {/* Separator */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200 dark:border-gray-700" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400">
                    or
                  </span>
                </div>
              </div>

              <GoogleSignInButton />
              </>)}

              {/* Step 2: Preferences */}
              {registrationStep === 2 && (<>

              {/* Card Delivery Preference */}
              <div className="bg-lsc-cream/30 dark:bg-lsc-dark/50 p-4 rounded-lg border border-lsc-border dark:border-earth-700">
                <p className="text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-3">
                  How would you like your library card? <span className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">(Optional)</span>
                </p>
                <div className="space-y-2">
                  {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
                  <label className="flex items-center p-3 border border-lsc-border dark:border-earth-700 rounded-lg cursor-pointer hover:bg-lsc-cream dark:hover:bg-lsc-dark/70 transition-colors"
                    onClick={() => setCardDelivery('print')}>
                    <input
                      type="radio"
                      name="cardDelivery"
                      value="print"
                      checked={cardDelivery === 'print'}
                      onChange={() => setCardDelivery('print')}
                      className="w-4 h-4 text-lsc-orange"
                    />
                    <span className="ml-3 text-lsc-dark dark:text-lsc-cream">{t('register.printPhysicalCardReadyToday')}</span>
                  </label>
                  {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
                  <label className="flex items-center p-3 border border-lsc-border dark:border-earth-700 rounded-lg cursor-pointer hover:bg-lsc-cream dark:hover:bg-lsc-dark/70 transition-colors"
                    onClick={() => setCardDelivery('text')}>
                    <input
                      type="radio"
                      name="cardDelivery"
                      value="text"
                      checked={cardDelivery === 'text'}
                      onChange={() => setCardDelivery('text')}
                      className="w-4 h-4 text-lsc-orange"
                    />
                    <span className="ml-3 text-lsc-dark dark:text-lsc-cream">{t('register.textDigitalCardInstant')}</span>
                  </label>
                </div>
              </div>

              {/* Optional Fields */}
              <details className="group">
                <summary className="cursor-pointer text-[#9B4B4B] dark:text-lsc-orange-light font-medium hover:underline list-none">
                  <span className="group-open:hidden">+ Add optional information (complete later)</span>
                  <span className="hidden group-open:inline">- Hide optional information</span>
                </summary>
                <div className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="phone" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-2">
                      {t('auth.phoneNumber')} <span className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">({t('common.optional')})</span>
                    </label>
                    <div className="relative">
                      <input
                        id="phone"
                        type="tel"
                        autoComplete="tel"
                        aria-invalid={!!fieldErrors.phone}
                        aria-describedby={fieldErrors.phone ? 'phone-error' : undefined}
                        value={formData.phone}
                        onChange={(e) => handleChange('phone', e.target.value)}
                        onBlur={() => handleBlur('phone')}
                        className={`w-full px-4 py-3 pr-10 text-base border-2 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream ${getFieldClassName('phone')}`}
                        placeholder={t('auth.phonePlaceholder')}
                      />
                      {validFields.phone && touchedFields.phone && (
                        <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-500" aria-hidden="true" />
                      )}
                    </div>
                    {fieldErrors.phone && touchedFields.phone && (
                      <p id="phone-error" className="mt-1 text-sm text-red-600 dark:text-red-400" role="alert">
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>

                  <div className="relative">
                    <label htmlFor="address" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-2">
                      {t('auth.address')} <span className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">({t('common.optional')})</span>
                    </label>
                    <input
                      id="address"
                      type="text"
                      autoComplete="off"
                      value={formData.address}
                      onChange={(e) => handleChange('address', e.target.value)}
                      onFocus={() => formData.address.length >= 3 && setShowAddressSuggestions(true)}
                      className="w-full px-4 py-3 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-orange focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
                      placeholder={t('auth.addressPlaceholder')}
                    />
                    {showAddressSuggestions && addressSuggestions.length > 0 && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-lsc-dark border border-lsc-border dark:border-earth-700 rounded-lg shadow-lg z-10">
                        {addressSuggestions.map((suggestion, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({ ...prev, address: suggestion.address }))
                              setShowAddressSuggestions(false)
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-lsc-cream dark:hover:bg-earth-800 text-sm text-lsc-dark dark:text-lsc-cream border-b border-lsc-border dark:border-earth-700 last:border-b-0"
                          >
                            <div className="font-medium">{suggestion.address}</div>
                            {suggestion.city && (
                              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                                {suggestion.city}, {suggestion.state} {suggestion.zip_code}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </details>

              {/* Error */}
              {error && (
                <div
                  ref={errorRef}
                  id="register-error"
                  tabIndex={-1}
                  className="p-4 bg-red-50 dark:bg-red-900/20 border-2 border-red-500 rounded-lg"
                  role="alert"
                >
                  <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
                  {error.toLowerCase().includes('already exists') && (
                    <div className="mt-3 flex flex-wrap gap-2 justify-center">
                      <a
                        href="/login"
                        className="text-sm text-red-700 dark:text-red-300 font-medium hover:underline"
                      >
                        Log in instead
                      </a>
                      <span className="text-red-600 dark:text-red-400">|</span>
                      <a
                        href="/forgot-password"
                        className="text-sm text-red-700 dark:text-red-300 font-medium hover:underline"
                      >
                        Forgot password?
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Step 2 Actions */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setRegistrationStep(1); setError('') }}
                  className="px-6 py-4 border-2 border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream font-medium text-lg rounded-lg transition-colors hover:bg-lsc-cream dark:hover:bg-earth-700 focus:ring-4 focus:ring-lsc-border"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 py-4 px-6 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-border text-white disabled:text-lsc-dark/60 dark:text-lsc-cream/60 font-medium text-lg rounded-lg transition-colors flex items-center justify-center gap-2 focus:ring-4 focus:ring-lsc-border"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
                      {t('auth.creatingAccount')}
                    </>
                  ) : (
                    t('auth.registerButton')
                  )}
                </button>
              </div>

              <p className="text-center text-sm text-lsc-dark/50 dark:text-lsc-cream/70">
                You can update these preferences anytime in your account settings.
              </p>
              </>)}
            </form>
          </div>
        )}

        {/* Footer */}
        <p className="text-center mt-6 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
          {t('auth.byCreatingAccount')}{' '}
          <a href="/privacy" className="hover:underline text-[#9B4B4B] dark:text-lsc-orange-light">{t('auth.privacyPolicy')}</a>
        </p>
      </div>

      {/* Welcome Wizard Modal */}
      <PatronWelcomeWizard
        isOpen={showWelcomeWizard}
        onClose={handleWelcomeWizardClose}
      />
    </main>
  )
}
