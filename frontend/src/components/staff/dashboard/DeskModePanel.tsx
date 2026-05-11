/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from "react-router-dom"
import { LogOut, LogIn, RefreshCw, Search, Bookmark, UserPlus, DoorOpen, ClipboardCheck, Banknote, type LucideIcon } from "lucide-react"
import type { StaffDashboardStats } from "../../../api/api"

interface DeskAction {
  label: string
  to: string
  icon: LucideIcon
  color: string
  badge?: number | undefined
}

const circulationActions = (_stats?: StaffDashboardStats | null): DeskAction[] => [
  { label: "Check Out", to: "/staff/checkout/streamlined", icon: LogOut, color: "bg-lsc-rose" },
  { label: "Check In", to: "/staff/circulation?tab=checkin", icon: LogIn, color: "bg-status-success-600" },
  { label: "Renew", to: "/staff/circulation?tab=renew", icon: RefreshCw, color: "bg-sky-600" },
]

const patronActions = (stats?: StaffDashboardStats | null): DeskAction[] => [
  { label: "Look Up Patron", to: "/staff/patrons", icon: Search, color: "bg-violet-600" },
  { label: "Place Hold", to: "/staff/circulation?tab=holds", icon: Bookmark, color: "bg-status-warning-600", badge: stats?.ready_holds },
  { label: "New Patron", to: "/staff/patrons?action=register", icon: UserPlus, color: "bg-rose-600" },
]

const serviceActions: DeskAction[] = [
  { label: "Book a Room", to: "/staff/rooms", icon: DoorOpen, color: "bg-teal-600" },
  { label: "Program Signup", to: "/staff/program-planning", icon: ClipboardCheck, color: "bg-lsc-rose" },
  { label: "Cash Drawer", to: "/staff/cash-drawer", icon: Banknote, color: "bg-status-success-700" },
]

export default function DeskModePanel({ stats }: { stats?: StaffDashboardStats | null }) {
  const actions = [...circulationActions(stats), ...patronActions(stats), ...serviceActions]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
      {actions.map((action) => (
        <Link
          key={action.to}
          to={action.to}
          className="relative flex flex-col items-center justify-center gap-2 p-4 min-h-[100px]
            bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700
            hover:border-lsc-rose dark:hover:border-lsc-rose
            active:scale-95 transition-all rounded-xl shadow-sm"
        >
          <div className={`w-12 h-12 ${action.color} rounded-xl flex items-center justify-center`}>
            <action.icon className="w-7 h-7 text-white" />
          </div>
          <span className="text-sm font-semibold text-center text-lsc-dark dark:text-lsc-cream">{action.label}</span>
          {action.badge != null && action.badge > 0 && (
            <span className="absolute top-2 right-2 min-w-[22px] h-[22px] px-1.5 flex items-center justify-center rounded-full bg-lsc-rose text-white text-xs font-bold">
              {action.badge}
            </span>
          )}
        </Link>
      ))}
    </div>
  )
}
