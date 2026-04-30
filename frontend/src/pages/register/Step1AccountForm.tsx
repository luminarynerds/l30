import { RefObject } from 'react'
import { Eye, EyeOff, Loader2, Check, AlertCircle } from 'lucide-react'
import GoogleSignInButton from '@/components/GoogleSignInButton'
import { useTranslation } from '../../i18n/I18nContext'
import { getPasswordStrength } from './passwordStrength'
import { RegistrationForm } from './useRegistrationForm'

interface Props {
  form: RegistrationForm
  firstNameRef: RefObject<HTMLInputElement>
  lastNameRef: RefObject<HTMLInputElement>
  emailRef: RefObject<HTMLInputElement>
  passwordRef: RefObject<HTMLInputElement>
  showPassword: boolean
  onTogglePassword: () => void
  duplicateChecking: boolean
  duplicateError: string | null
  error: string
  errorRef: RefObject<HTMLDivElement>
  onContinue: () => void
}

export default function Step1AccountForm({
  form,
  firstNameRef,
  lastNameRef,
  emailRef,
  passwordRef,
  showPassword,
  onTogglePassword,
  duplicateChecking,
  duplicateError,
  error,
  errorRef,
  onContinue,
}: Props): React.ReactElement {
  const { t } = useTranslation()
  const {
    formData,
    fieldErrors,
    touchedFields,
    validFields,
    emailSuggestion,
    handleChange,
    handleBlur,
    acceptEmailSuggestion,
    getFieldClassName,
  } = form
  const passwordStrength = getPasswordStrength(formData.password)

  return (
    <>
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
                ref={firstNameRef}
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
                ref={lastNameRef}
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
              ref={emailRef}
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
              ref={passwordRef}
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
              onClick={onTogglePassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-lsc-dark/70 hover:text-lsc-dark dark:text-lsc-cream/70 dark:hover:text-lsc-cream"
              aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
            >
              {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>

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

      <button
        type="button"
        onClick={onContinue}
        className="w-full py-4 px-6 bg-lsc-orange hover:bg-lsc-orange/90 text-white font-medium text-lg rounded-lg transition-colors flex items-center justify-center gap-2 focus:ring-4 focus:ring-lsc-border"
      >
        Continue
      </button>

      <div className="text-center pt-4 border-t border-lsc-border dark:border-earth-700">
        <p className="text-lsc-dark/70 dark:text-earth-300">
          {t('auth.alreadyHaveAccount')}{' '}
          <a href="/login" className="text-[#9B4B4B] dark:text-lsc-orange-light font-medium hover:underline">
            {t('auth.login')}
          </a>
        </p>
      </div>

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
    </>
  )
}
