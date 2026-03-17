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
import { useTranslation } from '@/i18n'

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
      toast.success('Profile updated successfully')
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
    } catch (err: any) {
      toast.error(err?.message || 'Failed to change email')
    } finally {
      setIsChangingEmail(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Profile Information */}
      <div className="p-4 bg-cream dark:bg-earth-800 rounded-xl">
        <h3 className="font-semibold text-brand-dark dark:text-brand-cream mb-2">
          Profile Information
        </h3>
        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-3">
          Update your account details and contact information.
        </p>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Name
            </label>
            <input
              type="text"
              value={`${user?.first_name || ''} ${user?.last_name || ''}`}
              disabled
              className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-white/50 dark:bg-earth-800/50 text-brand-dark/50 dark:text-brand-cream/50"
            />
            <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50 mt-1">
              To change your name, please visit the circulation desk.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Email
            </label>
            <div className="flex items-center gap-2">
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="flex-1 px-4 py-2 border border-sage/30 rounded-xl bg-white/50 dark:bg-earth-800/50 text-brand-dark/50 dark:text-brand-cream/50"
              />
              <button
                onClick={() => setShowEmailChange(!showEmailChange)}
                className="px-3 py-2 text-sm font-medium text-brand-accent hover:text-brand-accent/80 border border-brand-accent/30 rounded-xl hover:bg-brand-accent/5 transition-colors"
              >
                <Mail className="w-4 h-4 inline mr-1" />
                Change
              </button>
            </div>
          </div>

          {showEmailChange && (
            <div className="p-3 bg-brand-accent/5 border border-brand-accent/20 rounded-xl space-y-2">
              <p className="text-sm text-brand-dark/80 dark:text-brand-cream/80">
                Enter your new email and current password to request a change.
                A verification link will be sent to your new email.
              </p>
              <input
                type="email"
                placeholder="New email address"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-white dark:bg-earth-800"
              />
              <input
                type="password"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-white dark:bg-earth-800"
              />
              <button
                onClick={handleEmailChange}
                disabled={isChangingEmail || !newEmail || !currentPassword}
                className="px-4 py-2 text-sm font-medium text-white bg-brand-accent rounded-xl hover:bg-brand-accent/90 disabled:opacity-50 transition-colors"
              >
                {isChangingEmail ? (
                  <Loader2 className="w-4 h-4 inline animate-spin mr-1" />
                ) : null}
                Send Verification
              </button>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(555) 555-5555"
              maxLength={50}
              className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent/50 focus:border-brand-accent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-dark dark:text-brand-cream mb-1">
              Address
            </label>
            <textarea
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t('components.account.profileEditSection.streetAddressCityStateZip')}
              maxLength={500}
              rows={2}
              className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-white dark:bg-earth-800 text-brand-dark dark:text-brand-cream focus:ring-2 focus:ring-brand-accent/50 focus:border-brand-accent resize-none"
            />
          </div>

          <button
            onClick={handleSaveProfile}
            disabled={isSaving}
            className="px-4 py-2 text-sm font-medium text-white bg-brand-foundation rounded-xl hover:bg-brand-foundation/90 disabled:opacity-50 transition-colors"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 inline animate-spin mr-1" />
            ) : (
              <Save className="w-4 h-4 inline mr-1" />
            )}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  )
}
