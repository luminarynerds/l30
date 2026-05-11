/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { X, Loader2, Mail, Phone, MapPin, Badge } from 'lucide-react'
import type { StaffMember } from '@/api/staff-api'
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

interface StaffDetailModalProps {
  staff: StaffMember | null
  isLoading: boolean
  onClose: () => void
}

export function StaffDetailModal({ staff, isLoading, onClose }: StaffDetailModalProps) {
  if (!staff) return null

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-lsc-white dark:bg-lsc-dark rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-lsc-cream dark:border-lsc-brown/50 sticky top-0 bg-lsc-white dark:bg-lsc-dark">
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
            Staff Details
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-rose" />
            </div>
          ) : (
            <>
              {/* Basic Info */}
              <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
                <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">
                  Basic Information
                </h3>
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                      Full Name
                    </p>
                    <p className="text-lsc-dark dark:text-lsc-cream">
                      {staff.first_name} {staff.last_name}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream">
                    <Badge className="w-4 h-4 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                        Role
                      </p>
                      <p>{staff.role}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <Mail className="w-4 h-4 flex-shrink-0 mt-1 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    <div>
                      <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70 text-xs">
                        Email
                      </p>
                      <a
                        href={`mailto:${staff.email}`}
                        className="text-lsc-rose hover:underline"
                      >
                        {staff.email}
                      </a>
                    </div>
                  </div>

                  {staff.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 flex-shrink-0 text-lsc-dark/70 dark:text-lsc-cream/70" />
                      <div>
                        <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70 text-xs">
                          Phone
                        </p>
                        <p className="text-lsc-dark dark:text-lsc-cream">{staff.phone}</p>
                      </div>
                    </div>
                  )}

                  {staff.department && (
                    <div>
                      <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70 text-xs">
                        Department
                      </p>
                      <p className="text-lsc-dark dark:text-lsc-cream">{staff.department}</p>
                    </div>
                  )}

                  {staff.address && (
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 flex-shrink-0 mt-1 text-lsc-dark/70 dark:text-lsc-cream/70" />
                      <div>
                        <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70 text-xs">
                          Address
                        </p>
                        <p className="text-lsc-dark dark:text-lsc-cream">{staff.address}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Status */}
              <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
                <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">Status</h3>
                <div className="flex items-center gap-2">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      staff.is_active ? 'bg-status-success-500' : 'bg-status-danger-500'
                    }`}
                  />
                  <span className="text-lsc-dark dark:text-lsc-cream">
                    {staff.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              {/* Permissions */}
              {staff.permissions && staff.permissions.length > 0 && (
                <div className="bg-lsc-cream dark:bg-lsc-brown/50 rounded-lg p-4">
                  <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">
                    Permissions ({staff.permissions.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {staff.permissions.map((perm) => (
                      <span
                        key={perm}
                        className="inline-block px-2 py-1 bg-lsc-rose/20 dark:bg-lsc-rose/30 text-lsc-dark dark:text-lsc-cream text-xs rounded"
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-lsc-cream dark:border-lsc-brown/50 p-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-lsc-cream dark:bg-lsc-brown/50 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/60 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
