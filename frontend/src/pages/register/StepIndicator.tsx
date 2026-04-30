import { Check } from 'lucide-react'
import { useTranslation } from '../../i18n/I18nContext'

interface Props {
  step: 1 | 2
}

export default function StepIndicator({ step }: Props): React.ReactElement {
  const { t } = useTranslation()

  return (
    <nav
      aria-label={t('aria.register.registrationProgress')}
      className="flex items-center justify-center gap-3 mb-6"
    >
      <div
        className={`flex items-center gap-2 ${step === 1 ? 'text-lsc-orange font-medium' : 'text-green-600'}`}
        {...(step === 1 ? { 'aria-current': 'step' as const } : {})}
      >
        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium ${
            step === 1 ? 'bg-lsc-orange text-white' : 'bg-green-600 text-white'
          }`}
        >
          {step > 1 ? <Check className="w-4 h-4" aria-hidden="true" /> : '1'}
        </div>
        <span className="text-sm">
          <span className="sr-only">Step 1: </span>
          <span className="hidden sm:inline">Account</span>
        </span>
      </div>
      <div
        className={`w-8 h-0.5 ${step >= 2 ? 'bg-lsc-orange' : 'bg-lsc-border dark:bg-earth-700'}`}
        aria-hidden="true"
      />
      <div
        className={`flex items-center gap-2 ${step === 2 ? 'text-lsc-orange font-medium' : 'text-lsc-dark/60 dark:text-lsc-cream/70'}`}
        {...(step === 2 ? { 'aria-current': 'step' as const } : {})}
      >
        <div
          className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium ${
            step === 2
              ? 'bg-lsc-orange text-white'
              : 'bg-lsc-border dark:bg-earth-700 text-lsc-dark/50 dark:text-lsc-cream/70'
          }`}
        >
          2
        </div>
        <span className="text-sm">
          <span className="sr-only">Step 2: </span>
          <span className="hidden sm:inline">Preferences</span>
        </span>
      </div>
    </nav>
  )
}
