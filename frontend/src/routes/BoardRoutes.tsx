/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { lazy } from "react"
import { Routes, Route } from "react-router-dom"
import RequireAuth from "../components/RequireAuth"
import RequireFeature from "../components/RequireFeature"
import BoardLayout from "../components/board/BoardLayout"

const BoardDashboardPage = lazy(() => import("../pages/board/BoardDashboardPage"))
const BoardMembersPage = lazy(() => import("../pages/board/BoardMembersPage"))
const BoardMeetingsPage = lazy(() => import("../pages/board/BoardMeetingsPage"))
const MeetingDetailPage = lazy(() => import("../pages/board/MeetingDetailPage"))
const BoardDocumentsPage = lazy(() => import("../pages/board/BoardDocumentsPage"))
const BoardMinutesPage = lazy(() => import("../pages/board/BoardMinutesPage"))
const BoardMotionsPage = lazy(() => import("../pages/board/BoardMotionsPage"))
const BoardMotionDetailPage = lazy(() => import("../pages/board/BoardMotionDetailPage"))
const BoardCommittees = lazy(() => import("../pages/board/BoardCommittees"))
const BoardCommitteeDetail = lazy(() => import("../pages/board/BoardCommitteeDetail"))
const PublicCommentsPage = lazy(() => import("../pages/board/PublicCommentsPage"))
const MeetingPrepPage = lazy(() => import("../pages/board/MeetingPrepPage"))
const BoardReportsPage = lazy(() => import("../pages/board/BoardReportsPage"))
const BoardReportTemplatesPage = lazy(() => import("../pages/board/BoardReportTemplatesPage"))
const BoardReportSchedulesPage = lazy(() => import("../pages/board/BoardReportSchedulesPage"))

export default function BoardRoutes(): React.ReactElement {
  return (
    <RequireFeature feature="board_features_enabled">
      <Routes>
        <Route element={<BoardLayout />}>
          <Route index element={<BoardDashboardPage />} />
          <Route path="members" element={<BoardMembersPage />} />
          <Route path="meetings" element={<BoardMeetingsPage />} />
          <Route path="meetings/:meetingId" element={<MeetingDetailPage />} />
          <Route path="meetings/:meetingId/prep" element={<RequireAuth requiredRoles={["admin", "board_member"]}><MeetingPrepPage /></RequireAuth>} />
          <Route path="documents" element={<BoardDocumentsPage />} />
          <Route path="minutes" element={<BoardMinutesPage />} />
          <Route path="motions" element={<BoardMotionsPage />} />
          <Route path="motions/:motionId" element={<BoardMotionDetailPage />} />
          <Route path="committees" element={<BoardCommittees />} />
          <Route path="committees/:committeeId" element={<BoardCommitteeDetail />} />
          <Route path="public-comments" element={<PublicCommentsPage />} />
          <Route path="public-comments/:meetingId" element={<PublicCommentsPage />} />
          <Route path="reports" element={<RequireAuth requiredRoles={["admin", "staff"]}><BoardReportsPage /></RequireAuth>} />
          <Route path="reports/templates" element={<RequireAuth requiredRoles={["admin", "staff"]}><BoardReportTemplatesPage /></RequireAuth>} />
          <Route path="reports/schedules" element={<RequireAuth requiredRoles={["admin", "staff"]}><BoardReportSchedulesPage /></RequireAuth>} />
        </Route>
      </Routes>
    </RequireFeature>
  )
}
