/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Clock, LogOut, Loader2, AlertTriangle } from "lucide-react"
import {
  getMyPresence,
  updatePresenceStatus,
  getMyOpenShifts,
  getTimesheetToday,
  type StaffStatus,
  type OpenShiftEntry,
} from "@/api/domains/staff/staff-presence-api"

function fmtClock(iso: string | null): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (isNaN(d.getTime())) return null
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
}

function fmtDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  if (isNaN(d.getTime())) return iso
  return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })
}

export default function ClockInOutButton() {
  const [status, setStatus] = useState<StaffStatus | null>(null)
  const [shiftStartedAt, setShiftStartedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [openShifts, setOpenShifts] = useState<OpenShiftEntry[]>([])

  useEffect(() => {
    Promise.all([
      getMyPresence().then(p => setStatus(p.status)),
      getTimesheetToday().then(t => setShiftStartedAt(t.clock_in)).catch(() => {}),
      getMyOpenShifts(7).then(setOpenShifts).catch(() => {}),
    ])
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
      getTimesheetToday().then(t => setShiftStartedAt(t.clock_in)).catch(() => {})
      getMyOpenShifts(7).then(setOpenShifts).catch(() => {})
    } catch {
      setErr("Couldn't update shift status")
    } finally {
      setSubmitting(false)
    }
  }

  const startedLabel = fmtClock(shiftStartedAt)

  return (
    <div className="space-y-3">
      {openShifts.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 bg-status-warn-50 dark:bg-status-warn-900/30 border border-status-warn-200 dark:border-status-warn-700 rounded-xl p-3"
        >
          <AlertTriangle
            className="w-5 h-5 text-status-warn-700 dark:text-status-warn-300 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0 text-sm text-lsc-dark dark:text-lsc-cream">
            <p className="font-medium">
              You didn't clock out
              {openShifts.length === 1 ? ` on ${fmtDate(openShifts[0]!.shift_date)}` : ` on ${openShifts.length} recent shifts`}
              .
            </p>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              Ask a manager to fix it on the{" "}
              <Link to="/staff/admin/timesheets" className="underline hover:text-lsc-rose">
                timesheet editor
              </Link>
              . Payroll will fall back to scheduled hours until then.
            </p>
            {openShifts.length > 1 && (
              <ul className="mt-1 text-xs text-lsc-dark/70 dark:text-lsc-cream/70 list-disc list-inside">
                {openShifts.map(o => (
                  <li key={o.shift_date}>
                    {fmtDate(o.shift_date)} -- clocked in at {fmtClock(o.clock_in)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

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
    </div>
  )
}
