import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { verifyEmail } from '../services/api'

export default function VerifyEmailPage(): React.ReactElement {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  const [isVerifying, setIsVerifying] = useState(true)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const doVerify = async () => {
      if (!token) {
        setError("This verification link isn't working")
        setIsVerifying(false)
        return
      }

      try {
        await verifyEmail(token)
        setIsSuccess(true)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Verification failed')
      } finally {
        setIsVerifying(false)
      }
    }

    doVerify()
  }, [token])

  if (isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-900 px-4">
        <div className="max-w-md w-full bg-white dark:bg-stone-800 rounded-2xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 border-4 border-lsc-200 border-t-amber-600 rounded-full motion-safe:animate-spin mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-stone-800 dark:text-stone-100 mb-2">Verifying...</h2>
          <p className="text-stone-600 dark:text-stone-400">
            Please wait while we verify your email address.
          </p>
        </div>
      </div>
    )
  }

  if (isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-900 px-4">
        <div className="max-w-md w-full bg-white dark:bg-stone-800 rounded-2xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-stone-800 dark:text-stone-100 mb-2">Email Verified!</h2>
          <p className="text-stone-600 dark:text-stone-400 mb-6">
            Your email has been successfully verified. You can now access all features.
          </p>
          <Link
            to="/account"
            className="inline-block px-6 py-2 bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl transition-colors"
          >
            Go to My Account
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-900 px-4">
      <div className="max-w-md w-full bg-white dark:bg-stone-800 rounded-2xl shadow-lg p-8 text-center">
        <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-stone-800 dark:text-stone-100 mb-2">Verification Failed</h2>
        <p className="text-stone-600 dark:text-stone-400 mb-6">
          {error || "The verification link may have expired or isn't working."}
        </p>
        <Link
          to="/login"
          className="inline-block px-6 py-2 bg-lsc-orange hover:bg-lsc-orange text-white rounded-2xl transition-colors"
        >
          Return to Login
        </Link>
      </div>
    </div>
  )
}
