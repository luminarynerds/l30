/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
// Library wall-clock zone. l/30 lives in Eastern. Anchored here so every
// /events render shows local time regardless of the viewer's browser tz.
// If we ever expose a server-side tz config, swap this for a runtime read.
export const LIBRARY_TIMEZONE = 'America/New_York'

export function formatTime(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: LIBRARY_TIMEZONE,
  })
}

export function formatFullDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: LIBRARY_TIMEZONE,
  })
}

function formatShortDay(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    timeZone: LIBRARY_TIMEZONE,
  })
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: LIBRARY_TIMEZONE,
  })
}

function sameLibraryDay(a: Date, b: Date): boolean {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: LIBRARY_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return fmt.format(a) === fmt.format(b)
}

export function formatDurationMinutes(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return ''
  const minutes = Math.round(totalMinutes)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rem = minutes % 60
  if (rem === 0) return hours === 1 ? '1 hr' : `${hours} hrs`
  return hours === 1 ? `1 hr ${rem} min` : `${hours} hrs ${rem} min`
}

export interface FormatEventDateTimeRangeOptions {
  /** Include short date (e.g. "Fri, May 22") instead of just day name. */
  includeDate?: boolean
}

/**
 * Render an event's start (and optional end) for display next to the card's
 * date badge. Day-of-week + start time + duration (or end time for multi-day).
 *
 * Examples (LIBRARY_TIMEZONE = America/New_York):
 *   start only:                  "Fri, 1:00 PM"
 *   30-min event:                "Fri, 1:00 PM (30 min)"
 *   90-min event:                "Fri, 1:00 PM (90 min)"
 *   24h+ same start/end weekday: "Fri, May 22 (all-day)"
 *   multi-day:                   "Fri, May 22 - Sun, May 24"
 */
export function formatEventDateTimeRange(
  startStr: string,
  endStr?: string | null,
  opts: FormatEventDateTimeRangeOptions = {},
): string {
  const start = new Date(startStr)
  if (Number.isNaN(start.getTime())) return ''

  const end = endStr ? new Date(endStr) : null
  const endValid = end && !Number.isNaN(end.getTime())

  // No end -> just day + start time.
  if (!endValid) {
    return `${formatShortDay(start)}, ${formatTime(startStr)}`
  }

  const durationMs = end!.getTime() - start.getTime()
  const durationMin = durationMs / 60000

  // Multi-day event (>= 24h and straddles library-local day boundaries).
  if (durationMin >= 24 * 60 && !sameLibraryDay(start, end!)) {
    return `${formatShortDate(start)} - ${formatShortDate(end!)}`
  }

  // "All-day" heuristic: starts at library-local 00:00 and runs >= 23h.
  // Avoids labeling a normal 9am-5pm event as all-day.
  const localHour = Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: LIBRARY_TIMEZONE,
      hour: 'numeric',
      hour12: false,
    }).format(start),
  )
  if (localHour === 0 && durationMin >= 23 * 60) {
    return `${formatShortDate(start)} (all-day)`
  }

  const dayLabel = opts.includeDate ? formatShortDate(start) : formatShortDay(start)
  const duration = formatDurationMinutes(durationMin)
  return duration
    ? `${dayLabel}, ${formatTime(startStr)} (${duration})`
    : `${dayLabel}, ${formatTime(startStr)}`
}
