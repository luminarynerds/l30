/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from "@/lib/sentry-lazy"
import { useEffect, useState, useCallback, useMemo, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
  Search,
  X,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from 'lucide-react';
import {
  getAllCoursesAdmin,
  deleteCourse,
  type Course,
} from '@/api/domains/learning/courses-api';
import ConfirmDialog from '../components/ConfirmDialog';
import { AdminShell } from '../components/shells';
import { useTranslation } from '@/i18n';
import { useAuth } from '../contexts/AuthContext';
import { useDebounce } from '../hooks/useDebounce';

// PR #845 added enrollment_count/completion_count/in_progress_count/last_activity_at
// to the admin course list response, but the typed client still returns Course[].
// TODO(courses-api): expose an AdminCourseListItem type from courses-api.ts and
// drop this local alias.
type AdminCourseRow = Course & {
  enrollment_count?: number;
  completion_count?: number;
  in_progress_count?: number;
  last_activity_at?: string | null;
  updated_at?: string | null;
};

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
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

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

    const getEnrollees = (c: Course) => (c as AdminCourseRow).enrollment_count ?? 0;
    const getUpdated = (c: Course) => (c as AdminCourseRow).updated_at ?? c.created_at;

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
          return getEnrollees(b) - getEnrollees(a);
        case 'updated_desc':
        default:
          return (getUpdated(b) ?? '').localeCompare(getUpdated(a) ?? '');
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
  const sortForColumn: Record<'title' | 'modules' | 'lessons', SortKey> = {
    title: 'title_asc',
    modules: 'modules_desc',
    lessons: 'lessons_desc',
  };
  const ariaSortFor = (col: 'title' | 'modules' | 'lessons'): 'ascending' | 'descending' | 'none' => {
    if (sortKey !== sortForColumn[col]) return 'none';
    return col === 'title' ? 'ascending' : 'descending';
  };
  const SortIcon = ({ col }: { col: 'title' | 'modules' | 'lessons' }) => {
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
