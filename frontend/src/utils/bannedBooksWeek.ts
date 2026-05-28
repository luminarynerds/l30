/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * Banned Books Week is the last full week of September each year,
 * running Sunday through Saturday. ("Last full" = the latest such
 * Sun-Sat window that fits entirely within September.)
 */

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export function bannedBooksWeekFor(year: number): { start: Date; end: Date } {
  // Sep 30 (last day of September). Local-midnight Date so we don't
  // drift across timezones when formatting.
  const sep30 = new Date(year, 8, 30)
  const dow = sep30.getDay() // 0=Sun..6=Sat

  // Saturday on/before Sep 30 is the end of the last full Sun-Sat
  // window in September. If Sep 30 is Saturday, that's the end.
  // Otherwise back up (dow + 1) days to reach the prior Saturday.
  const endDay = dow === 6 ? 30 : 30 - (dow + 1)
  const end = new Date(year, 8, endDay)
  const start = new Date(year, 8, endDay - 6) // Sun, 6 days before Sat
  return { start, end }
}

export function formatBannedBooksWeek(window: { start: Date; end: Date }): string {
  const month = MONTH_NAMES[window.start.getMonth()]
  return `${month} ${window.start.getDate()}-${window.end.getDate()}, ${window.start.getFullYear()}`
}

export function nextBannedBooksWeek(now: Date = new Date()): {
  start: Date
  end: Date
  formatted: string
} {
  const year = now.getFullYear()
  const current = bannedBooksWeekFor(year)
  const sixMonthsMs = 1000 * 60 * 60 * 24 * 30 * 6
  const target =
    now.getTime() - current.end.getTime() > sixMonthsMs
      ? bannedBooksWeekFor(year + 1)
      : current
  return { ...target, formatted: formatBannedBooksWeek(target) }
}
