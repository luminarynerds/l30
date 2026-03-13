/**
 * Security Tab
 * 7-section security hub: Checklist, 2FA, Password, Recovery, Alerts, Activity, Sessions
 */
import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  Loader2,
  Key,
  Eye,
  EyeOff,
  Smartphone,
  RefreshCw,
  Monitor,
  LogOut,
} from 'lucide-react'
import { Session } from '../../api/api'
import ConfirmDialog from '../ConfirmDialog'
import { useTranslation } from '@/i18n'
import { getSecurityOverview, type SecurityOverview } from '@/api/account-security-api'
import { SecurityChecklist } from './SecurityChecklist'
import { TwoFactorSetup } from './TwoFactorSetup'
import { RecoveryOptions } from './RecoveryOptions'
import { SecurityAlerts } from './SecurityAlerts'
import { SecurityActivity } from './SecurityActivity'

interface SecuritySectionProps {
  sessions: Session[]
  sessionsLoading: boolean
  revokingSessionId: number | null
  onSessionRefresh: () => void
  onRevokeSession: (sessionId: number) => void
  onRevokeAllOtherSessions?: () => void
  isRevokingAllSessions?: boolean
  onChangePassword: (currentPassword: string, newPassword: string, confirmPassword: string) => void
  isChangingPassword: boolean
}

// Password strength calculation
function calculatePasswordStrength(password: string): { score: number; label: string; color: string } {
  let score = 0

  // Length checks
  if (password.length >= 8) score += 1
  if (password.length >= 12) score += 1
  if (password.length >= 16) score += 1

  // Character variety
  if (/[a-z]/.test(password)) score += 1
  if (/[A-Z]/.test(password)) score += 1
  if (/[0-9]/.test(password)) score += 1
  if (/[^a-zA-Z0-9]/.test(password)) score += 1

  // Normalize to 0-4 scale
  const normalizedScore = Math.min(4, Math.floor(score / 2))

  const levels = [
    { label: 'Very Weak', color: 'bg-red-500' },
    { label: 'Weak', color: 'bg-orange-500' },
    { label: 'Fair', color: 'bg-yellow-500' },
    { label: 'Good', color: 'bg-lime-500' },
    { label: 'Strong', color: 'bg-green-500' },
  ]

  const level = levels[normalizedScore] || levels[0]!
  return { score: normalizedScore, label: level!.label, color: level!.color }
}

export const SecuritySection: React.FC<SecuritySectionProps> = ({
  sessions,
  sessionsLoading,
  revokingSessionId,
  onSessionRefresh,
  onRevokeSession,
  onRevokeAllOtherSessions,
  isRevokingAllSessions,
  onChangePassword,
  isChangingPassword,
}) => {
  const { t } = useTranslation()
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [confirmRevokeSessionId, setConfirmRevokeSessionId] = useState<number | null>(null)
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false)
  const sessionToRevoke = sessions.find((s) => s.id === confirmRevokeSessionId)

  // Security overview state
  const [overview, setOverview] = useState<SecurityOverview | null>(null)
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const fetchOverview = useCallback(async () => {
    try {
      const data = await getSecurityOverview()
      setOverview(data)
    } catch {
      // Non-critical — sections still work independently
    }
  }, [])

  useEffect(() => {
    fetchOverview()
  }, [fetchOverview])

  const handleScrollTo = (section: string) => {
    sectionRefs.current[section]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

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
      <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-6">
        Manage your password and account security.
      </p>

      <div className="space-y-6">
        {/* 1. Security Checklist */}
        {overview && (
          <SecurityChecklist overview={overview} onScrollTo={handleScrollTo} />
        )}

        {/* 2. Two-Factor Authentication */}
        <div ref={el => { sectionRefs.current['2fa'] = el }}>
          <TwoFactorSetup
            enabled={overview?.totp_enabled ?? false}
            confirmedAt={overview?.totp_confirmed_at ?? null}
            recoveryCodesRemaining={overview?.recovery_codes_remaining ?? 0}
            onStatusChange={fetchOverview}
          />
        </div>

        {/* 3. Change Password */}
        <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <Key className="w-5 h-5" />
            Change Password
          </h3>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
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
                  className="w-full px-4 py-2 border border-sage/30 dark:border-earth-500 rounded-xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange dark:focus:ring-amber-400 focus:border-transparent"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                >
                  {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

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
                  className="w-full px-4 py-2 border border-sage/30 dark:border-earth-500 rounded-xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange dark:focus:ring-amber-400 focus:border-transparent"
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
              {passwordData.newPassword && (
                <div className="mt-2">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="flex-1 h-2 bg-earth-200 dark:bg-earth-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${calculatePasswordStrength(passwordData.newPassword).color}`}
                        style={{ width: `${(calculatePasswordStrength(passwordData.newPassword).score + 1) * 20}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 min-w-[70px]">
                      {calculatePasswordStrength(passwordData.newPassword).label}
                    </span>
                  </div>
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                    Use 12+ characters with uppercase, lowercase, numbers, and symbols for best security
                  </p>
                </div>
              )}
              {!passwordData.newPassword && (
                <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                  Password must be at least 8 characters long
                </p>
              )}
            </div>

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
                  className="w-full px-4 py-2 border border-sage/30 dark:border-earth-500 rounded-xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange dark:focus:ring-amber-400 focus:border-transparent"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isChangingPassword}
              className="w-full bg-lsc-orange text-white py-2 rounded-xl hover:bg-lsc-orange/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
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

        {/* 4. Recovery Options */}
        <div ref={el => { sectionRefs.current['recovery'] = el }}>
          <RecoveryOptions
            totpEnabled={overview?.totp_enabled ?? false}
            recoveryEmailSet={overview?.recovery_email_set ?? false}
            recoveryEmailVerified={overview?.recovery_email_verified ?? false}
            recoveryCodesRemaining={overview?.recovery_codes_remaining ?? 0}
            onStatusChange={fetchOverview}
          />
        </div>

        {/* 5. Security Alerts */}
        <div ref={el => { sectionRefs.current['alerts'] = el }}>
          <SecurityAlerts
            alertNewLogin={overview?.security_alert_new_login ?? true}
            alertChanges={overview?.security_alert_changes ?? true}
            onStatusChange={fetchOverview}
          />
        </div>

        {/* 6. Recent Activity */}
        <SecurityActivity />

        {/* 7. Active Sessions */}
        <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
              <Smartphone className="w-5 h-5" />
              Active Sessions
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={onSessionRefresh}
                disabled={sessionsLoading}
                className="flex items-center gap-2 px-3 py-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${sessionsLoading ? 'motion-safe:animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
            These are the devices currently logged into your account. If you see a session you
            don't recognize, revoke it immediately and change your password.
          </p>

          {/* Revoke All Other Sessions Button */}
          {sessions.filter(s => !s.is_current).length > 0 && onRevokeAllOtherSessions && (
            <div className="mb-4 p-3 bg-white dark:bg-lsc-brown rounded-xl border border-sage/20 dark:border-earth-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <LogOut className="w-5 h-5 text-red-600" />
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                    {sessions.filter(s => !s.is_current).length} other active session{sessions.filter(s => !s.is_current).length !== 1 ? 's' : ''}
                  </span>
                </div>
                <button
                  onClick={() => setConfirmRevokeAll(true)}
                  disabled={isRevokingAllSessions}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {isRevokingAllSessions ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <LogOut className="w-4 h-4" />
                  )}
                  Sign Out Everywhere Else
                </button>
              </div>
            </div>
          )}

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
                  className={`p-4 rounded-xl border-2 ${
                    session.is_current
                      ? 'border-lsc-orange/30 bg-lsc-orange/5'
                      : 'border-sage/20 dark:border-earth-500 bg-white dark:bg-lsc-brown'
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
                      <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 space-y-1">
                        {session.ip_address && <p>IP: {session.ip_address}</p>}
                        <p>Signed in: {new Date(session.created_at).toLocaleString()}</p>
                        {session.last_active_at && (
                          <p>Last active: {new Date(session.last_active_at).toLocaleString()}</p>
                        )}
                      </div>
                    </div>
                    {!session.is_current && (
                      <button
                        onClick={() => setConfirmRevokeSessionId(session.id)}
                        disabled={revokingSessionId === session.id}
                        className="ml-4 px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 text-sm"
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

      <ConfirmDialog
        isOpen={confirmRevokeSessionId !== null}
        title="Revoke this session?"
        message={
          sessionToRevoke
            ? `Sign out the session on "${sessionToRevoke.device_info || 'Unknown Device'}"${
                sessionToRevoke.ip_address ? ` (IP: ${sessionToRevoke.ip_address})` : ''
              }? That device will need to sign in again.`
            : 'Sign out this session? That device will need to sign in again.'
        }
        confirmText="Yes, revoke"
        cancelText="Go back"
        confirmVariant="danger"
        onConfirm={() => {
          if (confirmRevokeSessionId !== null) {
            onRevokeSession(confirmRevokeSessionId)
          }
          setConfirmRevokeSessionId(null)
        }}
        onCancel={() => setConfirmRevokeSessionId(null)}
      />

      <ConfirmDialog
        isOpen={confirmRevokeAll}
        title={t('components.account.securitySection.signOutAllOtherSessions')}
        message={`This will sign out ${sessions.filter(s => !s.is_current).length} other session${sessions.filter(s => !s.is_current).length !== 1 ? 's' : ''}. Those devices will need to sign in again.`}
        confirmText="Yes, sign out all"
        cancelText="Go back"
        confirmVariant="danger"
        onConfirm={() => {
          if (onRevokeAllOtherSessions) {
            onRevokeAllOtherSessions()
          }
          setConfirmRevokeAll(false)
        }}
        onCancel={() => setConfirmRevokeAll(false)}
      />
    </div>
  )
}
