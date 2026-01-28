/**
 * Settings Tab
 * Displays user profile information and privacy settings
 */
import React from 'react'
import toast from 'react-hot-toast'
import { User } from '../../services/api'

interface SettingsSectionProps {
  user: User | null
  onUpdateProfile: (updates: Record<string, any>) => Promise<void>
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  user,
  onUpdateProfile,
}) => {
  return (
    <div>
      <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">
        Account Settings
      </h2>
      <div className="space-y-4">
        {/* Profile Information */}
        <div className="p-4 bg-cream dark:bg-earth-800 rounded-2xl">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
            Profile Information
          </h3>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-3">
            Update your account details and preferences.
          </p>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Name
              </label>
              <input
                type="text"
                value={user?.first_name || ''}
                disabled
                className="w-full px-4 py-2 border border-sage/30 rounded-2xl bg-white/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                Email
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-4 py-2 border border-sage/30 rounded-2xl bg-white/50"
              />
            </div>
          </div>
        </div>

        {/* Privacy Settings */}
        <div className="p-4 bg-cream dark:bg-earth-800 rounded-2xl">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-2">Privacy</h3>
          <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-3">
            Control your reading history and privacy settings.
          </p>
          <label className="flex items-center space-x-3 cursor-pointer">
            <input
              type="checkbox"
              checked={user?.track_reading_history || false}
              onChange={async (e) => {
                try {
                  await onUpdateProfile({ track_reading_history: e.target.checked })
                  toast.success(
                    e.target.checked
                      ? 'Reading history tracking enabled'
                      : 'Reading history tracking disabled'
                  )
                } catch (err) {
                  toast.error('Failed to update privacy settings')
                }
              }}
              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
            />
            <div>
              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                Track My Reading History
              </div>
              <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/80">
                When enabled, your checkout history will be saved and visible in the History tab
              </div>
            </div>
          </label>
        </div>
      </div>
    </div>
  )
}
