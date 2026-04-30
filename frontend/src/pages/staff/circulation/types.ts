export { type Patron, type PatronCheckout } from "@/api/api"

export const isValidBarcodeFormat = (value: string): boolean => {
  if (value.length < 4) return false
  return /^[\dA-Z-]{4,20}$/i.test(value.trim())
}

export const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })

export const isOverdue = (d: string) => new Date(d) < new Date()
