/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import BoardAttentionItems from '../panels/BoardAttentionItems'
import BoardQuickActions from '../panels/BoardQuickActions'
import BoardStatusByArea from '../panels/BoardStatusByArea'
import BoardActivity from '../panels/BoardActivity'

export default function BoardOpsDashboard() {
  return (
    <div className="space-y-6">
      <div className="motion-safe:animate-dashboard-enter-0">
        <BoardAttentionItems />
      </div>
      <div className="motion-safe:animate-dashboard-enter-1">
        <BoardQuickActions />
      </div>
      <div className="motion-safe:animate-dashboard-enter-2">
        <BoardStatusByArea />
      </div>
      <div className="motion-safe:animate-dashboard-enter-3">
        <BoardActivity />
      </div>
    </div>
  )
}
