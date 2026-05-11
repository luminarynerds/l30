/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Settings Tab
 * Displays user profile information, privacy settings, and account deletion options
 */
import React, { useState, useEffect } from 'react'
import { Edit2, Save, X } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  Download,
  Trash2,
  AlertTriangle,
  Loader2,
  Eye,
  EyeOff,
  XCircle,
  CheckCircle,
  Clock,
  ShieldAlert,
} from 'lucide-react'
import { User } from '../../api/api'
import {
  checkDeletionEligibility,
  exportUserData,
  requestDeletion,
  cancelDeletionRequest,
  DeletionEligibility,
} from '../../api/privacy-api'
import { useTranslation} from '@/i18n'

interface SettingsSectionProps {
  user: User | null
  onUpdateProfile: (updates: Record<string, unknown>) => Promise<void>
  onLogout?: () => Promise<void>
  token?: string | null
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  user,
  onUpdateProfile,
  onLogout: _onLogout,
  token: _token,
// eslint-disable-next-line complexity
}) => {
  const { t } = useTranslation()
  // Profile editing state
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [profileData, setProfileData] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
  })
  const [isSavingProfile, setIsSavingProfile] = useState(false)

  // Update profile data when user changes
  useEffect(() => {
    if (user) {
      setProfileData({
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone || '',
      })
    }
  }, [user])

  // Deletion state
  const [eligibility, setEligibility] = useState<DeletionEligibility | null>(null)
  const [eligibilityLoading, setEligibilityLoading] = useState(false)
  const [showDeleteSection, setShowDeleteSection] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [showDeletePassword, setShowDeletePassword] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)

  // Export state
  const [isExporting, setIsExporting] = useState(false)

  // Load eligibility when delete section is opened
  useEffect(() => {
    if (showDeleteSection && !eligibility) {
      loadEligibility()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDeleteSection])

  const loadEligibility = async () => {
    setEligibilityLoading(true)
    try {
      const result = await checkDeletionEligibility()
      setEligibility(result)
    } catch (_err) {
      toast.error(t('components.account.settingsSection.failedToCheckDeletionEligibility'))
    } finally {
      setEligibilityLoading(false)
    }
  }

  const handleSaveProfile = async () => {
    setIsSavingProfile(true)
    try {
      await onUpdateProfile({
        first_name: profileData.first_name,
        last_name: profileData.last_name,
        phone: profileData.phone || null,
      })
      toast.success(t('toast.operationSuccess'))
      setIsEditingProfile(false)
    } catch (_err) {
      toast.error(t('components.account.settingsSection.failedToUpdateProfile'))
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleCancelEdit = () => {
    setProfileData({
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      phone: user?.phone || '',
    })
    setIsEditingProfile(false)
  }

  const handleExportData = async () => {
    setIsExporting(true)
    try {
      const data = await exportUserData()

      // Create downloadable JSON file
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `my-library-data-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success(t('components.account.settingsSection.yourDataHasBeenExported'))
    } catch (_err) {
      toast.error(t('components.account.settingsSection.failedToExportData'))
    } finally {
      setIsExporting(false)
    }
  }

  const handleRequestDeletion = async (e: React.FormEvent) => {
    e.preventDefault()

    if (deleteConfirmText !== 'DELETE') {
      toast.error(t('components.account.settingsSection.pleaseTypeDeleteToConfirm'))
      return
    }

    if (!deletePassword) {
      toast.error(t('components.account.settingsSection.pleaseEnterYourPassword'))
      return
    }

    setIsDeleting(true)
    try {
      const result = await requestDeletion(deletePassword)
      toast.success(result.message)
      setDeletePassword('')
      setDeleteConfirmText('')
      // Reload eligibility to show pending deletion status
      await loadEligibility()
    } catch (err: unknown) {
      const error = err as { message?: string }
      toast.error(error.message || t('toast.deletionRequestFailed'))
    } finally {
      setIsDeleting(false)
    }
  }

  const handleCancelDeletion = async () => {
    setIsCancelling(true)
    try {
      const result = await cancelDeletionRequest()
      toast.success(result.message)
      await loadEligibility()
    } catch (err: unknown) {
      const error = err as { message?: string }
      toast.error(error.message || t('toast.deletionCancelFailed'))
    } finally {
      setIsCancelling(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <div>
      <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-6">
        Account Settings
      </h2>
      <div className="space-y-4">
        {/* Profile Information */}
        <div className="p-4 bg-cream dark:bg-earth-800 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              Profile Information
            </h3>
            {!isEditingProfile ? (
              <button
                onClick={() => setIsEditingProfile(true)}
                className="flex items-center gap-1 px-3 py-1 text-sm text-lsc-rose hover:text-lsc-rose/80 transition-colors"
              >
                <Edit2 className="w-4 h-4" />
                Edit
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCancelEdit}
                  disabled={isSavingProfile}
                  className="flex items-center gap-1 px-3 py-1 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                  Cancel
                </button>
                <button
                  onClick={handleSaveProfile}
                  disabled={isSavingProfile}
                  className="flex items-center gap-1 px-3 py-1 text-sm bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors disabled:opacity-50"
                >
                  {isSavingProfile ? (
                    <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save
                </button>
              </div>
            )}
          </div>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
            Update your account details and preferences.
          </p>
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  First Name
                </label>
                <input
                  type="text"
                  value={isEditingProfile ? profileData.first_name : (user?.first_name || '')}
                  onChange={(e) => setProfileData({ ...profileData, first_name: e.target.value })}
                  disabled={!isEditingProfile}
                  className={`w-full px-4 py-2 border border-sage/30 rounded-xl ${
                    isEditingProfile
                      ? 'bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent'
                      : 'bg-lsc-white/50 dark:bg-earth-700'
                  }`}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Last Name
                </label>
                <input
                  type="text"
                  value={isEditingProfile ? profileData.last_name : (user?.last_name || '')}
                  onChange={(e) => setProfileData({ ...profileData, last_name: e.target.value })}
                  disabled={!isEditingProfile}
                  className={`w-full px-4 py-2 border border-sage/30 rounded-xl ${
                    isEditingProfile
                      ? 'bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent'
                      : 'bg-lsc-white/50 dark:bg-earth-700'
                  }`}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Email
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-lsc-white/50 dark:bg-earth-700"
              />
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                Contact library staff to change your email address
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Phone
              </label>
              <input
                type="tel"
                value={isEditingProfile ? profileData.phone : (user?.phone || '')}
                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                disabled={!isEditingProfile}
                placeholder={isEditingProfile ? 'Enter phone number' : 'Not provided'}
                className={`w-full px-4 py-2 border border-sage/30 rounded-xl ${
                  isEditingProfile
                    ? 'bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent'
                    : 'bg-lsc-white/50 dark:bg-earth-700'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Privacy Settings */}
        <div className="p-4 bg-cream dark:bg-earth-800 rounded-xl">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Privacy</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
            Control your reading history and privacy settings.
          </p>
          <label className="flex items-start space-x-3 cursor-pointer">
            <input
              type="checkbox"
              checked={user?.track_reading_history || false}
              onChange={async (e) => {
                try {
                  await onUpdateProfile({ track_reading_history: e.target.checked })
                  toast.success(e.target.checked ? t('toast.account.yourBorrowingHistoryWillNow') : t('toast.account.yourBorrowingHistoryWillNo'))
                } catch (_err) {
                  toast.error(t('components.account.settingsSection.failedToUpdatePrivacySettings'))
                }
              }}
              className="mt-0.5 w-5 h-5 text-lsc-rose border-sage/30 rounded focus:ring-lsc-rose dark:focus:ring-status-warning-400"
            />
            <div>
              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                Remember what I've borrowed
              </div>
              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
                {user?.track_reading_history
                  ? 'Your past checkouts are saved so you can look back at what you\'ve read. Uncheck to stop saving.'
                  : 'Your checkout history is private and not saved after return. Check this box to start keeping a record.'}
              </div>
            </div>
          </label>
        </div>

        {/* Data Export */}
        <div className="p-4 bg-cream dark:bg-earth-800 rounded-xl">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Your Data</h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
            Download a copy of all your library data including checkout history, holds, favorites,
            and reading lists.
          </p>
          <button
            onClick={handleExportData}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2 bg-lsc-rose text-white rounded-xl hover:bg-lsc-rose/90 transition-colors disabled:opacity-50"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="w-5 h-5" />
                Export My Data
              </>
            )}
          </button>
        </div>

        {/* Account Deletion */}
        <div className="p-4 bg-cream dark:bg-earth-800 rounded-xl">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-status-danger-600" />
            Delete Account
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
            Permanently delete your account and all associated data. This action cannot be undone.
          </p>

          {!showDeleteSection ? (
            <button
              onClick={() => setShowDeleteSection(true)}
              className="flex items-center gap-2 px-4 py-2 bg-status-danger-600 text-white rounded-xl hover:bg-status-danger-700 transition-colors"
            >
              <Trash2 className="w-5 h-5" />
              Delete My Account
            </button>
          ) : (
            <div className="space-y-4 mt-4 p-4 bg-lsc-white dark:bg-lsc-brown rounded-xl border-2 border-status-danger-200 dark:border-status-danger-900">
              {eligibilityLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
                </div>
              ) : eligibility?.has_pending_deletion ? (
                // Show pending deletion status
                <div className="space-y-4">
                  <div className="p-4 bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-xl">
                    <div className="flex items-start gap-3">
                      <Clock className="w-6 h-6 text-status-warning-600 dark:text-status-warning-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-status-warning-800 dark:text-status-warning-200">
                          Deletion Scheduled
                        </p>
                        <p className="text-sm text-status-warning-700 dark:text-status-warning-300 mt-1">
                          Your account is scheduled for deletion on{' '}
                          <strong>{formatDate(eligibility.deletion_scheduled_for!)}</strong>.
                        </p>
                        <p className="text-sm text-status-warning-700 dark:text-status-warning-300 mt-2">
                          You can cancel this request before that date if you change your mind.
                        </p>
                      </div>
                    </div>
                  </div>

                  {eligibility.can_cancel_deletion && (
                    <div className="flex gap-3">
                      <button
                        onClick={handleCancelDeletion}
                        disabled={isCancelling}
                        className="flex items-center gap-2 px-4 py-2 bg-status-success-600 text-white rounded-xl hover:bg-status-success-700 transition-colors disabled:opacity-50"
                      >
                        {isCancelling ? (
                          <>
                            <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                            Cancelling...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-5 h-5" />
                            Keep My Account
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => setShowDeleteSection(false)}
                        className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
                      >
                        Close
                      </button>
                    </div>
                  )}
                </div>
              ) : !eligibility?.eligible ? (
                // Show blockers
                <div className="space-y-4">
                  <div className="p-4 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl">
                    <div className="flex items-start gap-3">
                      <XCircle className="w-6 h-6 text-status-danger-600 dark:text-status-danger-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-status-danger-800 dark:text-status-danger-200">
                          Cannot Delete Account
                        </p>
                        <p className="text-sm text-status-danger-700 dark:text-status-danger-300 mt-1">
                          Please resolve the following before requesting account deletion:
                        </p>
                        <ul className="mt-2 space-y-1 text-sm text-status-danger-700 dark:text-status-danger-300">
                          {eligibility?.blockers.map((blocker, i) => (
                            <li key={i} className="flex items-center gap-2">
                              <span className="w-1.5 h-1.5 bg-status-danger-500 rounded-full" />
                              {blocker.description}
                              {blocker.count && ` (${blocker.count})`}
                              {blocker.total_amount && ` ($${blocker.total_amount.toFixed(2)})`}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowDeleteSection(false)}
                    className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
                  >
                    Close
                  </button>
                </div>
              ) : (
                // Show deletion form
                <div className="space-y-4">
                  <div className="p-4 bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-xl">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-6 h-6 text-status-warning-600 dark:text-status-warning-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-status-warning-800 dark:text-status-warning-200">
                          Warning: This action has consequences
                        </p>
                        <ul className="mt-2 text-sm text-status-warning-700 dark:text-status-warning-300 space-y-1">
                          <li>- Your account will be scheduled for deletion in 30 days</li>
                          <li>- All personal data, favorites, and reading lists will be deleted</li>
                          <li>- Checkout history will be anonymized (kept for library statistics)</li>
                          <li>- Re-registration with this email will be available after 90 days</li>
                          <li>- You can cancel within the 30-day grace period</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                    We recommend{' '}
                    <button
                      onClick={handleExportData}
                      disabled={isExporting}
                      className="text-lsc-rose hover:underline"
                    >
                      exporting your data
                    </button>{' '}
                    before deleting your account.
                  </p>

                  <form onSubmit={handleRequestDeletion} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Confirm your password
                      </label>
                      <div className="relative">
                        <input
                          type={showDeletePassword ? 'text' : 'password'}
                          value={deletePassword}
                          onChange={(e) => setDeletePassword(e.target.value)}
                          placeholder={t('placeholder.authModals.enterYourPassword')}
                          className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-status-danger-500 focus:border-transparent"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowDeletePassword(!showDeletePassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream"
                        >
                          {showDeletePassword ? (
                            <EyeOff className="w-5 h-5" />
                          ) : (
                            <Eye className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                        Type <strong>DELETE</strong> to confirm
                      </label>
                      <input
                        type="text"
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value)}
                        placeholder={t('placeholder.account.typeDelete')}
                        className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-status-danger-500 focus:border-transparent"
                        required
                      />
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="submit"
                        disabled={isDeleting || deleteConfirmText !== 'DELETE' || !deletePassword}
                        className="flex items-center gap-2 px-4 py-2 bg-status-danger-600 text-white rounded-xl hover:bg-status-danger-700 transition-colors disabled:opacity-50"
                      >
                        {isDeleting ? (
                          <>
                            <Loader2 className="w-5 h-5 motion-safe:animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            <Trash2 className="w-5 h-5" />
                            Request Account Deletion
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowDeleteSection(false)
                          setDeletePassword('')
                          setDeleteConfirmText('')
                        }}
                        className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
