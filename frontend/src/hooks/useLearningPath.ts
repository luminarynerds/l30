import { useState, useCallback } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import learningAPI, { Course, LessonProgress } from '../api/learning-api'

/**
 * Hook for managing learning course enrollment and progress
 */
export const useLearningPath = () => {
  const [currentCourseId, setCurrentCourseId] = useState<number | null>(null)

  // Fetch courses
  const coursesQuery = useQuery({
    queryKey: ['learning', 'courses'],
    queryFn: () => learningAPI.listCourses(true),
  })

  // Fetch specific course details
  const courseDetailsQuery = useQuery({
    queryKey: ['learning', 'course', currentCourseId],
    queryFn: () => currentCourseId ? learningAPI.getCourse(currentCourseId) : null,
    enabled: !!currentCourseId,
  })

  // Fetch enrollments
  const enrollmentsQuery = useQuery({
    queryKey: ['learning', 'enrollments'],
    queryFn: () => learningAPI.getEnrollments(),
  })

  // Enroll mutation
  const enrollMutation = useMutation({
    mutationFn: (courseId: number) => learningAPI.enrollCourse(courseId),
    onSuccess: () => {
      enrollmentsQuery.refetch()
    },
  })

  // Update progress mutation
  const progressMutation = useMutation({
    mutationFn: ({ lessonId, progress }: { lessonId: number; progress: Partial<LessonProgress> }) =>
      learningAPI.updateLessonProgress(lessonId, progress),
  })

  // Mark lesson as complete
  const completeLesson = useCallback((lessonId: number) => {
    progressMutation.mutate({
      lessonId,
      progress: {
        status: 'completed',
        progress_percentage: 100,
      },
    })
  }, [progressMutation])

  return {
    // Queries
    courses: coursesQuery.data || [],
    coursesLoading: coursesQuery.isLoading,
    coursesError: coursesQuery.error,

    courseDetails: courseDetailsQuery.data,
    courseDetailsLoading: courseDetailsQuery.isLoading,

    enrollments: enrollmentsQuery.data || [],
    enrollmentsLoading: enrollmentsQuery.isLoading,

    // Mutations
    enrollCourse: enrollMutation.mutate,
    enrolling: enrollMutation.isPending,

    updateProgress: progressMutation.mutate,
    updatingProgress: progressMutation.isPending,

    // Helpers
    completeLesson,
    setCurrentCourseId,
  }
}

export default useLearningPath
