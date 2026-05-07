/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { MapPin, Clock } from "lucide-react"
import type { ViewMode } from "../types"

interface ViewModeTabsProps {
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
}

export function ViewModeTabs({ viewMode, onViewModeChange }: ViewModeTabsProps) {
  return (
    <div className="mb-6 flex gap-2 border-b border-lsc-border dark:border-earth-700">
      <button
        onClick={() => onViewModeChange("pull-list")}
        className={`px-4 py-2 -mb-px font-medium transition-colors ${
          viewMode === "pull-list"
            ? "border-b-2 border-lsc-orange text-lsc-orange dark:text-lsc-orange-light"
            : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-earth-900"
        }`}
      >
        <span className="flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          Hold Shelf
        </span>
      </button>
      <button
        onClick={() => onViewModeChange("expiring")}
        className={`px-4 py-2 -mb-px font-medium transition-colors ${
          viewMode === "expiring"
            ? "border-b-2 border-red-600 text-red-600"
            : "text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-earth-900"
        }`}
      >
        <span className="flex items-center gap-2">
          <Clock className="h-4 w-4" />
          Expiring Soon
        </span>
      </button>
    </div>
  )
}
