/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { getCurrentLanguage } from '@/i18n/translations'

// Library wall-clock zone. l/30 lives in Eastern. Anchored here so every
// /events render shows local time regardless of the viewer's browser tz.
// If we ever expose a server-side tz config, swap this for a runtime read.
export const LIBRARY_TIMEZONE = 'America/New_York'

// Active UI locale for date rendering. Reads the i18n module-level language
// (kept in sync by I18nProvider); components re-render on language change so
// render-time calls always see the fresh value.
export function getDateLocale(): string {
  return getCurrentLanguage()
}

export function formatTime(dateStr: string, locale: string = getDateLocale()): string {
  const date = new Date(dateStr)
  return date.toLocaleTimeString(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: LIBRARY_TIMEZONE,
  })
}

export function formatFullDate(dateStr: string, locale: string = getDateLocale()): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString(locale, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: LIBRARY_TIMEZONE,
  })
}

function formatShortDay(date: Date, locale: string = getDateLocale()): string {
  return date.toLocaleDateString(locale, {
    weekday: 'short',
    timeZone: LIBRARY_TIMEZONE,
  })
}

function formatShortDate(date: Date, locale: string = getDateLocale()): string {
  return date.toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: LIBRARY_TIMEZONE,
  })
}

function sameLibraryDay(a: Date, b: Date): boolean {
  // 'en-US' on purpose: output is only compared with itself, never rendered.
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
  // 'en-US' on purpose: numeric-hour extraction, never rendered.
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

/**
 * Human-readable name for an ISO 639-1 program-language code ("es" ->
 * "Spanish" / "español" depending on the active locale). Falls back to the
 * raw code if Intl can't resolve it (bad/legacy value).
 */
export function formatLanguageName(code: string, locale: string = getDateLocale()): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'language' }).of(code) ?? code
  } catch {
    return code
  }
}
