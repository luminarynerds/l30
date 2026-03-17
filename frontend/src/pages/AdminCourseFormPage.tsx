import * as Sentry from "@sentry/browser"
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import {
  Save,
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  GripVertical,
  FileText,
  Video,
  HelpCircle,
  Code,
  Beaker,
  AlertTriangle,
  Check,
  Link2,
} from 'lucide-react';
import api from '../api/api';
import AccessibleFormField, {
  AccessibleToggle,
  inputClasses,
  selectClasses,
  textareaClasses,
} from '../components/admin/AccessibleFormField';
import ConfirmDialog from '../components/ConfirmDialog';
import { useTranslation } from '@/i18n'

// Available course for prerequisite selection
interface AvailableCourse {
  id: number;
  title: string;
  difficulty: string;
}

// Types
interface Lesson {
  id?: number;
  title: string;
  lesson_type: 'article' | 'video' | 'quiz' | 'sandbox' | 'lab';
  content: Record<string, unknown>;
  estimated_minutes?: number;
  sensory_notes?: string;
  sort_order: number;
  isNew?: boolean;
  isDeleted?: boolean;
}

interface Module {
  id?: number;
  title: string;
  description?: string;
  sort_order: number;
  lessons: Lesson[];
  isExpanded?: boolean;
  isNew?: boolean;
  isDeleted?: boolean;
}

interface CourseFormData {
  title: string;
  description: string;
  thumbnail_url: string;
  access_level: 'patron' | 'staff' | 'admin';
  difficulty: string;
  estimated_minutes: string;
  sensory_warning: string;
  quiz_passing_threshold: string;
  is_published: boolean;
  prerequisite_course_ids: number[];
}

// Lesson type configuration with icons and labels
const lessonTypeConfig = {
  article: { icon: FileText, label: 'Article', color: 'text-brand-accent dark:text-brand-accent-light' },
  video: { icon: Video, label: 'Video', color: 'text-purple-600 dark:text-purple-400' },
  quiz: { icon: HelpCircle, label: 'Quiz', color: 'text-amber-600 dark:text-amber-400' },
  sandbox: { icon: Code, label: 'Sandbox', color: 'text-green-600 dark:text-green-400' },
  lab: { icon: Beaker, label: 'Lab', color: 'text-rose-600 dark:text-rose-400' },
};

// Lesson type badge component
function LessonTypeBadge({ type }: { type: keyof typeof lessonTypeConfig }) {
  const config = lessonTypeConfig[type] || lessonTypeConfig.article;
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 ${config.color}`}>
      <Icon className="w-4 h-4" aria-hidden="true" />
      <span className="text-xs font-medium">{config.label}</span>
    </span>
  );
}

export default function AdminCourseFormPage() {
  const { t } = useTranslation()
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(id && id !== 'new');

  // Form state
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

  // Available courses for prerequisites
  const [availableCourses, setAvailableCourses] = useState<AvailableCourse[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  // Delete confirmation state
  const [deleteModuleConfirm, setDeleteModuleConfirm] = useState<{ index: number; title: string } | null>(null);
  const [deleteLessonConfirm, setDeleteLessonConfirm] = useState<{
    moduleIndex: number;
    lessonIndex: number;
    title: string;
  } | null>(null);

  // Lesson editing state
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

  // Fetch course data for editing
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

      // Map modules and lessons
      if (data.modules && Array.isArray(data.modules)) {
        setModules(
          data.modules.map((m: any) => ({
            id: m.id,
            title: m.title,
            description: m.description || '',
            sort_order: m.sort_order,
            isExpanded: false,
            lessons: (m.lessons || []).map((l: any) => ({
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
    } catch (err: any) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      toast.error(err.message || 'Failed to load course');
      navigate('/staff/admin/courses');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    if (isEdit) {
      fetchCourse();
    }
  }, [isEdit, fetchCourse]);

  // Fetch available courses for prerequisites
  const fetchAvailableCourses = useCallback(async () => {
    try {
      setLoadingCourses(true);
      const data = await api.get(`${API_BASE}/learning/courses`);
      // Filter out current course when editing
      const courses = (data.items || data || [])
        .filter((c: any) => !id || c.id !== parseInt(id))
        .map((c: any) => ({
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

  // Toggle prerequisite selection
  const togglePrerequisite = (courseId: number) => {
    setFormData((prev) => {
      const current = prev.prerequisite_course_ids;
      if (current.includes(courseId)) {
        return {
          ...prev,
          prerequisite_course_ids: current.filter((id) => id !== courseId),
        };
      } else {
        return {
          ...prev,
          prerequisite_course_ids: [...current, courseId],
        };
      }
    });
  };

  // Update form field
  const updateField = (field: keyof CourseFormData, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when field is updated
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Validate form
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

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      // Focus first error field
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
        toast.success('Course updated successfully');
      } else {
        await api.post(`${API_BASE}/learning/courses`, payload);
        toast.success('Course created successfully');
      }

      navigate('/staff/admin/courses');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save course');
    } finally {
      setSaving(false);
    }
  };

  // Module management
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
          // Mark existing module for deletion
          updated[index] = { ...module, isDeleted: true };
        } else {
          // Remove new module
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
        // Update sort orders
        updated.forEach((m, i) => {
          m.sort_order = i;
        });
      }
      return updated;
    });
  };

  // Lesson management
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
    setLessonForm({
      title: '',
      lesson_type: 'article',
      content: {},
      sort_order: 0,
    });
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
        // Update existing lesson
        moduleLessons[lessonIndex] = { ...lessonForm };
      } else {
        // Add new lesson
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
          // Mark existing lesson for deletion
          moduleLessons[lessonIndex] = { ...lesson, isDeleted: true };
        } else {
          // Remove new lesson
          moduleLessons.splice(lessonIndex, 1);
        }
      }

      updated[moduleIndex] = { ...module, lessons: moduleLessons };
      return updated;
    });
    setDeleteLessonConfirm(null);
  };

  // Filter out deleted items for display
  const visibleModules = modules.filter((m) => !m.isDeleted);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div
          className="flex flex-col items-center justify-center py-16"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <Loader2
            className="w-10 h-10 motion-safe:animate-spin text-brand-accent"
            aria-hidden="true"
          />
          <span className="mt-4 text-brand-dark/70 dark:text-brand-cream/70">Loading course...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Back navigation */}
      <nav className="mb-6">
        <button
          type="button"
          onClick={() => navigate('/staff/admin/courses')}
          className="
            inline-flex items-center gap-2 text-brand-accent
            hover:underline focus:outline-none focus:underline
            min-h-[44px] px-2
          "
          aria-label={t('admin.adminCourseForm.goBackToCoursesList')}
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Courses
        </button>
      </nav>

      {/* Page header */}
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream">
          {isEdit ? 'Edit Course' : 'Create Course'}
        </h1>
        <p className="text-brand-dark/70 dark:text-brand-cream/70 mt-2">
          {isEdit
            ? 'Update course details, modules, and lessons.'
            : 'Fill in the details below to create a new course.'}
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate>
        {/* Course Details Section */}
        <section
          className="
            bg-brand-white dark:bg-earth-800
            shadow-md rounded-xl p-6 md:p-8
            border border-brand-border dark:border-earth-700
            mb-8
          "
          aria-labelledby="course-details-heading"
        >
          <h2
            id="course-details-heading"
            className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-6"
          >
            Course Details
          </h2>

          <div className="space-y-6">
            {/* Title */}
            <AccessibleFormField
              id="title"
              label="Course Title"
              required
              {...(errors.title && { error: errors.title })}
            >
              <input
                type="text"
                value={formData.title}
                onChange={(e) => updateField('title', e.target.value)}
                className={`${inputClasses} ${errors.title ? 'border-red-500 dark:border-red-400' : ''}`}
                placeholder="e.g., Introduction to Digital Literacy"
                maxLength={200}
              />
            </AccessibleFormField>

            {/* Description */}
            <AccessibleFormField
              id="description"
              label="Description"
              helpText="Describe what learners will gain from this course."
            >
              <textarea
                value={formData.description}
                onChange={(e) => updateField('description', e.target.value)}
                className={textareaClasses}
                rows={4}
                placeholder={t('admin.adminCourseForm.aBriefOverviewOfThe')}
              />
            </AccessibleFormField>

            {/* Thumbnail URL */}
            <AccessibleFormField
              id="thumbnail_url"
              label="Thumbnail URL"
              helpText="URL to an image that represents this course."
            >
              <input
                type="url"
                value={formData.thumbnail_url}
                onChange={(e) => updateField('thumbnail_url', e.target.value)}
                className={inputClasses}
                placeholder="https://example.com/image.jpg"
              />
            </AccessibleFormField>

            {/* Two column grid for smaller fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Access Level */}
              <AccessibleFormField
                id="access_level"
                label="Access Level"
                helpText="Who can view this course?"
              >
                <select
                  value={formData.access_level}
                  onChange={(e) => updateField('access_level', e.target.value)}
                  className={selectClasses}
                >
                  <option value="patron">Patron (Everyone)</option>
                  <option value="staff">Staff Only</option>
                  <option value="admin">Admin Only</option>
                </select>
              </AccessibleFormField>

              {/* Difficulty */}
              <AccessibleFormField
                id="difficulty"
                label="Difficulty Level"
              >
                <select
                  value={formData.difficulty}
                  onChange={(e) => updateField('difficulty', e.target.value)}
                  className={selectClasses}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </AccessibleFormField>

              {/* Estimated Minutes */}
              <AccessibleFormField
                id="estimated_minutes"
                label="Estimated Duration (minutes)"
                {...(errors.estimated_minutes && { error: errors.estimated_minutes })}
              >
                <input
                  type="number"
                  value={formData.estimated_minutes}
                  onChange={(e) => updateField('estimated_minutes', e.target.value)}
                  className={`${inputClasses} ${errors.estimated_minutes ? 'border-red-500 dark:border-red-400' : ''}`}
                  placeholder="60"
                  min="0"
                />
              </AccessibleFormField>

              {/* Quiz Passing Threshold */}
              <AccessibleFormField
                id="quiz_passing_threshold"
                label="Quiz Passing Score (%)"
                helpText="Minimum percentage to pass quizzes."
                {...(errors.quiz_passing_threshold && { error: errors.quiz_passing_threshold })}
              >
                <input
                  type="number"
                  value={formData.quiz_passing_threshold}
                  onChange={(e) => updateField('quiz_passing_threshold', e.target.value)}
                  className={`${inputClasses} ${errors.quiz_passing_threshold ? 'border-red-500 dark:border-red-400' : ''}`}
                  min="0"
                  max="100"
                />
              </AccessibleFormField>
            </div>

            {/* Sensory Warning */}
            <AccessibleFormField
              id="sensory_warning"
              label="Sensory Warning"
              helpText="Alert learners about content that may be challenging (flashing images, loud sounds, etc.)"
            >
              <div className="relative">
                <AlertTriangle
                  className="absolute left-3 top-3.5 w-5 h-5 text-amber-500"
                  aria-hidden="true"
                />
                <textarea
                  value={formData.sensory_warning}
                  onChange={(e) => updateField('sensory_warning', e.target.value)}
                  className={`${textareaClasses} pl-11`}
                  rows={2}
                  placeholder="e.g., This course contains flashing animations in Module 3..."
                />
              </div>
            </AccessibleFormField>

            {/* Published Toggle */}
            <div className="pt-4 border-t border-brand-border dark:border-earth-700">
              <AccessibleToggle
                id="is_published"
                label="Publish Course"
                description="When published, this course will be visible to users based on the access level."
                checked={formData.is_published}
                onChange={(checked) => updateField('is_published', checked)}
              />
            </div>
          </div>
        </section>

        {/* Prerequisites Section */}
        <section
          className="
            bg-brand-white dark:bg-earth-800
            shadow-md rounded-xl p-6 md:p-8
            border border-brand-border dark:border-earth-700
            mb-8
          "
          aria-labelledby="prerequisites-heading"
        >
          <div className="mb-6">
            <h2
              id="prerequisites-heading"
              className="text-xl font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2"
            >
              <Link2 className="w-5 h-5" aria-hidden="true" />
              Prerequisites
            </h2>
            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mt-1">
              Select courses that learners must complete before enrolling in this course.
              This helps create structured learning paths.
            </p>
          </div>

          {loadingCourses ? (
            <div className="flex items-center justify-center py-8">
              <Loader2
                className="w-6 h-6 motion-safe:animate-spin text-brand-accent"
                aria-hidden="true"
              />
              <span className="ml-2 text-brand-dark/70 dark:text-brand-cream/70">
                Loading courses...
              </span>
            </div>
          ) : availableCourses.length === 0 ? (
            <p className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">
              No other courses available to set as prerequisites.
              {!isEdit && ' Create this course first, then edit it to add prerequisites.'}
            </p>
          ) : (
            <div
              className="space-y-2"
              role="group"
              aria-label="Select prerequisite courses"
            >
              {formData.prerequisite_course_ids.length > 0 && (
                <p
                  className="text-sm text-brand-accent font-medium mb-3"
                  aria-live="polite"
                >
                  {formData.prerequisite_course_ids.length} prerequisite
                  {formData.prerequisite_course_ids.length === 1 ? '' : 's'} selected
                </p>
              )}

              <ul className="divide-y divide-brand-border dark:divide-earth-700">
                {availableCourses.map((course) => {
                  const isSelected = formData.prerequisite_course_ids.includes(course.id);
                  return (
                    <li key={course.id}>
                      <button
                        type="button"
                        onClick={() => togglePrerequisite(course.id)}
                        className={`
                          w-full flex items-center gap-4 p-4 text-left
                          rounded-lg motion-safe:transition-colors
                          focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-inset
                          min-h-[52px]
                          ${
                            isSelected
                              ? 'bg-brand-accent/10 border-2 border-brand-accent'
                              : 'hover:bg-brand-cream dark:hover:bg-earth-700 border-2 border-transparent'
                          }
                        `}
                        aria-pressed={isSelected}
                        aria-label={`${course.title} - ${course.difficulty} level${isSelected ? ' (selected as prerequisite)' : ''}`}
                      >
                        {/* Checkbox visual */}
                        <span
                          className={`
                            flex-shrink-0 w-6 h-6 rounded-lg border-2
                            flex items-center justify-center
                            motion-safe:transition-all
                            ${
                              isSelected
                                ? 'bg-brand-accent border-brand-accent'
                                : 'border-brand-border dark:border-earth-500'
                            }
                          `}
                          aria-hidden="true"
                        >
                          {isSelected && <Check className="w-4 h-4 text-white" />}
                        </span>

                        {/* Course info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-brand-dark dark:text-brand-cream truncate">
                            {course.title}
                          </p>
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 capitalize">
                            {course.difficulty} level
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {formData.prerequisite_course_ids.length > 0 && (
                <div className="pt-4">
                  <button
                    type="button"
                    onClick={() => updateField('prerequisite_course_ids', [])}
                    className="
                      text-sm text-red-600 dark:text-red-400
                      hover:underline focus:outline-none focus:underline
                      min-h-[44px] px-2
                    "
                  >
                    Clear all prerequisites
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Modules Section */}
        <section
          className="
            bg-brand-white dark:bg-earth-800
            shadow-md rounded-xl p-6 md:p-8
            border border-brand-border dark:border-earth-700
            mb-8
          "
          aria-labelledby="modules-heading"
        >
          <div className="flex items-center justify-between mb-6">
            <h2
              id="modules-heading"
              className="text-xl font-semibold text-brand-dark dark:text-brand-cream"
            >
              Modules & Lessons
            </h2>
            <button
              type="button"
              onClick={addModule}
              className="
                inline-flex items-center gap-2
                bg-brand-accent/10 text-brand-accent
                px-4 py-2 rounded-lg font-medium
                hover:bg-brand-accent/20 motion-safe:transition-colors
                focus:outline-none focus:ring-2 focus:ring-brand-accent
                min-h-[44px]
              "
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Module
            </button>
          </div>

          {visibleModules.length === 0 ? (
            <div className="text-center py-8 text-brand-dark/70 dark:text-brand-cream/70">
              <p className="mb-4">{t('admin.adminCourseForm.noModulesYetAddA')}</p>
            </div>
          ) : (
            <div className="space-y-4" role="list" aria-label="Course modules">
              {visibleModules.map((module, mIndex) => {
                const actualIndex = modules.findIndex((m) => m === module);
                const visibleLessons = module.lessons.filter((l) => !l.isDeleted);

                return (
                  <div
                    key={module.id || `new-${mIndex}`}
                    className="
                      border border-brand-border dark:border-earth-500
                      rounded-xl overflow-hidden
                    "
                    role="listitem"
                  >
                    {/* Module header */}
                    <div className="bg-brand-cream/50 dark:bg-earth-700/50 p-4">
                      <div className="flex items-center gap-3">
                        {/* Drag handle (visual only for now) */}
                        <span
                          className="text-brand-dark/30 dark:text-brand-cream/30 cursor-move"
                          aria-hidden="true"
                        >
                          <GripVertical className="w-5 h-5" />
                        </span>

                        {/* Module title input */}
                        <div className="flex-1">
                          <label htmlFor={`module-${actualIndex}-title`} className="sr-only">
                            Module {mIndex + 1} title
                          </label>
                          <input
                            id={`module-${actualIndex}-title`}
                            type="text"
                            value={module.title}
                            onChange={(e) => updateModule(actualIndex, 'title', e.target.value)}
                            placeholder={`Module ${mIndex + 1} title...`}
                            className="
                              w-full bg-transparent border-0 p-0
                              text-brand-dark dark:text-brand-cream font-medium
                              placeholder:text-brand-dark/40 dark:text-brand-cream/40 dark:placeholder:text-brand-cream/40
                              focus:outline-none focus:ring-0
                            "
                          />
                        </div>

                        {/* Module actions */}
                        <div className="flex items-center gap-1">
                          {/* Move up */}
                          <button
                            type="button"
                            onClick={() => moveModule(actualIndex, 'up')}
                            disabled={mIndex === 0}
                            className="
                              p-2 rounded-lg text-brand-dark/70 dark:text-brand-cream/70
                              hover:bg-brand-cream dark:hover:bg-earth-600
                              disabled:opacity-50 disabled:cursor-not-allowed
                              focus:outline-none focus:ring-2 focus:ring-brand-accent
                              min-w-[44px] min-h-[44px] flex items-center justify-center
                            "
                            aria-label={`Move ${module.title || 'module'} up`}
                          >
                            <ChevronUp className="w-4 h-4" aria-hidden="true" />
                          </button>

                          {/* Move down */}
                          <button
                            type="button"
                            onClick={() => moveModule(actualIndex, 'down')}
                            disabled={mIndex === visibleModules.length - 1}
                            className="
                              p-2 rounded-lg text-brand-dark/70 dark:text-brand-cream/70
                              hover:bg-brand-cream dark:hover:bg-earth-600
                              disabled:opacity-50 disabled:cursor-not-allowed
                              focus:outline-none focus:ring-2 focus:ring-brand-accent
                              min-w-[44px] min-h-[44px] flex items-center justify-center
                            "
                            aria-label={`Move ${module.title || 'module'} down`}
                          >
                            <ChevronDown className="w-4 h-4" aria-hidden="true" />
                          </button>

                          {/* Toggle expand */}
                          <button
                            type="button"
                            onClick={() => toggleModule(actualIndex)}
                            className="
                              p-2 rounded-lg text-brand-dark/70 dark:text-brand-cream/70
                              hover:bg-brand-cream dark:hover:bg-earth-600
                              focus:outline-none focus:ring-2 focus:ring-brand-accent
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

                          {/* Delete module */}
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteModuleConfirm({
                                index: actualIndex,
                                title: module.title || `Module ${mIndex + 1}`,
                              })
                            }
                            className="
                              p-2 rounded-lg text-red-600 dark:text-red-400
                              hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/20
                              focus:outline-none focus:ring-2 focus:ring-red-500
                              min-w-[44px] min-h-[44px] flex items-center justify-center
                            "
                            aria-label={`Delete ${module.title || 'module'}`}
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Module description */}
                      {module.isExpanded && (
                        <div className="mt-3 ml-8">
                          <label htmlFor={`module-${actualIndex}-description`} className="sr-only">
                            Module description
                          </label>
                          <input
                            id={`module-${actualIndex}-description`}
                            type="text"
                            value={module.description || ''}
                            onChange={(e) => updateModule(actualIndex, 'description', e.target.value)}
                            placeholder="Module description (optional)..."
                            className="
                              w-full bg-transparent border-0 p-0
                              text-sm text-brand-dark/70 dark:text-brand-cream/70
                              placeholder:text-brand-dark/40 dark:text-brand-cream/40 dark:placeholder:text-brand-cream/40
                              focus:outline-none focus:ring-0
                            "
                          />
                        </div>
                      )}
                    </div>

                    {/* Module content (lessons) */}
                    {module.isExpanded && (
                      <div
                        id={`module-${actualIndex}-content`}
                        className="p-4 space-y-3"
                      >
                        {visibleLessons.length === 0 ? (
                          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 text-center py-4">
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
                                    bg-brand-cream/30 dark:bg-earth-700/30
                                    border border-brand-border/50 dark:border-earth-500/50
                                  "
                                >
                                  <div className="flex items-center gap-3">
                                    <LessonTypeBadge type={lesson.lesson_type} />
                                    <span className="text-sm text-brand-dark dark:text-brand-cream">
                                      {lesson.title || 'Untitled lesson'}
                                    </span>
                                    {lesson.estimated_minutes && (
                                      <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
                                        {lesson.estimated_minutes} min
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => openLessonForm(actualIndex, actualLessonIndex)}
                                      className="
                                        p-2 rounded-lg text-brand-accent
                                        hover:bg-brand-accent/10
                                        focus:outline-none focus:ring-2 focus:ring-brand-accent
                                        min-w-[44px] min-h-[44px] flex items-center justify-center
                                      "
                                      aria-label={`Edit lesson: ${lesson.title}`}
                                    >
                                      <FileText className="w-4 h-4" aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteLessonConfirm({
                                          moduleIndex: actualIndex,
                                          lessonIndex: actualLessonIndex,
                                          title: lesson.title || 'this lesson',
                                        })
                                      }
                                      className="
                                        p-2 rounded-lg text-red-600 dark:text-red-400
                                        hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/20
                                        focus:outline-none focus:ring-2 focus:ring-red-500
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

                        {/* Add lesson button */}
                        <button
                          type="button"
                          onClick={() => openLessonForm(actualIndex)}
                          className="
                            w-full flex items-center justify-center gap-2
                            p-3 rounded-lg border-2 border-dashed
                            border-brand-border dark:border-earth-500
                            text-brand-dark/70 dark:text-brand-cream/70
                            hover:border-brand-accent hover:text-brand-accent
                            motion-safe:transition-colors
                            focus:outline-none focus:ring-2 focus:ring-brand-accent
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

        {/* Form actions */}
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            type="submit"
            disabled={saving}
            className="
              flex-1 bg-brand-accent text-white
              px-6 py-4 rounded-xl font-semibold
              hover:bg-brand-accent/90 motion-safe:transition-colors
              disabled:opacity-50 disabled:cursor-not-allowed
              flex items-center justify-center gap-2
              focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2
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
              border border-brand-border dark:border-earth-500
              text-brand-dark dark:text-brand-cream
              hover:bg-brand-cream dark:hover:bg-earth-700
              motion-safe:transition-colors
              disabled:opacity-50 disabled:cursor-not-allowed
              focus:outline-none focus:ring-2 focus:ring-brand-accent
              min-h-[52px]
            "
          >
            Cancel
          </button>
        </div>
      </form>

      {/* Lesson editing modal/panel */}
      {editingLesson && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lesson-form-title"
          onKeyDown={(e) => { if (e.key === 'Escape') setEditingLesson(null) }}
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50"
            aria-hidden="true"
            onClick={closeLessonForm}
          />

          {/* Modal content */}
          <div
            className="
              relative bg-brand-white dark:bg-earth-800
              rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto
              border border-brand-border dark:border-earth-700
            "
          >
            <div className="p-6">
              <h3
                id="lesson-form-title"
                className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-6"
              >
                {editingLesson.lessonIndex !== null ? 'Edit Lesson' : 'Add Lesson'}
              </h3>

              <div className="space-y-6">
                {/* Lesson title */}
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
                    placeholder="e.g., Understanding Search Engines"
                  />
                </AccessibleFormField>

                {/* Lesson type */}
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

                {/* Estimated minutes */}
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
                    placeholder="10"
                    min="0"
                  />
                </AccessibleFormField>

                {/* Sensory notes */}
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
                    placeholder="e.g., Contains audio that auto-plays..."
                  />
                </AccessibleFormField>

                {/* Content JSON */}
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

              {/* Modal actions */}
              <div className="flex gap-4 mt-8 pt-6 border-t border-brand-border dark:border-earth-700">
                <button
                  type="button"
                  onClick={saveLesson}
                  className="
                    flex-1 bg-brand-accent text-white
                    px-4 py-3 rounded-lg font-medium
                    hover:bg-brand-accent/90 motion-safe:transition-colors
                    focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2
                    dark:focus:ring-offset-earth-800
                    min-h-[44px]
                  "
                >
                  {editingLesson.lessonIndex !== null ? 'Update Lesson' : 'Add Lesson'}
                </button>
                <button
                  type="button"
                  onClick={closeLessonForm}
                  className="
                    px-4 py-3 rounded-lg font-medium
                    border border-brand-border dark:border-earth-500
                    text-brand-dark dark:text-brand-cream
                    hover:bg-brand-cream dark:hover:bg-earth-700
                    motion-safe:transition-colors
                    focus:outline-none focus:ring-2 focus:ring-brand-accent
                    min-h-[44px]
                  "
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete module confirmation */}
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

      {/* Delete lesson confirmation */}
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
    </div>
  );
}