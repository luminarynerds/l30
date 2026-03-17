import * as Sentry from "@sentry/browser"
import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { API_BASE } from '@/api/types';
import {
  Plus,
  Edit,
  Trash2,
  Loader2,
  BookOpen,
  GraduationCap,
  Users,
  Shield,
  ShieldAlert,
  FileText,
  Layers,
} from 'lucide-react';
import api from '../api/api';
import ConfirmDialog from '../components/ConfirmDialog';
import { useTranslation } from '@/i18n'

// Types for course data
interface Course {
  id: number;
  title: string;
  description?: string;
  thumbnail_url?: string;
  access_level: 'patron' | 'staff' | 'admin';
  difficulty?: string;
  estimated_minutes?: number;
  is_published: boolean;
  created_at: string;
  module_count: number;
  lesson_count: number;
}

// Status badge component for visual clarity
function StatusBadge({ isPublished }: { isPublished: boolean }) {
  return (
    <span
      className={`
        inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium
        ${
          isPublished
            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
            : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
        }
      `}
    >
      {isPublished ? 'Published' : 'Draft'}
    </span>
  );
}

// Access level badge with icon
function AccessLevelBadge({ level }: { level: string }) {
  const config = {
    patron: {
      icon: Users,
      label: 'Patron',
      classes: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-brand-accent-light',
    },
    staff: {
      icon: Shield,
      label: 'Staff',
      classes: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400',
    },
    admin: {
      icon: ShieldAlert,
      label: 'Admin',
      classes: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
    },
  }[level] || {
    icon: Users,
    label: level,
    classes: 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300',
  };

  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${config.classes}`}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      {config.label}
    </span>
  );
}

// Difficulty badge
function DifficultyBadge({ difficulty }: { difficulty?: string }) {
  if (!difficulty) return <span className="text-brand-dark/70 dark:text-brand-cream/70">-</span>;

  const config = {
    beginner: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
    intermediate: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
    advanced: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  }[difficulty] || 'bg-earth-100 text-earth-800 dark:bg-earth-900/30 dark:text-earth-300';

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium capitalize ${config}`}>
      {difficulty}
    </span>
  );
}

export default function AdminCoursesPage() {
  const { t } = useTranslation()
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; title: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch courses on mount
  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      // Use admin endpoint to get all courses including unpublished
      const data = await api.get(`${API_BASE}/learning/admin/courses`);
      setCourses(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      toast.error(err.message || 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Handle course deletion
  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      await api.delete(`${API_BASE}/learning/courses/${id}`);
      toast.success('Course deleted successfully');
      setDeleteConfirm(null);
      fetchCourses();
    } catch (err: unknown) {
      toast.error(err.message || 'Failed to delete course');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Page header with title and create button */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream flex items-center gap-3">
            <GraduationCap className="w-8 h-8" aria-hidden="true" />
            Manage Courses
          </h1>
          <p className="text-brand-dark/70 dark:text-brand-cream/70 mt-2">
            Create, edit, and organize learning content for your patrons.
          </p>
        </div>
        <Link
          to="/staff/admin/courses/new"
          className="
            bg-brand-accent text-white px-5 py-3 rounded-lg
            flex items-center gap-2 font-medium
            hover:bg-brand-accent/90 motion-safe:transition-colors
            focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2
            dark:focus:ring-offset-earth-800
            min-h-[44px]
          "
          aria-label={t('admin.adminCourses.createANewCourse')}
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          Create Course
        </Link>
      </header>

      {/* Loading state with accessible spinner */}
      {loading ? (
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
          <span className="mt-4 text-brand-dark/70 dark:text-brand-cream/70">
            Loading courses...
          </span>
        </div>
      ) : courses.length === 0 ? (
        /* Empty state with helpful guidance */
        <div
          className="
            bg-brand-white dark:bg-earth-800
            border border-brand-border dark:border-earth-700
            rounded-xl p-12 text-center
          "
          role="status"
          aria-live="polite"
        >
          <div className="w-16 h-16 bg-brand-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <BookOpen className="w-8 h-8 text-brand-accent" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-semibold text-brand-dark dark:text-brand-cream mb-3">
            No courses yet
          </h2>
          <p className="text-brand-dark/70 dark:text-brand-cream/70 max-w-md mx-auto mb-6">
            Get started by creating your first course. Courses contain modules with lessons that can include articles, videos, quizzes, and interactive sandboxes.
          </p>
          <Link
            to="/staff/admin/courses/new"
            className="
              inline-flex items-center gap-2 bg-brand-accent text-white
              px-6 py-3 rounded-lg font-medium
              hover:bg-brand-accent/90 motion-safe:transition-colors
              focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2
              dark:focus:ring-offset-earth-800
              min-h-[44px]
            "
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            Create Your First Course
          </Link>
        </div>
      ) : (
        /* Courses table with proper accessibility */
        <div
          className="
            bg-brand-white dark:bg-earth-800
            shadow-md rounded-xl overflow-hidden
            border border-brand-border dark:border-earth-700
          "
        >
          {/* Mobile-friendly summary for screen readers */}
          <div className="sr-only" role="status" aria-live="polite">
            {courses.length} course{courses.length !== 1 ? 's' : ''} found
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-brand-border dark:divide-earth-700" aria-label="Training courses">
              <thead className="bg-brand-cream dark:bg-earth-700">
                <tr>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-brand-dark/80 dark:text-brand-cream/80 uppercase tracking-wider"
                  >
                    Course
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-brand-dark/80 dark:text-brand-cream/80 uppercase tracking-wider"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-brand-dark/80 dark:text-brand-cream/80 uppercase tracking-wider"
                  >
                    Difficulty
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-brand-dark/80 dark:text-brand-cream/80 uppercase tracking-wider"
                  >
                    Access
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-center text-xs font-semibold text-brand-dark/80 dark:text-brand-cream/80 uppercase tracking-wider"
                  >
                    <span className="sr-only">Modules</span>
                    <Layers className="w-4 h-4 inline" aria-hidden="true" title="Modules" />
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-center text-xs font-semibold text-brand-dark/80 dark:text-brand-cream/80 uppercase tracking-wider"
                  >
                    <span className="sr-only">Lessons</span>
                    <FileText className="w-4 h-4 inline" aria-hidden="true" title="Lessons" />
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-right text-xs font-semibold text-brand-dark/80 dark:text-brand-cream/80 uppercase tracking-wider"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-brand-white dark:bg-earth-800 divide-y divide-brand-border dark:divide-earth-700">
                {courses.map((course) => (
                  <tr
                    key={course.id}
                    className="hover:bg-brand-cream/50 dark:hover:bg-earth-700/50 motion-safe:transition-colors"
                  >
                    {/* Course title and description */}
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        {course.thumbnail_url ? (
                          <img
                            src={course.thumbnail_url}
                            alt={`Thumbnail for ${course.title}`}
                            className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-brand-accent/10 flex items-center justify-center flex-shrink-0">
                            <BookOpen className="w-6 h-6 text-brand-accent" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-brand-dark dark:text-brand-cream truncate max-w-xs">
                            {course.title}
                          </p>
                          {course.description && (
                            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 truncate max-w-xs mt-1">
                              {course.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge isPublished={course.is_published} />
                    </td>

                    {/* Difficulty */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <DifficultyBadge difficulty={course.difficulty} />
                    </td>

                    {/* Access level */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <AccessLevelBadge level={course.access_level} />
                    </td>

                    {/* Module count */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                        {course.module_count}
                        <span className="sr-only"> modules</span>
                      </span>
                    </td>

                    {/* Lesson count */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                        {course.lesson_count}
                        <span className="sr-only"> lessons</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/admin/courses/${course.id}/edit`}
                          className="
                            inline-flex items-center justify-center
                            w-11 h-11 rounded-lg
                            text-brand-accent hover:bg-brand-accent/10
                            motion-safe:transition-colors
                            focus:outline-none focus:ring-2 focus:ring-brand-accent
                          "
                          aria-label={`Edit course: ${course.title}`}
                        >
                          <Edit className="w-5 h-5" aria-hidden="true" />
                        </Link>
                        <button
                          onClick={() => setDeleteConfirm({ id: course.id, title: course.title })}
                          className="
                            inline-flex items-center justify-center
                            w-11 h-11 rounded-lg
                            text-red-600 dark:text-red-400
                            hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/20
                            motion-safe:transition-colors
                            focus:outline-none focus:ring-2 focus:ring-red-500
                          "
                          aria-label={`Delete course: ${course.title}`}
                        >
                          <Trash2 className="w-5 h-5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title="Delete Course?"
        message={`Are you sure you want to delete "${deleteConfirm?.title}"? This will also delete all modules and lessons within it. This action cannot be undone.`}
        confirmText="Delete Course"
        cancelText="Cancel"
        confirmVariant="danger"
        loading={deleting}
        onConfirm={() => {
          if (deleteConfirm) handleDelete(deleteConfirm.id);
        }}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  );
}