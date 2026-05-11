/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import FrontDeskSearchBar from '../panels/FrontDeskSearchBar'
import FrontDeskStatePanel from '../panels/FrontDeskState'
import FrontDeskQuickActions from '../panels/FrontDeskQuickActions'
import FrontDeskSchedule from '../panels/FrontDeskSchedule'
import FrontDeskLessCommon from '../panels/FrontDeskLessCommon'
import StaffMessages from '../panels/StaffMessages'
import MyCourses from '../panels/MyCourses'

export default function FrontDeskDashboard() {
  return (
    <div className="space-y-6">
      <FrontDeskSearchBar />
      <FrontDeskStatePanel />
      <FrontDeskQuickActions />
      <FrontDeskSchedule />
      <FrontDeskLessCommon />
      <StaffMessages />
      <MyCourses />
    </div>
  )
}
