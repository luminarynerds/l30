/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { apiClient } from '@/lib/api-client'

export interface ActiveReadingProgram {
  id: number
  name: string
  description: string | null
  program_type: string
  age_group: string | null
  start_date: string
  end_date: string
  enrollment_count: number
  reading_goal_type: string | null
  reading_goal_value: number | null
}

export function getActiveReadingPrograms(): Promise<ActiveReadingProgram[]> {
  return apiClient<ActiveReadingProgram[]>('/youth/active-reading-programs')
}
