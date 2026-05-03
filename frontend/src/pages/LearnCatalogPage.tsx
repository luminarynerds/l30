import * as Sentry from "@sentry/browser"
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Users, Search, GraduationCap, Briefcase, Shield, Filter, X, Zap, BarChart3, Video, FileText, HelpCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { CourseThumbnail } from '../components/training';
import api from '../api/api';
import { ExternalResourcesSection } from '../components/training';
import { API_BASE } from '@/api/types'
import { t } from '@/i18n'

interface Course {
  id: number;
  title: string;
  thumbnail_url?: string | null;
  description: string;
  access_level: 'patron' | 'staff' | 'admin';
  estimated_minutes: number | null;
  module_count: number;
  lesson_count: number;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  primary_content_type?: 'article' | 'video' | 'quiz' | 'mixed';
}

interface LessonSearchResult {
  lesson_id: number;
  lesson_title: string;
  course_id: number;
  course_title: string;
  module_title: string;
  snippet: string;
  lesson_type: string;
}

type DifficultyFilter = 'all' | 'beginner' | 'intermediate' | 'advanced';
type TimeFilter = 'all' | 'short' | 'medium' | 'long';
type ContentTypeFilter = 'all' | 'article' | 'video' | 'quiz' | 'mixed';

const ACCESS_BADGES = {
  patron: { label: 'Public', icon: Users, color: 'bg-earth-100 text-lsc-orange dark:bg-earth-800/30 dark:text-lsc-orange-light' },
  staff: { label: 'Staff Only', icon: Briefcase, color: 'bg-lsc-cream text-lsc-orange dark:bg-lsc-dark/30 dark:text-lsc-orange-light' },
  admin: { label: 'Admin Only', icon: Shield, color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
};

const DIFFICULTY_OPTIONS: { value: DifficultyFilter; label: string; icon: typeof Zap }[] = [
  { value: 'all', label: 'All Levels', icon: BarChart3 },
  { value: 'beginner', label: 'Beginner', icon: Zap },
  { value: 'intermediate', label: 'Intermediate', icon: BarChart3 },
  { value: 'advanced', label: 'Advanced', icon: BarChart3 },
];

const TIME_OPTIONS: { value: TimeFilter; label: string; range: string }[] = [
  { value: 'all', label: 'Any Duration', range: '' },
  { value: 'short', label: 'Quick (< 30 min)', range: '< 30 min' },
  { value: 'medium', label: 'Medium (30-60 min)', range: '30-60 min' },
  { value: 'long', label: 'In-depth (60+ min)', range: '60+ min' },
];

const CONTENT_TYPE_OPTIONS: { value: ContentTypeFilter; label: string; icon: typeof Video }[] = [
  { value: 'all', label: 'All Types', icon: BookOpen },
  { value: 'video', label: 'Video-focused', icon: Video },
  { value: 'article', label: 'Reading-focused', icon: FileText },
  { value: 'quiz', label: 'Quiz-based', icon: HelpCircle },
];

export default function LearnCatalogPage() {
  const { isAuthenticated } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchLessonContent, setSearchLessonContent] = useState(false);
  const [lessonResults, setLessonResults] = useState<LessonSearchResult[]>([]);
  const [lessonSearchLoading, setLessonSearchLoading] = useState(false);
  const [lessonSearchTotal, setLessonSearchTotal] = useState(0);
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const [showFilters, setShowFilters] = useState(false);
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [contentTypeFilter, setContentTypeFilter] = useState<ContentTypeFilter>('all');
  const [_error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get(`${API_BASE}/learning/courses`).then(setCourses).catch((err) => {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      setError('Unable to load courses. Please try again later.');
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!searchLessonContent || !debouncedSearchTerm || debouncedSearchTerm.length < 2) {
      setLessonResults([]);
      setLessonSearchTotal(0);
      return;
    }
    setLessonSearchLoading(true);
    api.get(`${API_BASE}/learning/search`, { params: { q: debouncedSearchTerm, limit: 20 } })
      .then((data: { results: LessonSearchResult[]; total: number }) => {
        setLessonResults(data.results);
        setLessonSearchTotal(data.total);
      })
      .catch((err) => {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
        setLessonResults([]);
      })
      .finally(() => setLessonSearchLoading(false));
  }, [debouncedSearchTerm, searchLessonContent]);

  const filteredCourses = courses.filter(c => {
    const matchesSearch = c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDifficulty = difficultyFilter === 'all' || c.difficulty === difficultyFilter;
    let matchesTime = true;
    if (timeFilter !== 'all' && c.estimated_minutes !== null) {
      switch (timeFilter) {
        case 'short': matchesTime = c.estimated_minutes < 30; break;
        case 'medium': matchesTime = c.estimated_minutes >= 30 && c.estimated_minutes <= 60; break;
        case 'long': matchesTime = c.estimated_minutes > 60; break;
      }
    } else if (timeFilter !== 'all' && c.estimated_minutes === null) {
      matchesTime = false;
    }
    const matchesContentType = contentTypeFilter === 'all' || c.primary_content_type === contentTypeFilter;
    return matchesSearch && matchesDifficulty && matchesTime && matchesContentType;
  });

  const activeFilterCount = [difficultyFilter !== 'all', timeFilter !== 'all', contentTypeFilter !== 'all'].filter(Boolean).length;

  const clearFilters = () => {
    setDifficultyFilter('all');
    setTimeFilter('all');
    setContentTypeFilter('all');
  };

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Course Catalog</h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Explore our neurodivergent-friendly courses with flexible pacing and multiple formats.</p>
        </div>

        {!isAuthenticated && (
          <div className="bg-lsc-orange/10 dark:bg-lsc-orange/20 border border-lsc-orange/30 rounded-xl p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <GraduationCap aria-hidden="true" className="w-8 h-8 text-lsc-orange flex-shrink-0" />
              <p className="text-lsc-dark dark:text-lsc-cream">
                <span className="font-medium">Ready to start learning?</span>{' '}
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Register for free to enroll in courses and track your progress.</span>
              </p>
            </div>
            <Link to="/account" className="inline-flex items-center gap-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white px-5 py-2 rounded-xl font-medium whitespace-nowrap">Sign Up Free</Link>
          </div>
        )}

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-md p-4 mb-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
              <input type="text" placeholder={searchLessonContent ? "Search lesson content..." : t('placeholder.learnCatalog.searchCourses')} aria-label={searchLessonContent ? "Search lesson content" : t('aria.learnCatalog.searchCourses')} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream" />
            </div>
            <button onClick={() => setShowFilters(!showFilters)} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-colors ${showFilters || activeFilterCount > 0 ? 'bg-lsc-orange text-white' : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/80'}`} aria-expanded={showFilters} aria-label={`Filters${activeFilterCount > 0 ? ` (${activeFilterCount} active)` : ''}`}>
              <Filter className="w-5 h-5" />
              <span className="hidden sm:inline">Filters</span>
              {activeFilterCount > 0 && (<span className="inline-flex items-center justify-center w-5 h-5 text-xs font-bold bg-lsc-white dark:bg-earth-800 text-lsc-orange rounded-full">{activeFilterCount}</span>)}
            </button>
          </div>
          <div className="flex items-center gap-2 mt-3 px-1">
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={searchLessonContent} onChange={e => setSearchLessonContent(e.target.checked)} className="sr-only peer" aria-label="Search lesson content" />
              <div className="w-9 h-5 bg-lsc-border dark:bg-earth-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-lsc-orange/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-lsc-orange"></div>
            </label>
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Search lesson content</span>
          </div>
        </div>

        {searchLessonContent && debouncedSearchTerm.length >= 2 && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-md p-4 mb-4">
            {lessonSearchLoading ? (
              <div className="flex items-center gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                <div className="w-4 h-4 border-2 border-lsc-orange border-t-transparent rounded-full motion-safe:animate-spin"></div>
                Searching...
              </div>
            ) : lessonResults.length === 0 ? (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">No lesson content matches for &ldquo;{debouncedSearchTerm}&rdquo;</p>
            ) : (
              <>
                <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">{lessonSearchTotal} lesson{lessonSearchTotal !== 1 ? 's' : ''} found</p>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {lessonResults.map(r => (
                    <Link key={r.lesson_id} to={`/learn/course/${r.course_id}?lesson=${r.lesson_id}`} className="block p-3 rounded-lg border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{r.lesson_title}</p>
                          <p className="text-xs text-lsc-dark/60 dark:text-lsc-cream/60 mt-0.5">{r.course_title} &rsaquo; {r.module_title}</p>
                        </div>
                        <span className="shrink-0 text-xs px-2 py-0.5 rounded-full bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 capitalize">{r.lesson_type}</span>
                      </div>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1.5 line-clamp-2">{r.snippet}</p>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {showFilters && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-md p-5 mb-4 border border-lsc-border dark:border-earth-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream">Filter Courses</h3>
              {activeFilterCount > 0 && (<button onClick={clearFilters} className="inline-flex items-center gap-1 text-sm text-lsc-orange hover:text-lsc-orange/80"><X className="w-4 h-4" />Clear all</button>)}
            </div>
            <div className="grid sm:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">Difficulty Level</label>
                <div className="space-y-2">
                  {DIFFICULTY_OPTIONS.map(option => (<button key={option.value} onClick={() => setDifficultyFilter(option.value)} className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${difficultyFilter === option.value ? 'bg-lsc-orange text-white' : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/80'}`}><option.icon className="w-4 h-4" />{option.label}</button>))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">Duration</label>
                <div className="space-y-2">
                  {TIME_OPTIONS.map(option => (<button key={option.value} onClick={() => setTimeFilter(option.value)} className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${timeFilter === option.value ? 'bg-lsc-orange text-white' : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/80'}`}><Clock className="w-4 h-4" />{option.label}</button>))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">Content Type</label>
                <div className="space-y-2">
                  {CONTENT_TYPE_OPTIONS.map(option => (<button key={option.value} onClick={() => setContentTypeFilter(option.value)} className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${contentTypeFilter === option.value ? 'bg-lsc-orange text-white' : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/80'}`}><option.icon className="w-4 h-4" />{option.label}</button>))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeFilterCount > 0 && !showFilters && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">Active filters:</span>
            {difficultyFilter !== 'all' && (<span className="inline-flex items-center gap-1 px-3 py-1 bg-lsc-orange/10 text-lsc-orange rounded-full text-sm">{DIFFICULTY_OPTIONS.find(o => o.value === difficultyFilter)?.label}<button onClick={() => setDifficultyFilter('all')} aria-label={t('aria.learnCatalog.removeDifficultyFilter')}><X className="w-3 h-3" /></button></span>)}
            {timeFilter !== 'all' && (<span className="inline-flex items-center gap-1 px-3 py-1 bg-lsc-orange/10 text-lsc-orange rounded-full text-sm">{TIME_OPTIONS.find(o => o.value === timeFilter)?.label}<button onClick={() => setTimeFilter('all')} aria-label={t('aria.learnCatalog.removeTimeFilter')}><X className="w-3 h-3" /></button></span>)}
            {contentTypeFilter !== 'all' && (<span className="inline-flex items-center gap-1 px-3 py-1 bg-lsc-orange/10 text-lsc-orange rounded-full text-sm">{CONTENT_TYPE_OPTIONS.find(o => o.value === contentTypeFilter)?.label}<button onClick={() => setContentTypeFilter('all')} aria-label={t('aria.learnCatalog.removeContentTypeFilter')}><X className="w-3 h-3" /></button></span>)}
          </div>
        )}

        {!loading && (
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{filteredCourses.length} {filteredCourses.length === 1 ? 'course' : 'courses'} found{activeFilterCount > 0 && ` (filtered from ${courses.length})`}</p>
          </div>
        )}

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">{[1,2,3].map(i => <div key={i} className="motion-safe:animate-pulse bg-lsc-white dark:bg-earth-800 rounded-xl h-72"></div>)}</div>
        ) : filteredCourses.length === 0 ? (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg p-12 text-center">
            <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-dark/70 dark:text-lsc-cream/70 mb-4" />
            <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">No courses found</h2>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">Try adjusting your filters or search term.</p>
            {activeFilterCount > 0 && (<button onClick={clearFilters} className="text-lsc-orange hover:underline">Clear all filters</button>)}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map(course => {
              const badge = ACCESS_BADGES[course.access_level];
              const BadgeIcon = badge.icon;
              const difficultyColors = { beginner: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300', intermediate: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300', advanced: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' };
              return (
                <Link key={course.id} to={`/learn/course/${course.id}`} className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-md hover:shadow-lg hover:-translate-y-1 transition-all overflow-hidden group">
                  <div className="relative"><CourseThumbnail title={course.title} {...(course.thumbnail_url ? { thumbnailUrl: course.thumbnail_url } : {})} className="w-full" />
                    <div className={`absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${badge.color}`}><BadgeIcon aria-hidden="true" className="w-3 h-3" />{badge.label}</div>
                    {course.difficulty && (<div className={`absolute bottom-3 left-3 px-2 py-1 rounded-full text-xs font-medium capitalize ${difficultyColors[course.difficulty]}`}>{course.difficulty}</div>)}
                  </div>
                  <div className="p-5">
                    <h3 className="font-serif font-bold text-lg text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange dark:text-lsc-orange-light">{course.title}</h3>
                    <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2 line-clamp-2" title={course.description}>{course.description}</p>
                    <div className="mt-4 flex items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      <span className="flex items-center gap-1"><BookOpen aria-hidden="true" className="w-4 h-4" />{course.lesson_count} lessons</span>
                      {course.estimated_minutes && <span className="flex items-center gap-1"><Clock aria-hidden="true" className="w-4 h-4" />{course.estimated_minutes} min</span>}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {!loading && filteredCourses.length > 0 && (<div className="my-12 border-t border-lsc-border dark:border-earth-700"></div>)}

        {!loading && (<ExternalResourcesSection showFilters={true} featuredOnly={false} maxResources={20} showTitle={true} />)}
      </div>
    </div>
  );
}
