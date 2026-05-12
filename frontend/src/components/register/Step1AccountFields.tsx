/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { RefObject } from 'react'
import { Eye, EyeOff, Loader2, Check, AlertCircle } from 'lucide-react'
import { useTranslation } from '../../i18n/I18nContext'
import { getPasswordStrength } from '@/utils/passwordStrength'

export interface Step1FormData {
  first_name: string
  last_name: string
  email: string
  password: string
}

interface FieldRefs {
  first_name: RefObject<HTMLInputElement | null>
  last_name: RefObject<HTMLInputElement | null>
  email: RefObject<HTMLInputElement | null>
  password: RefObject<HTMLInputElement | null>
}

interface Props {
  formData: Step1FormData
  fieldErrors: Record<string, string>
  touchedFields: Record<string, boolean>
  validFields: Record<string, boolean>
  fieldRefs: FieldRefs
  emailSuggestion: string | null
  duplicateError: string | null
  duplicateChecking: boolean
  error: string
  errorRef: RefObject<HTMLDivElement | null>
  showPassword: boolean
  onChange: (field: string, value: string) => void
  onBlur: (field: string) => void
  onAcceptEmailSuggestion: () => void
  onTogglePassword: () => void
  onContinue: () => void
}

function fieldClass(
  fieldName: string,
  fieldErrors: Record<string, string>,
  touchedFields: Record<string, boolean>,
  validFields: Record<string, boolean>,
): string {
  const hasError = fieldErrors[fieldName] && touchedFields[fieldName]
  const isValid = validFields[fieldName] && touchedFields[fieldName]
  if (hasError) return 'border-status-danger-500 dark:border-status-danger-500'
  if (isValid) return 'border-status-success-500 dark:border-status-success-500'
  return 'border-lsc-border dark:border-earth-700'
}

export function Step1AccountFields({
  formData,
  fieldErrors,
  touchedFields,
  validFields,
  fieldRefs,
  emailSuggestion,
  duplicateError,
  duplicateChecking,
  error,
  errorRef,
  showPassword,
  onChange,
  onBlur,
  onAcceptEmailSuggestion,
  onTogglePassword,
  onContinue,
}: Props): React.ReactElement {
  const { t } = useTranslation()
  const passwordStrength = getPasswordStrength(formData.password)
  const inputBase = 'w-full px-4 py-3 pr-10 text-base border-2 rounded-lg focus:ring-2 focus:ring-lsc-rose focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream'

  return (
    <>
      <fieldset className="space-y-5">
        <legend className="sr-only">Account details</legend>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="first-name" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-2">
              {t('auth.firstName')} <span className="text-status-danger-600" aria-label={t('aria.addRoleModal.required')}>*</span>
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
                onChange={(e) => onChange('first_name', e.target.value)}
                onBlur={() => onBlur('first_name')}
                className={`${inputBase} ${fieldClass('first_name', fieldErrors, touchedFields, validFields)}`}
                placeholder={t('auth.firstNamePlaceholder')}
                maxLength={100}
              />
              {validFields.first_name && touchedFields.first_name && (
                <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-status-success-500" aria-hidden="true" />
              )}
            </div>
            {fieldErrors.first_name && touchedFields.first_name && (
              <p id="first-name-error" className="mt-1 text-sm text-status-danger-600 dark:text-status-danger-400" role="alert">
                {fieldErrors.first_name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="last-name" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-2">
              {t('auth.lastName')} <span className="text-status-danger-600" aria-label={t('aria.addRoleModal.required')}>*</span>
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
                onChange={(e) => onChange('last_name', e.target.value)}
                onBlur={() => onBlur('last_name')}
                className={`${inputBase} ${fieldClass('last_name', fieldErrors, touchedFields, validFields)}`}
                placeholder={t('auth.lastNamePlaceholder')}
                maxLength={100}
              />
              {validFields.last_name && touchedFields.last_name && (
                <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-status-success-500" aria-hidden="true" />
              )}
            </div>
            {fieldErrors.last_name && touchedFields.last_name && (
              <p id="last-name-error" className="mt-1 text-sm text-status-danger-600 dark:text-status-danger-400" role="alert">
                {fieldErrors.last_name}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="email" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-2">
            {t('auth.emailAddress')} <span className="text-status-danger-600" aria-label={t('aria.addRoleModal.required')}>*</span>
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
              onChange={(e) => onChange('email', e.target.value)}
              onBlur={() => onBlur('email')}
              className={`${inputBase} ${fieldClass('email', fieldErrors, touchedFields, validFields)}`}
              placeholder={t('auth.emailPlaceholder')}
              maxLength={254}
            />
            {validFields.email && touchedFields.email && !emailSuggestion && (
              <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-status-success-500" aria-hidden="true" />
            )}
          </div>
          {fieldErrors.email && touchedFields.email ? (
            <p id="email-error" className="mt-1 text-sm text-status-danger-600 dark:text-status-danger-400" role="alert">
              {fieldErrors.email}
            </p>
          ) : duplicateError ? (
            <div className="mt-2 p-2 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-lg flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-status-danger-600 dark:text-status-danger-400 mt-0.5 flex-shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm text-status-danger-800 dark:text-status-danger-200">{duplicateError}</p>
                <p className="text-xs text-status-danger-700 dark:text-status-danger-300 mt-1">
                  <a href="/login" className="font-medium hover:underline">Log in</a> or <a href="/forgot-password" className="font-medium hover:underline">reset your password</a>
                </p>
              </div>
            </div>
          ) : duplicateChecking ? (
            <p className="mt-2 text-sm text-lsc-rose dark:text-lsc-rose-light flex items-center gap-1">
              <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
              Checking availability...
            </p>
          ) : emailSuggestion ? (
            <div className="mt-2 p-2 bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-lg">
              <p className="text-sm text-status-warning-800 dark:text-status-warning-200">
                Did you mean{' '}
                <button
                  type="button"
                  onClick={onAcceptEmailSuggestion}
                  className="font-medium text-status-warning-700 dark:text-status-warning-300 hover:underline"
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

        <div>
          <label htmlFor="password" className="block text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-2">
            {t('auth.createPassword')} <span className="text-status-danger-600" aria-label={t('aria.addRoleModal.required')}>*</span>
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
              onChange={(e) => onChange('password', e.target.value)}
              onBlur={() => onBlur('password')}
              className={`w-full px-4 py-3 pr-12 text-base border-2 rounded-lg focus:ring-2 focus:ring-lsc-rose focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream ${fieldClass('password', fieldErrors, touchedFields, validFields)}`}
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
                passwordStrength.score <= 1 ? 'text-status-danger-600 dark:text-status-danger-400' :
                passwordStrength.score === 2 ? 'text-status-warning-600 dark:text-status-warning-400' :
                'text-status-success-600 dark:text-status-success-400'
              }`}>
                Password strength: {passwordStrength.label}
              </p>
            </div>
          )}

          {fieldErrors.password && touchedFields.password && (
            <p id="password-error" className="mt-1 text-sm text-status-danger-600 dark:text-status-danger-400" role="alert">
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
          className="p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border-2 border-status-danger-500 rounded-lg"
          role="alert"
        >
          <p className="text-sm text-status-danger-800 dark:text-status-danger-200">{error}</p>
        </div>
      )}

      <button
        type="button"
        onClick={onContinue}
        className="w-full py-4 px-6 bg-lsc-rose hover:bg-lsc-rose/90 text-white font-medium text-lg rounded-lg transition-colors flex items-center justify-center gap-2 focus:ring-4 focus:ring-lsc-border"
      >
        Continue
      </button>

      <div className="text-center pt-4 border-t border-lsc-border dark:border-earth-700">
        <p className="text-lsc-dark/70 dark:text-earth-300">
          {t('auth.alreadyHaveAccount')}{' '}
          <a href="/login" className="text-[#9B4B4B] dark:text-lsc-rose-light font-medium hover:underline">
            {t('auth.login')}
          </a>
        </p>
      </div>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-earth-200 dark:border-earth-700" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-lsc-white dark:bg-earth-900 text-earth-500 dark:text-earth-400">
            or
          </span>
        </div>
      </div>

    </>
  )
}
