/**
 * LibraryStatusBanner Component
 *
 * Displays library open/closed status with today's hours.
 * Shows below the main header.
 */

import { useMemo } from 'react'
import { Clock, AlertCircle } from 'lucide-react'
import { useTranslation } from '../i18n/I18nContext'
import { clsx } from '@/utils/helpers'

interface LibraryStatusBannerProps {
  className?: string
  announcement?: string | null
}

// Library hours configuration
const LIBRARY_HOURS: Record<number, { open: number; close: number } | null> = {
  0: { open: 9, close: 20 },   // Sunday: 9 AM - 8 PM
  1: { open: 9, close: 20 },   // Monday: 9 AM - 8 PM
  2: { open: 9, close: 20 },   // Tuesday: 9 AM - 8 PM
  3: { open: 9, close: 20 },   // Wednesday: 9 AM - 8 PM
  4: { open: 9, close: 20 },   // Thursday: 9 AM - 8 PM
  5: { open: 10, close: 18 },  // Friday: 10 AM - 6 PM
  6: { open: 10, close: 18 },  // Saturday: 10 AM - 6 PM
}

function formatHour(hour: number): string {
  if (hour === 0 || hour === 12) return '12'
  return String(hour > 12 ? hour - 12 : hour)
}

function formatTime(hour: number): string {
  const formattedHour = formatHour(hour)
  const period = hour >= 12 ? 'PM' : 'AM'
  return `${formattedHour} ${period}`
}

export default function LibraryStatusBanner({
  className,
  announcement
}: LibraryStatusBannerProps): React.ReactElement {
  const { t } = useTranslation()

  const { isOpen, todayHours, statusText } = useMemo(() => {
    const now = new Date()
    const dayOfWeek = now.getDay()
    const currentHour = now.getHours()
    const currentMinute = now.getMinutes()
    const currentTime = currentHour + currentMinute / 60

    const hours = LIBRARY_HOURS[dayOfWeek]

    if (!hours) {
      return {
        isOpen: false,
        todayHours: t('home.hours.closed'),
        statusText: t('home.hours.closed')
      }
    }

    const isCurrentlyOpen = currentTime >= hours.open && currentTime < hours.close
    const todayHoursText = `${formatTime(hours.open)} - ${formatTime(hours.close)}`

    return {
      isOpen: isCurrentlyOpen,
      todayHours: todayHoursText,
      statusText: isCurrentlyOpen ? t('home.hours.openNow') : t('home.hours.closed')
    }
  }, [t])

  return (
    <div
      className={clsx(
        'bg-brand-cream/95 dark:bg-earth-900/95 border-b border-brand-border dark:border-earth-700',
        className
      )}
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between py-1.5 text-sm">
          {/* Status and hours */}
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2">
              <span
                className={clsx(
                  'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium',
                  isOpen
                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                    : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                )}
              >
                <span
                  className={clsx(
                    'w-1.5 h-1.5 rounded-full',
                    isOpen ? 'bg-green-500' : 'bg-red-500'
                  )}
                  aria-hidden="true"
                />
                {statusText}
              </span>
            </div>
            {/* Hours - show compact on mobile, full on desktop */}
            <div className="flex items-center gap-1.5 text-brand-dark/70 dark:text-brand-cream/70">
              <Clock aria-hidden="true" className="w-3.5 h-3.5 hidden sm:block" />
              <span className="text-xs sm:text-sm">
                <span className="hidden sm:inline">{t('dates.today')}: </span>
                {todayHours}
              </span>
            </div>
          </div>

          {/* Announcement slot */}
          {announcement && (
            <div className="flex items-center gap-1.5 text-brand-accent dark:text-brand-accent-light">
              <AlertCircle aria-hidden="true" className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate max-w-[120px] sm:max-w-xs text-xs sm:text-sm">{announcement}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
