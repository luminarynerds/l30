/**
 * CourseRow - Single training table row.
 *
 * Extracted so future waves (4 + 5) can add badges / chips without touching
 * the surrounding CoursesTab. Uses `role="link"` per the existing markup; per
 * ARIA spec, links activate on Enter only (not Space), so we keep Enter-only
 * keyboard handling here intentionally.
 */
import React from 'react';
import clsx from 'clsx';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import type { CourseProgress } from '../api';
import { getSimulatedDueDate } from '../utils/dueDate';

export interface CourseRowProps {
  course: CourseProgress;
  onOpen: (id: number) => void;
  getStatusBadge: (course: CourseProgress) => React.ReactNode;
}

export function CourseRow({ course, onOpen, getStatusBadge }: CourseRowProps): React.ReactElement {
  const dueDate = getSimulatedDueDate(course.enrollment.enrolled_at);
  const isCompleted = !!course.enrollment.completed_at;
  const courseId = course.course.id;

  return (
    <tr
      className="hover:bg-lsc-cream dark:hover:bg-lsc-brown/50 cursor-pointer transition-colors"
      onClick={() => onOpen(courseId)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen(courseId);
      }}
      tabIndex={0}
      role="link"
      aria-label={`Open training: ${course.course.title}`}
    >
      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          {course.course.thumbnail_url ? (
            <img
              src={course.course.thumbnail_url}
              alt={`Thumbnail for ${course.course.title}`}
              className="w-10 h-10 rounded-xl object-cover"
            />
          ) : (
            <div className="w-10 h-10 bg-lsc-cream dark:bg-lsc-brown/30 rounded-xl flex items-center justify-center">
              <BookOpen aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            </div>
          )}
          <div>
            <p className="font-medium text-lsc-dark dark:text-lsc-cream">{course.course.title}</p>
            {course.course.estimated_minutes && (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                ~{course.course.estimated_minutes} min
              </p>
            )}
          </div>
        </div>
      </td>
      <td className="px-4 py-4">{getStatusBadge(course)}</td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 bg-lsc-cream dark:bg-lsc-brown rounded-full overflow-hidden max-w-[100px]">
            <div
              className={clsx(
                'h-full rounded-full transition-all',
                isCompleted ? 'bg-lsc-orange dark:bg-sage-400' : 'bg-lsc-orange dark:bg-lsc-orange-light',
              )}
              style={{ width: `${course.progress_percentage}%` }}
            />
          </div>
          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 w-10">
            {course.progress_percentage}%
          </span>
        </div>
      </td>
      <td className="px-4 py-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
        {new Date(course.enrollment.enrolled_at).toLocaleDateString()}
      </td>
      <td className="px-4 py-4 text-sm">
        {isCompleted ? (
          <span className="flex items-center gap-1 text-lsc-orange dark:text-lsc-orange-light">
            <CheckCircle2 className="w-4 h-4" />
            Done
          </span>
        ) : (
          <span
            className={clsx(
              dueDate < new Date()
                ? 'text-red-600 dark:text-red-400'
                : 'text-lsc-dark/70 dark:text-lsc-cream/70',
            )}
          >
            {dueDate.toLocaleDateString()}
          </span>
        )}
      </td>
    </tr>
  );
}
