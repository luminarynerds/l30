/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import {
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  UserPlus,
  Banknote,
  Bookmark,
  MoreHorizontal,
  Calculator,
  Key,
  AlertCircle,
  LogOut,
} from "lucide-react"

const ACTIONS = [
  { label: "Check out", icon: <ArrowRight className="w-5 h-5" aria-hidden="true" />, to: "/staff/circulation?tab=checkout" },
  { label: "Return", icon: <ArrowLeft className="w-5 h-5" aria-hidden="true" />, to: "/staff/circulation?tab=checkin" },
  { label: "Renew", icon: <RefreshCw className="w-5 h-5" aria-hidden="true" />, to: "/staff/circulation?tab=renew" },
  { label: "New patron", icon: <UserPlus className="w-5 h-5" aria-hidden="true" />, to: "/staff/patrons" },
  { label: "Pay fees", icon: <Banknote className="w-5 h-5" aria-hidden="true" />, to: "/staff/patrons" },
  { label: "Place hold", icon: <Bookmark className="w-5 h-5" aria-hidden="true" />, to: "/staff/holds/shelf" },
]

const MORE_ACTIONS = [
  { label: "Reconcile drawer", icon: <Calculator className="w-4 h-4" aria-hidden="true" />, to: "/staff/circulation" },
  { label: "Lost & found", icon: <Key className="w-4 h-4" aria-hidden="true" />, to: "/staff/circulation" },
  { label: "Damaged item", icon: <AlertCircle className="w-4 h-4" aria-hidden="true" />, to: "/staff/circulation" },
  { label: "End shift", icon: <LogOut className="w-4 h-4" aria-hidden="true" />, to: "/staff" },
]

export default function FrontDeskQuickActions() {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [open])

  return (
    <div>
      <p className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60 mb-2">Quick actions</p>
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {ACTIONS.map(a => (
          <Link
            key={a.label}
            to={a.to}
            className="flex items-center justify-center gap-2 py-4 px-3 text-base font-medium rounded-xl bg-lsc-white dark:bg-earth-800 shadow-sm text-lsc-dark dark:text-lsc-cream motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98] hover:ring-2 hover:ring-lsc-rose/50 transition-all"
          >
            {a.icon}
            {a.label}
          </Link>
        ))}
        <div ref={containerRef} className="relative">
          <button
            type="button"
            onClick={() => setOpen(v => !v)}
            aria-haspopup="menu"
            aria-expanded={open}
            className="w-full flex items-center justify-center gap-2 py-4 px-3 text-base font-medium rounded-xl bg-lsc-white dark:bg-earth-800 shadow-sm text-lsc-dark dark:text-lsc-cream motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98] hover:ring-2 hover:ring-lsc-rose/50 transition-all"
          >
            <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
            More
          </button>
          {open && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-1 z-20 min-w-[180px] bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg ring-1 ring-lsc-border dark:ring-earth-700 py-1"
            >
              {MORE_ACTIONS.map(a => (
                <Link
                  key={a.label}
                  to={a.to}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream hover:bg-lsc-rose/5 dark:hover:bg-lsc-rose/10 transition-colors"
                >
                  {a.icon}
                  {a.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
