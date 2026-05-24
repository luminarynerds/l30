/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { RefObject } from 'react'
import { Loader2, Check } from 'lucide-react'
import { useTranslation } from '../../i18n/I18nContext'
import { AddressSuggestion } from '@/api/auth-api'
import { TurnstileWidget } from '@/components/TurnstileWidget'

export type CardDelivery = 'print' | 'text' | null

interface Step2FormData {
  phone: string
  address: string
}

interface Props {
  formData: Step2FormData
  fieldErrors: Record<string, string>
  touchedFields: Record<string, boolean>
  validFields: Record<string, boolean>
  cardDelivery: CardDelivery
  setCardDelivery: (value: CardDelivery) => void
  addressSuggestions: AddressSuggestion[]
  showAddressSuggestions: boolean
  setShowAddressSuggestions: (show: boolean) => void
  selectAddressSuggestion: (suggestion: AddressSuggestion) => void
  error: string
  errorRef: RefObject<HTMLDivElement>
  isLoading: boolean
  turnstileVerified: boolean
  onTurnstileVerify: (token: string) => void
  onChange: (field: string, value: string) => void
  onBlur: (field: string) => void
  onBack: () => void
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

export function Step2PreferencesFields({
  formData,
  fieldErrors,
  touchedFields,
  validFields,
  cardDelivery,
  setCardDelivery,
  addressSuggestions,
  showAddressSuggestions,
  setShowAddressSuggestions,
  selectAddressSuggestion,
  error,
  errorRef,
  isLoading,
  turnstileVerified,
  onTurnstileVerify,
  onChange,
  onBlur,
  onBack,
}: Props): React.ReactElement {
  const { t } = useTranslation()
  const inputBase = 'w-full px-4 py-3 pr-10 text-base border-2 rounded-lg focus:ring-2 focus:ring-lsc-rose focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream'

  return (
    <>
      <div className="bg-lsc-cream/30 dark:bg-lsc-dark/50 p-4 rounded-lg border border-lsc-border dark:border-earth-700">
        <p className="text-base font-medium text-lsc-dark dark:text-lsc-cream/70 mb-3">
          How would you like your library card? <span className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm">(Optional)</span>
        </p>
        <div className="space-y-2">
          <label className="flex items-center p-3 border border-lsc-border dark:border-earth-700 rounded-lg cursor-pointer hover:bg-lsc-cream dark:hover:bg-lsc-dark/70 transition-colors">
            <input
              type="radio"
              name="cardDelivery"
              value="print"
              checked={cardDelivery === 'print'}
              onChange={() => setCardDelivery('print')}
              className="w-4 h-4 text-lsc-rose"
            />
            <span className="ml-3 text-lsc-dark dark:text-lsc-cream">{t('register.printPhysicalCardReadyToday')}</span>
          </label>
          <label className="flex items-center p-3 border border-lsc-border dark:border-earth-700 rounded-lg cursor-pointer hover:bg-lsc-cream dark:hover:bg-lsc-dark/70 transition-colors">
            <input
              type="radio"
              name="cardDelivery"
              value="text"
              checked={cardDelivery === 'text'}
              onChange={() => setCardDelivery('text')}
              className="w-4 h-4 text-lsc-rose"
            />
            <span className="ml-3 text-lsc-dark dark:text-lsc-cream">{t('register.textDigitalCardInstant')}</span>
          </label>
        </div>
      </div>

      <details className="group">
        <summary className="cursor-pointer text-[#9B4B4B] dark:text-lsc-rose-light font-medium hover:underline list-none">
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
                onChange={(e) => onChange('phone', e.target.value)}
                onBlur={() => onBlur('phone')}
                className={`${inputBase} ${fieldClass('phone', fieldErrors, touchedFields, validFields)}`}
                placeholder={t('auth.phonePlaceholder')}
              />
              {validFields.phone && touchedFields.phone && (
                <Check className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-status-success-500" aria-hidden="true" />
              )}
            </div>
            {fieldErrors.phone && touchedFields.phone && (
              <p id="phone-error" className="mt-1 text-sm text-status-danger-600 dark:text-status-danger-400" role="alert">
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
              onChange={(e) => onChange('address', e.target.value)}
              onFocus={() => formData.address.length >= 3 && setShowAddressSuggestions(true)}
              className="w-full px-4 py-3 text-base border-2 border-lsc-border dark:border-earth-700 rounded-lg focus:ring-2 focus:ring-lsc-rose focus:border-transparent bg-white dark:bg-lsc-dark text-lsc-dark dark:text-lsc-cream"
              placeholder={t('auth.addressPlaceholder')}
            />
            {showAddressSuggestions && addressSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-lsc-white dark:bg-lsc-dark border border-lsc-border dark:border-earth-700 rounded-lg shadow-lg z-10">
                {addressSuggestions.map((suggestion, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectAddressSuggestion(suggestion)}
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

      {error && (
        <div
          ref={errorRef}
          id="register-error"
          tabIndex={-1}
          className="p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border-2 border-status-danger-500 rounded-lg"
          role="alert"
        >
          <p className="text-sm text-status-danger-800 dark:text-status-danger-200">{error}</p>
          {error.toLowerCase().includes('already exists') && (
            <div className="mt-3 flex flex-wrap gap-2 justify-center">
              <a
                href="/login"
                className="text-sm text-status-danger-700 dark:text-status-danger-300 font-medium hover:underline"
              >
                Log in instead
              </a>
              <span className="text-status-danger-600 dark:text-status-danger-400">|</span>
              <a
                href="/forgot-password"
                className="text-sm text-status-danger-700 dark:text-status-danger-300 font-medium hover:underline"
              >
                Forgot password?
              </a>
            </div>
          )}
        </div>
      )}

      <TurnstileWidget onVerify={onTurnstileVerify} />

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-4 border-2 border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream font-medium text-lg rounded-lg transition-colors hover:bg-lsc-cream dark:hover:bg-earth-700 focus:ring-4 focus:ring-lsc-border"
        >
          Back
        </button>
        <button
          type="submit"
          disabled={isLoading || !turnstileVerified}
          className="flex-1 py-4 px-6 bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-lsc-border text-white disabled:text-lsc-dark/70 dark:text-lsc-cream/60 font-medium text-lg rounded-lg transition-colors flex items-center justify-center gap-2 focus:ring-4 focus:ring-lsc-border"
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

      <p className="text-center text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        You can update these preferences anytime in your account settings.
      </p>
    </>
  )
}
