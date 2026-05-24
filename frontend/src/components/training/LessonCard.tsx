/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { ChevronUp, ChevronDown, Edit2, Trash2 } from 'lucide-react';
import LessonTypeBadge from './LessonTypeBadge';

export interface LessonCardLesson {
  id?: number;
  title: string;
  lesson_type: 'article' | 'video' | 'quiz' | 'sandbox' | 'lab';
  content: Record<string, unknown>;
  sort_order: number;
}

interface Props {
  lesson: LessonCardLesson;
  onEdit: (lesson: LessonCardLesson) => void;
  onDelete: (lesson: LessonCardLesson) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}

// W2-B: per-lesson completeness check. Lightweight, no schema lookup --
// surfaces the same patterns the W3 "what's missing" panel will expand on.
function whatsMissing(lesson: LessonCardLesson): string | null {
  if (lesson.lesson_type === 'article') {
    const body = typeof lesson.content?.body === 'string' ? (lesson.content.body as string) : '';
    if (!body.trim()) return 'empty body';
  }
  if (lesson.lesson_type === 'video') {
    const url = typeof lesson.content?.video_url === 'string' ? (lesson.content.video_url as string) : '';
    if (!url.trim()) return 'missing video URL';
  }
  if (lesson.lesson_type === 'quiz') {
    const qs = Array.isArray(lesson.content?.questions) ? (lesson.content.questions as unknown[]) : [];
    if (qs.length === 0) return 'no quiz questions';
  }
  return null;
}

export default function LessonCard({
  lesson,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}: Props) {
  const missing = whatsMissing(lesson);
  const displayTitle = lesson.title.trim() || '(untitled)';

  return (
    <li
      data-testid={lesson.id !== undefined ? `lesson-card-${lesson.id}` : 'lesson-card-new'}
      data-lesson-id={lesson.id}
      className="
        flex items-center gap-3
        p-3 rounded-lg
        bg-lsc-cream/30 dark:bg-earth-700/30
        border border-lsc-border/50 dark:border-earth-700/50
      "
    >
      <div className="flex flex-col gap-0">
        <button
          type="button"
          onClick={onMoveUp}
          disabled={!canMoveUp}
          aria-label={`Move lesson up: ${displayTitle}`}
          className="
            p-1 min-w-[44px] min-h-[44px] flex items-center justify-center
            rounded text-lsc-dark/70 dark:text-lsc-cream/70
            hover:bg-lsc-cream dark:hover:bg-earth-600
            disabled:opacity-30 disabled:cursor-not-allowed
            focus:outline-none focus:ring-2 focus:ring-lsc-rose
          "
        >
          <ChevronUp className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={!canMoveDown}
          aria-label={`Move lesson down: ${displayTitle}`}
          className="
            p-1 min-w-[44px] min-h-[44px] flex items-center justify-center
            rounded text-lsc-dark/70 dark:text-lsc-cream/70
            hover:bg-lsc-cream dark:hover:bg-earth-600
            disabled:opacity-30 disabled:cursor-not-allowed
            focus:outline-none focus:ring-2 focus:ring-lsc-rose
          "
        >
          <ChevronDown className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 min-w-0">
        <div className="font-medium truncate text-lsc-dark dark:text-lsc-cream">
          {displayTitle}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <LessonTypeBadge type={lesson.lesson_type} />
          {missing && (
            <span className="text-xs px-2 py-0.5 rounded bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/40 dark:text-status-warning-200">
              {missing}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onEdit(lesson)}
        aria-label={`Edit lesson: ${displayTitle}`}
        className="
          inline-flex items-center gap-1 px-2 py-1 text-sm rounded
          text-lsc-rose hover:bg-lsc-rose/10
          focus:outline-none focus:ring-2 focus:ring-lsc-rose
          min-h-[44px]
        "
      >
        <Edit2 className="w-4 h-4" aria-hidden="true" />
        <span>Edit</span>
      </button>
      <button
        type="button"
        onClick={() => onDelete(lesson)}
        aria-label={`Delete lesson: ${displayTitle}`}
        className="
          p-2 rounded text-status-danger-600 dark:text-status-danger-400
          hover:bg-status-danger-100 dark:hover:bg-status-danger-900/20
          focus:outline-none focus:ring-2 focus:ring-status-danger-500
          min-w-[44px] min-h-[44px] flex items-center justify-center
        "
      >
        <Trash2 className="w-4 h-4" aria-hidden="true" />
      </button>
    </li>
  );
}
