/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Baby,
} from 'lucide-react'
import type { ChildcareSession } from '@/api/domains/services/parent-onboarding-api'

interface ChildcareSessionCardProps {
  session: ChildcareSession
  onRegister: (sessionId: number) => void
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

function formatTime(time: string): string {
  const [h = '0', m = '00'] = time.split(':')
  const hour = parseInt(h, 10)
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const display = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour
  return `${display}:${m} ${suffix}`
}

export default function ChildcareSessionCard({ session, onRegister }: ChildcareSessionCardProps) {
  const spotsRemaining = session.capacity - session.registered_count
  const isFull = spotsRemaining <= 0
  const isAvailable = session.status === 'available' && !isFull

  const ageRange =
    session.age_range_min != null && session.age_range_max != null
      ? `${session.age_range_min}–${session.age_range_max} months`
      : session.age_range_min != null
        ? `${session.age_range_min}+ months`
        : null

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 shadow-sm hover:shadow-md transition-shadow p-5">
      <div className="space-y-3">
        {/* Title */}
        <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream text-base">
          {session.name}
        </h3>

        {session.description && (
          <p className="text-sm text-earth-600 dark:text-earth-400 line-clamp-2" title={session.description}>
            {session.description}
          </p>
        )}

        {/* Meta info */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-earth-600 dark:text-earth-400">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
            {formatDate(session.date)}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
            {formatTime(session.start_time)} – {formatTime(session.end_time)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
            {session.location}
          </span>
        </div>

        {/* Spots & age range */}
        <div className="flex items-center gap-4 text-sm">
          <span
            className={`flex items-center gap-1.5 font-medium ${
              isFull
                ? 'text-status-danger-600 dark:text-status-danger-400'
                : spotsRemaining <= 3
                  ? 'text-status-warning-600 dark:text-status-warning-400'
                  : 'text-lsc-dark/70 dark:text-lsc-cream/70'
            }`}
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            {isFull ? 'Full' : `${spotsRemaining} spot${spotsRemaining !== 1 ? 's' : ''} left`}
          </span>

          {ageRange && (
            <span className="flex items-center gap-1.5 text-earth-600 dark:text-earth-400">
              <Baby className="w-4 h-4 text-lsc-rose" aria-hidden="true" />
              {ageRange}
            </span>
          )}
        </div>

        {/* Register button */}
        <button
          type="button"
          disabled={!isAvailable}
          onClick={() => onRegister(session.id)}
          className={`w-full py-2 rounded-lg text-sm font-medium transition-colors ${
            isAvailable
              ? 'bg-lsc-rose text-white hover:bg-lsc-rose/90'
              : 'bg-earth-200 dark:bg-earth-700 text-earth-600 dark:text-earth-600 cursor-not-allowed'
          }`}
        >
          {isFull
            ? 'Session Full'
            : session.status === 'cancelled'
              ? 'Cancelled'
              : session.status === 'completed'
                ? 'Completed'
                : 'Register'}
        </button>
      </div>
    </div>
  )
}
