/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState } from 'react'
import {
  Mail,
  Phone,
  Users,
  Send,
  Copy,
  CheckCircle,
} from 'lucide-react'
import { COPY_FEEDBACK_DURATION_MS } from '@/constants/timeouts'
import { useTranslation } from '@/i18n'

interface PatronWithHolds {
  patron_id: number
  patron_name: string
  patron_email?: string
  item_title: string
  hold_placed_at?: string
}

interface PatronNotificationPreviewProps {
  closureId: number
  closureReason: string
  startDate: string
  endDate: string
  affectedPatrons: PatronWithHolds[]
  onSendNotifications?: () => Promise<void>
  isLoading?: boolean
}

export const PatronNotificationPreview: React.FC<
  PatronNotificationPreviewProps
> = ({
  closureId: _closureId,
  closureReason,
  startDate,
  endDate,
  affectedPatrons,
  onSendNotifications,
  isLoading,
}) => {
  const { t } = useTranslation()
  const [notificationType, setNotificationType] = useState<'email' | 'sms'>(
    'email'
  )
  const [copied, setCopied] = useState(false)

  const startDateObj = new Date(startDate)
  const endDateObj = new Date(endDate)

  const emailMessage = `
Dear Patron,

We wanted to inform you that our library will be closed on ${startDateObj.toLocaleDateString()} due to ${closureReason.toLowerCase()}.

You currently have the following item(s) ready for pickup:
${affectedPatrons
  .map(
    (p) =>
      `• "${p.item_title}" (Held for: ${p.patron_name})`
  )
  .join('\n')}

When we reopen on ${endDateObj.toLocaleDateString()}, your items will continue to be held for you. You can pick them up during regular business hours.

If you have any questions, please don't hesitate to contact us.

Best regards,
Your Library Team
  `.trim()

  const smsMessage = `
Your library is closed ${startDateObj.toLocaleDateString()} due to ${closureReason}. Your hold(s) will be waiting for pickup when we reopen on ${endDateObj.toLocaleDateString()}. Thanks for your patience!
  `.trim()

  const message =
    notificationType === 'email' ? emailMessage : smsMessage

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(message)
    setCopied(true)
    setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS)
  }

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Users className="w-5 h-5 text-lsc-rose dark:text-lsc-rose-light flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-earth-900 dark:text-lsc-rose-light/80">
              {affectedPatrons.length} patron(s) with holds
            </h3>
            <p className="text-sm text-earth-800 dark:text-lsc-rose-light mt-1">
              These patrons will be notified about the closure and their holds.
            </p>
          </div>
        </div>
      </div>

      {/* Affected Patrons List */}
      <div>
        <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Affected Patrons</h4>
        <div className="border border-lsc-border dark:border-earth-700 rounded-lg overflow-hidden">
          <div className="max-h-60 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-earth-50 dark:bg-earth-900 sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    Patron
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    Contact
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                    Hold Item
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-earth-200 dark:divide-earth-700">
                {affectedPatrons.map((patron) => (
                  <tr key={patron.patron_id} className="hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800">
                    <td className="px-4 py-2 text-lsc-dark dark:text-lsc-cream">
                      {patron.patron_name}
                    </td>
                    <td className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 text-xs">
                      {patron.patron_email && (
                        <div className="flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          {patron.patron_email}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                      {patron.item_title}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Notification Type Selection */}
      <div>
        <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Notification Method</h4>
        <div className="flex gap-3">
          <button
            onClick={() => setNotificationType('email')}
            className={`flex items-center gap-2 px-4 py-2 rounded font-medium transition ${
              notificationType === 'email'
                ? 'bg-lsc-rose text-white'
                : 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-200 dark:hover:bg-earth-600'
            }`}
          >
            <Mail className="w-4 h-4" />
            Email
          </button>
          <button
            onClick={() => setNotificationType('sms')}
            className={`flex items-center gap-2 px-4 py-2 rounded font-medium transition ${
              notificationType === 'sms'
                ? 'bg-lsc-rose text-white'
                : 'bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-200 dark:hover:bg-earth-600'
            }`}
          >
            <Phone className="w-4 h-4" />
            SMS
          </button>
        </div>
      </div>

      {/* Message Preview */}
      <div>
        <h4 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Message Preview</h4>
        <div className="bg-earth-50 dark:bg-earth-900 border border-lsc-border dark:border-earth-700 rounded-lg p-4">
          <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded p-4 max-h-48 overflow-y-auto">
            <p className="text-sm text-earth-800 dark:text-earth-100 whitespace-pre-wrap font-mono">
              {message}
            </p>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {notificationType === 'email'
                ? `${message.length} characters`
                : `${message.length} characters (SMS: ${Math.ceil(
                    message.length / 160
                  )} message(s))`}
            </span>
            <button
              onClick={handleCopyMessage}
              className="ml-auto px-3 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 bg-earth-100 dark:bg-earth-700 hover:bg-earth-200 dark:hover:bg-earth-600 rounded font-medium flex items-center gap-2 transition text-sm"
            >
              {copied ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Send Notifications */}
      {onSendNotifications && (
        <button
          onClick={onSendNotifications}
          disabled={isLoading || affectedPatrons.length === 0}
          className="w-full py-3 bg-status-success-600 hover:bg-status-success-700 text-white rounded font-medium flex items-center justify-center gap-2 transition disabled:opacity-50"
        >
          <Send className="w-5 h-5" />
          {isLoading ? 'Sending...' : `Send ${notificationType} to ${affectedPatrons.length} Patron(s)`}
        </button>
      )}

      {affectedPatrons.length === 0 && (
        <div className="bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg p-4 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-status-success-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-status-success-800 dark:text-status-success-300">
            <p className="font-medium">{t('components.closureManagement.patronNotificationPreview.noPatronsWithHolds')}</p>
            <p className="mt-1">
              There are no patrons with items ready for pickup during this closure.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
