/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { parseDate } from "../../../utils/format-utils"

export interface DateRange {
  startDate: string
  endDate: string
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount)
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-US").format(num)
}

export function formatDate(dateStr: string): string {
  const parsed = parseDate(dateStr) ?? new Date(dateStr)
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })
}

export function formatShortDate(dateStr: string): string {
  const parsed = parseDate(dateStr) ?? new Date(dateStr)
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "2-digit",
  })
}
