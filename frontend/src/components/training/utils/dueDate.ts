/**
 * Training due-date helpers (Wave 0 extraction).
 *
 * NOTE: `getSimulatedDueDate` is intentionally a placeholder; Wave 1 will
 * swap the implementation to read real due dates from the API. Behavior here
 * must match the original page exactly.
 */
import type { CourseProgress } from '../api';

export type StatusFilter = 'all' | 'completed' | 'in_progress' | 'not_started';
export type SortField = 'title' | 'progress' | 'enrolled_at' | 'status';
export type SortDirection = 'asc' | 'desc';
export type TrainingTab = 'courses' | 'skills';

export interface Alert {
  id: string;
  type: 'overdue' | 'due_soon';
  courseTitle: string;
  courseId: number;
  message: string;
  dueDate?: Date;
}

export interface MonthlyCompletion {
  month: string;
  year: number;
  count: number;
  label: string;
}

export function getSimulatedDueDate(enrolledAt: string): Date {
  try {
    const enrolled = new Date(enrolledAt);
    return new Date(enrolled.getTime() + 30 * 24 * 60 * 60 * 1000);
  } catch (_err) {
    return new Date();
  }
}

export function getTrainingStatus(
  progress: CourseProgress,
): 'completed' | 'in_progress' | 'not_started' | 'overdue' {
  try {
    if (!progress?.enrollment) return 'not_started';
    if (progress.enrollment.completed_at) return 'completed';
    if (progress.progress_percentage > 0) {
      const dueDate = getSimulatedDueDate(progress.enrollment.enrolled_at);
      if (new Date() > dueDate) return 'overdue';
      return 'in_progress';
    }
    return 'not_started';
  } catch (_err) {
    return 'not_started';
  }
}

export function getDaysUntilDue(enrolledAt: string): number {
  try {
    const dueDate = getSimulatedDueDate(enrolledAt);
    const now = new Date();
    return Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  } catch (_err) {
    return 0;
  }
}
