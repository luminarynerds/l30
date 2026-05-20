/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useState } from 'react'
import { CourseCompletionModal } from '../components/learning/lesson-viewer/CourseCompletionModal'
import { FacilitatorNotes } from '../components/learning/lesson-viewer/FacilitatorNotes'
import { KeyboardShortcutsModal } from '../components/learning/lesson-viewer/KeyboardShortcutsModal'
import { LessonBody } from '../components/learning/lesson-viewer/LessonBody'
import { LessonFeedback } from '../components/learning/lesson-viewer/LessonFeedback'
import { LessonHeader } from '../components/learning/lesson-viewer/LessonHeader'
import { LessonHero } from '../components/learning/lesson-viewer/LessonHero'
import { LessonNavigation } from '../components/learning/lesson-viewer/LessonNavigation'
import {
  ErrorState,
  LoadingState,
  NotFoundState,
  UnauthenticatedState,
} from '../components/learning/lesson-viewer/LessonStates'
import { PlacementRecommendation } from '../components/learning/lesson-viewer/PlacementRecommendation'
import { VariantSelector } from '../components/learning/lesson-viewer/VariantSelector'
import { useLessonKeyboardShortcuts } from '../components/learning/lesson-viewer/useLessonKeyboardShortcuts'
import { useLessonViewer } from '../components/learning/lesson-viewer/useLessonViewer'

export default function LessonViewerPage() {
  const v = useLessonViewer()
  const [showKeyboardHelp, setShowKeyboardHelp] = useState(false)
  const [completionDismissed, setCompletionDismissed] = useState(false)
  const showCompletionModal = v.completed && v.isFinalLesson && !completionDismissed

  const closeOverlays = useCallback(() => {
    setShowKeyboardHelp(false)
    setCompletionDismissed(true)
  }, [])
  const toggleHelp = useCallback(() => setShowKeyboardHelp(prev => !prev), [])

  useLessonKeyboardShortcuts({
    prevLesson: v.prevLesson,
    nextLesson: v.nextLesson,
    goToLesson: v.goToLesson,
    toggleBookmark: v.handleToggleBookmark,
    markComplete: v.handleComplete,
    completed: v.completed,
    toggleHelp,
    closeOverlays,
  })

  if (!v.isAuthenticated) return <UnauthenticatedState />
  if (v.loading) return <LoadingState />
  if (v.notFound) return <NotFoundState courseId={v.courseId} />
  if (v.error) return <ErrorState message={v.error} />
  if (!v.lesson) return <NotFoundState courseId={v.courseId} />

  const lesson = v.lesson
  const content = v.getActiveContent()

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      <LessonHeader
        courseId={v.courseId}
        isBookmarked={v.isBookmarked}
        completed={v.completed}
        onShowKeyboardHelp={() => setShowKeyboardHelp(true)}
        onToggleBookmark={v.handleToggleBookmark}
        onComplete={v.handleComplete}
      />

      <KeyboardShortcutsModal open={showKeyboardHelp} onClose={() => setShowKeyboardHelp(false)} />

      <CourseCompletionModal
        isOpen={showCompletionModal}
        onClose={() => setCompletionDismissed(true)}
        courseId={v.courseId}
        courseTitle={v.courseStructure?.title || ''}
      />

      <div className="max-w-4xl mx-auto px-4 py-8">
        <LessonHero
          title={lesson.title}
          estimatedMinutes={lesson.estimated_minutes}
          sensoryNotes={lesson.sensory_notes}
        />

        <VariantSelector
          variants={lesson.variants}
          activeVariant={v.activeVariant}
          onChange={v.setActiveVariant}
        />

        <LessonBody
          lesson={lesson}
          content={content}
          quizAnswers={v.quizAnswers}
          quizSubmitted={v.quizSubmitted}
          quizResult={v.quizResult}
          onAnswer={v.setQuizAnswer}
          onQuizSubmit={v.handleQuizSubmit}
          onQuizRetry={v.resetQuiz}
          onComplete={v.handleComplete}
        />

        <FacilitatorNotes notes={lesson.facilitator_notes} userRole={v.user?.role} />

        <PlacementRecommendation quizResult={v.quizResult} visible={v.quizSubmitted} />

        <LessonFeedback submitted={v.feedbackSubmitted} onSubmit={v.handleFeedback} />

        <LessonNavigation
          courseId={v.courseId}
          prevLesson={v.prevLesson}
          nextLesson={v.nextLesson}
          currentIndex={v.currentIndex}
          totalLessons={v.allLessons.length}
        />
      </div>
    </div>
  )
}
