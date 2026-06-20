/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import { Plus, ChevronUp, ChevronDown, Menu, FileText, Video, HelpCircle, Code, Beaker, AlertTriangle, Check, BookOpen, Trash2 } from 'lucide-react'
import type { Module, Lesson } from './training-types'

// ── Types ──────────────────────────────────────────────────────────────────

export interface CourseOutlineRailProps {
  courseTitle: string
  modules: Module[]
  selectedLessonId: number | null
  onSelectCourse: () => void
  onSelectLesson: (lessonId: number) => void
  onAddModule: () => void
  onAddLesson: (moduleId: number) => void
  onMoveModule: (index: number, direction: 'up' | 'down') => void
  onMoveLesson: (moduleIndex: number, lessonIndex: number, direction: 'up' | 'down') => void
  onDeleteModule: (moduleIndex: number) => void
  onDeleteLesson: (moduleIndex: number, lessonIndex: number) => void
  issuesByLesson: Record<number, number>
}

// ── Lesson-type icon map ───────────────────────────────────────────────────

const LESSON_TYPE_META: Record<
  Lesson['lesson_type'],
  { Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>; label: string }
> = {
  article: { Icon: FileText,   label: 'Article' },
  video:   { Icon: Video,      label: 'Video'   },
  quiz:    { Icon: HelpCircle, label: 'Quiz'    },
  sandbox: { Icon: Code,       label: 'Sandbox' },
  lab:     { Icon: Beaker,     label: 'Lab'     },
}

// ── Sub-components ─────────────────────────────────────────────────────────

/**
 * Lesson-type glyph with an accessible name. Uses role="img" so the span
 * can carry aria-label (plain span cannot per ARIA spec).
 */
function LessonTypeGlyph({ type }: { type: Lesson['lesson_type'] }) {
  const meta = LESSON_TYPE_META[type] ?? LESSON_TYPE_META.article
  const { Icon, label } = meta
  return (
    // role="img" is required for aria-label on a span (axe aria-prohibited-attr)
    <span role="img" aria-label={label} className="inline-flex items-center shrink-0">
      <Icon className="w-3.5 h-3.5 text-lsc-dark/60 dark:text-lsc-cream/60" aria-hidden="true" />
    </span>
  )
}

function StatusGlyph({
  issueCount,
  isDraft,
}: {
  issueCount: number
  isDraft?: boolean
}) {
  if (issueCount > 0) {
    return (
      <span
        role="img"
        aria-label="needs attention"
        className="inline-flex items-center gap-0.5 text-status-warning-600 dark:text-status-warning-400 shrink-0"
      >
        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
      </span>
    )
  }
  if (!isDraft) {
    return (
      <span
        role="img"
        aria-label="published"
        className="inline-flex items-center shrink-0 text-status-success-600 dark:text-status-success-400"
      >
        <Check className="w-3 h-3" aria-hidden="true" />
      </span>
    )
  }
  return (
    <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 shrink-0">
      draft
    </span>
  )
}

// ── Main component ─────────────────────────────────────────────────────────

export default function CourseOutlineRail({
  courseTitle,
  modules,
  selectedLessonId,
  onSelectCourse,
  onSelectLesson,
  onAddModule,
  onAddLesson,
  onMoveModule,
  onMoveLesson,
  onDeleteModule,
  onDeleteLesson,
  issuesByLesson,
}: CourseOutlineRailProps) {
  const visibleModules = modules.filter((m) => !m.isDeleted)
  const [railOpen, setRailOpen] = useState(false)

  return (
    <nav
      aria-label="Course outline"
      className="
        bg-lsc-white dark:bg-earth-800
        border border-lsc-border dark:border-earth-700
        flex flex-col
        text-sm
      "
    >
      {/* ── Narrow-screen disclosure: visible below lg, hides rail body ── */}
      <button
        type="button"
        onClick={() => setRailOpen((o) => !o)}
        aria-expanded={railOpen}
        aria-controls="course-outline-body"
        className="
          lg:hidden flex items-center gap-2 px-3 py-2.5 w-full text-left
          text-sm font-medium text-lsc-dark dark:text-lsc-cream
          border-b border-lsc-border dark:border-earth-700
          hover:bg-lsc-cream dark:hover:bg-earth-700
          focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-inset
        "
      >
        <Menu className="w-4 h-4 shrink-0" aria-hidden="true" />
        Jump to lesson
        <ChevronDown
          className={["w-4 h-4 shrink-0 ml-auto motion-safe:transition-transform", railOpen ? "rotate-180" : ""].join(" ")}
          aria-hidden="true"
        />
      </button>

      {/* ── Outline body: always visible on lg+, toggled on narrow ── */}
      <div
        id="course-outline-body"
        className={["flex flex-col flex-1", railOpen ? "" : "hidden lg:flex"].join(" ")}
      >
      {/* ── Course title row (root selection) ── */}
      <div className="px-3 pt-3 pb-2">
        <h2
          className="
            text-xs font-semibold uppercase tracking-wider
            text-lsc-dark/70 dark:text-lsc-cream/70
            mb-2
          "
        >
          Course outline
        </h2>

        <button
          type="button"
          onClick={onSelectCourse}
          aria-current={selectedLessonId === null ? 'true' : undefined}
          className={[
            'w-full flex items-center gap-2 px-2 py-2 text-left rounded',
            'focus:outline-none focus:ring-2 focus:ring-lsc-rose',
            'hover:bg-lsc-cream dark:hover:bg-earth-700 motion-safe:transition-colors',
            selectedLessonId === null
              ? 'border-l-2 border-lsc-rose bg-lsc-cream/60 dark:bg-earth-700/60 font-medium text-lsc-dark dark:text-lsc-cream'
              : 'border-l-2 border-transparent text-lsc-dark/80 dark:text-lsc-cream/80',
          ].join(' ')}
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0 text-lsc-rose" aria-hidden="true" />
          <span className="truncate text-xs">{courseTitle}</span>
        </button>
      </div>

      {/* ── Module + lesson list ── */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-3">
        {visibleModules.length === 0 ? (
          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 py-2 px-2">
            No modules yet.
          </p>
        ) : (
          visibleModules.map((module, mIndex) => {
            const actualModuleIndex = modules.findIndex((m) => m === module)
            const visibleLessons = module.lessons.filter((l) => !l.isDeleted)
            const moduleLabel = module.title || `Module ${mIndex + 1}`

            return (
              <div key={module.id ?? `new-${mIndex}`}>
                {/* Module header */}
                <div className="flex items-center gap-1 mb-1">
                  <span className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 truncate flex-1 px-1">
                    {mIndex + 1}. {moduleLabel}
                  </span>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMoveModule(actualModuleIndex, 'up')}
                      disabled={mIndex === 0}
                      aria-label={`Move module ${mIndex + 1} up`}
                      className="
                        p-1 rounded text-lsc-dark/70 dark:text-lsc-cream/70
                        hover:bg-lsc-cream dark:hover:bg-earth-700
                        disabled:opacity-30 disabled:cursor-not-allowed
                        focus:outline-none focus:ring-1 focus:ring-lsc-rose
                        min-w-[28px] min-h-[28px] flex items-center justify-center
                      "
                    >
                      <ChevronUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveModule(actualModuleIndex, 'down')}
                      disabled={mIndex === visibleModules.length - 1}
                      aria-label={`Move module ${mIndex + 1} down`}
                      className="
                        p-1 rounded text-lsc-dark/70 dark:text-lsc-cream/70
                        hover:bg-lsc-cream dark:hover:bg-earth-700
                        disabled:opacity-30 disabled:cursor-not-allowed
                        focus:outline-none focus:ring-1 focus:ring-lsc-rose
                        min-w-[28px] min-h-[28px] flex items-center justify-center
                      "
                    >
                      <ChevronDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteModule(actualModuleIndex)}
                      aria-label={`Delete module: ${moduleLabel}`}
                      className="
                        p-1 rounded text-status-danger-600 dark:text-status-danger-400
                        hover:bg-status-danger-100 dark:hover:bg-status-danger-900/30
                        focus:outline-none focus:ring-1 focus:ring-status-danger-600
                        min-w-[28px] min-h-[28px] flex items-center justify-center
                      "
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Lesson rows */}
                {visibleLessons.length > 0 && (
                  <ul className="space-y-0.5 ml-3">
                    {visibleLessons.map((lesson, lIndex) => {
                      const actualLessonIndex = module.lessons.findIndex((l) => l === lesson)
                      const isSelected = lesson.id !== undefined && lesson.id === selectedLessonId
                      const issueCount = lesson.id !== undefined ? (issuesByLesson[lesson.id] ?? 0) : 0
                      const lessonLabel = lesson.title || 'Untitled lesson'

                      return (
                        <li key={lesson.id ?? `new-lesson-${lIndex}`}>
                          <div className="flex items-center gap-1">
                            {/* Lesson select button — accessible name comes from children */}
                            <button
                              type="button"
                              onClick={() => {
                                if (lesson.id !== undefined) onSelectLesson(lesson.id)
                              }}
                              aria-current={isSelected ? 'true' : undefined}
                              className={[
                                'flex-1 flex items-center gap-1.5 px-2 py-1.5 text-left rounded min-h-[32px]',
                                'focus:outline-none focus:ring-2 focus:ring-lsc-rose',
                                'hover:bg-lsc-cream dark:hover:bg-earth-700 motion-safe:transition-colors',
                                isSelected
                                  ? 'border-l-2 border-lsc-rose bg-lsc-cream/60 dark:bg-earth-700/60 font-medium text-lsc-dark dark:text-lsc-cream'
                                  : 'border-l-2 border-transparent text-lsc-dark/80 dark:text-lsc-cream/80',
                              ].join(' ')}
                            >
                              <LessonTypeGlyph type={lesson.lesson_type} />
                              <span className="truncate text-xs flex-1">{lessonLabel}</span>
                              {lesson.estimated_minutes != null && (
                                <span className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 shrink-0">
                                  {lesson.estimated_minutes}m
                                </span>
                              )}
                              <StatusGlyph issueCount={issueCount} isDraft={lesson.is_published !== true} />
                            </button>

                            {/* Reorder controls */}
                            <div className="flex flex-col shrink-0">
                              <button
                                type="button"
                                onClick={() => onMoveLesson(actualModuleIndex, actualLessonIndex, 'up')}
                                disabled={lIndex === 0}
                                aria-label={`Move lesson ${lIndex + 1} up`}
                                className="
                                  p-0.5 rounded text-lsc-dark/40 dark:text-lsc-cream/40
                                  hover:bg-lsc-cream dark:hover:bg-earth-700
                                  disabled:opacity-20 disabled:cursor-not-allowed
                                  focus:outline-none focus:ring-1 focus:ring-lsc-rose
                                  min-w-[20px] min-h-[16px] flex items-center justify-center
                                "
                              >
                                <ChevronUp className="w-2.5 h-2.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onMoveLesson(actualModuleIndex, actualLessonIndex, 'down')}
                                disabled={lIndex === visibleLessons.length - 1}
                                aria-label={`Move lesson ${lIndex + 1} down`}
                                className="
                                  p-0.5 rounded text-lsc-dark/40 dark:text-lsc-cream/40
                                  hover:bg-lsc-cream dark:hover:bg-earth-700
                                  disabled:opacity-20 disabled:cursor-not-allowed
                                  focus:outline-none focus:ring-1 focus:ring-lsc-rose
                                  min-w-[20px] min-h-[16px] flex items-center justify-center
                                "
                              >
                                <ChevronDown className="w-2.5 h-2.5" aria-hidden="true" />
                              </button>
                            </div>

                            {/* Delete lesson control */}
                            <button
                              type="button"
                              onClick={() => onDeleteLesson(actualModuleIndex, actualLessonIndex)}
                              aria-label={`Delete lesson: ${lessonLabel}`}
                              className="
                                shrink-0 p-0.5 rounded text-status-danger-600 dark:text-status-danger-400
                                hover:bg-status-danger-100 dark:hover:bg-status-danger-900/30
                                focus:outline-none focus:ring-1 focus:ring-status-danger-600
                                min-w-[20px] min-h-[32px] flex items-center justify-center
                              "
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}

                {/* Add lesson button */}
                {module.id !== undefined && (
                  <button
                    type="button"
                    onClick={() => onAddLesson(module.id as number)}
                    className="
                      w-full flex items-center gap-1 px-2 py-1 ml-3 mt-1 text-left rounded
                      text-xs text-lsc-dark/70 dark:text-lsc-cream/70
                      hover:bg-lsc-cream dark:hover:bg-earth-700
                      hover:text-lsc-rose dark:hover:text-lsc-rose
                      focus:outline-none focus:ring-1 focus:ring-lsc-rose
                      motion-safe:transition-colors
                      min-h-[28px]
                    "
                    aria-label={`Add lesson to ${moduleLabel}`}
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    Add lesson
                  </button>
                )}
              </div>
            )
          })
        )}

        {/* Add module button */}
        <button
          type="button"
          onClick={onAddModule}
          className="
            w-full flex items-center gap-1.5 px-2 py-2 rounded
            text-xs text-lsc-dark/60 dark:text-lsc-cream/60
            border border-dashed border-lsc-border dark:border-earth-600
            hover:border-lsc-rose hover:text-lsc-rose
            focus:outline-none focus:ring-2 focus:ring-lsc-rose
            motion-safe:transition-colors
            min-h-[36px]
          "
        >
          <Plus className="w-3 h-3" aria-hidden="true" />
          Add module
        </button>
      </div>
      </div>{/* end course-outline-body */}
    </nav>
  )
}
