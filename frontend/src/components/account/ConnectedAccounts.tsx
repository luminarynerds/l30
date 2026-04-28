import { useState } from 'react'
import { linkOAuthProvider, unlinkOAuthProvider } from '@/api/domains/auth/oauth-api'
import ConfirmDialog from '@/components/ConfirmDialog'

interface ConnectedAccountsProps {
  hasPassword: boolean
  googleEmail: string | null
  googleConnectedAt: string | null
  onUpdate: () => void
}

export default function ConnectedAccounts({
  hasPassword,
  googleEmail,
  googleConnectedAt,
  onUpdate,
}: ConnectedAccountsProps): React.ReactElement {
  const [isLinking, setIsLinking] = useState(false)
  const [isUnlinking, setIsUnlinking] = useState(false)
  const [showUnlinkConfirm, setShowUnlinkConfirm] = useState(false)
  const [error, setError] = useState('')

  const handleLink = async () => {
    setIsLinking(true)
    setError('')
    try {
      const { authorization_url } = await linkOAuthProvider('google')
      window.location.href = authorization_url
    } catch (_err) {
      setError("We couldn't connect to Google. Please try again.")
      setIsLinking(false)
    }
  }

  const handleUnlink = async () => {
    setIsUnlinking(true)
    setError('')
    try {
      await unlinkOAuthProvider('google')
      setShowUnlinkConfirm(false)
      onUpdate()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.")
    } finally {
      setIsUnlinking(false)
    }
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium text-lsc-dark dark:text-lsc-cream">
        Connected accounts
      </h3>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between p-4 border border-lsc-border dark:border-earth-700 rounded-lg">
        <div className="flex items-center gap-3">
          <svg className="w-6 h-6" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          <div>
            <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
              Google
            </p>
            {googleEmail ? (
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                {googleEmail} &middot; Connected {googleConnectedAt ? new Date(googleConnectedAt).toLocaleDateString() : ''}
              </p>
            ) : (
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/70">
                No Google account connected
              </p>
            )}
          </div>
        </div>

        {googleEmail ? (
          <div className="relative group">
            <button
              onClick={() => setShowUnlinkConfirm(true)}
              disabled={!hasPassword || isUnlinking}
              className="text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Disconnect
            </button>
            {!hasPassword && (
              <div className="absolute right-0 top-full mt-1 w-64 p-2 bg-earth-800 text-white text-xs rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                You'll need to set a password before disconnecting Google, so you can still sign in.
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={handleLink}
            disabled={isLinking}
            className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 disabled:opacity-50"
          >
            {isLinking ? 'Connecting...' : 'Connect'}
          </button>
        )}
      </div>

      <ConfirmDialog
        isOpen={showUnlinkConfirm}
        title="Disconnect Google account?"
        message="You'll still be able to sign in with your email and password."
        confirmLabel="Disconnect"
        confirmVariant="danger"
        onConfirm={handleUnlink}
        onCancel={() => setShowUnlinkConfirm(false)}
        loading={isUnlinking}
      />
    </div>
  )
}
