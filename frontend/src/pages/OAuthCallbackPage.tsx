/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { setAccessToken } from '@/utils/tokenStore'
import { useUnifiedAccessibility } from '@/features/accessibility/hooks/useUnifiedAccessibility'

export default function OAuthCallbackPage(): React.ReactElement {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const { settings } = useUnifiedAccessibility()
  const reduceMotion = settings.sensory?.reduceMotion || false

  useEffect(() => {
    const accessToken = searchParams.get('access_token')
    const isNew = searchParams.get('is_new') === 'true'

    if (!accessToken) {
      setError("Something went wrong during sign-in. Please try again.")
      return
    }

    setAccessToken(accessToken)

    if (isNew) {
      navigate('/account', { replace: true })
    } else {
      navigate('/account', { replace: true })
    }
  }, [searchParams, navigate])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <p className="text-red-600 dark:text-red-400 mb-4" role="alert">{error}</p>
          <a
            href="/login"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            Back to sign in
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center">
        {reduceMotion ? (
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Signing you in...</p>
        ) : (
          <>
            <Loader2 className="w-8 h-8 motion-safe:animate-spin text-blue-500 mx-auto mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Signing you in...</p>
          </>
        )}
      </div>
    </div>
  )
}
