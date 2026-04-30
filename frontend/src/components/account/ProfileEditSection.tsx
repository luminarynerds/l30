/**
 * Profile Edit Section for patron self-service account settings.
 *
 * Allows patrons to edit: phone, address, contact preferences.
 * Email change requires password verification and triggers re-verification.
 */
import { useState } from 'react'
import { Save, Mail, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../contexts/AuthContext'
import { fetchApi } from '../../api/fetchApi'
import { useTranslation} from '@/i18n'

export function ProfileEditSection() {
  const { t } = useTranslation()
  const { user, token, updateProfile } = useAuth()

  const [phone, setPhone] = useState(user?.phone || '')
  const [address, setAddress] = useState(user?.address || '')
  const [isSaving, setIsSaving] = useState(false)

  // Email change state
  const [showEmailChange, setShowEmailChange] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [isChangingEmail, setIsChangingEmail] = useState(false)

  const handleSaveProfile = async () => {
    if (!token) return
    setIsSaving(true)
    try {
      await updateProfile({ phone, address })
      toast.success(t('toast.account.profileUpdatedSuccessfully'))
    } catch {
      toast.error(t('components.account.profileEditSection.failedToUpdateProfile'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleEmailChange = async () => {
    if (!token || !newEmail || !currentPassword) return
    setIsChangingEmail(true)
    try {
      await fetchApi('/patron/profile/change-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          new_email: newEmail,
          current_password: currentPassword,
        }),
      })
      toast.success(t('components.account.profileEditSection.verificationEmailSentToYour'))
      setShowEmailChange(false)
      setNewEmail('')
      setCurrentPassword('')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.account.failedToChangeEmail'))
    } finally {
      setIsChangingEmail(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Profile Information */}
      <div className="p-4 bg-cream dark:bg-earth-800 rounded-xl">
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
          Profile Information
        </h3>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
          Update your account details and contact information.
        </p>
        <fieldset className="space-y-3">
          <legend className="sr-only">Profile Information</legend>
          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Name
            </label>
            <input
              type="text"
              value={`${user?.first_name || ''} ${user?.last_name || ''}`}
              disabled
              className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-lsc-white/50 dark:bg-earth-800/50 text-lsc-dark/50 dark:text-lsc-cream/50"
            />
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-1">
              To change your name, please visit the circulation desk.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Email
            </label>
            <div className="flex items-center gap-2">
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="flex-1 px-4 py-2 border border-sage/30 rounded-xl bg-lsc-white/50 dark:bg-earth-800/50 text-lsc-dark/50 dark:text-lsc-cream/50"
              />
              <button
                onClick={() => setShowEmailChange(!showEmailChange)}
                className="px-3 py-2 text-sm font-medium text-lsc-orange hover:text-lsc-orange/80 border border-lsc-orange/30 rounded-xl hover:bg-lsc-orange/5 transition-colors"
              >
                <Mail className="w-4 h-4 inline mr-1" />
                Change
              </button>
            </div>
          </div>

          {showEmailChange && (
            <fieldset className="p-3 bg-lsc-orange/5 border border-lsc-orange/20 rounded-xl space-y-2">
              <legend className="sr-only">Change email address</legend>
              <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/80">
                Enter your new email and current password to request a change.
                A verification link will be sent to your new email.
              </p>
              <input
                type="email"
                placeholder={t('placeholder.account.newEmailAddress')}
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-lsc-white dark:bg-earth-800"
              />
              <input
                type="password"
                placeholder={t('placeholder.account.currentPassword')}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-lsc-white dark:bg-earth-800"
              />
              <button
                onClick={handleEmailChange}
                disabled={isChangingEmail || !newEmail || !currentPassword}
                className="px-4 py-2 text-sm font-medium text-white bg-lsc-orange rounded-xl hover:bg-lsc-orange/90 disabled:opacity-50 transition-colors"
              >
                {isChangingEmail ? (
                  <Loader2 className="w-4 h-4 inline motion-safe:animate-spin mr-1" />
                ) : null}
                Send Verification
              </button>
            </fieldset>
          )}

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('placeholder.account.5555555555')}
              maxLength={50}
              className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange/50 focus:border-lsc-orange"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
              Address
            </label>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t('components.account.profileEditSection.streetAddressCityStateZip')}
              maxLength={500}
              rows={2}
              className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange/50 focus:border-lsc-orange resize-none"
            />
          </div>

          <button
            onClick={handleSaveProfile}
            disabled={isSaving}
            className="px-4 py-2 text-sm font-medium text-white bg-lsc-green rounded-xl hover:bg-lsc-green/90 disabled:opacity-50 transition-colors"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 inline motion-safe:animate-spin mr-1" />
            ) : (
              <Save className="w-4 h-4 inline mr-1" />
            )}
            Save Changes
          </button>
        </fieldset>
      </div>
    </div>
  )
}
