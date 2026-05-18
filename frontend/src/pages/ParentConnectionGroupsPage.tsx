/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as Sentry from "@/lib/sentry-lazy"
import {
  Loader2,
  UsersRound,
  Calendar,
  MapPin,
  Users,
  AlertTriangle,
  UserPlus,
  LogOut,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  listConnectionGroups,
  joinConnectionGroup,
  leaveConnectionGroup,
  type ParentConnectionGroup,
  type ConnectionGroupType,
} from '@/api/parent-onboarding-api'
import { useTranslation } from '@/i18n'
import { useState } from 'react'
import { AdminShell } from '../components/shells/AdminShell'
import { parseDate } from '@/utils/format-utils'

const GROUP_TYPE_LABELS: Record<ConnectionGroupType, string> = {
  first_time_parents: 'First-Time Parents',
  teen_parents: 'Teen Parents',
  single_parents: 'Single Parents',
  postpartum_support: 'Postpartum Support',
  general: 'General',
}

const GROUP_TYPE_COLORS: Record<ConnectionGroupType, string> = {
  first_time_parents: 'bg-status-info-100 text-status-info-800 dark:bg-status-info-900/30 dark:text-status-info-400',
  teen_parents: 'bg-category-100 text-category-800 dark:bg-category-900/30 dark:text-category-400',
  single_parents: 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-400',
  postpartum_support: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-400',
  general: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-earth-300',
}

function formatDate(d: string): string {
  const parsed = parseDate(d)
  if (!parsed) return '-'
  return parsed.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

export default function ParentConnectionGroupsPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [filterType, setFilterType] = useState<ConnectionGroupType | ''>('')

  const {
    data,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['connection-groups', filterType],
    queryFn: () =>
      listConnectionGroups({
        is_active: true,
        ...(filterType && { group_type: filterType }),
        limit: 50,
      }),
  })

  const joinMutation = useMutation({
    mutationFn: (groupId: number) => joinConnectionGroup(groupId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connection-groups'] })
      toast.success(t('Successfully joined the group!'))
    },
    onError: (err) => {
      Sentry.captureException(err)
      toast.error(t('Failed to join group. Please try again.'))
    },
  })

  const leaveMutation = useMutation({
    mutationFn: (groupId: number) => leaveConnectionGroup(groupId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['connection-groups'] })
      toast.success(t('You have left the group'))
    },
    onError: (err) => {
      Sentry.captureException(err)
      toast.error(t('Failed to leave group'))
    },
  })

  if (error) {
    Sentry.captureException(error)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-status-danger-500 mx-auto mb-2" />
          <p className="text-status-danger-700 dark:text-status-danger-300">{t('Failed to load connection groups')}</p>
        </div>
      </div>
    )
  }

  const groups = data?.groups ?? []

  return (
    <AdminShell title="Parent Connection Groups">
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          {t('Parent Connection Groups')}
        </h1>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
          {t('Connect with other parents in your community. Join a group that fits your needs.')}
        </p>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('Filter by type')}:</span>
        <button
          onClick={() => setFilterType('')}
          className={`px-3 py-1.5 text-xs rounded-full transition-colors ${
            filterType === ''
              ? 'bg-lsc-rose text-white'
              : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-earth-600'
          }`}
        >
          {t('All')}
        </button>
        {(Object.entries(GROUP_TYPE_LABELS) as [ConnectionGroupType, string][]).map(([type, label]) => (
          <button
            key={type}
            onClick={() => setFilterType(type)}
            className={`px-3 py-1.5 text-xs rounded-full transition-colors ${
              filterType === type
                ? 'bg-lsc-rose text-white'
                : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-border dark:hover:bg-earth-600'
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>

      {/* Groups Grid */}
      {groups.length === 0 ? (
        <div className="text-center py-12">
          <UsersRound className="w-12 h-12 text-lsc-dark/20 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/60">{t('No groups available at this time')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((group: ParentConnectionGroup) => {
            const hasAvailability = group.current_members < group.max_members
            return (
              <div
                key={group.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-5 flex flex-col"
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream flex-1">
                    {group.name}
                  </h3>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${GROUP_TYPE_COLORS[group.group_type]}`}>
                    {t(GROUP_TYPE_LABELS[group.group_type])}
                  </span>
                </div>

                {group.description && (
                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
                    {group.description}
                  </p>
                )}

                <div className="space-y-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 flex-1">
                  {group.meeting_schedule && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                      {group.meeting_schedule}
                    </div>
                  )}
                  {group.next_meeting_date && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                      {t('Next')}: {formatDate(group.next_meeting_date)}
                    </div>
                  )}
                  {group.meeting_location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                      {group.meeting_location}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                    {group.current_members}/{group.max_members} {t('members')}
                  </div>
                  {group.facilitator_name && (
                    <div className="flex items-center gap-2">
                      <UsersRound className="w-3.5 h-3.5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                      {t('Facilitator')}: {group.facilitator_name}
                    </div>
                  )}
                </div>

                {group.topics && group.topics.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {group.topics.slice(0, 4).map((topic, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-lsc-cream dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70"
                      >
                        {topic}
                      </span>
                    ))}
                    {group.topics.length > 4 && (
                      <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
                        +{group.topics.length - 4} {t('more')}
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-4 pt-3 border-t border-lsc-border dark:border-earth-700 flex gap-2">
                  {hasAvailability ? (
                    <button
                      onClick={() => joinMutation.mutate(group.id)}
                      disabled={joinMutation.isPending}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-sm bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors disabled:opacity-50"
                    >
                      {joinMutation.isPending ? (
                        <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                      ) : (
                        <UserPlus className="w-4 h-4" />
                      )}
                      {t('Join Group')}
                    </button>
                  ) : (
                    <p className="flex-1 text-center text-xs text-lsc-dark/70 dark:text-lsc-cream/50 py-2">
                      {t('Group is full')}
                    </p>
                  )}
                  <button
                    onClick={() => leaveMutation.mutate(group.id)}
                    disabled={leaveMutation.isPending}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 text-sm border border-lsc-border dark:border-earth-700 text-lsc-dark/70 dark:text-lsc-cream/60 rounded-lg hover:bg-status-danger-50 hover:text-status-danger-600 hover:border-status-danger-200 dark:hover:bg-status-danger-900/20 dark:hover:text-status-danger-400 dark:hover:border-status-danger-800 transition-colors disabled:opacity-50"
                  >
                    {leaveMutation.isPending ? (
                      <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                    ) : (
                      <LogOut className="w-4 h-4" />
                    )}
                    {t('Leave')}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
    </AdminShell>
  )
}
