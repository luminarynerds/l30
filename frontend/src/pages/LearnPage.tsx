import * as Sentry from "@sentry/browser"
import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, GraduationCap, CheckCircle, ChevronRight, Award, Sparkles, Settings, Search, Clock, History, Compass, TrendingUp, BarChart3, Play, Zap, Coffee, Target, Lightbulb, Star, Shuffle, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/PreferencesContext';
import api from '../api/api';
import { logger } from '@/utils/logger';
import { UserStatsCard, GentleProgress, CourseThumbnail } from '../components/training';
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'

interface EnrolledCourse {
  course: { id: number; title: string; description: string; estimated_minutes: number | null; difficulty?: string; };
  enrollment: { id: number; enrolled_at: string; completed_at: string | null; };
  progress_percentage: number;
  completed_lessons: number;
  total_lessons: number;
}

interface RecentlyViewedCourse {
  id: number;
  title: string;
  viewedAt: string;
}

interface RecommendedCourse {
  id: number;
  title: string;
  description: string;
  difficulty?: string;
  estimated_minutes: number | null;
  reason: string;
}

interface LearningPath {
  id: number;
  title: string;
  description: string | null;
  total_courses: number;
  progress?: number;
  is_enrolled?: boolean;
}

interface LastLesson {
  lessonId: number;
  lessonTitle: string;
  courseId: number;
  courseTitle: string;
  viewedAt: string;
}

// Recently viewed courses and last lesson tracking
// Uses localStorage as offline cache; will sync to backend when
// POST ${API_BASE}/learning/courses/{id}/view and GET ${API_BASE}/learning/my-recent-courses
// endpoints are available.
const RECENTLY_VIEWED_KEY = 'lsc_recently_viewed_courses';
const LAST_LESSON_KEY = 'lsc_last_lesson';

const getRecentlyViewedFromStorage = (): RecentlyViewedCourse[] => {
  try {
    const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch { return []; }
};

export const getRecentlyViewed = async (): Promise<RecentlyViewedCourse[]> => {
  try {
    return await api.get<RecentlyViewedCourse[]>(`${API_BASE}/learning/my-recent-courses`);
  } catch {}
  return getRecentlyViewedFromStorage();
};

export const addToRecentlyViewed = async (course: { id: number; title: string }) => {
  // Always update localStorage for offline access
  const recent = getRecentlyViewedFromStorage().filter(c => c.id !== course.id);
  recent.unshift({ id: course.id, title: course.title, viewedAt: new Date().toISOString() });
  localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(recent.slice(0, 5)));
  try { await api.post(`${API_BASE}/learning/courses/${course.id}/view`); } catch {}
};

// Last lesson tracking for quick resume
export const getLastLesson = async (): Promise<LastLesson | null> => {
  try {
    const stored = localStorage.getItem(LAST_LESSON_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch { return null; }
};

export const setLastLesson = async (lesson: LastLesson) => {
  localStorage.setItem(LAST_LESSON_KEY, JSON.stringify(lesson));
  try {
    await api.put(`${API_BASE}/learning/lessons/${lesson.lessonId}/position`, { position: lesson.position || 0 });
  } catch {}
};

// Daily learning tips
const LEARNING_TIPS = [
  { tip: "Take breaks every 25 minutes to help information stick better.", icon: Coffee },
  { tip: "Try explaining what you learned to someone else - it deepens understanding.", icon: Lightbulb },
  { tip: "It's okay to revisit lessons. Repetition strengthens memory.", icon: RefreshCw },
  { tip: "Learning at your own pace is more effective than rushing through.", icon: Clock },
  { tip: "Celebrate small wins - every lesson completed is progress!", icon: Star },
  { tip: "If you're feeling stuck, try a different content format like audio or visual.", icon: Shuffle },
  { tip: "Connect new concepts to things you already know.", icon: Target },
  { tip: "Your brain processes information while you sleep. Rest matters!", icon: Zap },
];

const getDailyTip = () => {
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  return LEARNING_TIPS[dayOfYear % LEARNING_TIPS.length];
};

// Motivational messages based on progress
const getMotivationalMessage = (completedLessons: number, _totalLessons: number, completedCourses: number): string => {
  if (completedCourses >= 5) return "You're becoming a learning champion! 🏆";
  if (completedCourses >= 3) return "Three courses complete! You're on a roll!";
  if (completedCourses >= 1) return "First course done! That's a big milestone!";
  if (completedLessons >= 10) return "10+ lessons completed! Keep up the momentum!";
  if (completedLessons >= 5) return "You're making great progress!";
  if (completedLessons >= 1) return "You've started your journey. Every step counts!";
  return "Ready to begin? Pick a course that sparks your curiosity!";
};

export default function LearnPage() {
  const { t } = useTranslation()
  const { user, isAuthenticated } = useAuth();
  const { preferences } = usePreferences();
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
  const [allCourses, setAllCourses] = useState<RecommendedCourse[]>([]);
  const [learningPaths, setLearningPaths] = useState<LearningPath[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedCourse[]>([]);
  const [lastLesson, setLastLessonState] = useState<LastLesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const dailyTip = useMemo(() => getDailyTip(), []);

  useEffect(() => {
    // Load recently viewed and last lesson (localStorage now, API when available)
    getRecentlyViewed().then(setRecentlyViewed);
    getLastLesson().then(setLastLessonState);

    // Fetch courses and learning paths (public endpoint)
    const fetchPromises: Promise<unknown>[] = [
      api.get(`${API_BASE}/learning/courses`).catch((error) => {
        logger.error('Failed to fetch learning courses:', error);
        return [];
      }),
      api.get(`${API_BASE}/learning-paths`).catch((error) => {
        logger.error('Failed to fetch learning paths:', error);
        return [];
      }),
    ];

    // Only fetch enrolled courses for authenticated users
    if (isAuthenticated) {
      fetchPromises.push(api.get(`${API_BASE}/learning/my-courses`).catch((error) => {
        logger.error('Failed to fetch enrolled courses:', error);
        return [];
      }));
    }

    Promise.all(fetchPromises).then(([courses, paths, enrolled]) => {
      setAllCourses(courses);
      setLearningPaths(paths);
      if (enrolled) {
        setEnrolledCourses(enrolled);
      }
    }).catch((err) => {
      Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
      setError('Unable to load learning data. Please try again later.');
    }).finally(() => setLoading(false));
  }, [isAuthenticated]);

  // Generate recommendations based on completed courses
  const recommendations = useMemo(() => {
    const completedIds = new Set(enrolledCourses.filter(e => e.enrollment.completed_at).map(e => e.course.id));
    const enrolledIds = new Set(enrolledCourses.map(e => e.course.id));
    const completedDifficulties = new Set(
      enrolledCourses.filter(e => e.enrollment.completed_at && e.course.difficulty).map(e => e.course.difficulty)
    );

    return allCourses
      .filter(c => !enrolledIds.has(c.id))
      .map(c => {
        let reason = 'Popular course';
        if (completedDifficulties.has('beginner') && c.difficulty === 'intermediate') {
          reason = 'Ready for the next level';
        } else if (completedDifficulties.has('intermediate') && c.difficulty === 'advanced') {
          reason = 'Challenge yourself';
        } else if (completedIds.size === 0) {
          reason = 'Great for beginners';
        }
        return { ...c, reason };
      })
      .slice(0, 3);
  }, [enrolledCourses, allCourses]);

  // Filter enrolled courses by search
  const filteredEnrolled = useMemo(() => {
    if (!searchTerm) return enrolledCourses;
    const term = searchTerm.toLowerCase();
    return enrolledCourses.filter(e =>
      e.course.title.toLowerCase().includes(term) ||
      e.course.description?.toLowerCase().includes(term)
    );
  }, [enrolledCourses, searchTerm]);

  // "Got X minutes?" - time-based course suggestions
  const quickPicks = useMemo(() => {
    const enrolledIds = new Set(enrolledCourses.map(e => e.course.id));
    const availableCourses = allCourses.filter(c => !enrolledIds.has(c.id) && c.estimated_minutes);

    return {
      fiveMin: availableCourses.filter(c => c.estimated_minutes && c.estimated_minutes <= 10).slice(0, 2),
      fifteenMin: availableCourses.filter(c => c.estimated_minutes && c.estimated_minutes > 10 && c.estimated_minutes <= 20).slice(0, 2),
      thirtyMin: availableCourses.filter(c => c.estimated_minutes && c.estimated_minutes > 20 && c.estimated_minutes <= 35).slice(0, 2),
    };
  }, [enrolledCourses, allCourses]);

  // Dynamic course collections based on available courses
  const courseCollections = useMemo(() => {
    const enrolledIds = new Set(enrolledCourses.map(e => e.course.id));
    const available = allCourses.filter(c => !enrolledIds.has(c.id));

    return [
      {
        id: 'quick-wins',
        title: 'Quick Wins',
        description: t('learn.completeInUnderMinutes'),
        icon: Zap,
        courses: available.filter(c => c.estimated_minutes && c.estimated_minutes <= 30).slice(0, 3),
      },
      {
        id: 'getting-started',
        title: 'Getting Started',
        description: 'Perfect for beginners',
        icon: Target,
        courses: available.filter(c => c.difficulty === 'beginner').slice(0, 3),
      },
      {
        id: 'level-up',
        title: 'Level Up',
        description: t('learn.readyForAChallenge'),
        icon: TrendingUp,
        courses: available.filter(c => c.difficulty === 'intermediate' || c.difficulty === 'advanced').slice(0, 3),
      },
    ].filter(collection => collection.courses.length > 0);
  }, [enrolledCourses, allCourses]);

  // Motivational message
  const motivationalMessage = useMemo(() => {
    const completedCourses = enrolledCourses.filter(e => e.enrollment.completed_at).length;
    const completedLessons = enrolledCourses.reduce((sum, c) => sum + c.completed_lessons, 0);
    const totalLessons = enrolledCourses.reduce((sum, c) => sum + c.total_lessons, 0);
    return getMotivationalMessage(completedLessons, totalLessons, completedCourses);
  }, [enrolledCourses]);

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-cream dark:bg-brand-dark py-12 px-4">
        <div className="max-w-6xl mx-auto motion-safe:animate-pulse">
          <div className="h-8 bg-brand-cream dark:bg-brand-surface rounded w-48 mb-6" />
        </div>
      </div>
    );
  }

  const inProgress = filteredEnrolled.filter(c => !c.enrollment.completed_at);
  const completed = filteredEnrolled.filter(c => c.enrollment.completed_at);
  const totalLessons = enrolledCourses.reduce((sum, c) => sum + c.total_lessons, 0);
  const completedLessons = enrolledCourses.reduce((sum, c) => sum + c.completed_lessons, 0);

  return (
    <main className="min-h-screen bg-brand-cream dark:bg-brand-dark py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            {isAuthenticated ? (
              <>
                <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                  Welcome back, {user?.first_name}
                </h1>
                <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">{t('learn.continueYourLearningJourney')}</p>
              </>
            ) : (
              <>
                <h1 className="text-3xl font-serif font-bold text-brand-dark dark:text-brand-cream">
                  Library Learning Center
                </h1>
                <p className="text-brand-dark/70 dark:text-brand-cream/80 mt-1">
                  Free courses designed with your learning style in mind
                </p>
              </>
            )}
          </div>
          <div className="flex gap-3">
            {isAuthenticated ? (
              <Link
                to="/account"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream rounded-xl font-medium hover:bg-brand-cream dark:hover:bg-brand-surface/90"
              >
                <Settings aria-hidden="true" className="w-5 h-5" />
                <span className="hidden sm:inline">Settings</span>
              </Link>
            ) : (
              <Link
                to="/account"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream rounded-xl font-medium hover:bg-brand-cream dark:hover:bg-brand-surface/90"
              >
                <GraduationCap aria-hidden="true" className="w-5 h-5" />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
            )}
            <Link
              to="/learn/catalog"
              className="inline-flex items-center gap-2 bg-brand-accent hover:bg-brand-accent/90 text-white px-6 py-2.5 rounded-xl font-medium"
            >
              <Sparkles aria-hidden="true" className="w-5 h-5" />
              Browse Courses
            </Link>
          </div>
        </div>

        {/* Quick Resume Banner */}
        {lastLesson && !searchTerm && (
          <Link
            to={`/learn/lesson/${lastLesson.lessonId}`}
            className="block mb-6 bg-gradient-to-r from-brand-accent/10 to-brand-surface/10 dark:from-brand-accent/20 dark:to-brand-surface/20 rounded-xl border border-brand-accent/30 dark:border-brand-accent/40 p-4 hover:border-brand-accent dark:hover:border-brand-accent transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-brand-accent/20 dark:bg-brand-accent/30 flex items-center justify-center flex-shrink-0 group-hover:bg-brand-accent/30 transition-colors">
                <Play aria-hidden="true" className="w-5 h-5 text-brand-accent ml-0.5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">{t('learn.pickUpWhereYouLeft')}</p>
                <h3 className="font-medium text-brand-dark dark:text-brand-cream truncate">{lastLesson.lessonTitle}</h3>
                <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70 truncate">from {lastLesson.courseTitle}</p>
              </div>
              <div className="flex-shrink-0">
                <span className="inline-flex items-center gap-1 px-4 py-2 bg-brand-accent text-white rounded-xl font-medium text-sm group-hover:bg-brand-accent/90">
                  Resume <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          </Link>
        )}

        {/* "Got X minutes?" Quick Picks */}
        {!searchTerm && (quickPicks.fiveMin.length > 0 || quickPicks.fifteenMin.length > 0 || quickPicks.thirtyMin.length > 0) && (
          <div className="mb-6">
            <h2 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
              <Clock aria-hidden="true" className="w-5 h-5 text-brand-accent" />
              Got a few minutes?
            </h2>
            <div className="flex flex-wrap gap-2">
              {quickPicks.fiveMin.length > 0 && (
                <Link
                  to={`/learn/course/${quickPicks.fiveMin[0]!.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-xl hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors border border-green-200 dark:border-green-800"
                >
                  <Zap className="w-4 h-4" />
                  <span className="font-medium">~10 min</span>
                  <span className="text-green-600 dark:text-green-300 truncate max-w-32">{quickPicks.fiveMin[0]!.title}</span>
                </Link>
              )}
              {quickPicks.fifteenMin.length > 0 && (
                <Link
                  to={`/learn/course/${quickPicks.fifteenMin[0]!.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors border border-blue-200 dark:border-blue-800"
                >
                  <Coffee className="w-4 h-4" />
                  <span className="font-medium">~15 min</span>
                  <span className="text-blue-600 dark:text-blue-300 truncate max-w-32">{quickPicks.fifteenMin[0]!.title}</span>
                </Link>
              )}
              {quickPicks.thirtyMin.length > 0 && (
                <Link
                  to={`/learn/course/${quickPicks.thirtyMin[0]!.id}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 rounded-xl hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors border border-purple-200 dark:border-purple-800"
                >
                  <Target className="w-4 h-4" />
                  <span className="font-medium">~30 min</span>
                  <span className="text-purple-600 dark:text-purple-300 truncate max-w-32">{quickPicks.thirtyMin[0]!.title}</span>
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Search Bar */}
        {enrolledCourses.length > 0 && (
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 p-4 mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" />
              <input
                type="text"
                placeholder="Search your courses..."
                aria-label={t('learn.searchYourEnrolledCourses')}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream placeholder:text-brand-dark/70 dark:placeholder:text-brand-cream/60"
              />
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Gentle Progress */}
            {enrolledCourses.length > 0 && (
              <GentleProgress completed={completedLessons} total={totalLessons} showPercentage />
            )}

            {/* Recently Viewed */}
            {recentlyViewed.length > 0 && !searchTerm && (
              <div>
                <h2 className="text-lg font-serif font-bold text-brand-dark dark:text-brand-cream mb-3 flex items-center gap-2">
                  <History aria-hidden="true" className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" />
                  Recently Viewed
                </h2>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {recentlyViewed.map(course => (
                    <Link
                      key={course.id}
                      to={`/learn/course/${course.id}`}
                      className="flex-shrink-0 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-lg px-4 py-3 hover:border-brand-accent dark:hover:border-brand-accent transition-colors"
                    >
                      <span className="text-sm font-medium text-brand-dark dark:text-brand-cream whitespace-nowrap">{course.title}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* In Progress */}
            {inProgress.length > 0 && (
              <div>
                <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
                  Continue Learning
                </h2>
                <div className="space-y-4">
                  {inProgress.map(({ course, progress_percentage, completed_lessons, total_lessons }) => (
                    <Link 
                      key={course.id} 
                      to={`/learn/course/${course.id}`}
                      className="block bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 overflow-hidden hover:shadow-md transition-shadow"
                    >
                      <div className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <h3 className="font-serif font-bold text-brand-dark dark:text-brand-cream mb-1">{course.title}</h3>
                            <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 line-clamp-2">{course.description}</p>
                          </div>
                          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-brand-cream dark:bg-brand-dark/30 flex items-center justify-center">
                            <span className="text-lg font-bold text-brand-accent dark:text-brand-accent-light">{Math.round(progress_percentage)}%</span>
                          </div>
                        </div>
                        <div className="mt-4">
                          <div className="flex justify-between text-xs text-brand-dark/70 dark:text-brand-cream/80 mb-1">
                            <span>{completed_lessons} of {total_lessons} lessons</span>
                            {course.estimated_minutes && <span>~{course.estimated_minutes} min total</span>}
                          </div>
                          <div className="h-2 bg-brand-cream dark:bg-brand-surface rounded-full overflow-hidden">
                            <div className="h-full bg-brand-accent rounded-full transition-all" style={{ width: `${progress_percentage}%` }} />
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Completed */}
            {completed.length > 0 && (
              <div>
                <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                  <CheckCircle aria-hidden="true" className="w-5 h-5 text-brand-accent" />
                  Completed
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {completed.map(({ course }) => (
                    <Link 
                      key={course.id} 
                      to={`/learn/course/${course.id}`}
                      className="flex items-center gap-4 p-4 bg-brand-cream dark:bg-brand-surface/20 rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface/30 transition-colors"
                    >
                      <Award aria-hidden="true" className="w-8 h-8 text-brand-accent dark:text-brand-accent-light" />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-brand-dark dark:text-earth-300 truncate">{course.title}</h3>
                        <p className="text-xs text-brand-accent dark:text-brand-accent-light">View certificate</p>
                      </div>
                      <ChevronRight aria-hidden="true" className="w-5 h-5 text-brand-accent" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Recommended for You */}
            {recommendations.length > 0 && !searchTerm && (
              <div>
                <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                  <Compass aria-hidden="true" className="w-5 h-5 text-brand-accent" />
                  Recommended for You
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {recommendations.map(course => (
                    <Link
                      key={course.id}
                      to={`/learn/course/${course.id}`}
                      className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden hover:shadow-md hover:border-brand-accent dark:hover:border-brand-accent transition-all group"
                    >
                      <CourseThumbnail title={course.title} size="sm" className="w-full rounded-t-xl" />
                      <div className="p-4">
                        <h3 className="font-medium text-brand-dark dark:text-brand-cream group-hover:text-brand-accent line-clamp-1">{course.title}</h3>
                        <p className="text-xs text-brand-accent dark:text-brand-accent-light mt-1 flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          {course.reason}
                        </p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-brand-dark/70 dark:text-brand-cream/70">
                          {course.difficulty && <span className="capitalize">{course.difficulty}</span>}
                          {course.estimated_minutes && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {course.estimated_minutes} min
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Learning Paths */}
            {learningPaths.length > 0 && !searchTerm && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream flex items-center gap-2">
                    <GraduationCap aria-hidden="true" className="w-5 h-5 text-brand-accent" />
                    Learning Paths
                  </h2>
                  <Link to="/learning-paths" className="text-sm text-brand-accent hover:underline flex items-center gap-1">
                    View all <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  {learningPaths.slice(0, 2).map(path => (
                    <Link
                      key={path.id}
                      to={`/learning-paths/${path.id}`}
                      className="flex items-center gap-4 p-4 bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 hover:shadow-md hover:border-brand-accent dark:hover:border-brand-accent transition-all"
                    >
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-accent/20 to-brand-surface/30 flex items-center justify-center flex-shrink-0">
                        <GraduationCap aria-hidden="true" className="w-6 h-6 text-brand-accent" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-brand-dark dark:text-brand-cream truncate">{path.title}</h3>
                        <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                          {path.total_courses} courses
                          {path.is_enrolled && path.progress !== undefined && ` • ${path.progress}% complete`}
                        </p>
                      </div>
                      <ChevronRight aria-hidden="true" className="w-5 h-5 text-brand-dark/40 dark:text-brand-cream/70" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Course Collections */}
            {courseCollections.length > 0 && !searchTerm && (
              <div>
                <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4 flex items-center gap-2">
                  <Star aria-hidden="true" className="w-5 h-5 text-brand-accent" />
                  Course Collections
                </h2>
                <div className="space-y-4">
                  {courseCollections.map(collection => {
                    const IconComponent = collection.icon;
                    return (
                      <div key={collection.id} className="bg-brand-white dark:bg-earth-800 rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden">
                        <div className="px-5 py-4 border-b border-brand-border dark:border-earth-700 flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-brand-accent/10 dark:bg-brand-accent/20 flex items-center justify-center">
                            <IconComponent aria-hidden="true" className="w-5 h-5 text-brand-accent" />
                          </div>
                          <div>
                            <h3 className="font-medium text-brand-dark dark:text-brand-cream">{collection.title}</h3>
                            <p className="text-xs text-brand-dark/70 dark:text-brand-cream/70">{collection.description}</p>
                          </div>
                        </div>
                        <div className="p-4 flex gap-3 overflow-x-auto">
                          {collection.courses.map(course => (
                            <Link
                              key={course.id}
                              to={`/learn/course/${course.id}`}
                              className="flex-shrink-0 w-48 bg-brand-cream dark:bg-brand-surface/30 rounded-lg p-3 hover:bg-brand-cream dark:hover:bg-brand-surface/50 transition-colors group"
                            >
                              <h4 className="font-medium text-sm text-brand-dark dark:text-brand-cream line-clamp-2 group-hover:text-brand-accent">{course.title}</h4>
                              <div className="flex items-center gap-2 mt-2 text-xs text-brand-dark/70 dark:text-brand-cream/70">
                                {course.difficulty && <span className="capitalize">{course.difficulty}</span>}
                                {course.estimated_minutes && (
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {course.estimated_minutes}m
                                  </span>
                                )}
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Empty State */}
            {enrolledCourses.length === 0 && (
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-lg p-12 text-center">
                <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto text-brand-dark/70 dark:text-brand-cream/70 mb-4" />
                {isAuthenticated ? (
                  <>
                    <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">{t('learn.readyToStartLearning')}</h2>
                    <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">{t('learn.exploreOurCoursesAndFind')}</p>
                    <Link to="/learn/catalog" className="inline-flex items-center gap-2 bg-brand-accent hover:bg-brand-accent/90 text-white px-6 py-3 rounded-xl font-medium">
                      Explore Courses
                      <ChevronRight aria-hidden="true" className="w-5 h-5" />
                    </Link>
                  </>
                ) : (
                  <>
                    <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-2">{t('learn.registerToTakeClasses')}</h2>
                    <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">
                      Browse our courses freely. Create a free account to enroll in classes and track your progress.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <Link to="/account" className="inline-flex items-center gap-2 bg-brand-accent hover:bg-brand-accent/90 text-white px-6 py-3 rounded-xl font-medium">
                        Create Free Account
                        <ChevronRight aria-hidden="true" className="w-5 h-5" />
                      </Link>
                      <Link to="/learn/catalog" className="inline-flex items-center gap-2 bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream px-6 py-3 rounded-xl font-medium">
                        Browse Courses
                      </Link>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Search No Results */}
            {searchTerm && filteredEnrolled.length === 0 && enrolledCourses.length > 0 && (
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-8 text-center">
                <Search aria-hidden="true" className="w-12 h-12 mx-auto text-brand-dark/40 dark:text-brand-cream/70 mb-3" />
                <p className="text-brand-dark/70 dark:text-brand-cream/70">No courses match "{searchTerm}"</p>
                <button onClick={() => setSearchTerm('')} className="text-sm text-brand-accent hover:underline mt-2">
                  Clear search
                </button>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {isAuthenticated ? (
              <UserStatsCard hideGamification={preferences.hide_gamification} />
            ) : (
              <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700">
                <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-3">Start Learning Today</h3>
                <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70 mb-4">
                  Create a free account to enroll in courses, track your progress, and earn certificates.
                </p>
                <Link
                  to="/account"
                  className="block w-full text-center bg-brand-accent hover:bg-brand-accent/90 text-white px-4 py-2.5 rounded-xl font-medium"
                >
                  Sign Up Free
                </Link>
              </div>
            )}

            {/* Motivational Message (for enrolled users) */}
            {isAuthenticated && enrolledCourses.length > 0 && (
              <div className="bg-gradient-to-br from-brand-accent/5 to-brand-surface/10 dark:from-brand-accent/10 dark:to-brand-surface/20 rounded-xl p-4 border border-brand-accent/20 dark:border-brand-accent/30">
                <p className="text-sm font-medium text-brand-dark dark:text-brand-cream">{motivationalMessage}</p>
              </div>
            )}

            {/* Daily Learning Tip */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 shadow-sm border border-brand-border dark:border-earth-700">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
                  <dailyTip.icon aria-hidden="true" className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3 className="text-xs font-medium text-brand-dark/70 dark:text-brand-cream/70 uppercase tracking-wide mb-1">{t('learn.tipOfTheDay')}</h3>
                  <p className="text-sm text-brand-dark/80 dark:text-brand-cream/80">{dailyTip.tip}</p>
                </div>
              </div>
            </div>

            {/* Quick Links */}
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700">
              <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-4">Quick Links</h3>
              <div className="space-y-2">
                <Link to="/learn/catalog" className="flex items-center gap-3 p-3 rounded-xl text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors">
                  <BookOpen aria-hidden="true" className="w-5 h-5" />
                  Course Catalog
                </Link>
                <Link to="/learning-paths" className="flex items-center gap-3 p-3 rounded-xl text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors">
                  <GraduationCap aria-hidden="true" className="w-5 h-5" />
                  Learning Paths
                </Link>
                <Link to="/learn/labs" className="flex items-center gap-3 p-3 rounded-xl text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors">
                  <Sparkles aria-hidden="true" className="w-5 h-5" />
                  AI Literacy Labs
                </Link>
                {isAuthenticated && (
                  <>
                    <Link to="/learn/achievements" className="flex items-center gap-3 p-3 rounded-xl text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors">
                      <Award aria-hidden="true" className="w-5 h-5" />
                      My Achievements
                    </Link>
                    <Link to="/learn/analytics" className="flex items-center gap-3 p-3 rounded-xl text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors">
                      <BarChart3 aria-hidden="true" className="w-5 h-5" />
                      Analytics
                    </Link>
                    <Link to="/account" className="flex items-center gap-3 p-3 rounded-xl text-brand-dark/70 dark:text-brand-cream/80 hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors">
                      <Settings aria-hidden="true" className="w-5 h-5" />
                      Account Settings
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}