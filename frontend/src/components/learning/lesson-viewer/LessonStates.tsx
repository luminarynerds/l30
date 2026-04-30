import { Link } from 'react-router-dom'
import { useTranslation } from '@/i18n'

const SHELL = 'min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4'

export function UnauthenticatedState() {
  const { t } = useTranslation()
  return (
    <div className={SHELL}>
      <div className="max-w-4xl mx-auto text-center">
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          {t('lessonViewer.pleaseSignInToView')}
        </p>
        <Link to="/account" className="text-lsc-orange dark:text-lsc-orange-light hover:underline">
          Sign In
        </Link>
      </div>
    </div>
  )
}

export function LoadingState() {
  return (
    <div className={SHELL}>
      <div className="max-w-4xl mx-auto motion-safe:animate-pulse">
        <div className="h-8 bg-lsc-cream dark:bg-lsc-brown rounded w-48 mb-6"></div>
        <div className="h-96 bg-lsc-cream dark:bg-lsc-brown rounded-xl"></div>
      </div>
    </div>
  )
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className={SHELL}>
      <div className="max-w-4xl mx-auto">
        <div className="bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl">
          {message}
        </div>
      </div>
    </div>
  )
}
