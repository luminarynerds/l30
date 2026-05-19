/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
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
import {
  getAllCoursesAdmin,
  deleteCourse,
  type Course,
} from '@/api/domains/learning/courses-api';
import ConfirmDialog from '../components/ConfirmDialog';
import { AdminShell } from '../components/shells';
import { useTranslation } from '@/i18n';

// Status badge: solid pill + non-color glyph (filled dot = published, ring = draft)
function StatusBadge({ isPublished, t }: { isPublished: boolean; t: (k: string) => string }) {
  return (
    <span
      className={`
        inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium
        ${
          isPublished
            ? 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-400'
            : 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-400'
        }
      `}
    >
      <span
        aria-hidden="true"
        className={`
          inline-block w-2 h-2 rounded-full
          ${
            isPublished
              ? 'bg-status-success-600 dark:bg-status-success-400'
              : 'border-2 border-status-warning-600 dark:border-status-warning-400'
          }
        `}
      />
      {isPublished ? t('admin.adminCourses.statusPublished') : t('admin.adminCourses.statusDraft')}
    </span>
  );
}

// Access level badge: outline/text-with-icon (demoted from solid fill)
function AccessLevelBadge({ level, t }: { level: string; t: (k: string) => string }) {
  const config = {
    patron: {
      icon: Users,
      label: t('admin.adminCourses.accessPatron'),
      classes:
        'border border-earth-300 text-earth-800 dark:border-earth-600 dark:text-lsc-cream/90',
    },
    staff: {
      icon: Shield,
      label: t('admin.adminCourses.accessStaff'),
      classes:
        'border border-category-300 text-category-800 dark:border-category-600 dark:text-category-300',
    },
    admin: {
      icon: ShieldAlert,
      label: t('admin.adminCourses.accessAdmin'),
      classes:
        'border border-status-danger-300 text-status-danger-800 dark:border-status-danger-600 dark:text-status-danger-300',
    },
  }[level] || {
    icon: Users,
    label: level,
    classes: 'border border-earth-300 text-earth-800 dark:border-earth-600 dark:text-earth-200',
  };

  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.classes}`}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      {config.label}
    </span>
  );
}

// Difficulty badge: outline + ascending bars glyph (1/2/3 levels)
function DifficultyBadge({ difficulty, t }: { difficulty?: string; t: (k: string) => string }) {
  if (!difficulty) return <span className="text-lsc-dark/70 dark:text-lsc-cream/70">-</span>;

  const levelMap: Record<string, { level: 1 | 2 | 3; labelKey: string; classes: string }> = {
    beginner: {
      level: 1,
      labelKey: 'admin.adminCourses.difficultyBeginner',
      classes:
        'border border-status-success-300 text-status-success-800 dark:border-status-success-600 dark:text-status-success-300',
    },
    intermediate: {
      level: 2,
      labelKey: 'admin.adminCourses.difficultyIntermediate',
      classes:
        'border border-status-warning-300 text-status-warning-800 dark:border-status-warning-600 dark:text-status-warning-300',
    },
    advanced: {
      level: 3,
      labelKey: 'admin.adminCourses.difficultyAdvanced',
      classes:
        'border border-status-danger-300 text-status-danger-800 dark:border-status-danger-600 dark:text-status-danger-300',
    },
  };

  const config = levelMap[difficulty] || {
    level: 1 as const,
    labelKey: '',
    classes: 'border border-earth-300 text-earth-800 dark:border-earth-600 dark:text-earth-200',
  };

  const label = config.labelKey ? t(config.labelKey) : difficulty;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${config.classes}`}
    >
      <span aria-hidden="true" className="inline-flex items-end gap-px h-3">
        <span
          className={`w-0.5 h-1 ${
            config.level >= 1 ? 'bg-current' : 'bg-current/20'
          }`}
        />
        <span
          className={`w-0.5 h-2 ${
            config.level >= 2 ? 'bg-current' : 'bg-current/20'
          }`}
        />
        <span
          className={`w-0.5 h-3 ${
            config.level >= 3 ? 'bg-current' : 'bg-current/20'
          }`}
        />
      </span>
      <span className="capitalize">{label}</span>
    </span>
  );
}

export default function AdminCoursesPage() {
  const { t } = useTranslation();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; title: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch courses on mount
  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAllCoursesAdmin();
      setCourses(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      toast.error(err instanceof Error ? err.message : t('toast.adminCourses.failedToLoadCourses'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Handle course deletion (optimistic: drop from local list on success)
  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      await deleteCourse(id);
      setCourses((prev) => prev.filter((c) => c.id !== id));
      toast.success(t('toast.adminCourses.courseDeletedSuccessfully'));
      setDeleteConfirm(null);
    } catch (err: unknown) {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      toast.error(err instanceof Error ? err.message : t('toast.adminCourses.failedToDeleteCourse'));
      setDeleteConfirm(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminShell
      title={t('admin.adminCourses.manageCourses')}
      subtitle={t('admin.adminCourses.manageCoursesSubtitle')}
      icon={<GraduationCap className="w-8 h-8" aria-hidden="true" />}
      actions={
        <Link
          to="/staff/admin/courses/new"
          className="
            bg-lsc-rose text-white px-5 py-3 rounded-lg
            flex items-center gap-2 font-medium
            hover:bg-lsc-rose/90 motion-safe:transition-colors
            focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2
            dark:focus:ring-offset-earth-800
            min-h-[44px]
          "
          aria-label={t('admin.adminCourses.createANewCourse')}
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          {t('admin.adminCourses.createCourse')}
        </Link>
      }
    >
      {loading ? (
        <div
          className="flex flex-col items-center justify-center py-16"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <Loader2
            className="w-10 h-10 motion-safe:animate-spin text-lsc-rose"
            aria-hidden="true"
          />
          <span className="mt-4 text-lsc-dark/70 dark:text-lsc-cream/70">
            {t('admin.adminCourses.loadingCourses')}
          </span>
        </div>
      ) : courses.length === 0 ? (
        /* Empty state with helpful guidance */
        <div
          className="
            bg-lsc-white dark:bg-earth-800
            border border-lsc-border dark:border-earth-700
            rounded-xl p-12 text-center
          "
          role="status"
          aria-live="polite"
        >
          <div className="w-16 h-16 bg-lsc-rose/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <BookOpen className="w-8 h-8 text-lsc-rose" aria-hidden="true" />
          </div>
          <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-3">
            {t('admin.adminCourses.noCoursesYet')}
          </h2>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 max-w-md mx-auto mb-6">
            {t('admin.adminCourses.emptyStateBody')}
          </p>
          <Link
            to="/staff/admin/courses/new"
            className="
              inline-flex items-center gap-2 bg-lsc-rose text-white
              px-6 py-3 rounded-lg font-medium
              hover:bg-lsc-rose/90 motion-safe:transition-colors
              focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2
              dark:focus:ring-offset-earth-800
              min-h-[44px]
            "
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            {t('admin.adminCourses.createYourFirstCourse')}
          </Link>
        </div>
      ) : (
        /* Courses table (desktop) + card list (mobile) */
        <div
          className="
            bg-lsc-white dark:bg-earth-800
            shadow-md rounded-xl overflow-hidden
            border border-lsc-border dark:border-earth-700
          "
        >
          {/* Mobile-friendly summary for screen readers */}
          <div className="sr-only" role="status" aria-live="polite">
            {t('admin.adminCourses.coursesFoundCount', { count: courses.length })}
          </div>

          {/* Desktop table */}
          <div className="overflow-x-auto hidden md:block">
            <table
              className="min-w-full divide-y divide-lsc-border dark:divide-earth-700 hidden md:table"
              aria-label={t('aria.adminCourses.trainingCourses')}
            >
              <thead className="bg-lsc-cream dark:bg-earth-700">
                <tr>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wider"
                  >
                    {t('admin.adminCourses.columnCourse')}
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wider"
                  >
                    {t('admin.adminCourses.columnStatus')}
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wider"
                  >
                    {t('admin.adminCourses.columnDifficulty')}
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-left text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wider"
                  >
                    {t('admin.adminCourses.columnAccess')}
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-center text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wider"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="w-4 h-4" aria-hidden="true" />
                      {t('admin.adminCourses.columnModules')}
                    </span>
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-center text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wider"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="w-4 h-4" aria-hidden="true" />
                      {t('admin.adminCourses.columnLessons')}
                    </span>
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 text-right text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wider"
                  >
                    {t('admin.adminCourses.columnActions')}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-lsc-white dark:bg-earth-800 divide-y divide-lsc-border dark:divide-earth-700">
                {courses.map((course) => (
                  <tr
                    key={course.id}
                    className="hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 motion-safe:transition-colors"
                  >
                    {/* Course title and description */}
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        {course.thumbnail_url ? (
                          <img
                            src={course.thumbnail_url}
                            alt={t('admin.adminCourses.thumbnailAlt', { title: course.title })}
                            className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-lsc-rose/10 flex items-center justify-center flex-shrink-0">
                            <BookOpen className="w-6 h-6 text-lsc-rose" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p
                            className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate max-w-xs"
                            title={course.title}
                          >
                            {course.title}
                          </p>
                          {course.description && (
                            <p
                              className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 truncate max-w-xs mt-1"
                              title={course.description}
                            >
                              {course.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge isPublished={course.is_published} t={t} />
                    </td>

                    {/* Difficulty */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <DifficultyBadge
                        {...(course.difficulty ? { difficulty: course.difficulty } : {})}
                        t={t}
                      />
                    </td>

                    {/* Access level */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <AccessLevelBadge level={course.access_level} t={t} />
                    </td>

                    {/* Module count */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {course.module_count ?? 0}
                        <span className="sr-only"> {t('admin.adminCourses.columnModules')}</span>
                      </span>
                    </td>

                    {/* Lesson count */}
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {course.lesson_count ?? 0}
                        <span className="sr-only"> {t('admin.adminCourses.columnLessons')}</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/staff/admin/courses/${course.id}/edit`}
                          className="
                            inline-flex items-center justify-center
                            w-11 h-11 rounded-lg
                            text-lsc-rose hover:bg-lsc-rose/10
                            motion-safe:transition-colors
                            focus:outline-none focus:ring-2 focus:ring-lsc-rose
                          "
                          aria-label={t('aria.adminCourses.editCourse', { title: course.title })}
                        >
                          <Edit className="w-5 h-5" aria-hidden="true" />
                        </Link>
                        <button
                          onClick={() => setDeleteConfirm({ id: course.id, title: course.title })}
                          className="
                            inline-flex items-center justify-center
                            w-11 h-11 rounded-lg
                            text-status-danger-600 dark:text-status-danger-400
                            hover:bg-status-danger-100 dark:bg-status-danger-900/30 dark:hover:bg-status-danger-900/20
                            motion-safe:transition-colors
                            focus:outline-none focus:ring-2 focus:ring-status-danger-500
                          "
                          aria-label={t('aria.adminCourses.deleteCourse', { title: course.title })}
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

          {/* Mobile card list */}
          <ul className="md:hidden divide-y divide-lsc-border dark:divide-earth-700">
            {courses.map((course) => (
              <li key={course.id} className="p-4 space-y-3">
                {/* Row 1: thumbnail + title */}
                <div className="flex items-start gap-3">
                  {course.thumbnail_url ? (
                    <img
                      src={course.thumbnail_url}
                      alt={t('admin.adminCourses.thumbnailAlt', { title: course.title })}
                      className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-lsc-rose/10 flex items-center justify-center flex-shrink-0">
                      <BookOpen className="w-6 h-6 text-lsc-rose" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-sm font-medium text-lsc-dark dark:text-lsc-cream"
                      title={course.title}
                    >
                      {course.title}
                    </p>
                    {course.description && (
                      <p
                        className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1 line-clamp-2"
                        title={course.description}
                      >
                        {course.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Row 2: three badges */}
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge isPublished={course.is_published} t={t} />
                  <DifficultyBadge
                    {...(course.difficulty ? { difficulty: course.difficulty } : {})}
                    t={t}
                  />
                  <AccessLevelBadge level={course.access_level} t={t} />
                </div>

                {/* Row 3: counts */}
                <div className="flex items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="w-4 h-4" aria-hidden="true" />
                    {course.module_count ?? 0} {t('admin.adminCourses.columnModules')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-4 h-4" aria-hidden="true" />
                    {course.lesson_count ?? 0} {t('admin.adminCourses.columnLessons')}
                  </span>
                </div>

                {/* Row 4: actions */}
                <div className="flex items-center justify-end gap-2">
                  <Link
                    to={`/staff/admin/courses/${course.id}/edit`}
                    className="
                      inline-flex items-center justify-center
                      w-11 h-11 rounded-lg
                      text-lsc-rose hover:bg-lsc-rose/10
                      motion-safe:transition-colors
                      focus:outline-none focus:ring-2 focus:ring-lsc-rose
                    "
                    aria-label={t('aria.adminCourses.editCourse', { title: course.title })}
                  >
                    <Edit className="w-5 h-5" aria-hidden="true" />
                  </Link>
                  <button
                    onClick={() => setDeleteConfirm({ id: course.id, title: course.title })}
                    className="
                      inline-flex items-center justify-center
                      w-11 h-11 rounded-lg
                      text-status-danger-600 dark:text-status-danger-400
                      hover:bg-status-danger-100 dark:bg-status-danger-900/30 dark:hover:bg-status-danger-900/20
                      motion-safe:transition-colors
                      focus:outline-none focus:ring-2 focus:ring-status-danger-500
                    "
                    aria-label={t('aria.adminCourses.deleteCourse', { title: course.title })}
                  >
                    <Trash2 className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title={t('admin.adminCourses.deleteCourseTitle')}
        message={t('admin.adminCourses.deleteCourseMessage', { title: deleteConfirm?.title ?? '' })}
        confirmText={t('admin.adminCourses.deleteCourseConfirm')}
        cancelText={t('admin.adminCourses.deleteCourseCancel')}
        confirmVariant="danger"
        loading={deleting}
        onConfirm={() => {
          if (deleteConfirm) handleDelete(deleteConfirm.id);
        }}
        onCancel={() => setDeleteConfirm(null)}
      />
    </AdminShell>
  );
}
