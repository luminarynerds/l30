/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  GripVertical,
  FileText,
} from 'lucide-react';
import { useTranslation } from '@/i18n';
import { Module } from './training-types';
import LessonTypeBadge from './LessonTypeBadge';

interface Props {
  modules: Module[];
  onAddModule: () => void;
  onUpdateModule: (index: number, field: keyof Module, value: unknown) => void;
  onDeleteModule: (index: number, title: string) => void;
  onToggleModule: (index: number) => void;
  onMoveModule: (index: number, direction: 'up' | 'down') => void;
  onOpenLessonForm: (moduleIndex: number, lessonIndex?: number | null) => void;
  onDeleteLesson: (moduleIndex: number, lessonIndex: number, title: string) => void;
  onMoveLesson: (moduleIndex: number, lessonIndex: number, direction: 'up' | 'down') => void;
}

export default function ModulesSection({
  modules,
  onAddModule,
  onUpdateModule,
  onDeleteModule,
  onToggleModule,
  onMoveModule,
  onOpenLessonForm,
  onDeleteLesson,
  onMoveLesson,
}: Props) {
  const { t } = useTranslation();

  const visibleModules = modules.filter((m) => !m.isDeleted);

  return (
    <section
      className="
        bg-lsc-white dark:bg-earth-800
        shadow-md rounded-xl p-6 md:p-8
        border border-lsc-border dark:border-earth-700
        mb-8
      "
      aria-labelledby="modules-heading"
    >
      <div className="flex items-center justify-between mb-6">
        <h2
          id="modules-heading"
          className="font-serif text-xl font-semibold text-lsc-dark dark:text-lsc-cream"
        >
          Modules & Lessons
        </h2>
        <button
          type="button"
          onClick={onAddModule}
          className="
            inline-flex items-center gap-2
            bg-lsc-rose/10 text-lsc-rose
            px-4 py-2 rounded-lg font-medium
            hover:bg-lsc-rose/20 motion-safe:transition-colors
            focus:outline-none focus:ring-2 focus:ring-lsc-rose
            min-h-[44px]
          "
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add Module
        </button>
      </div>

      {visibleModules.length === 0 ? (
        <div className="text-center py-8 text-lsc-dark/70 dark:text-lsc-cream/70">
          <p className="mb-4">{t('admin.adminCourseForm.noModulesYetAddA')}</p>
        </div>
      ) : (
        <div className="space-y-4" role="list" aria-label={t('aria.adminCourseForm.courseModules')}>
          {visibleModules.map((module, mIndex) => {
            const actualIndex = modules.findIndex((m) => m === module);
            const visibleLessons = module.lessons.filter((l) => !l.isDeleted);

            return (
              <div
                key={module.id || `new-${mIndex}`}
                className="
                  border border-lsc-border dark:border-earth-700
                  rounded-xl overflow-hidden
                "
                role="listitem"
              >
                <div className="bg-lsc-cream/50 dark:bg-earth-700/50 p-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="text-lsc-dark/30 dark:text-lsc-cream/60 cursor-move"
                      aria-hidden="true"
                    >
                      <GripVertical className="w-5 h-5" />
                    </span>

                    <div className="flex-1">
                      <label htmlFor={`module-${actualIndex}-title`} className="sr-only">
                        Module {mIndex + 1} title
                      </label>
                      <input
                        id={`module-${actualIndex}-title`}
                        type="text"
                        value={module.title}
                        onChange={(e) => onUpdateModule(actualIndex, 'title', e.target.value)}
                        placeholder={`Module ${mIndex + 1} title...`}
                        className="
                          w-full bg-transparent border-0 p-0
                          text-lsc-dark dark:text-lsc-cream font-medium
                          placeholder:text-lsc-dark/70 dark:text-lsc-cream/60 dark:placeholder:text-lsc-cream/40
                          focus:outline-none focus:ring-0
                        "
                      />
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onMoveModule(actualIndex, 'up')}
                        disabled={mIndex === 0}
                        className="
                          p-2 rounded-lg text-lsc-dark/70 dark:text-lsc-cream/70
                          hover:bg-lsc-cream dark:hover:bg-earth-600
                          disabled:opacity-50 disabled:cursor-not-allowed
                          focus:outline-none focus:ring-2 focus:ring-lsc-rose
                          min-w-[44px] min-h-[44px] flex items-center justify-center
                        "
                        aria-label={`Move ${module.title || 'module'} up`}
                      >
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onMoveModule(actualIndex, 'down')}
                        disabled={mIndex === visibleModules.length - 1}
                        className="
                          p-2 rounded-lg text-lsc-dark/70 dark:text-lsc-cream/70
                          hover:bg-lsc-cream dark:hover:bg-earth-600
                          disabled:opacity-50 disabled:cursor-not-allowed
                          focus:outline-none focus:ring-2 focus:ring-lsc-rose
                          min-w-[44px] min-h-[44px] flex items-center justify-center
                        "
                        aria-label={`Move ${module.title || 'module'} down`}
                      >
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleModule(actualIndex)}
                        className="
                          p-2 rounded-lg text-lsc-dark/70 dark:text-lsc-cream/70
                          hover:bg-lsc-cream dark:hover:bg-earth-600
                          focus:outline-none focus:ring-2 focus:ring-lsc-rose
                          min-w-[44px] min-h-[44px] flex items-center justify-center
                        "
                        aria-expanded={module.isExpanded}
                        aria-controls={`module-${actualIndex}-content`}
                        aria-label={module.isExpanded ? 'Collapse module' : 'Expand module'}
                      >
                        {module.isExpanded ? (
                          <ChevronUp className="w-5 h-5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-5 h-5" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteModule(actualIndex, module.title || `Module ${mIndex + 1}`)}
                        className="
                          p-2 rounded-lg text-status-danger-600 dark:text-status-danger-400
                          hover:bg-status-danger-100 dark:bg-status-danger-900/30 dark:hover:bg-status-danger-900/20
                          focus:outline-none focus:ring-2 focus:ring-status-danger-500
                          min-w-[44px] min-h-[44px] flex items-center justify-center
                        "
                        aria-label={`Delete ${module.title || 'module'}`}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {module.isExpanded && (
                    <div className="mt-3 ml-8">
                      <label htmlFor={`module-${actualIndex}-description`} className="sr-only">
                        Module description
                      </label>
                      <input
                        id={`module-${actualIndex}-description`}
                        type="text"
                        value={module.description || ''}
                        onChange={(e) => onUpdateModule(actualIndex, 'description', e.target.value)}
                        placeholder={t('placeholder.adminCourseForm.moduleDescriptionOptional')}
                        className="
                          w-full bg-transparent border-0 p-0
                          text-sm text-lsc-dark/70 dark:text-lsc-cream/70
                          placeholder:text-lsc-dark/70 dark:text-lsc-cream/60 dark:placeholder:text-lsc-cream/40
                          focus:outline-none focus:ring-0
                        "
                      />
                    </div>
                  )}
                </div>

                {module.isExpanded && (
                  <div
                    id={`module-${actualIndex}-content`}
                    className="p-4 space-y-3"
                  >
                    {visibleLessons.length === 0 ? (
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-4">
                        No lessons in this module yet.
                      </p>
                    ) : (
                      <ul className="space-y-2" aria-label={t('admin.adminCourseForm.lessonsInThisModule')}>
                        {visibleLessons.map((lesson, lIndex) => {
                          const actualLessonIndex = module.lessons.findIndex((l) => l === lesson);
                          return (
                            <li
                              key={lesson.id || `new-${lIndex}`}
                              className="
                                flex items-center justify-between
                                p-3 rounded-lg
                                bg-lsc-cream/30 dark:bg-earth-700/30
                                border border-lsc-border/50 dark:border-earth-700/50
                              "
                            >
                              <div className="flex items-center gap-3">
                                <LessonTypeBadge type={lesson.lesson_type} />
                                <span className="text-sm text-lsc-dark dark:text-lsc-cream">
                                  {lesson.title || 'Untitled lesson'}
                                </span>
                                {lesson.estimated_minutes && (
                                  <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                                    {lesson.estimated_minutes} min
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onMoveLesson(actualIndex, actualLessonIndex, 'up')}
                                  disabled={lIndex === 0}
                                  className="
                                    p-2 rounded-lg text-lsc-dark/70 dark:text-lsc-cream/70
                                    hover:bg-lsc-cream dark:hover:bg-earth-600
                                    disabled:opacity-50 disabled:cursor-not-allowed
                                    focus:outline-none focus:ring-2 focus:ring-lsc-rose
                                    min-w-[44px] min-h-[44px] flex items-center justify-center
                                  "
                                  aria-label={`Move ${lesson.title || 'lesson'} up`}
                                >
                                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onMoveLesson(actualIndex, actualLessonIndex, 'down')}
                                  disabled={lIndex === visibleLessons.length - 1}
                                  className="
                                    p-2 rounded-lg text-lsc-dark/70 dark:text-lsc-cream/70
                                    hover:bg-lsc-cream dark:hover:bg-earth-600
                                    disabled:opacity-50 disabled:cursor-not-allowed
                                    focus:outline-none focus:ring-2 focus:ring-lsc-rose
                                    min-w-[44px] min-h-[44px] flex items-center justify-center
                                  "
                                  aria-label={`Move ${lesson.title || 'lesson'} down`}
                                >
                                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenLessonForm(actualIndex, actualLessonIndex)}
                                  className="
                                    p-2 rounded-lg text-lsc-rose
                                    hover:bg-lsc-rose/10
                                    focus:outline-none focus:ring-2 focus:ring-lsc-rose
                                    min-w-[44px] min-h-[44px] flex items-center justify-center
                                  "
                                  aria-label={`Edit lesson: ${lesson.title}`}
                                >
                                  <FileText className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteLesson(actualIndex, actualLessonIndex, lesson.title || 'this lesson')}
                                  className="
                                    p-2 rounded-lg text-status-danger-600 dark:text-status-danger-400
                                    hover:bg-status-danger-100 dark:bg-status-danger-900/30 dark:hover:bg-status-danger-900/20
                                    focus:outline-none focus:ring-2 focus:ring-status-danger-500
                                    min-w-[44px] min-h-[44px] flex items-center justify-center
                                  "
                                  aria-label={`Delete lesson: ${lesson.title}`}
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenLessonForm(actualIndex)}
                      className="
                        w-full flex items-center justify-center gap-2
                        p-3 rounded-lg border-2 border-dashed
                        border-lsc-border dark:border-earth-700
                        text-lsc-dark/70 dark:text-lsc-cream/70
                        hover:border-lsc-rose hover:text-lsc-rose
                        motion-safe:transition-colors
                        focus:outline-none focus:ring-2 focus:ring-lsc-rose
                        min-h-[44px]
                      "
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      Add Lesson
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
