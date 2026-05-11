/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { getKidsDashboard, KidsDashboardData } from '@/api/staff-api/kids-dashboard'
import KidsNextProgram from '../panels/KidsNextProgram'
import KidsReadingStats from '../panels/KidsReadingStats'
import KidsUpcomingPrograms from '../panels/KidsUpcomingPrograms'
import KidsQuickActions from '../panels/KidsQuickActions'
import StaffMessages from '../panels/StaffMessages'
import MyCourses from '../panels/MyCourses'

export default function KidsDashboard() {
  const { token } = useAuth()
  const [data, setData] = useState<KidsDashboardData | null>(null)

  useEffect(() => {
    if (!token) return
    getKidsDashboard(token).then(setData).catch(() => {})
  }, [token])

  if (!data) return null

  return (
    <div className="space-y-6">
      <KidsNextProgram program={data.next_program} />
      <KidsReadingStats stats={data.reading_stats} />
      <KidsQuickActions />
      <KidsUpcomingPrograms programs={data.upcoming_programs} />
      <StaffMessages />
      <MyCourses />
    </div>
  )
}
