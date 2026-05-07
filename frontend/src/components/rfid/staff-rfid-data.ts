/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Wifi, WifiOff, PlugZap, RefreshCcw } from "lucide-react"
import type { ConnectionState } from "../../hooks/useReconnectingWebSocket"

export const READER_TYPES = ["circulation_desk", "self_checkout", "security_gate", "handheld", "shelf_reader", "book_drop"]

export const READER_TYPE_LABELS: Record<string, string> = {
  circulation_desk: "Circulation Desk",
  self_checkout: "Self-Checkout",
  security_gate: "Security Gate",
  handheld: "Handheld Scanner",
  shelf_reader: "Shelf Reader",
  book_drop: "Book Drop",
}

export const STATUS_COLORS: Record<string, string> = {
  online: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
  offline: "bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200",
  error: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
  maintenance: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300",
}

export const CONNECTION_STATUS_CONFIG: Record<ConnectionState, { color: string; bgColor: string; icon: typeof Wifi; label: string }> = {
  connecting: { color: "text-yellow-600", bgColor: "bg-yellow-100 dark:bg-yellow-900/30", icon: PlugZap, label: "Connecting..." },
  connected: { color: "text-green-600", bgColor: "bg-green-100 dark:bg-green-900/30", icon: Wifi, label: "Connected" },
  disconnected: { color: "text-earth-600 dark:text-earth-300", bgColor: "bg-earth-100 dark:bg-earth-700", icon: WifiOff, label: "Disconnected" },
  reconnecting: { color: "text-orange-600", bgColor: "bg-orange-100 dark:bg-orange-900/30", icon: RefreshCcw, label: "Reconnecting" },
}
