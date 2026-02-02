/**
 * Security Tab
 * Displays password change form and active sessions
 */
import React, { useState } from 'react'
import {
  Loader2,
  Key,
  Eye,
  EyeOff,
  Smartphone,
  RefreshCw,
  Monitor,
} from 'lucide-react'
import { Session } from '../../services/api'

interface SecuritySectionProps {
  sessions: Session[]
  sessionsLoading: boolean
  revokingSessionId: number | null
  onSessionRefresh: () => void
  onRevokeSession: (sessionId: number) => void
  onChangePassword: (currentPassword: string, newPassword: string, confirmPassword: string) => void
  isChangingPassword: boolean
}

export const SecuritySection: React.FC<SecuritySectionProps> = ({
  sessions,
  sessionsLoading,
  revokingSessionId,
  onSessionRefresh,
  onRevokeSession,
  onChangePassword,
  isChangingPassword,
}) => {
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onChangePassword(
      passwordData.currentPassword,
      passwordData.newPassword,
      passwordData.confirmPassword
    )
    if (!isChangingPassword) {
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">
        Security Settings
      </h2>
      <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">
        Manage your password and account security.
      </p>

      <div className="space-y-6">
        {/* Change Password Section */}
        <div className="p-6 bg-cream dark:bg-earth-800 rounded-2xl">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <Key className="w-5 h-5" />
            Change Password
          </h3>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            {/* Current Password */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={passwordData.currentPassword}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, currentPassword: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-sage/30 dark:border-earth-600 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange dark:focus:ring-amber-400 focus:border-transparent"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                >
                  {showCurrentPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={passwordData.newPassword}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, newPassword: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-sage/30 dark:border-earth-600 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange dark:focus:ring-amber-400 focus:border-transparent"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                >
                  {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80 mt-1">
                Password must be at least 8 characters long
              </p>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={passwordData.confirmPassword}
                  onChange={(e) =>
                    setPasswordData({ ...passwordData, confirmPassword: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-sage/30 dark:border-earth-600 rounded-2xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange dark:focus:ring-amber-400 focus:border-transparent"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isChangingPassword}
              className="w-full bg-lsc-orange text-white py-2 rounded-2xl hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isChangingPassword ? (
                <>
                  <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                  Changing Password...
                </>
              ) : (
                <>
                  <Key className="w-5 h-5" />
                  Change Password
                </>
              )}
            </button>
          </form>
        </div>

        {/* Active Sessions Section */}
        <div className="p-6 bg-cream dark:bg-earth-800 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <Smartphone className="w-5 h-5" />
              Active Sessions
            </h3>
            <button
              onClick={onSessionRefresh}
              disabled={sessionsLoading}
              className="flex items-center gap-2 px-3 py-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${sessionsLoading ? 'motion-safe:animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-4">
            These are the devices currently logged into your account. If you see a session you
            don't recognize, revoke it immediately and change your password.
          </p>

          {sessionsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8">
              <Monitor className="w-12 h-12 text-sage/30 mx-auto mb-3" />
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No active sessions</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className={`p-4 rounded-2xl border-2 ${
                    session.is_current
                      ? 'border-lsc-orange/30 bg-lsc-orange/5'
                      : 'border-sage/20 dark:border-earth-600 bg-white dark:bg-lsc-brown'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Monitor className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                        <p className="font-medium text-lsc-dark dark:text-lsc-cream">
                          {session.device_info || 'Unknown Device'}
                        </p>
                        {session.is_current && (
                          <span className="px-2 py-0.5 text-xs bg-lsc-orange text-white rounded-full">
                            Current
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 space-y-1">
                        {session.ip_address && <p>IP: {session.ip_address}</p>}
                        <p>Signed in: {new Date(session.created_at).toLocaleString()}</p>
                      </div>
                    </div>
                    {!session.is_current && (
                      <button
                        onClick={() => onRevokeSession(session.id)}
                        disabled={revokingSessionId === session.id}
                        className="ml-4 px-4 py-2 bg-red-600 text-white rounded-2xl hover:bg-red-700 transition-colors disabled:opacity-50 text-sm"
                      >
                        {revokingSessionId === session.id ? (
                          <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                        ) : (
                          'Revoke'
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
