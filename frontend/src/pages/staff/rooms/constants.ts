/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
export const ROOM_TYPES = [
  { value: "study_room", label: "Study Room" },
  { value: "meeting_room", label: "Meeting Room" },
  { value: "computer_lab", label: "Computer Lab" },
  { value: "event_space", label: "Event Space" },
  { value: "quiet_room", label: "Quiet Room" },
  { value: "group_study", label: "Group Study" },
  { value: "recording_studio", label: "Recording Studio" },
  { value: "makerspace", label: "Makerspace" },
]

import {
  Wifi, Projector, Monitor, Phone, Coffee, Accessibility,
} from "lucide-react"

export const AMENITIES = [
  { id: "wifi", label: "WiFi", icon: Wifi },
  { id: "projector", label: "Projector", icon: Projector },
  { id: "whiteboard", label: "Whiteboard", icon: Monitor },
  { id: "monitor", label: "Display Monitor", icon: Monitor },
  { id: "phone", label: "Conference Phone", icon: Phone },
  { id: "coffee", label: "Coffee/Refreshments", icon: Coffee },
  { id: "accessible", label: "Wheelchair Accessible", icon: Accessibility },
]

export const getStatusColor = (status: string) => {
  switch (status) {
    case "pending":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400"
    case "confirmed":
      return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
    case "checked_in":
      return "bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-orange-light"
    case "completed":
      return "bg-earth-100 text-earth-800 dark:bg-earth-700 dark:text-earth-300"
    case "cancelled":
      return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
    case "no_show":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400"
    case "rejected":
      return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
    default:
      return "bg-earth-100 text-earth-800 dark:bg-earth-700 dark:text-earth-300"
  }
}

export const formatStatus = (status: string) => {
  return status.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())
}

export const formatDateTime = (dateStr: string, locale: string = "en-US") => {
  const date = new Date(dateStr)
  return date.toLocaleString(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}
