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
 *
 * @example formatDate("2025-03-15T12:00:00Z") // "Mar 15, 2025"
 */
export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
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
