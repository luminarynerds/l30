/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { apiClient } from "@/lib/api-client"
import { getAccessToken } from "@/utils/tokenStore"

export interface JourneyEventPayload {
  journey_type: string
  session_id: string
  stage_name: string
  event_sequence: number
  time_since_journey_start_ms: number
  time_since_previous_event_ms?: number
  properties?: Record<string, unknown>
  error_code?: string
}

export async function sendJourneyEvent(
  event: JourneyEventPayload,
  opts?: { isNewUser?: boolean; accessibilityMode?: boolean }
): Promise<void> {
  const token = getAccessToken()
  const headers: Record<string, string> = {}
  if (opts?.isNewUser) headers["x-new-user"] = "true"
  if (opts?.accessibilityMode) headers["x-accessibility-mode"] = "true"

  await apiClient("/analytics/journeys/events", {
    method: "POST",
    body: event,
    headers,
    ...(token ? { token } : {}),
  })
}

export async function sendJourneyEventBatch(
  events: JourneyEventPayload[],
  opts?: { isNewUser?: boolean; accessibilityMode?: boolean }
): Promise<void> {
  const token = getAccessToken()
  const headers: Record<string, string> = {}
  if (opts?.isNewUser) headers["x-new-user"] = "true"
  if (opts?.accessibilityMode) headers["x-accessibility-mode"] = "true"

  await apiClient("/analytics/journeys/events/batch", {
    method: "POST",
    body: { events },
    headers,
    ...(token ? { token } : {}),
  })
}
