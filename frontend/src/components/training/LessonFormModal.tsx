/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom';
import { ListChecks, ExternalLink } from 'lucide-react';
import AccessibleFormField, {
  inputClasses,
  selectClasses,
  textareaClasses,
} from '../admin/AccessibleFormField';
import { useTranslation } from '@/i18n';
import { Lesson } from './training-types';
import FocusTrap from 'focus-trap-react'

interface Props {
  editingLesson: { moduleIndex: number; lessonIndex: number | null };
  lessonForm: Lesson;
  setLessonForm: (lesson: Lesson) => void;
  onSave: () => void;
  onClose: () => void;
  courseId?: string | undefined;
}

export default function LessonFormModal({ editingLesson, lessonForm, setLessonForm, onSave, onClose, courseId }: Props) {
  const { t } = useTranslation();
  const isQuiz = lessonForm.lesson_type === 'quiz';
  const canEditQuestions = isQuiz && lessonForm.id && courseId;

  return (
    <FocusTrap active={true} focusTrapOptions={{ escapeDeactivates: false, allowOutsideClick: true, returnFocusOnDeactivate: true, fallbackFocus: () => document.body }}>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-form-title"
      onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}
    >
      <div
        className="fixed inset-0 bg-black/50"
        aria-hidden="true"
        onClick={onClose}
      />

      <div
        className="
          relative bg-lsc-white dark:bg-earth-800
          rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto
          border border-lsc-border dark:border-earth-700
        "
      >
        <div className="p-6">
          <h3
            id="lesson-form-title"
            className="font-serif text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-6"
          >
            {editingLesson.lessonIndex !== null ? 'Edit Lesson' : 'Add Lesson'}
          </h3>

          <div className="space-y-6">
            <AccessibleFormField
              id="lesson-title"
              label="Lesson Title"
              required
            >
              <input
                type="text"
                value={lessonForm.title}
                onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                className={inputClasses}
                placeholder={t('placeholder.adminCourseForm.egUnderstandingSearchEngines')}
              />
            </AccessibleFormField>

            <AccessibleFormField
              id="lesson-type"
              label="Lesson Type"
              helpText="Choose the format that best fits this content."
            >
              <select
                value={lessonForm.lesson_type}
                onChange={(e) =>
                  setLessonForm({
                    ...lessonForm,
                    lesson_type: e.target.value as Lesson['lesson_type'],
                  })
                }
                className={selectClasses}
              >
                <option value="article">Article - Text-based content</option>
                <option value="video">Video - Video lesson</option>
                <option value="quiz">Quiz - Knowledge check</option>
                <option value="sandbox">Sandbox - Interactive practice</option>
                <option value="lab">Lab - Hands-on exercise</option>
              </select>
            </AccessibleFormField>

            <AccessibleFormField
              id="lesson-minutes"
              label="Estimated Duration (minutes)"
            >
              <input
                type="number"
                value={lessonForm.estimated_minutes || ''}
                onChange={(e) => {
                  const newForm = { ...lessonForm };
                  if (e.target.value) {
                    newForm.estimated_minutes = parseInt(e.target.value);
                  } else {
                    delete newForm.estimated_minutes;
                  }
                  setLessonForm(newForm);
                }}
                className={inputClasses}
                placeholder={t('placeholder.adminCourseForm.10')}
                min="0"
              />
            </AccessibleFormField>

            <AccessibleFormField
              id="lesson-sensory"
              label="Sensory Notes"
              helpText="Any accessibility considerations for this specific lesson."
            >
              <textarea
                value={lessonForm.sensory_notes || ''}
                onChange={(e) => setLessonForm({ ...lessonForm, sensory_notes: e.target.value })}
                className={textareaClasses}
                rows={2}
                placeholder={t('placeholder.adminCourseForm.egContainsAudioThat')}
              />
            </AccessibleFormField>

            {isQuiz && (
              <div
                className="
                  rounded-lg border border-lsc-orange/40
                  bg-lsc-orange/10 dark:bg-lsc-orange/20
                  p-4 flex items-start gap-3
                "
                role="note"
              >
                <ListChecks className="w-5 h-5 text-lsc-orange shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex-1 text-sm text-lsc-dark dark:text-lsc-cream">
                  <p className="font-medium mb-1">Quiz questions are managed in the lesson editor.</p>
                  {canEditQuestions ? (
                    <Link
                      to={`/staff/admin/courses/${courseId}/lessons/${lessonForm.id}`}
                      className="
                        inline-flex items-center gap-1
                        text-lsc-orange hover:underline
                        focus:outline-none focus:ring-2 focus:ring-lsc-orange rounded
                      "
                    >
                      Edit quiz questions
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
                    <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
                      Save the course first, then reopen this lesson to add or edit questions.
                    </p>
                  )}
                </div>
              </div>
            )}

            <AccessibleFormField
              id="lesson-content"
              label="Lesson Content (JSON)"
              helpText="Enter the lesson content as JSON. Structure depends on lesson type."
            >
              <textarea
                value={JSON.stringify(lessonForm.content, null, 2)}
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    setLessonForm({ ...lessonForm, content: parsed });
                  } catch {
                    // Allow invalid JSON while typing
                  }
                }}
                className={`${textareaClasses} font-mono text-sm`}
                rows={8}
                placeholder={'{\n  "body": "Lesson content here..."\n}'}
              />
            </AccessibleFormField>
          </div>

          <div className="flex gap-4 mt-8 pt-6 border-t border-lsc-border dark:border-earth-700">
            <button
              type="button"
              onClick={onSave}
              className="
                flex-1 bg-lsc-orange text-white
                px-4 py-3 rounded-lg font-medium
                hover:bg-lsc-orange/90 motion-safe:transition-colors
                focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2
                dark:focus:ring-offset-earth-800
                min-h-[44px]
              "
            >
              {editingLesson.lessonIndex !== null ? 'Update Lesson' : 'Add Lesson'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="
                px-4 py-3 rounded-lg font-medium
                border border-lsc-border dark:border-earth-700
                text-lsc-dark dark:text-lsc-cream
                hover:bg-lsc-cream dark:hover:bg-earth-700
                motion-safe:transition-colors
                focus:outline-none focus:ring-2 focus:ring-lsc-orange
                min-h-[44px]
              "
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
    </FocusTrap>
  );
}
