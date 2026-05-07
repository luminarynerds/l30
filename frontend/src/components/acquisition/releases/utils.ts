/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
export const formatReleaseDate = (d: string | null, isExact: boolean): string => {
  if (!d) return "TBA"
  const date = new Date(d)
  if (!isExact) return date.getFullYear().toString()
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

export const getStatusBadgeClass = (status: string): string => {
  const styles: Record<string, string> = {
    new: "bg-earth-100 text-lsc-orange dark:bg-earth-800/30 dark:text-lsc-orange-light",
    owned: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    on_order: "bg-lsc-cream text-lsc-orange dark:bg-lsc-dark/30 dark:text-lsc-orange-light",
  }
  return styles[status] || "bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70"
}

export const getAgeBadgeClass = (age: string, dark = true): string => {
  if (age === "child") {
    return dark
      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
      : "bg-green-100 text-green-700"
  }
  if (age === "teen") {
    return dark
      ? "bg-earth-100 text-lsc-orange dark:bg-earth-800/30 dark:text-lsc-orange-light"
      : "bg-earth-100 text-lsc-orange"
  }
  return dark
    ? "bg-earth-100 dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70"
    : "bg-earth-100 text-lsc-dark/70 dark:text-lsc-cream/70"
}

export const daysUntil = (dateStr: string | null): number | null => {
  if (!dateStr) return null
  const diff = new Date(dateStr).getTime() - new Date().getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}
