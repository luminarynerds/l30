/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { getShelverDashboard, ShelverDashboardData } from '@/api/staff-api/shelver-dashboard'
import ShelverShiftInfo from '../panels/ShelverShiftInfo'
import ShelverTaskList from '../panels/ShelverTaskList'
import ShelverActions from '../panels/ShelverActions'
import StaffMessages from '../panels/StaffMessages'
import MyHoursPanel from "../panels/MyHoursPanel"
import MyCourses from '../panels/MyCourses'

export default function ShelverDashboard() {
  const { token, user } = useAuth()
  const [data, setData] = useState<ShelverDashboardData | null>(null)

  useEffect(() => {
    if (!token) return
    getShelverDashboard(token).then(setData).catch(() => {})
  }, [token])

  const firstName = user?.first_name ?? 'there'

  return (
    <div className="space-y-4">
      <ShelverShiftInfo firstName={firstName} shift={data?.shift ?? null} />
      {data && <ShelverTaskList tasks={data.tasks} />}
      <ShelverActions />
      <MyHoursPanel />
      <StaffMessages />
      <MyCourses />
    </div>
  )
}
