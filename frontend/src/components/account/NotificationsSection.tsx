/**
 * Notifications Tab
 * Displays and manages notification preferences
 */
import React from 'react'
import {
  Loader2,
  Bell,
  Smartphone,
  CheckCircle,
  AlertCircle,
} from 'lucide-react'
import { NotificationPreferences } from '../../api/api'

interface NotificationsSectionProps {
  preferences: NotificationPreferences | null
  loading: boolean
  saving: boolean
  onUpdate: (field: string, value: boolean | number) => void
}

export const NotificationsSection: React.FC<NotificationsSectionProps> = ({
  preferences,
  loading,
  saving,
  onUpdate,
}) => {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
      </div>
    )
  }

  if (!preferences) {
    return (
      <div className="text-center py-12">
        <Bell className="w-12 h-12 text-sage/30 mx-auto mb-3" />
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Unable to load notification preferences</p>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream mb-6">
        Notification Preferences
      </h2>
      <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
        Manage how you receive updates from the library.
      </p>

      {/* Link to advanced notification preferences */}
      <a
        href="/notifications/preferences"
        className="inline-flex items-center gap-2 px-4 py-2 mb-6 bg-lsc-orange/10 hover:bg-lsc-orange/20 text-lsc-orange rounded-xl text-sm font-medium transition-colors"
      >
        <Bell className="w-4 h-4" />
        Advanced Preferences (Digest & Quiet Hours)
      </a>

      <div className="space-y-4">
        {/* Email Notifications Section */}
        <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            Email Notifications
          </h3>
          <div className="space-y-4">
            {/* Checkout Receipt */}
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.email_checkout_receipt}
                onChange={(e) => onUpdate('email_checkout_receipt', e.target.checked)}
                disabled={saving}
                className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange dark:focus:ring-amber-400"
              />
              <div className="flex-1">
                <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  Checkout Receipt
                </div>
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                  Receive an email confirmation when you check out items
                </div>
              </div>
            </label>

            {/* Due Date Reminder */}
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.email_due_date_reminder}
                onChange={(e) => onUpdate('email_due_date_reminder', e.target.checked)}
                disabled={saving}
                className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange dark:focus:ring-amber-400"
              />
              <div className="flex-1">
                <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  Due Date Reminder
                </div>
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                  Get reminded before your items are due
                </div>
              </div>
            </label>

            {/* Overdue Notice */}
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.email_overdue_notice}
                onChange={(e) => onUpdate('email_overdue_notice', e.target.checked)}
                disabled={saving}
                className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange dark:focus:ring-amber-400"
              />
              <div className="flex-1">
                <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  Overdue Notice
                </div>
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                  Receive notifications when items become overdue
                </div>
              </div>
            </label>

            {/* Hold Ready */}
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.email_hold_ready}
                onChange={(e) => onUpdate('email_hold_ready', e.target.checked)}
                disabled={saving}
                className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange dark:focus:ring-amber-400"
              />
              <div className="flex-1">
                <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  Hold Ready for Pickup
                </div>
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                  Get notified when your holds are ready to pick up
                </div>
              </div>
            </label>

            {/* Hold Expiring */}
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.email_hold_expiring}
                onChange={(e) => onUpdate('email_hold_expiring', e.target.checked)}
                disabled={saving}
                className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange dark:focus:ring-amber-400"
              />
              <div className="flex-1">
                <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  Hold Expiring Soon
                </div>
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                  Receive reminders before your holds expire
                </div>
              </div>
            </label>

            {/* Hold Cancelled */}
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.email_hold_cancelled}
                onChange={(e) => onUpdate('email_hold_cancelled', e.target.checked)}
                disabled={saving}
                className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange dark:focus:ring-amber-400"
              />
              <div className="flex-1">
                <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  Hold Cancelled
                </div>
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                  Be notified if your hold is cancelled
                </div>
              </div>
            </label>

            {/* Fine Notice */}
            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.email_fine_notice}
                onChange={(e) => onUpdate('email_fine_notice', e.target.checked)}
                disabled={saving}
                className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange dark:focus:ring-amber-400"
              />
              <div className="flex-1">
                <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                  Fine Notice
                </div>
                <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                  Receive notifications about fines on your account
                </div>
              </div>
            </label>
          </div>
        </div>

        {/* Reminder Timing Section */}
        <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4">
            Reminder Timing
          </h3>
          <div className="space-y-4">
            {/* Due Date Reminder Days */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Due Date Reminder (days before due date)
              </label>
              <input
                type="number"
                min="0"
                max="14"
                value={preferences.due_date_reminder_days}
                onChange={(e) => onUpdate('due_date_reminder_days', parseInt(e.target.value) || 0)}
                disabled={saving}
                className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange dark:focus:ring-amber-400 focus:border-transparent"
              />
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                How many days before the due date should we remind you?
              </p>
            </div>

            {/* Hold Expiring Reminder Days */}
            <div>
              <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Hold Expiring Reminder (days before expiration)
              </label>
              <input
                type="number"
                min="0"
                max="7"
                value={preferences.hold_expiring_reminder_days}
                onChange={(e) => onUpdate('hold_expiring_reminder_days', parseInt(e.target.value) || 0)}
                disabled={saving}
                className="w-full px-4 py-2 border border-sage/30 rounded-xl bg-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange dark:focus:ring-amber-400 focus:border-transparent"
              />
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                How many days before a hold expires should we remind you to pick it up?
              </p>
            </div>
          </div>
        </div>

        {/* SMS Notifications Section */}
        <div className="p-6 bg-cream dark:bg-earth-800 rounded-xl">
          <h3 className="font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
            <Smartphone className="w-5 h-5" />
            SMS Notifications
          </h3>
          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-4">
            Receive text message notifications for important library alerts.
          </p>

          {/* Enable SMS Toggle */}
          <label className="flex items-center space-x-3 cursor-pointer mb-4 pb-4 border-b border-sage/20 dark:border-earth-700">
            <input
              type="checkbox"
              checked={preferences.sms_notifications_enabled || false}
              onChange={(e) => onUpdate('sms_notifications_enabled', e.target.checked)}
              disabled={saving}
              className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
            />
            <div className="flex-1">
              <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                Enable SMS Notifications
              </div>
              <div className="text-xs text-lsc-dark/70 dark:text-lsc-cream/80">
                Standard messaging rates may apply
              </div>
            </div>
          </label>

          {preferences.sms_notifications_enabled && (
            <div className="space-y-4">
              {/* Phone Number Status */}
              <div className="flex items-center gap-2 p-3 rounded-lg bg-white dark:bg-lsc-brown">
                {preferences.sms_phone_verified ? (
                  <>
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="text-sm text-green-700 dark:text-green-400">
                      SMS enabled for {preferences.sms_phone_number || 'your phone'}
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-5 h-5 text-amber-600" />
                    <span className="text-sm text-amber-700 dark:text-amber-400">
                      Phone number not verified - contact library staff to enable SMS
                    </span>
                  </>
                )}
              </div>

              {/* SMS Notification Types */}
              {preferences.sms_phone_verified && (
                <div className="space-y-3 pt-2">
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.sms_due_date_reminder || false}
                      onChange={(e) => onUpdate('sms_due_date_reminder', e.target.checked)}
                      disabled={saving}
                      className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                    />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                        Due Date Reminders
                      </div>
                    </div>
                  </label>

                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.sms_overdue_notice || false}
                      onChange={(e) => onUpdate('sms_overdue_notice', e.target.checked)}
                      disabled={saving}
                      className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                    />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                        Overdue Notices
                      </div>
                    </div>
                  </label>

                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.sms_hold_ready || false}
                      onChange={(e) => onUpdate('sms_hold_ready', e.target.checked)}
                      disabled={saving}
                      className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                    />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                        Hold Ready for Pickup
                      </div>
                    </div>
                  </label>

                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.sms_event_reminder || false}
                      onChange={(e) => onUpdate('sms_event_reminder', e.target.checked)}
                      disabled={saving}
                      className="w-5 h-5 text-lsc-orange border-sage/30 rounded focus:ring-lsc-orange"
                    />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                        Event Reminders
                      </div>
                    </div>
                  </label>
                </div>
              )}
            </div>
          )}
        </div>

        {saving && (
          <div className="flex items-center justify-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80">
            <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
            <span className="text-sm">Saving preferences...</span>
          </div>
        )}
      </div>
    </div>
  )
}
