/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Shared formatting helpers used across staff pages.
 *
 * These cover the three most commonly duplicated formatters in the codebase:
 *   - formatStatus  (snake_case -> Title Case)
 *   - formatDate    (ISO string  -> "Jan 1, 2025")
 *   - formatCurrency(number|null -> "$12.34" or "-")
 */

/**
 * Convert a snake_case status string to Title Case.
 *
 * @example formatStatus("written_off") // "Written Off"
 */
export function formatStatus(status: string): string {
  return status
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

/**
 * Format an ISO date string to a short US locale date.
 * Returns "-" for null, undefined, or invalid date values.
 *
 * @example formatDate("2025-03-15T12:00:00Z") // "Mar 15, 2025"
 * @example formatDate(null)                    // "-"
 * @example formatDate("not-a-date")            // "-"
 */
export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return "-"
  const parsedDate = new Date(dateString)
  if (Number.isNaN(parsedDate.getTime())) return "-"

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/**
 * Format an ISO date string to a short US locale date + time.
 * Returns "-" for null, undefined, or invalid date values.
 *
 * @example formatDateTime("2025-03-15T14:30:00Z") // "Mar 15, 2025, 2:30 PM"
 * @example formatDateTime(null)                    // "-"
 * @example formatDateTime("not-a-date")            // "-"
 */
export function formatDateTime(dateString: string | null | undefined): string {
  if (!dateString) return "-"
  const parsedDate = new Date(dateString)
  if (Number.isNaN(parsedDate.getTime())) return "-"

  return parsedDate.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

/**
 * Format a nullable number as US currency.
 * Returns "-" for null / undefined values.
 *
 * @example formatCurrency(12.5)  // "$12.50"
 * @example formatCurrency(null)  // "-"
 */
export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "-"
  return `$${amount.toFixed(2)}`
}

/**
 * Convert a snake_case genre string to Title Case.
 * Handles both snake_case ("cozy_fantasy") and already-formatted ("Horror and Suspense") values.
 *
 * @example formatGenre("cozy_fantasy")        // "Cozy Fantasy"
 * @example formatGenre("literary_fiction")     // "Literary Fiction"
 * @example formatGenre("Horror and Suspense")  // "Horror And Suspense"
 */
export function formatGenre(genre: string): string {
  return genre
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}
