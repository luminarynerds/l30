/**
 * First-run onboarding: migration wizard with welcome framing.
 */
import React from 'react'
import { Library } from 'lucide-react'
import MigrationWizardPage from './MigrationWizardPage'
import { useTranslation } from '@/i18n'

export default function OnboardingMigrationPage() {
  const { t } = useTranslation()
  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-accent/10 to-gray-50 dark:from-gray-800 dark:to-gray-900">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-brand-accent to-orange-600 text-white py-12 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <Library className="w-12 h-12 mx-auto mb-4 opacity-90" />
          <h1 className="text-4xl font-bold mb-3">{t('onboardingMigration.welcomeToLscLibrary')}</h1>
          <p className="text-lg opacity-90 mb-2">
            Let's import your library's data from your previous system
          </p>
          <p className="text-sm opacity-75">
            This wizard will guide you through a quick and easy migration process
          </p>
        </div>
      </div>

      {/* Wizard Content */}
      <div className="py-8">
        <MigrationWizardPage />
      </div>

      {/* Footer Help */}
      <div className="bg-gray-100 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 py-8 px-4 mt-12">
        <div className="max-w-2xl mx-auto text-center text-sm text-gray-600 dark:text-gray-400">
          <p>
            Need help? Check out our{' '}
            <a href="/help" className="text-brand-accent hover:underline">
              migration guide
            </a>{' '}
            or contact support.
          </p>
        </div>
      </div>
    </div>
  )
}
