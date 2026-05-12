/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from "react"
import { Clock, LogOut, Loader2 } from "lucide-react"
import {
  getMyPresence,
  updatePresenceStatus,
  type StaffStatus,
} from "@/api/domains/staff/staff-presence-api"

function fmtClock(iso: string | null): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (isNaN(d.getTime())) return null
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
}

export default function ClockInOutButton() {
  const [status, setStatus] = useState<StaffStatus | null>(null)
  const [shiftStartedAt, setShiftStartedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    getMyPresence()
      .then(p => {
        setStatus(p.status)
        setShiftStartedAt(p.shift_started_at)
      })
      .catch(() => setErr("Couldn't load shift status"))
      .finally(() => setLoading(false))
  }, [])

  const isClockedIn = status !== null && status !== "off_duty"

  const handleToggle = async () => {
    if (submitting) return
    setSubmitting(true)
    setErr(null)
    try {
      const next: StaffStatus = isClockedIn ? "off_duty" : "available"
      const updated = await updatePresenceStatus(next)
      setStatus(updated.status)
      setShiftStartedAt(updated.shift_started_at)
    } catch {
      setErr("Couldn't update shift status")
    } finally {
      setSubmitting(false)
    }
  }

  const startedLabel = fmtClock(shiftStartedAt)

  return (
    <div className="flex items-center justify-between gap-3 bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm p-4">
      <div className="min-w-0">
        <p className="text-xs font-medium text-lsc-dark/60 dark:text-lsc-cream/60">
          Shift
        </p>
        <p className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream truncate">
          {loading
            ? "Loading..."
            : isClockedIn
              ? startedLabel
                ? `Clocked in at ${startedLabel}`
                : "Clocked in"
              : "Not clocked in"}
        </p>
        {err && <p className="text-xs text-status-danger-600 mt-1">{err}</p>}
      </div>
      <button
        type="button"
        onClick={handleToggle}
        disabled={loading || submitting}
        aria-label={isClockedIn ? "Clock out" : "Clock in"}
        className={
          "shrink-0 inline-flex items-center gap-2 px-4 py-3 text-base font-semibold rounded-xl shadow-sm transition-all " +
          "motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed " +
          (isClockedIn
            ? "bg-status-danger-600 hover:bg-status-danger-700 text-lsc-white"
            : "bg-lsc-rose hover:bg-lsc-rose/90 text-lsc-white")
        }
      >
        {submitting ? (
          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
        ) : isClockedIn ? (
          <LogOut className="w-5 h-5" aria-hidden="true" />
        ) : (
          <Clock className="w-5 h-5" aria-hidden="true" />
        )}
        {isClockedIn ? "Clock out" : "Clock in"}
      </button>
    </div>
  )
}
