/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import BoardAttentionItems from '../panels/BoardAttentionItems'
import BoardQuickActions from '../panels/BoardQuickActions'
import BoardStatusByArea from '../panels/BoardStatusByArea'
import BoardActivity from '../panels/BoardActivity'
import StaffMessages from '../panels/StaffMessages'
import MyCourses from '../panels/MyCourses'

export default function BoardOpsDashboard() {
  return (
    <div className="space-y-6">
      <BoardAttentionItems />
      <BoardQuickActions />
      <BoardStatusByArea />
      <BoardActivity />
      <StaffMessages />
      <MyCourses />
    </div>
  )
}
