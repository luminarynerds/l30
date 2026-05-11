/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  Users,
  Calendar,
  MapPin,
  Globe,
} from 'lucide-react'
import type {
  ParentConnectionGroup,
  ConnectionGroupType,
} from '@/api/domains/services/parent-onboarding-api'

interface ConnectionGroupCardProps {
  group: ParentConnectionGroup
  onJoin: (groupId: number) => void
}

const TYPE_CONFIG: Record<ConnectionGroupType, { label: string; color: string }> = {
  first_time_parents: {
    label: 'First-Time Parents',
    color: 'bg-status-info-100 dark:bg-status-info-900/30 text-status-info-700 dark:text-status-info-400',
  },
  teen_parents: {
    label: 'Teen Parents',
    color: 'bg-category-100 dark:bg-category-900/30 text-category-700 dark:text-category-400',
  },
  single_parents: {
    label: 'Single Parents',
    color: 'bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400',
  },
  postpartum_support: {
    label: 'Postpartum Support',
    color: 'bg-pink-100 dark:bg-pink-900/30 text-pink-700 dark:text-pink-400',
  },
  general: {
    label: 'General',
    color: 'bg-earth-100 dark:bg-earth-600 text-lsc-dark/70 dark:text-lsc-cream/70',
  },
}

export default function ConnectionGroupCard({ group, onJoin }: ConnectionGroupCardProps) {
  const typeConfig = TYPE_CONFIG[group.group_type]
  const hasSpace = group.current_members < group.max_members
  const isFull = !hasSpace

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 shadow-sm hover:shadow-md transition-shadow p-5">
      <div className="space-y-3">
        {/* Type badge */}
        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${typeConfig.color}`}>
          {typeConfig.label}
        </span>

        {/* Name */}
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-base">
          {group.name}
        </h3>

        {group.description && (
          <p className="text-sm text-earth-600 dark:text-earth-400 line-clamp-2" title={group.description}>
            {group.description}
          </p>
        )}

        {/* Details */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-earth-600 dark:text-earth-400">
          {group.meeting_schedule && (
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
              {group.meeting_schedule}
            </span>
          )}
          {group.meeting_location && (
            <span className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
              {group.meeting_location}
            </span>
          )}
        </div>

        {/* Members count */}
        <div className="flex items-center gap-4 text-sm">
          <span
            className={`flex items-center gap-1.5 font-medium ${
              isFull
                ? 'text-status-danger-600 dark:text-status-danger-400'
                : 'text-lsc-dark/70 dark:text-lsc-cream/70'
            }`}
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            {group.current_members}/{group.max_members} members
          </span>

          {group.facilitator_name && (
            <span className="text-earth-600 dark:text-earth-400">
              Led by {group.facilitator_name}
            </span>
          )}
        </div>

        {/* Topics / languages */}
        {group.topics && group.topics.length > 0 && (
          <div className="flex items-center gap-1.5 text-sm text-earth-600 dark:text-earth-400">
            <Globe className="w-4 h-4 text-lsc-rose flex-shrink-0" aria-hidden="true" />
            <span className="line-clamp-1" title={group.topics.join(', ')}>{group.topics.join(', ')}</span>
          </div>
        )}

        {/* Next meeting */}
        {group.next_meeting_date && (
          <p className="text-xs text-earth-600 dark:text-earth-400">
            Next meeting:{' '}
            {new Date(group.next_meeting_date).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
          </p>
        )}

        {/* Join button */}
        <button
          type="button"
          disabled={isFull || !group.is_active}
          onClick={() => onJoin(group.id)}
          className={`w-full py-2 rounded-lg text-sm font-medium transition-colors ${
            isFull || !group.is_active
              ? 'bg-earth-200 dark:bg-earth-700 text-earth-600 dark:text-earth-600 cursor-not-allowed'
              : 'bg-lsc-rose text-white hover:bg-lsc-rose/90'
          }`}
        >
          {!group.is_active ? 'Inactive' : isFull ? 'Group Full' : 'Join Group'}
        </button>
      </div>
    </div>
  )
}
