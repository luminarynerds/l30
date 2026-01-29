/**
 * SendNotificationModal Component
 *
 * A modal for sending notifications to patrons.
 * Supports different notification types and templates.
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { X, Bell, Loader2, Send, Mail, MessageSquare, AlertCircle } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import type { Patron } from '@/services/staff-api'
import toast from 'react-hot-toast'

// ==================== Types ====================

interface SendNotificationModalProps {
  isOpen: boolean
  patron: Patron | null
  onClose: () => void
  onSend?: (patron: Patron, data: NotificationData) => Promise<void>
}

interface NotificationData {
  type: 'email' | 'sms' | 'in_app'
  template: string
  subject?: string
  message: string
}

type NotificationType = 'email' | 'sms' | 'in_app'

interface NotificationTemplate {
  id: string
  name: string
  subject?: string
  message: string
  types: NotificationType[]
}

// ==================== Constants ====================

const NOTIFICATION_TEMPLATES: NotificationTemplate[] = [
  {
    id: 'overdue_reminder',
    name: 'Overdue Reminder',
    subject: 'Items Overdue - Library Reminder',
    message: 'This is a friendly reminder that you have items overdue. Please return them at your earliest convenience to avoid additional fines.',
    types: ['email', 'sms', 'in_app'],
  },
  {
    id: 'hold_ready',
    name: 'Hold Ready for Pickup',
    subject: 'Your Hold is Ready!',
    message: 'Great news! An item you placed on hold is now ready for pickup. Please collect it within 7 days.',
    types: ['email', 'sms', 'in_app'],
  },
  {
    id: 'account_update',
    name: 'Account Update',
    subject: 'Library Account Update',
    message: 'Your library account information has been updated. If you did not make this change, please contact us.',
    types: ['email', 'in_app'],
  },
  {
    id: 'fine_notice',
    name: 'Fine Notice',
    subject: 'Outstanding Fines Notice',
    message: 'You have outstanding fines on your library account. Please visit the library or your account online to resolve them.',
    types: ['email', 'in_app'],
  },
  {
    id: 'custom',
    name: 'Custom Message',
    subject: '',
    message: '',
    types: ['email', 'sms', 'in_app'],
  },
]

// ==================== Component ====================

export default function SendNotificationModal({
  isOpen,
  patron,
  onClose,
  onSend,
}: SendNotificationModalProps): React.ReactElement | null {
  const [notificationType, setNotificationType] = useState<NotificationType>('email')
  const [selectedTemplate, setSelectedTemplate] = useState<string>('custom')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const previousActiveElement = useRef<HTMLElement | null>(null)

  // Store and restore focus
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement
      const timer = setTimeout(() => {
        closeButtonRef.current?.focus()
      }, 100)
      return () => clearTimeout(timer)
    } else {
      // Reset state when closing
      setNotificationType('email')
      setSelectedTemplate('custom')
      setSubject('')
      setMessage('')
      if (previousActiveElement.current) {
        previousActiveElement.current.focus()
      }
    }
  }, [isOpen])

  // Update message when template changes
  useEffect(() => {
    const template = NOTIFICATION_TEMPLATES.find(t => t.id === selectedTemplate)
    if (template) {
      setSubject(template.subject || '')
      setMessage(template.message)
    }
  }, [selectedTemplate])

  // Handle escape key
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Escape' && !isLoading) {
      event.preventDefault()
      onClose()
    }
  }, [isLoading, onClose])

  // Handle send
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!patron || !message.trim() || isLoading) return

    setIsLoading(true)
    try {
      const data: NotificationData = {
        type: notificationType,
        template: selectedTemplate,
        subject: notificationType === 'email' ? subject : undefined,
        message: message.trim(),
      }

      if (onSend) {
        await onSend(patron, data)
      } else {
        // Simulate sending notification
        await new Promise(resolve => setTimeout(resolve, 1000))
      }

      toast.success(`Notification sent to ${patron.first_name} ${patron.last_name}`)
      onClose()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to send notification')
    } finally {
      setIsLoading(false)
    }
  }

  // Filter templates by notification type
  const availableTemplates = NOTIFICATION_TEMPLATES.filter(t =>
    t.types.includes(notificationType)
  )

  if (!isOpen || !patron) return null

  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case 'email':
        return Mail
      case 'sms':
        return MessageSquare
      case 'in_app':
        return Bell
    }
  }

  return (
    <FocusTrap
      active={isOpen}
      focusTrapOptions={{
        initialFocus: false,
        allowOutsideClick: true,
        escapeDeactivates: false,
        fallbackFocus: () => closeButtonRef.current || document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div
        className="fixed inset-0 z-50"
        role="presentation"
        onKeyDown={handleKeyDown}
      >
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          aria-hidden="true"
          onClick={() => !isLoading && onClose()}
        />

        {/* Modal */}
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="notification-modal-title"
            className="bg-lsc-white dark:bg-earth-800 rounded-2xl max-w-lg w-full shadow-xl max-h-[85vh] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-lsc-border dark:border-earth-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="notification-modal-title"
                    className="text-lg font-bold text-lsc-dark dark:text-lsc-cream"
                  >
                    Send Notification
                  </h2>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                    To: {patron.first_name} {patron.last_name}
                  </p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                onClick={() => !isLoading && onClose()}
                disabled={isLoading}
                className="p-2 rounded-lg text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 transition-colors disabled:opacity-50"
                aria-label="Close"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleSend} className="p-6 overflow-y-auto max-h-[calc(85vh-160px)]">
              {/* Notification Type */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Notification Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['email', 'sms', 'in_app'] as NotificationType[]).map((type) => {
                    const Icon = getTypeIcon(type)
                    const isDisabled = type === 'sms' && !patron.phone
                    return (
                      <button
                        key={type}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => {
                          setNotificationType(type)
                          // Reset template if not available for this type
                          const template = NOTIFICATION_TEMPLATES.find(t => t.id === selectedTemplate)
                          if (template && !template.types.includes(type)) {
                            setSelectedTemplate('custom')
                          }
                        }}
                        className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                          notificationType === type
                            ? 'bg-lsc-orange text-white border-lsc-orange'
                            : 'bg-lsc-white dark:bg-lsc-brown border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:border-lsc-orange'
                        } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                        <span className="capitalize">{type === 'in_app' ? 'In-App' : type.toUpperCase()}</span>
                      </button>
                    )
                  })}
                </div>
                {notificationType === 'sms' && !patron.phone && (
                  <p className="mt-2 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" aria-hidden="true" />
                    No phone number on file
                  </p>
                )}
              </div>

              {/* Template Selection */}
              <div className="mb-4">
                <label
                  htmlFor="notification-template"
                  className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2"
                >
                  Template
                </label>
                <select
                  id="notification-template"
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                >
                  {availableTemplates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Subject (email only) */}
              {notificationType === 'email' && (
                <div className="mb-4">
                  <label
                    htmlFor="notification-subject"
                    className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2"
                  >
                    Subject
                  </label>
                  <input
                    id="notification-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Email subject..."
                    className="w-full px-3 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent"
                  />
                </div>
              )}

              {/* Message */}
              <div className="mb-4">
                <label
                  htmlFor="notification-message"
                  className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2"
                >
                  Message
                </label>
                <textarea
                  id="notification-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Enter your message..."
                  rows={4}
                  className="w-full px-3 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-orange focus:border-transparent resize-none"
                />
                <p className="mt-1 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
                  {message.length} / 500 characters
                </p>
              </div>

              {/* Recipient Info */}
              <div className="p-3 bg-lsc-cream/50 dark:bg-lsc-brown/30 rounded-xl mb-4">
                <h3 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Recipient
                </h3>
                <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
                  <p>
                    <span className="font-medium">Name:</span> {patron.first_name} {patron.last_name}
                  </p>
                  <p>
                    <span className="font-medium">Email:</span> {patron.email}
                  </p>
                  {patron.phone && (
                    <p>
                      <span className="font-medium">Phone:</span> {patron.phone}
                    </p>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!message.trim() || isLoading}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-lsc-orange/50 text-white rounded-xl font-medium transition-colors disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" aria-hidden="true" />
                    <span>Send Notification</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
