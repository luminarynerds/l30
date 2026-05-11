/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { api } from '@/lib/api-client'
import { API_BASE as API_ROOT } from '@/api/types'

export type StaffStatus = 'available' | 'on_break' | 'needs_help' | 'off_duty'

export interface StaffPresenceResponse {
  status: StaffStatus
  status_changed_at: string
  shift_started_at: string | null
  break_started_at: string | null
}

export interface HelpRequestResponse {
  notified_count: number
  message: string
}

const API_BASE = `${API_ROOT}/staff/presence`

export async function getMyPresence(): Promise<StaffPresenceResponse> {
  return api.get(`${API_BASE}/me`)
}

export async function updatePresenceStatus(status: StaffStatus): Promise<StaffPresenceResponse> {
  return api.put(`${API_BASE}/status`, { status })
}

export async function requestHelp(message?: string): Promise<HelpRequestResponse> {
  return api.post(`${API_ROOT}/staff/help/request`, message ? { message } : undefined)
}

export interface DeskScheduleStaff {
  staff_id: number
  staff_name: string
  scheduled_start: string | null
  scheduled_end: string | null
  scheduled_hours: number | null
  shift_type: string | null
  presence_status: string
  clock_in_time: string | null
}

export interface DeskScheduleResponse {
  date: string
  on_duty: DeskScheduleStaff[]
  on_break: DeskScheduleStaff[]
  scheduled_not_present: DeskScheduleStaff[]
  present_unscheduled: DeskScheduleStaff[]
  coverage_note: string | null
}

export async function getDeskScheduleToday(): Promise<DeskScheduleResponse> {
  return api.get(`${API_ROOT}/staff/desk-schedule/today`)
}

export interface BreakEntry {
  start: string | null
  end: string | null
  duration_minutes: number | null
}

export interface TimesheetDayResponse {
  shift_date: string
  clock_in: string | null
  clock_out: string | null
  breaks: BreakEntry[]
  total_worked_hours: number | null
  total_break_minutes: number
  scheduled_hours: number | null
  status: string
}

export interface TimesheetSummaryResponse {
  start_date: string
  end_date: string
  days: TimesheetDayResponse[]
  total_worked_hours: number
  total_scheduled_hours: number
  total_break_minutes: number
}

export async function getTimesheetToday(): Promise<TimesheetDayResponse> {
  return api.get(`${API_ROOT}/staff/timesheet/today`)
}

export async function getTimesheetSummary(startDate: string, endDate: string): Promise<TimesheetSummaryResponse> {
  return api.get(`${API_ROOT}/staff/timesheet/summary?start_date=${startDate}&end_date=${endDate}`)
}
