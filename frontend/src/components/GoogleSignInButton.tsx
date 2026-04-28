import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { getOAuthLoginUrl } from '@/api/domains/auth/oauth-api'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'
import { t } from '@/i18n'

interface GoogleSignInButtonProps {
  className?: string
}

export default function GoogleSignInButton({ className = '' }: GoogleSignInButtonProps): React.ReactElement {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const { settings } = useUnifiedAccessibility()
  const reduceMotion = settings.sensory?.reduceMotion || false

  const handleClick = async () => {
    setIsLoading(true)
    setError('')

    try {
      const { authorization_url } = await getOAuthLoginUrl('google')
      window.location.href = authorization_url
    } catch (_err) {
      setError("We couldn't connect to Google. You can try again or sign in with your email instead.")
      setIsLoading(false)
    }
  }

  return (
    <div className={className}>
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400 mb-2" role="alert">
          {error}
        </p>
      )}
      <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70 mb-2">
        You'll be taken to Google to sign in, then brought back here.
      </p>
      <button
        type="button"
        onClick={handleClick}
        disabled={isLoading}
        aria-label={t('aria.googleSignInButton.signInWithYourGoogle')}
        className="w-full flex items-center justify-center gap-3 px-4 py-2.5 border border-lsc-border dark:border-earth-600 rounded-lg bg-lsc-white dark:bg-earth-800 hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        {isLoading ? (
          reduceMotion ? (
            <span className="text-sm text-lsc-dark/60">Connecting...</span>
          ) : (
            <Loader2 className="w-5 h-5 motion-safe:animate-spin text-lsc-dark/60" />
          )
        ) : (
          <>
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            <span className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream">
              Sign in with Google
            </span>
          </>
        )}
      </button>
    </div>
  )
}
