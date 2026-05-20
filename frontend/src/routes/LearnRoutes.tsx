/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import RequireAuth from '../components/RequireAuth'

const LearnPage = lazy(() => import('../pages/LearnPage'))
const LearnCatalogPage = lazy(() => import('../pages/LearnCatalogPage'))
const CourseDetailPage = lazy(() => import('../pages/CourseDetailPage'))
const LessonViewerPage = lazy(() => import('../pages/LessonViewerPage'))
const SurveyPage = lazy(() => import('../pages/SurveyPage'))
const AchievementsPage = lazy(() => import('../pages/AchievementsPage'))
const LearningAnalyticsPage = lazy(() => import('../pages/LearningAnalyticsPage'))
const LabsPage = lazy(() => import('../pages/LabsPage'))
const AISaidWhatLab = lazy(() => import('../pages/labs/AISaidWhatLab'))
const WhoWroteThisLab = lazy(() => import('../pages/labs/WhoWroteThisLab'))
const FixThisPromptLab = lazy(() => import('../pages/labs/FixThisPromptLab'))
const RealOrFakeLab = lazy(() => import('../pages/labs/RealOrFakeLab'))

export default function LearnRoutes(): React.ReactElement {
  return (
    <Routes>
      <Route index element={<LearnPage />} />
      <Route path="catalog" element={<LearnCatalogPage />} />
      <Route path="course" element={<LearnCatalogPage />} />
      <Route path="course/:id" element={<CourseDetailPage />} />
      <Route path="course/:id/lesson/:lessonId" element={<LessonViewerPage />} />
      <Route path="surveys/:id" element={<SurveyPage />} />
      <Route path="achievements" element={<RequireAuth><AchievementsPage /></RequireAuth>} />
      <Route path="analytics" element={<RequireAuth><LearningAnalyticsPage /></RequireAuth>} />
      <Route path="labs" element={<LabsPage />} />
      <Route path="labs/ai-said-what" element={<AISaidWhatLab />} />
      <Route path="labs/who-wrote-this" element={<WhoWroteThisLab />} />
      <Route path="labs/fix-this-prompt" element={<FixThisPromptLab />} />
      <Route path="labs/real-or-fake" element={<RealOrFakeLab />} />
    </Routes>
  )
}
