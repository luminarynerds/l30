/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import { useEffect, useRef, useState, useCallback, useMemo, type KeyboardEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import FocusTrap from 'focus-trap-react';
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
  Search,
  X,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Copy,
  Upload,
} from 'lucide-react';
import {
  getAllCoursesAdmin,
  deleteCourse,
  togglePublish,
  cloneCourse,
  type CourseListItemAdmin,
} from '@/api/domains/learning/courses-api';
import ConfirmDialog from '../components/ConfirmDialog';
import { AdminShell } from '../components/shells';
import { useTranslation } from '@/i18n';
import { useAuth } from '../contexts/AuthContext';
import { useDebounce } from '../hooks/useDebounce';

type AccessTab = 'all' | 'patron' | 'staff' | 'admin';
type StatusFilter = 'all' | 'published' | 'draft';
type DifficultyFilter = 'any' | 'beginner' | 'intermediate' | 'advanced';
type SortKey =
  | 'updated_desc'
  | 'created_desc'
  | 'title_asc'
  | 'lessons_desc'
  | 'enrollees_desc'
  | 'modules_desc';

const ACCESS_TABS: AccessTab[] = ['all', 'patron', 'staff', 'admin'];

function defaultTabForRole(role: string | undefined): AccessTab {
  if (role === 'super_admin' || role === 'director') return 'all';
  if (role === 'admin' || role === 'legal') return 'admin';
  if (role === 'staff' || role === 'teacher') return 'staff';
  return 'patron';
}

function parseAccessTab(raw: string | null, fallback: AccessTab): AccessTab {
  if (raw === 'all' || raw === 'patron' || raw === 'staff' || raw === 'admin') return raw;
  return fallback;
}

function parseStatus(raw: string | null): StatusFilter {
  if (raw === 'published' || raw === 'draft') return raw;
  return 'all';
}

function parseDifficulty(raw: string | null): DifficultyFilter {
  if (raw === 'beginner' || raw === 'intermediate' || raw === 'advanced') return raw;
  return 'any';
}

function parseSort(raw: string | null): SortKey {
  if (
    raw === 'updated_desc' ||
    raw === 'created_desc' ||
    raw === 'title_asc' ||
    raw === 'lessons_desc' ||
    raw === 'enrollees_desc' ||
    raw === 'modules_desc'
  ) {
    return raw;
  }
  return 'updated_desc';
}

// Status badge promoted to a button when an onToggle handler is provided.
// aria-pressed reflects the published state so screen readers announce the
// toggle, not a generic button. Tap target is 44x44 via the outer button;
// the visual pill keeps its compact pill shape inside.
function StatusBadge({
  isPublished,
  t,
  onToggle,
  disabled,
  title,
}: {
  isPublished: boolean;
  t: (key: string, paramsOrFallback?: Record<string, unknown> | string) => string;
  onToggle?: () => void;
  disabled?: boolean;
  title?: string;
}) {
  const pill = (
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
  if (!onToggle) return pill;
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={isPublished}
      aria-label={t('aria.adminCourses.togglePublish', { title: title ?? '' })}
      className="
        inline-flex items-center justify-center min-h-[44px] rounded-lg
        focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2
        dark:focus:ring-offset-earth-800
        disabled:opacity-50 disabled:cursor-not-allowed
        motion-safe:transition-opacity
      "
    >
      {pill}
    </button>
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
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [courses, setCourses] = useState<CourseListItemAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState<
    { id: number; title: string; enrollmentCount: number } | null
  >(null);
  const [deleting, setDeleting] = useState(false);
  // Per-row in-flight publish toggle; disables the badge button during the PATCH.
  const [togglingIds, setTogglingIds] = useState<Set<number>>(new Set());
  // Pending undo timers, keyed by course id so a second toggle on the same row
  // (or unmount) cancels the previous timer cleanly.
  const undoTimersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
  // Duplicate-modal state
  const [duplicateTarget, setDuplicateTarget] = useState<{ id: number; title: string } | null>(null);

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

  // Cancel any pending undo timers when the page unmounts so we don't run a
  // reverse PATCH against state that no longer exists.
  useEffect(() => {
    const timers = undoTimersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  // Inline publish-toggle: optimistic flip + 5s undo window, reverting on
  // error or explicit Undo click. The PATCH response is CourseListItem (not
  // Admin) so we ONLY merge `is_published` + `updated_at` to preserve the
  // row's enrollment aggregates.
  const handleTogglePublish = useCallback(
    async (course: CourseListItemAdmin) => {
      const nextValue = !course.is_published;
      const courseId = course.id;
      // Cancel any in-flight undo for this row -- new action wins.
      const existing = undoTimersRef.current.get(courseId);
      if (existing) {
        clearTimeout(existing);
        undoTimersRef.current.delete(courseId);
      }
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.add(courseId);
        return next;
      });
      // Optimistic flip
      setCourses((prev) =>
        prev.map((c) => (c.id === courseId ? { ...c, is_published: nextValue } : c)),
      );
      try {
        const updated = await togglePublish(courseId, nextValue);
        // Merge only the fields the server canonicalizes; aggregates stay put.
        setCourses((prev) =>
          prev.map((c) =>
            c.id === courseId
              ? { ...c, is_published: updated.is_published, updated_at: updated.updated_at }
              : c,
          ),
        );
        const successKey = nextValue
          ? 'toast.adminCourses.coursePublished'
          : 'toast.adminCourses.courseUnpublished';
        const undoLabel = t('toast.adminCourses.undo');
        const toastId = toast.success(
          (toastObj) => (
            <span className="flex items-center gap-3">
              <span>{t(successKey)}</span>
              <button
                type="button"
                onClick={() => {
                  toast.dismiss(toastObj.id);
                  const timer = undoTimersRef.current.get(courseId);
                  if (timer) {
                    clearTimeout(timer);
                    undoTimersRef.current.delete(courseId);
                  }
                  // Reverse PATCH: fire and forget; revert local state immediately.
                  setCourses((prev) =>
                    prev.map((c) =>
                      c.id === courseId ? { ...c, is_published: !nextValue } : c,
                    ),
                  );
                  togglePublish(courseId, !nextValue).catch((err: unknown) => {
                    Sentry.captureException(
                      err instanceof Error ? err : new Error(String(err)),
                    );
                    toast.error(t('toast.adminCourses.togglePublishFailed'));
                  });
                }}
                className="underline font-medium hover:no-underline focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded"
              >
                {undoLabel}
              </button>
            </span>
          ),
          { duration: 5000 },
        );
        // After the 5s window, drop the timer entry (toast auto-dismisses).
        const timer = setTimeout(() => {
          undoTimersRef.current.delete(courseId);
        }, 5000);
        undoTimersRef.current.set(courseId, timer);
        // toastId is unused beyond ref'ing in onClick above; suppress lint.
        void toastId;
      } catch (err: unknown) {
        // Revert optimistic flip
        setCourses((prev) =>
          prev.map((c) =>
            c.id === courseId ? { ...c, is_published: !nextValue } : c,
          ),
        );
        // Empty-course gate: backend returns 400 only on publish-direction.
        // We can't read the status code from the thrown Error in authFetch,
        // so we detect the canonical detail string and fall back generically.
        const msg = err instanceof Error ? err.message : String(err);
        if (nextValue && msg.toLowerCase().startsWith('cannot publish an empty course')) {
          toast.error(t('toast.adminCourses.courseCannotPublishEmpty'));
        } else {
          Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
          toast.error(t('toast.adminCourses.togglePublishFailed'));
        }
      } finally {
        setTogglingIds((prev) => {
          const next = new Set(prev);
          next.delete(courseId);
          return next;
        });
      }
    },
    [t],
  );

  // Handle clone submit: append the new draft to local state, default the
  // enrollment aggregates to zero (the row is brand new, no enrollments yet).
  const handleDuplicate = useCallback(
    async (sourceId: number, newTitle: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      try {
        const created = await cloneCourse(sourceId, {
          new_title: newTitle,
          include_unpublished_lessons: true,
        });
        const adminRow: CourseListItemAdmin = {
          ...created,
          enrollment_count: 0,
          completion_count: 0,
          in_progress_count: 0,
          last_activity_at: null,
        };
        setCourses((prev) => [adminRow, ...prev]);
        toast.success(
          (toastObj) => (
            <span className="flex items-center gap-3">
              <span>{t('toast.adminCourses.courseDuplicated', { title: newTitle })}</span>
              <button
                type="button"
                onClick={() => {
                  toast.dismiss(toastObj.id);
                  navigate(`/staff/admin/courses/${created.id}/edit`);
                }}
                className="underline font-medium hover:no-underline focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded"
              >
                {t('admin.adminCourses.duplicateOpenLink')}
              </button>
            </span>
          ),
          { duration: 6000 },
        );
        return { ok: true };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('already exists')) {
          return { ok: false, error: t('admin.adminCourses.duplicateTitleExistsError') };
        }
        if (msg.toLowerCase().includes('3-200') || msg.toLowerCase().includes('3 to 200')) {
          return { ok: false, error: t('admin.adminCourses.duplicateTitleLengthError') };
        }
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
        toast.error(t('toast.adminCourses.courseDuplicateFailed'));
        return { ok: false, error: t('toast.adminCourses.courseDuplicateFailed') };
      }
    },
    [t, navigate],
  );

  // Decoded URL state
  const defaultTab = defaultTabForRole(user?.role);
  const accessTab = parseAccessTab(searchParams.get('access'), defaultTab);
  const statusFilter = parseStatus(searchParams.get('status'));
  const difficultyFilter = parseDifficulty(searchParams.get('difficulty'));
  const hasContentOnly = searchParams.get('has_content') === 'true';
  const sortKey = parseSort(searchParams.get('sort'));
  const urlQuery = searchParams.get('q') ?? '';

  // Search input is local for typing responsiveness; URL gets the debounced value.
  const [searchInput, setSearchInput] = useState(urlQuery);
  const debouncedSearch = useDebounce(searchInput, 200);

  // Sync debounced search input into the URL (preserving other params).
  useEffect(() => {
    if (debouncedSearch === (searchParams.get('q') ?? '')) return;
    const next = new URLSearchParams(searchParams);
    if (debouncedSearch) next.set('q', debouncedSearch);
    else next.delete('q');
    setSearchParams(next, { replace: true });
    // intentionally exclude searchParams/setSearchParams so we only react to user typing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // Setter helpers that preserve other URL params.
  const updateParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(searchParams);
      if (value === null || value === '') next.delete(key);
      else next.set(key, value);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const clearAllFilters = useCallback(() => {
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [setSearchParams]);

  // Per-tab counts run against the full course list (status/difficulty/search/sort
  // don't change which tab a course belongs to).
  const tabCounts = useMemo(() => {
    const counts: Record<AccessTab, number> = { all: courses.length, patron: 0, staff: 0, admin: 0 };
    for (const c of courses) {
      if (c.access_level === 'patron' || c.access_level === 'staff' || c.access_level === 'admin') {
        counts[c.access_level] += 1;
      }
    }
    return counts;
  }, [courses]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    let out = courses.filter((c) => {
      if (accessTab !== 'all' && c.access_level !== accessTab) return false;
      if (statusFilter === 'published' && !c.is_published) return false;
      if (statusFilter === 'draft' && c.is_published) return false;
      if (difficultyFilter !== 'any' && c.difficulty !== difficultyFilter) return false;
      if (hasContentOnly && (c.lesson_count ?? 0) === 0) return false;
      if (q) {
        const title = c.title.toLowerCase();
        const desc = (c.description ?? '').toLowerCase();
        if (!title.includes(q) && !desc.includes(q)) return false;
      }
      return true;
    });

    out = [...out].sort((a, b) => {
      switch (sortKey) {
        case 'title_asc':
          return a.title.localeCompare(b.title);
        case 'created_desc':
          return (b.created_at ?? '').localeCompare(a.created_at ?? '');
        case 'lessons_desc':
          return (b.lesson_count ?? 0) - (a.lesson_count ?? 0);
        case 'modules_desc':
          return (b.module_count ?? 0) - (a.module_count ?? 0);
        case 'enrollees_desc':
          return b.enrollment_count - a.enrollment_count;
        case 'updated_desc':
        default:
          return (b.updated_at ?? b.created_at ?? '').localeCompare(
            a.updated_at ?? a.created_at ?? '',
          );
      }
    });

    return out;
  }, [courses, accessTab, statusFilter, difficultyFilter, hasContentOnly, debouncedSearch, sortKey]);

  const hasAnyFilter =
    accessTab !== defaultTab ||
    statusFilter !== 'all' ||
    difficultyFilter !== 'any' ||
    hasContentOnly ||
    debouncedSearch.trim() !== '' ||
    sortKey !== 'updated_desc';

  // Sortable column header helpers: clicking cycles to that sort key, aria-sort
  // reflects current state. Only one column is "sorted" at a time.
  type SortableCol = 'title' | 'modules' | 'lessons' | 'enrollment';
  const sortForColumn: Record<SortableCol, SortKey> = {
    title: 'title_asc',
    modules: 'modules_desc',
    lessons: 'lessons_desc',
    enrollment: 'enrollees_desc',
  };
  const ariaSortFor = (col: SortableCol): 'ascending' | 'descending' | 'none' => {
    if (sortKey !== sortForColumn[col]) return 'none';
    return col === 'title' ? 'ascending' : 'descending';
  };
  const SortIcon = ({ col }: { col: SortableCol }) => {
    if (sortKey !== sortForColumn[col]) {
      return <ArrowUpDown className="w-3.5 h-3.5 opacity-50" aria-hidden="true" />;
    }
    return col === 'title' ? (
      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
    );
  };

  // Tablist keyboard handler (arrow keys + Home/End). Mirrors BookClubDetailPage.tsx:158.
  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const idx = ACCESS_TABS.indexOf(accessTab);
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % ACCESS_TABS.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + ACCESS_TABS.length) % ACCESS_TABS.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = ACCESS_TABS.length - 1;
    else return;
    e.preventDefault();
    const nextTab = ACCESS_TABS[next];
    if (!nextTab) return;
    updateParam('access', nextTab === defaultTab ? null : nextTab);
    document.getElementById(`admin-courses-tab-${nextTab}`)?.focus();
  };

  return (
    <AdminShell
      title={t('admin.adminCourses.manageCourses')}
      subtitle={t('admin.adminCourses.manageCoursesSubtitle')}
      icon={<GraduationCap className="w-8 h-8" aria-hidden="true" />}
      actions={
        <>
          <Link
            to="/staff/admin/courses/import"
            className="
              border border-lsc-rose text-lsc-rose px-5 py-3 rounded-lg
              flex items-center gap-2 font-medium
              hover:bg-lsc-rose/10 motion-safe:transition-colors
              focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2
              dark:focus:ring-offset-earth-800
              min-h-[44px]
            "
            aria-label={t('aria.adminCourses.importCourses')}
          >
            <Upload className="w-5 h-5" aria-hidden="true" />
            {t('admin.adminCourses.importAction')}
          </Link>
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
        </>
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
        <div className="space-y-4">
          {/* Access-level tabs */}
          <div
            role="tablist"
            aria-label={t('aria.adminCourses.accessLevelTabs')}
            onKeyDown={handleTabKeyDown}
            className="flex flex-wrap gap-1 bg-lsc-white dark:bg-earth-800 rounded-xl p-1 border border-lsc-border dark:border-earth-700"
          >
            {ACCESS_TABS.map((tab) => {
              const isActive = accessTab === tab;
              const labelKey =
                tab === 'all'
                  ? 'admin.adminCourses.tabAll'
                  : tab === 'patron'
                    ? 'admin.adminCourses.accessPatron'
                    : tab === 'staff'
                      ? 'admin.adminCourses.accessStaff'
                      : 'admin.adminCourses.accessAdmin';
              return (
                <button
                  key={tab}
                  id={`admin-courses-tab-${tab}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => updateParam('access', tab === defaultTab ? null : tab)}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                    motion-safe:transition-colors
                    focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-lsc-rose
                    dark:focus:ring-offset-earth-800
                    ${
                      isActive
                        ? 'bg-lsc-rose text-white'
                        : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-lsc-cream/50 dark:hover:bg-earth-700'
                    }
                  `}
                >
                  {t(labelKey)}
                  <span
                    className={`
                      inline-flex items-center justify-center min-w-[1.5rem] px-1.5 h-5
                      text-xs font-semibold rounded-full
                      ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-lsc-cream dark:bg-earth-700 text-lsc-dark/80 dark:text-lsc-cream/80'
                      }
                    `}
                    aria-hidden="true"
                  >
                    {tabCounts[tab]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Filter / sort / search toolbar */}
          <div
            className="
              bg-lsc-white dark:bg-earth-800
              border border-lsc-border dark:border-earth-700
              rounded-xl p-3 flex flex-wrap items-center gap-2
            "
          >
            <label className="relative flex-1 min-w-[200px]">
              <span className="sr-only">{t('admin.adminCourses.searchLabel')}</span>
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/50 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('admin.adminCourses.searchPlaceholder')}
                className="
                  w-full pl-9 pr-3 py-2 rounded-lg
                  bg-lsc-cream/50 dark:bg-earth-900
                  border border-lsc-border dark:border-earth-700
                  text-sm text-lsc-dark dark:text-lsc-cream
                  placeholder:text-lsc-dark/50 dark:placeholder:text-lsc-cream/40
                  focus:outline-none focus:ring-2 focus:ring-lsc-rose
                "
              />
            </label>

            <FilterChip
              label={t('admin.adminCourses.filterStatusLabel')}
              value={statusFilter}
              options={[
                { value: 'all', label: t('admin.adminCourses.filterStatusAll') },
                { value: 'published', label: t('admin.adminCourses.statusPublished') },
                { value: 'draft', label: t('admin.adminCourses.statusDraft') },
              ]}
              onChange={(v) => updateParam('status', v === 'all' ? null : v)}
            />

            <FilterChip
              label={t('admin.adminCourses.filterDifficultyLabel')}
              value={difficultyFilter}
              options={[
                { value: 'any', label: t('admin.adminCourses.filterDifficultyAny') },
                { value: 'beginner', label: t('admin.adminCourses.difficultyBeginner') },
                { value: 'intermediate', label: t('admin.adminCourses.difficultyIntermediate') },
                { value: 'advanced', label: t('admin.adminCourses.difficultyAdvanced') },
              ]}
              onChange={(v) => updateParam('difficulty', v === 'any' ? null : v)}
            />

            <label className="inline-flex items-center gap-2 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream cursor-pointer">
              <input
                type="checkbox"
                checked={hasContentOnly}
                onChange={(e) => updateParam('has_content', e.target.checked ? 'true' : null)}
                className="w-4 h-4 rounded border-lsc-border dark:border-earth-600 text-lsc-rose focus:ring-lsc-rose"
              />
              {t('admin.adminCourses.filterHideEmpty')}
            </label>

            <label className="inline-flex items-center gap-2 text-sm">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">
                {t('admin.adminCourses.sortLabel')}
              </span>
              <select
                value={sortKey}
                onChange={(e) => updateParam('sort', e.target.value === 'updated_desc' ? null : e.target.value)}
                className="
                  px-3 py-2 rounded-lg
                  bg-lsc-cream/50 dark:bg-earth-900
                  border border-lsc-border dark:border-earth-700
                  text-sm text-lsc-dark dark:text-lsc-cream
                  focus:outline-none focus:ring-2 focus:ring-lsc-rose
                "
              >
                <option value="updated_desc">{t('admin.adminCourses.sortUpdatedDesc')}</option>
                <option value="created_desc">{t('admin.adminCourses.sortCreatedDesc')}</option>
                <option value="title_asc">{t('admin.adminCourses.sortTitleAsc')}</option>
                <option value="lessons_desc">{t('admin.adminCourses.sortLessonsDesc')}</option>
                <option value="enrollees_desc">{t('admin.adminCourses.sortEnrolleesDesc')}</option>
              </select>
            </label>

            {hasAnyFilter && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="
                  inline-flex items-center gap-1 px-3 py-2 rounded-lg
                  text-sm font-medium
                  text-lsc-dark/70 dark:text-lsc-cream/70
                  hover:bg-lsc-cream/50 dark:hover:bg-earth-700
                  focus:outline-none focus:ring-2 focus:ring-lsc-rose
                "
              >
                <X className="w-4 h-4" aria-hidden="true" />
                {t('admin.adminCourses.clearFilters')}
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div
              className="
                bg-lsc-white dark:bg-earth-800
                border border-lsc-border dark:border-earth-700
                rounded-xl p-10 text-center
              "
              role="status"
              aria-live="polite"
            >
              <div className="sr-only">
                {t('admin.adminCourses.coursesMatchCount', { count: 0 })}
              </div>
              <p className="text-lsc-dark/80 dark:text-lsc-cream/80 mb-4">
                {t('admin.adminCourses.noMatchesBody')}
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="
                  inline-flex items-center gap-2
                  px-4 py-2 rounded-lg font-medium
                  bg-lsc-rose text-white
                  hover:bg-lsc-rose/90 motion-safe:transition-colors
                  focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2
                  dark:focus:ring-offset-earth-800
                  min-h-[44px]
                "
              >
                <X className="w-4 h-4" aria-hidden="true" />
                {t('admin.adminCourses.clearFilters')}
              </button>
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
              {/* Polite live region: announces filtered result count */}
              <div className="sr-only" role="status" aria-live="polite">
                {t('admin.adminCourses.coursesMatchCount', { count: filtered.length })}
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
                        aria-sort={ariaSortFor('title')}
                        className="px-6 py-4 text-left text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wider"
                      >
                        <button
                          type="button"
                          onClick={() => updateParam('sort', sortForColumn.title === 'updated_desc' ? null : sortForColumn.title)}
                          className="inline-flex items-center gap-1.5 hover:text-lsc-rose focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded"
                        >
                          {t('admin.adminCourses.columnCourse')}
                          <SortIcon col="title" />
                        </button>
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
                        aria-sort={ariaSortFor('modules')}
                        className="px-6 py-4 text-center text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wider"
                      >
                        <button
                          type="button"
                          onClick={() => updateParam('sort', sortForColumn.modules)}
                          className="inline-flex items-center gap-1.5 hover:text-lsc-rose focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded"
                        >
                          <Layers className="w-4 h-4" aria-hidden="true" />
                          {t('admin.adminCourses.columnModules')}
                          <SortIcon col="modules" />
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={ariaSortFor('lessons')}
                        className="px-6 py-4 text-center text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wider"
                      >
                        <button
                          type="button"
                          onClick={() => updateParam('sort', sortForColumn.lessons)}
                          className="inline-flex items-center gap-1.5 hover:text-lsc-rose focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded"
                        >
                          <FileText className="w-4 h-4" aria-hidden="true" />
                          {t('admin.adminCourses.columnLessons')}
                          <SortIcon col="lessons" />
                        </button>
                      </th>
                      <th
                        scope="col"
                        aria-sort={ariaSortFor('enrollment')}
                        className="px-6 py-4 text-left text-xs font-semibold text-lsc-dark/80 dark:text-lsc-cream/80 uppercase tracking-wider"
                      >
                        <button
                          type="button"
                          onClick={() => updateParam('sort', sortForColumn.enrollment)}
                          className="inline-flex items-center gap-1.5 hover:text-lsc-rose focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded"
                        >
                          <Users className="w-4 h-4" aria-hidden="true" />
                          {t('admin.adminCourses.columnEnrollment')}
                          <SortIcon col="enrollment" />
                        </button>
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
                    {filtered.map((course) => (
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
                          <StatusBadge
                            isPublished={course.is_published}
                            t={t}
                            title={course.title}
                            disabled={togglingIds.has(course.id)}
                            onToggle={() => handleTogglePublish(course)}
                          />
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

                        {/* Enrollment + progress */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <EnrollmentCell course={course} t={t} />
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
                              type="button"
                              onClick={() => setDuplicateTarget({ id: course.id, title: course.title })}
                              className="
                                inline-flex items-center justify-center
                                w-11 h-11 rounded-lg
                                text-lsc-dark/70 dark:text-lsc-cream/70
                                hover:bg-lsc-cream/50 dark:hover:bg-earth-700
                                motion-safe:transition-colors
                                focus:outline-none focus:ring-2 focus:ring-lsc-rose
                              "
                              aria-label={t('aria.adminCourses.duplicateCourse', { title: course.title })}
                            >
                              <Copy className="w-5 h-5" aria-hidden="true" />
                            </button>
                            <button
                              onClick={() =>
                                setDeleteConfirm({
                                  id: course.id,
                                  title: course.title,
                                  enrollmentCount: course.enrollment_count,
                                })
                              }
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
                {filtered.map((course) => (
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
                      <StatusBadge
                        isPublished={course.is_published}
                        t={t}
                        title={course.title}
                        disabled={togglingIds.has(course.id)}
                        onToggle={() => handleTogglePublish(course)}
                      />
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

                    {/* Row 3b: mobile enrollment line */}
                    <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      <EnrollmentMobileLine course={course} t={t} />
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
                        type="button"
                        onClick={() => setDuplicateTarget({ id: course.id, title: course.title })}
                        className="
                          inline-flex items-center justify-center
                          w-11 h-11 rounded-lg
                          text-lsc-dark/70 dark:text-lsc-cream/70
                          hover:bg-lsc-cream/50 dark:hover:bg-earth-700
                          motion-safe:transition-colors
                          focus:outline-none focus:ring-2 focus:ring-lsc-rose
                        "
                        aria-label={t('aria.adminCourses.duplicateCourse', { title: course.title })}
                      >
                        <Copy className="w-5 h-5" aria-hidden="true" />
                      </button>
                      <button
                        onClick={() =>
                          setDeleteConfirm({
                            id: course.id,
                            title: course.title,
                            enrollmentCount: course.enrollment_count,
                          })
                        }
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
        </div>
      )}

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        title={t('admin.adminCourses.deleteCourseTitle')}
        message={
          <span>
            {deleteConfirm && deleteConfirm.enrollmentCount > 0 && (
              <span className="block mb-2">
                <strong>{deleteConfirm.enrollmentCount}</strong>{' '}
                {t('admin.adminCourses.deleteWarningWithEnrollmentLead')}{' '}
                {t('admin.adminCourses.deleteWarningWithEnrollmentTail')}
              </span>
            )}
            <span className="block">
              {t('admin.adminCourses.deleteCourseMessage', {
                title: deleteConfirm?.title ?? '',
              })}
            </span>
            <span className="block mt-3 text-xs">
              {/* Archive-instead stub: focusable for keyboard discovery, disabled
                  until the lifecycle-stages spec lands. */}
              <span
                role="link"
                aria-disabled="true"
                tabIndex={0}
                title={t('admin.adminCourses.archiveComingSoon')}
                className="
                  inline-block text-lsc-dark/50 dark:text-lsc-cream/50
                  underline decoration-dotted cursor-not-allowed
                  focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded
                "
              >
                {t('admin.adminCourses.archiveInstead')}
              </span>
            </span>
          </span>
        }
        confirmText={
          deleteConfirm && deleteConfirm.enrollmentCount > 0
            ? t('admin.adminCourses.deleteAnyway')
            : t('admin.adminCourses.deleteCourseConfirm')
        }
        cancelText={t('admin.adminCourses.deleteCourseCancel')}
        confirmVariant="danger"
        loading={deleting}
        onConfirm={() => {
          if (deleteConfirm) handleDelete(deleteConfirm.id);
        }}
        onCancel={() => setDeleteConfirm(null)}
      />

      {duplicateTarget && (
        <DuplicateCourseModal
          sourceTitle={duplicateTarget.title}
          sourceId={duplicateTarget.id}
          onCancel={() => setDuplicateTarget(null)}
          onSubmit={async (newTitle) => {
            const result = await handleDuplicate(duplicateTarget.id, newTitle);
            if (result.ok) setDuplicateTarget(null);
            return result;
          }}
          t={t}
        />
      )}
    </AdminShell>
  );
}

// Desktop enrollment cell: "X/Y" plus a 5-segment progress bar and an
// "{n} in progress" sub-line. Empty courses show a single em-dash.
function EnrollmentCell({
  course,
  t,
}: {
  course: CourseListItemAdmin;
  t: (key: string, paramsOrFallback?: Record<string, unknown> | string) => string;
}) {
  if (course.enrollment_count === 0) {
    return (
      <span className="text-sm text-lsc-dark/50 dark:text-lsc-cream/50">
        {t('admin.adminCourses.enrollmentNone')}
      </span>
    );
  }
  const pct = course.enrollment_count
    ? Math.round((course.completion_count / course.enrollment_count) * 100)
    : 0;
  const filledSegments = Math.round((pct / 100) * 5);
  return (
    <div className="text-sm">
      <div className="flex items-center gap-2 text-lsc-dark dark:text-lsc-cream">
        <span className="font-medium tabular-nums">
          {course.completion_count}/{course.enrollment_count}
        </span>
        <span
          aria-hidden="true"
          className="inline-flex items-center gap-0.5"
          title={`${pct}%`}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={`
                inline-block w-1.5 h-3 rounded-sm
                ${
                  i < filledSegments
                    ? 'bg-status-success-500 dark:bg-status-success-400'
                    : 'bg-lsc-border dark:bg-earth-600'
                }
              `}
            />
          ))}
        </span>
      </div>
      <div className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5">
        {t('admin.adminCourses.enrollmentInProgress', { count: course.in_progress_count })}
      </div>
    </div>
  );
}

// Mobile single-line variant: "<icon> X enrolled · Y% complete" or em-dash.
function EnrollmentMobileLine({
  course,
  t,
}: {
  course: CourseListItemAdmin;
  t: (key: string, paramsOrFallback?: Record<string, unknown> | string) => string;
}) {
  if (course.enrollment_count === 0) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Users className="w-4 h-4" aria-hidden="true" />
        {t('admin.adminCourses.enrollmentNone')}
      </span>
    );
  }
  const pct = Math.round((course.completion_count / course.enrollment_count) * 100);
  return (
    <span className="inline-flex items-center gap-1.5">
      <Users className="w-4 h-4" aria-hidden="true" />
      {t('admin.adminCourses.enrollmentMobile', {
        enrolled: course.enrollment_count,
        percent: pct,
      })}
    </span>
  );
}

// Duplicate-course modal: focus-trapped, ESC closes (handled by FocusTrap
// + onKeyDown), submits the clone via the parent-provided handler. Client-
// side validation mirrors the backend (3-200 chars); the parent surfaces
// 422 duplicate-title errors by returning { ok: false, error }.
function DuplicateCourseModal({
  sourceTitle,
  sourceId,
  onCancel,
  onSubmit,
  t,
}: {
  sourceTitle: string;
  sourceId: number;
  onCancel: () => void;
  onSubmit: (newTitle: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  t: (key: string, paramsOrFallback?: Record<string, unknown> | string) => string;
}) {
  const [value, setValue] = useState(`${sourceTitle}${t('admin.adminCourses.duplicateNewTitleSuffix')}`);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const titleId = `duplicate-course-title-${sourceId}`;
  const descId = `duplicate-course-desc-${sourceId}`;
  const inputId = `duplicate-course-input-${sourceId}`;
  const errorId = `duplicate-course-error-${sourceId}`;
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (trimmed.length < 3 || trimmed.length > 200) {
      setError(t('admin.adminCourses.duplicateTitleLengthError'));
      inputRef.current?.focus();
      return;
    }
    setSubmitting(true);
    const result = await onSubmit(trimmed);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !submitting) onCancel();
  };

  return (
    <FocusTrap
      active
      focusTrapOptions={{
        initialFocus: () => inputRef.current,
        allowOutsideClick: false,
        escapeDeactivates: false,
        returnFocusOnDeactivate: true,
      }}
    >
      <div className="fixed inset-0 z-40" role="presentation" onKeyDown={handleKeyDown}>
        <div
          className="fixed inset-0 bg-black/50"
          aria-hidden="true"
          onClick={() => !submitting && onCancel()}
        />
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            className="bg-lsc-white dark:bg-earth-800 rounded-xl max-w-[calc(100vw-2rem)] sm:max-w-md w-full shadow-lg"
          >
            <form onSubmit={handleSubmit} noValidate>
              <div className="p-4 sm:p-6 space-y-4">
                <h2
                  id={titleId}
                  className="font-serif text-lg font-bold text-lsc-dark dark:text-lsc-cream"
                >
                  {t('admin.adminCourses.duplicateModalTitle')}
                </h2>
                <p id={descId} className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                  {t('admin.adminCourses.duplicateModalBody', { title: sourceTitle })}
                </p>
                <div>
                  <label
                    htmlFor={inputId}
                    className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-1"
                  >
                    {t('admin.adminCourses.duplicateNewTitleLabel')}
                  </label>
                  <input
                    ref={inputRef}
                    id={inputId}
                    type="text"
                    value={value}
                    onChange={(e) => {
                      setValue(e.target.value);
                      if (error) setError(null);
                    }}
                    minLength={3}
                    maxLength={200}
                    aria-invalid={!!error}
                    aria-describedby={error ? errorId : undefined}
                    aria-label={t('aria.adminCourses.duplicateNewTitleField')}
                    className={`
                      w-full px-3 py-2 rounded-lg
                      bg-lsc-cream/50 dark:bg-earth-900
                      border text-sm text-lsc-dark dark:text-lsc-cream
                      focus:outline-none focus:ring-2 focus:ring-lsc-rose
                      ${error ? 'border-status-danger-500' : 'border-lsc-border dark:border-earth-700'}
                    `}
                  />
                  {error && (
                    <p
                      id={errorId}
                      role="alert"
                      className="mt-1 text-xs text-status-danger-600 dark:text-status-danger-400"
                    >
                      {error}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col-reverse sm:flex-row gap-3 p-4 sm:p-6 border-t border-lsc-border dark:border-earth-700">
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={submitting}
                  className="
                    flex-1 px-4 py-2.5 sm:py-2 rounded-lg
                    border border-lsc-border dark:border-earth-700
                    text-lsc-dark dark:text-lsc-cream
                    hover:bg-lsc-cream/50 dark:hover:bg-earth-700
                    motion-safe:transition-colors
                    disabled:opacity-50 disabled:cursor-not-allowed font-medium
                  "
                >
                  {t('admin.adminCourses.duplicateCancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="
                    flex-1 px-4 py-2.5 sm:py-2 rounded-lg
                    bg-lsc-rose text-white hover:bg-lsc-rose/90
                    motion-safe:transition-colors
                    disabled:opacity-50 disabled:cursor-not-allowed font-medium
                  "
                >
                  {submitting ? (
                    <Loader2 className="w-5 h-5 motion-safe:animate-spin mx-auto" aria-hidden="true" />
                  ) : (
                    t('admin.adminCourses.duplicateSubmit')
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </FocusTrap>
  );
}

// Small select-style chip used for status + difficulty filters.
function FilterChip<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <span className="text-lsc-dark/70 dark:text-lsc-cream/70">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="
          px-3 py-2 rounded-lg
          bg-lsc-cream/50 dark:bg-earth-900
          border border-lsc-border dark:border-earth-700
          text-sm text-lsc-dark dark:text-lsc-cream
          focus:outline-none focus:ring-2 focus:ring-lsc-rose
        "
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
