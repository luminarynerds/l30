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
 * Parse a date input into a Date object using local-timezone semantics for
 * bare YYYY-MM-DD strings.
 *
 * Background: `new Date("2025-09-01")` is parsed as UTC midnight by ECMA-262,
 * which renders as the prior day in any timezone west of UTC. Bare-date inputs
 * coming from a backend `Date` column should be displayed as the calendar day
 * the backend recorded, not shifted by the viewer's offset from UTC. Full ISO
 * timestamps (with a `T` time component) keep their existing semantics.
 *
 * Returns `null` for null/undefined/empty input or unparseable strings.
 */
export function parseDate(input: string | Date | null | undefined): Date | null {
  if (input === null || input === undefined || input === "") return null
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input
  }
  // Bare YYYY-MM-DD → treat as local midnight to avoid UTC-to-local shift.
  const bareDate = /^\d{4}-\d{2}-\d{2}$/.test(input) ? `${input}T00:00:00` : input
  const parsed = new Date(bareDate)
  return Number.isNaN(parsed.getTime()) ? null : parsed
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
  const parsedDate = parseDate(dateString)
  if (parsedDate === null) return "-"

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
  const parsedDate = parseDate(dateString)
  if (parsedDate === null) return "-"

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

/**
 * Frontend defense for backend handlers that accidentally serialize a Python
 * enum via ``str()`` instead of ``.value``. Strips a ``ClassName.`` prefix
 * and lowercases the member name so it matches the canonical lowercase
 * enum value used by frontend label maps (CHALLENGE_REASON_LABELS, etc.).
 *
 * Pass-through for already-correct lowercase values, null, and undefined.
 *
 * @example formatEnumLabel("political_viewpoint")                   // "political_viewpoint"
 * @example formatEnumLabel("ChallengeReason.POLITICAL_VIEWPOINT")   // "political_viewpoint"
 * @example formatEnumLabel(null)                                    // ""
 * @example formatEnumLabel(undefined)                               // ""
 */
export function formatEnumLabel(v: string | null | undefined): string {
  if (v === null || v === undefined) return ""
  const m = /^[A-Z][A-Za-z]+\.([A-Z_]+)$/.exec(v)
  if (m && m[1] !== undefined) return m[1].toLowerCase()
  return v
}
