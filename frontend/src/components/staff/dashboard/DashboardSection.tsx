/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { ChevronDown, ChevronUp, X } from "lucide-react"

interface DashboardSectionProps {
  id: string
  title: string
  icon?: React.ReactNode
  children: React.ReactNode
  collapsed?: boolean
  onToggleCollapse: (id: string) => void
  onHide: (id: string) => void
  transparent?: boolean
}

export default function DashboardSection({
  id,
  title,
  icon,
  children,
  collapsed,
  onToggleCollapse,
  onHide,
  transparent,
}: DashboardSectionProps) {
  const wrapperClass = transparent
    ? "rounded-xl overflow-hidden"
    : "bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm overflow-hidden"

  return (
    <div className={wrapperClass}>
      <div className={`flex items-center justify-between px-4 py-3 ${transparent ? "" : "border-b border-lsc-border dark:border-earth-700"}`}>
        <button
          onClick={() => onToggleCollapse(id)}
          className="flex items-center gap-2 flex-1 min-w-0 text-left"
        >
          {icon}
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream truncate" title={title}>{title}</h2>
          {collapsed
            ? <ChevronDown aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60 flex-shrink-0" />
            : <ChevronUp aria-hidden="true" className="w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60 flex-shrink-0" />
          }
        </button>
        <button
          onClick={() => onHide(id)}
          className="p-1.5 text-lsc-dark/70 hover:text-status-danger-500 dark:text-lsc-cream/60 dark:hover:text-status-danger-400 rounded-lg hover:bg-status-danger-50 dark:hover:bg-status-danger-900/20 transition-colors ml-2"
          aria-label={`Hide ${title} section`}
          title="Hide this section"
        >
          <X aria-hidden="true" className="w-4 h-4" />
        </button>
      </div>
      {!collapsed && (
        transparent ? children : <div className="p-6">{children}</div>
      )}
    </div>
  )
}
