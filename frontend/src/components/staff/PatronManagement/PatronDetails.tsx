/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from "react"
import { Edit3, Save, X, AlertTriangle } from "lucide-react"
import { usePatronManagement } from "./PatronManagementContext"
import { useTranslation } from '@/i18n'

interface PatronDetailsProps {
  onSave: () => Promise<void>
  onToggleBlock: () => Promise<void>
  formatDate: (d: string) => string
}

export const PatronDetails: React.FC<PatronDetailsProps> = ({
  onSave,
  onToggleBlock,
  formatDate,
}) => {
  const { t } = useTranslation()
  const {
    selectedPatron,
    isEditing,
    setIsEditing,
    editForm,
    setEditForm,
    isSaving,
    isTogglingBlock,
  } = usePatronManagement()

  if (!selectedPatron) {
    return <div className="p-6 text-center text-lsc-dark/70 dark:text-lsc-cream/70">{t('components.staff.patronDetails.selectAPatronToView')}</div>
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden">
      <div className="p-6 space-y-6">
        {/* Header with patron name and status */}
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              {selectedPatron.first_name} {selectedPatron.last_name}
            </h2>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              Member since {formatDate(selectedPatron.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg flex items-center gap-2 transition-colors"
              >
                <Edit3 className="w-4 h-4" />
                Edit
              </button>
            )}
            <button
              onClick={onToggleBlock}
              disabled={isTogglingBlock}
              className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors ${
                selectedPatron.is_active
                  ? "bg-status-danger-600 hover:bg-status-danger-700 text-white"
                  : "bg-status-success-600 hover:bg-status-success-700 text-white"
              }`}
            >
              {selectedPatron.is_active ? "Block" : "Unblock"}
            </button>
          </div>
        </div>

        {/* Status indicator */}
        {selectedPatron.is_blocked_until && new Date(selectedPatron.is_blocked_until) > new Date() && (
          <div className="p-3 bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-lg flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 text-status-warning-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-status-warning-800 dark:text-status-warning-200">Temporarily Suspended</p>
              <p className="text-sm text-status-warning-700 dark:text-status-warning-300 mt-1">
                Until {formatDate(selectedPatron.is_blocked_until)}
              </p>
            </div>
          </div>
        )}

        {/* Contact Information */}
        <div className="border-t border-lsc-border dark:border-earth-700 pt-6">
          <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-4">Contact Information</h3>

          {isEditing ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={editForm.email || ""}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  value={editForm.phone || ""}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={editForm.first_name || ""}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={editForm.last_name || ""}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  onClick={onSave}
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  Save Changes
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-lg font-medium transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Email</p>
                <p className="font-medium text-lsc-dark dark:text-lsc-cream">{selectedPatron.email}</p>
              </div>
              {selectedPatron.phone && (
                <div>
                  <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Phone</p>
                  <p className="font-medium text-lsc-dark dark:text-lsc-cream">{selectedPatron.phone}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
