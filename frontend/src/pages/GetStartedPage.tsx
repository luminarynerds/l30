import { Link } from 'react-router-dom'
import { Rocket, HelpCircle, BookOpen } from 'lucide-react'
import StandardPageLayout from '@/components/StandardPageLayout'
import { StepByStepGuide, type Step } from '@/components/StepByStepGuide'
import { useAuth } from '@/contexts/AuthContext'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useTranslation } from '@/i18n/I18nContext'

const buildSteps = (t: (key: string) => string): Step[] => [
  {
    id: 'apply-card',
    actionTitle: t('getStarted.step1.title'),
    instruction: t('getStarted.step1.instruction'),
    expectedResult: t('getStarted.step1.expectedResult'),
    actionUrl: '/card-application',
    actionLabel: t('getStarted.step1.actionLabel'),
  },
  {
    id: 'create-account',
    actionTitle: t('getStarted.step2.title'),
    instruction: t('getStarted.step2.instruction'),
    expectedResult: t('getStarted.step2.expectedResult'),
    actionUrl: '/register',
    actionLabel: t('getStarted.step2.actionLabel'),
  },
  {
    id: 'first-hold',
    actionTitle: t('getStarted.step3.title'),
    instruction: t('getStarted.step3.instruction'),
    expectedResult: t('getStarted.step3.expectedResult'),
    actionUrl: '/catalog',
    actionLabel: t('getStarted.step3.actionLabel'),
  },
]

export default function GetStartedPage(): React.ReactElement {
  usePageTitle('Get Started')
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()

  // For authenticated users, mark earlier steps as complete
  const markedComplete = isAuthenticated ? ['apply-card', 'create-account'] : []

  const steps = buildSteps(t)

  return (
    <StandardPageLayout
      title={t('getStarted.title')}
      subtitle={t('getStarted.subtitle')}
      icon={Rocket}
      maxWidth="xl"
    >
      <StepByStepGuide
        steps={steps}
        markedComplete={markedComplete}
      />

      {/* Help callout */}
      <section className="mt-10 grid sm:grid-cols-2 gap-4">
        <Link
          to="/ask-librarian"
          className="flex items-center gap-3 p-4 rounded-xl bg-lsc-cream/50 dark:bg-lsc-brown/20 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange transition-colors"
        >
          <HelpCircle className="w-5 h-5 text-lsc-orange flex-shrink-0" aria-hidden="true" />
          <div>
            <span className="font-medium text-sm text-lsc-dark dark:text-lsc-cream">
              {t('getStarted.needHelp')}
            </span>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
              {t('getStarted.needHelpDescription')}
            </p>
          </div>
        </Link>

        <Link
          to="/guides/library-card"
          className="flex items-center gap-3 p-4 rounded-xl bg-lsc-cream/50 dark:bg-lsc-brown/20 border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange transition-colors"
        >
          <BookOpen className="w-5 h-5 text-lsc-orange flex-shrink-0" aria-hidden="true" />
          <div>
            <span className="font-medium text-sm text-lsc-dark dark:text-lsc-cream">
              {t('getStarted.detailedGuide')}
            </span>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
              {t('getStarted.detailedGuideDescription')}
            </p>
          </div>
        </Link>
      </section>
    </StandardPageLayout>
  )
}
