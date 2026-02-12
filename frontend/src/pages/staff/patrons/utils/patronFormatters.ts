/**
 * Patron formatting utility functions
 */

import { FineType, PaymentMethod } from "../../../../api/staff-api"

export function getFineTypeLabel(type: FineType): string {
  switch (type) {
    case "overdue":
      return "Overdue"
    case "lost_item":
      return "Lost Item"
    case "damaged_item":
      return "Damaged Item"
    case "other":
      return "Other"
    default:
      return type
  }
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case "cash":
      return "Cash"
    case "card":
      return "Card"
    case "check":
      return "Check"
    case "online":
      return "Online"
    case "other":
      return "Other"
    default:
      return method
  }
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount)
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date)
}

export function formatDateTime(dateString: string): string {
  const date = new Date(dateString)
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)
}
