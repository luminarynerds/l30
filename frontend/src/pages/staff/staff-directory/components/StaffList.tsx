/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Loader2, Mail, Phone, Badge } from 'lucide-react'
import type { StaffMember } from '@/api/staff-api'
import { useTranslation } from '@/i18n'

interface StaffListProps {
  staff: StaffMember[]
  isLoading: boolean
  onSelectStaff: (staff: StaffMember) => void
  selectedId?: number
}

export function StaffList({ staff, isLoading, onSelectStaff, selectedId }: StaffListProps) {
  const { t } = useTranslation()
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-rose" />
      </div>
    )
  }

  if (staff.length === 0) {
    return (
      <div className="text-center py-12 text-lsc-dark/70 dark:text-lsc-cream/70">
        <p className="font-medium">{t('staffList.noStaffMembersFound')}</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {staff.map((member) => (
        <div
          key={member.id}
          onClick={() => onSelectStaff(member)} tabIndex={0} role="button" onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); (() => onSelectStaff(member))(); } }}
          className={`p-4 rounded-lg cursor-pointer transition-colors ${
            selectedId === member.id
              ? 'bg-lsc-rose/20 dark:bg-lsc-rose/30 border border-lsc-rose/50'
              : 'bg-lsc-cream dark:bg-lsc-brown/50 hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/60'
          }`}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h4 className="font-medium text-lsc-dark dark:text-lsc-cream">
                {member.first_name} {member.last_name}
              </h4>
              <div className="flex items-center gap-2 mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                <Badge className="w-3 h-3" />
                <span>{member.role}</span>
              </div>
            </div>
            <div className="flex flex-col gap-2 text-right">
              {member.email && (
                <div className="flex items-center gap-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream">
                  <Mail className="w-3 h-3" />
                  <a href={`mailto:${member.email}`} className="truncate" title={member.email}>
                    {member.email}
                  </a>
                </div>
              )}
              {member.phone && (
                <div className="flex items-center gap-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream">
                  <Phone className="w-3 h-3" />
                  <span>{member.phone}</span>
                </div>
              )}
            </div>
          </div>
          {member.department && (
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">
              {member.department}
            </p>
          )}
          {!member.is_active && (
            <div className="mt-2 px-2 py-1 bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-700 dark:text-status-danger-300 text-xs rounded w-fit">
              Inactive
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
