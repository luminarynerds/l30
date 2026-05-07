/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@sentry/browser"
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import { Save, ArrowLeft, Loader2, BookOpen } from 'lucide-react';
import api from '../api/api';
import ConfirmDialog from '../components/ConfirmDialog';
import { useTranslation } from '@/i18n'
import { AdminShell } from '@/components/shells'
import { AvailableCourse, Lesson, Module, CourseFormData } from '../components/training/training-types'
import CourseDetailsSection from '../components/training/CourseDetailsSection'
import PrerequisitesSection from '../components/training/PrerequisitesSection'
import ModulesSection from '../components/training/ModulesSection'
import LessonFormModal from '../components/training/LessonFormModal'

export default function AdminCourseFormPage() {
  const { t } = useTranslation()
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id && id !== 'new');

  const [formData, setFormData] = useState<CourseFormData>({
    title: '',
    description: '',
    thumbnail_url: '',
    access_level: 'patron',
    difficulty: 'beginner',
    estimated_minutes: '',
    sensory_warning: '',
    quiz_passing_threshold: '70',
    is_published: false,
    prerequisite_course_ids: [],
  });

  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [availableCourses, setAvailableCourses] = useState<AvailableCourse[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  const [deleteModuleConfirm, setDeleteModuleConfirm] = useState<{ index: number; title: string } | null>(null);
  const [deleteLessonConfirm, setDeleteLessonConfirm] = useState<{
    moduleIndex: number;
    lessonIndex: number;
    title: string;
  } | null>(null);

  const [editingLesson, setEditingLesson] = useState<{
    moduleIndex: number;
    lessonIndex: number | null;
  } | null>(null);
  const [lessonForm, setLessonForm] = useState<Lesson>({
    title: '',
    lesson_type: 'article',
    content: {},
    sort_order: 0,
  });

  const fetchCourse = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get(`${API_BASE}/learning/courses/${id}`);
      setFormData({
        title: data.title || '',
        description: data.description || '',
        thumbnail_url: data.thumbnail_url || '',
        access_level: data.access_level || 'patron',
        difficulty: data.difficulty || 'beginner',
        estimated_minutes: data.estimated_minutes?.toString() || '',
        sensory_warning: data.sensory_warning || '',
        quiz_passing_threshold: data.quiz_passing_threshold?.toString() || '70',
        is_published: data.is_published || false,
        prerequisite_course_ids: data.prerequisite_course_ids || [],
      });

      if (data.modules && Array.isArray(data.modules)) {
        setModules(
          data.modules.map((m: { id?: number; title: string; description?: string; sort_order: number; lessons?: Array<{ id?: number; title: string; lesson_type: string; content?: Record<string, unknown>; estimated_minutes?: number; sensory_notes?: string; sort_order: number }> }) => ({
            id: m.id,
            title: m.title,
            description: m.description || '',
            sort_order: m.sort_order,
            isExpanded: false,
            lessons: (m.lessons || []).map((l: { id?: number; title: string; lesson_type: string; content?: Record<string, unknown>; estimated_minutes?: number; sensory_notes?: string; sort_order: number }) => ({
              id: l.id,
              title: l.title,
              lesson_type: l.lesson_type,
              content: l.content || {},
              ...(l.estimated_minutes && { estimated_minutes: l.estimated_minutes }),
              ...(l.sensory_notes && { sensory_notes: l.sensory_notes }),
              sort_order: l.sort_order,
            })),
          }))
        );
      }
    } catch (err: unknown) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      toast.error(err instanceof Error ? err.message : t('toast.adminCourseForm.failedToLoadCourse'));
      navigate('/staff/admin/courses');
    } finally {
      setLoading(false);
    }
  }, [id, navigate, t]);

  useEffect(() => {
    if (isEdit) {
      fetchCourse();
    }
  }, [isEdit, fetchCourse]);

  const fetchAvailableCourses = useCallback(async () => {
    try {
      setLoadingCourses(true);
      const data = await api.get(`${API_BASE}/learning/courses`);
      const courses = (data.items || data || [])
        .filter((c: { id: number; title: string; difficulty?: string }) => !id || c.id !== parseInt(id))
        .map((c: { id: number; title: string; difficulty?: string }) => ({
          id: c.id,
          title: c.title,
          difficulty: c.difficulty || 'beginner',
        }));
      setAvailableCourses(courses);
    } catch (_err) {
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)));
    } finally {
      setLoadingCourses(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAvailableCourses();
  }, [fetchAvailableCourses]);

  const togglePrerequisite = (courseId: number) => {
    setFormData((prev) => {
      const current = prev.prerequisite_course_ids;
      if (current.includes(courseId)) {
        return { ...prev, prerequisite_course_ids: current.filter((id) => id !== courseId) };
      } else {
        return { ...prev, prerequisite_course_ids: [...current, courseId] };
      }
    });
  };

  const updateField = (field: keyof CourseFormData, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.length > 200) {
      newErrors.title = 'Title must be 200 characters or less';
    }

    if (formData.estimated_minutes && isNaN(parseInt(formData.estimated_minutes))) {
      newErrors.estimated_minutes = 'Must be a valid number';
    }

    const threshold = parseInt(formData.quiz_passing_threshold);
    if (isNaN(threshold) || threshold < 0 || threshold > 100) {
      newErrors.quiz_passing_threshold = 'Must be between 0 and 100';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        const element = document.getElementById(firstErrorField);
        element?.focus();
      }
      return;
    }

    setSaving(true);

    try {
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        thumbnail_url: formData.thumbnail_url.trim() || null,
        access_level: formData.access_level,
        difficulty: formData.difficulty || null,
        estimated_minutes: formData.estimated_minutes ? parseInt(formData.estimated_minutes) : null,
        sensory_warning: formData.sensory_warning.trim() || null,
        quiz_passing_threshold: parseInt(formData.quiz_passing_threshold) || 70,
        is_published: formData.is_published,
        prerequisite_course_ids: formData.prerequisite_course_ids,
      };

      if (isEdit) {
        await api.put(`${API_BASE}/learning/courses/${id}`, payload);
        toast.success(t('toast.adminCourseForm.courseUpdatedSuccessfully'));
      } else {
        await api.post(`${API_BASE}/learning/courses`, payload);
        toast.success(t('toast.adminCourseForm.courseCreatedSuccessfully'));
      }

      navigate('/staff/admin/courses');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t('toast.adminCourseForm.failedToSaveCourse'));
    } finally {
      setSaving(false);
    }
  };

  const addModule = () => {
    const newModule: Module = {
      title: '',
      description: '',
      sort_order: modules.length,
      lessons: [],
      isExpanded: true,
      isNew: true,
    };
    setModules([...modules, newModule]);
  };

  const updateModule = (index: number, field: keyof Module, value: unknown) => {
    setModules((prev) => {
      const updated = [...prev];
      const module = updated[index];
      if (module) {
        updated[index] = { ...module, [field]: value };
      }
      return updated;
    });
  };

  const deleteModule = (index: number) => {
    setModules((prev) => {
      const updated = [...prev];
      const module = updated[index];
      if (module) {
        if (module.id) {
          updated[index] = { ...module, isDeleted: true };
        } else {
          updated.splice(index, 1);
        }
      }
      return updated;
    });
    setDeleteModuleConfirm(null);
  };

  const toggleModule = (index: number) => {
    const module = modules[index];
    if (module) {
      updateModule(index, 'isExpanded', !module.isExpanded);
    }
  };

  const moveModule = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= modules.length) return;

    setModules((prev) => {
      const updated = [...prev];
      const moduleA = updated[index];
      const moduleB = updated[newIndex];
      if (moduleA && moduleB) {
        [updated[index], updated[newIndex]] = [moduleB, moduleA];
        updated.forEach((m, i) => {
          m.sort_order = i;
        });
      }
      return updated;
    });
  };

  const moveLesson = (moduleIndex: number, lessonIndex: number, direction: 'up' | 'down') => {
    setModules((prev) => {
      const updated = [...prev];
      const module = updated[moduleIndex];
      if (!module) return updated;

      const lessons = [...module.lessons];
      const step = direction === 'up' ? -1 : 1;
      let target = lessonIndex + step;
      while (target >= 0 && target < lessons.length && lessons[target]?.isDeleted) {
        target += step;
      }
      if (target < 0 || target >= lessons.length) return updated;

      const a = lessons[lessonIndex];
      const b = lessons[target];
      if (!a || !b) return updated;
      [lessons[lessonIndex], lessons[target]] = [b, a];
      lessons.forEach((l, i) => {
        l.sort_order = i;
      });
      updated[moduleIndex] = { ...module, lessons };
      return updated;
    });
  };

  const openLessonForm = (moduleIndex: number, lessonIndex: number | null = null) => {
    const module = modules[moduleIndex];
    if (!module) return;

    if (lessonIndex !== null) {
      const lesson = module.lessons[lessonIndex];
      if (lesson) {
        setLessonForm({
          title: lesson.title,
          lesson_type: lesson.lesson_type,
          content: lesson.content || {},
          sort_order: lesson.sort_order,
          ...(lesson.id && { id: lesson.id }),
          ...(lesson.estimated_minutes && { estimated_minutes: lesson.estimated_minutes }),
          ...(lesson.sensory_notes && { sensory_notes: lesson.sensory_notes }),
        });
      }
    } else {
      setLessonForm({
        title: '',
        lesson_type: 'article',
        content: {},
        sort_order: module.lessons.length,
      });
    }
    setEditingLesson({ moduleIndex, lessonIndex });
  };

  const closeLessonForm = () => {
    setEditingLesson(null);
    setLessonForm({ title: '', lesson_type: 'article', content: {}, sort_order: 0 });
  };

  const saveLesson = () => {
    if (!editingLesson) return;
    if (!lessonForm.title.trim()) {
      toast.error(t('admin.adminCourseForm.lessonTitleIsRequired'));
      return;
    }

    const { moduleIndex, lessonIndex } = editingLesson;

    setModules((prev) => {
      const updated = [...prev];
      const module = updated[moduleIndex];
      if (!module) return updated;

      const moduleLessons = [...module.lessons];

      if (lessonIndex !== null) {
        moduleLessons[lessonIndex] = { ...lessonForm };
      } else {
        moduleLessons.push({ ...lessonForm, isNew: true });
      }

      updated[moduleIndex] = { ...module, lessons: moduleLessons };
      return updated;
    });

    closeLessonForm();
    toast.success(lessonIndex !== null ? 'Lesson updated' : 'Lesson added');
  };

  const deleteLesson = (moduleIndex: number, lessonIndex: number) => {
    setModules((prev) => {
      const updated = [...prev];
      const module = updated[moduleIndex];
      if (!module) return updated;

      const moduleLessons = [...module.lessons];
      const lesson = moduleLessons[lessonIndex];

      if (lesson) {
        if (lesson.id) {
          moduleLessons[lessonIndex] = { ...lesson, isDeleted: true };
        } else {
          moduleLessons.splice(lessonIndex, 1);
        }
      }

      updated[moduleIndex] = { ...module, lessons: moduleLessons };
      return updated;
    });
    setDeleteLessonConfirm(null);
  };

  return (
    <AdminShell
      title={isEdit ? 'Edit Course' : 'Create Course'}
      subtitle={isEdit
        ? 'Update course details, modules, and lessons.'
        : 'Fill in the details below to create a new course.'}
      icon={<BookOpen className="w-7 h-7 text-lsc-orange" />}
      actions={
        <button
          type="button"
          onClick={() => navigate('/staff/admin/courses')}
          className="inline-flex items-center gap-2 text-sm text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg p-2 transition-colors"
          aria-label={t('admin.adminCourseForm.goBackToCoursesList')}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Courses
        </button>
      }
      loading={loading}
      maxWidth="max-w-4xl"
    >
      <form onSubmit={handleSubmit} noValidate>
        <CourseDetailsSection
          formData={formData}
          errors={errors}
          onUpdate={updateField}
        />

        <PrerequisitesSection
          formData={formData}
          availableCourses={availableCourses}
          loadingCourses={loadingCourses}
          isEdit={isEdit}
          onToggle={togglePrerequisite}
          onClearAll={() => updateField('prerequisite_course_ids', [])}
        />

        <ModulesSection
          modules={modules}
          onAddModule={addModule}
          onUpdateModule={updateModule}
          onDeleteModule={(index, title) => setDeleteModuleConfirm({ index, title })}
          onToggleModule={toggleModule}
          onMoveModule={moveModule}
          onOpenLessonForm={openLessonForm}
          onDeleteLesson={(moduleIndex, lessonIndex, title) =>
            setDeleteLessonConfirm({ moduleIndex, lessonIndex, title })
          }
          onMoveLesson={moveLesson}
        />

        <div className="flex flex-col sm:flex-row gap-4">
          <button
            type="submit"
            disabled={saving}
            className="
              flex-1 bg-lsc-orange text-white
              px-6 py-4 rounded-xl font-semibold
              hover:bg-lsc-orange/90 motion-safe:transition-colors
              disabled:opacity-50 disabled:cursor-not-allowed
              flex items-center justify-center gap-2
              focus:outline-none focus:ring-2 focus:ring-lsc-orange focus:ring-offset-2
              dark:focus:ring-offset-earth-800
              min-h-[52px]
            "
          >
            {saving ? (
              <>
                <Loader2 className="w-5 h-5 motion-safe:animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" aria-hidden="true" />
                {isEdit ? 'Save Changes' : 'Create Course'}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate('/staff/admin/courses')}
            disabled={saving}
            className="
              px-6 py-4 rounded-xl font-semibold
              border border-lsc-border dark:border-earth-700
              text-lsc-dark dark:text-lsc-cream
              hover:bg-lsc-cream dark:hover:bg-earth-700
              motion-safe:transition-colors
              disabled:opacity-50 disabled:cursor-not-allowed
              focus:outline-none focus:ring-2 focus:ring-lsc-orange
              min-h-[52px]
            "
          >
            Cancel
          </button>
        </div>
      </form>

      {editingLesson && (
        <LessonFormModal
          editingLesson={editingLesson}
          lessonForm={lessonForm}
          setLessonForm={setLessonForm}
          onSave={saveLesson}
          onClose={closeLessonForm}
          courseId={id}
        />
      )}

      <ConfirmDialog
        isOpen={!!deleteModuleConfirm}
        title="Delete Module?"
        message={`Are you sure you want to delete "${deleteModuleConfirm?.title}"? All lessons in this module will also be deleted.`}
        confirmText="Delete Module"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={() => {
          if (deleteModuleConfirm) deleteModule(deleteModuleConfirm.index);
        }}
        onCancel={() => setDeleteModuleConfirm(null)}
      />

      <ConfirmDialog
        isOpen={!!deleteLessonConfirm}
        title="Delete Lesson?"
        message={`Are you sure you want to delete "${deleteLessonConfirm?.title}"?`}
        confirmText="Delete Lesson"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={() => {
          if (deleteLessonConfirm) {
            deleteLesson(deleteLessonConfirm.moduleIndex, deleteLessonConfirm.lessonIndex);
          }
        }}
        onCancel={() => setDeleteLessonConfirm(null)}
      />
    </AdminShell>
  );
}
