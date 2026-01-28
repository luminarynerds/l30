import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, GraduationCap, CheckCircle, ChevronRight, Award, Sparkles, Settings, Search, Clock, History, Compass, TrendingUp, BarChart3 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/PreferencesContext';
import api from '../services/api';
import { UserStatsCard, GentleProgress } from '../components/training';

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

// Helper to get/set recently viewed courses in localStorage
const RECENTLY_VIEWED_KEY = 'lsc_recently_viewed_courses';
const getRecentlyViewed = (): RecentlyViewedCourse[] => {
  try {
    const stored = localStorage.getItem(RECENTLY_VIEWED_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch { return []; }
};

export const addToRecentlyViewed = (course: { id: number; title: string }) => {
  const recent = getRecentlyViewed().filter(c => c.id !== course.id);
  recent.unshift({ id: course.id, title: course.title, viewedAt: new Date().toISOString() });
  localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(recent.slice(0, 5)));
};

export default function LearnPage() {
  const { user, isAuthenticated } = useAuth();
  const { preferences } = usePreferences();
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
  const [allCourses, setAllCourses] = useState<RecommendedCourse[]>([]);
  const [learningPaths, setLearningPaths] = useState<LearningPath[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Load recently viewed from localStorage (works for everyone)
    setRecentlyViewed(getRecentlyViewed());

    // Fetch courses and learning paths (public endpoint)
    const fetchPromises: Promise<any>[] = [
      api.get('/api/v1/learning/courses').catch(() => []),
      api.get('/api/v1/learning-paths').catch(() => []),
    ];

    // Only fetch enrolled courses for authenticated users
    if (isAuthenticated) {
      fetchPromises.push(api.get('/api/v1/learning/my-courses').catch(() => []));
    }

    Promise.all(fetchPromises).then(([courses, paths, enrolled]) => {
      setAllCourses(courses);
      setLearningPaths(paths);
      if (enrolled) {
        setEnrolledCourses(enrolled);
      }
    }).catch((err) => {
      console.error('Failed to load learning data:', err);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-12 px-4">
        <div className="max-w-6xl mx-auto motion-safe:animate-pulse">
          <div className="h-8 bg-lsc-cream dark:bg-lsc-brown rounded w-48 mb-6" />
        </div>
      </div>
    );
  }

  const inProgress = filteredEnrolled.filter(c => !c.enrollment.completed_at);
  const completed = filteredEnrolled.filter(c => c.enrollment.completed_at);
  const totalLessons = enrolledCourses.reduce((sum, c) => sum + c.total_lessons, 0);
  const completedLessons = enrolledCourses.reduce((sum, c) => sum + c.completed_lessons, 0);

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            {isAuthenticated ? (
              <>
                <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  Welcome back, {user?.first_name}
                </h1>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">Continue your learning journey</p>
              </>
            ) : (
              <>
                <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                  Library Learning Center
                </h1>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">
                  Free courses designed with your learning style in mind
                </p>
              </>
            )}
          </div>
          <div className="flex gap-3">
            {isAuthenticated ? (
              <Link
                to="/learn/settings"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-2xl font-medium hover:bg-lsc-cream dark:hover:bg-lsc-brown/90"
              >
                <Settings aria-hidden="true" className="w-5 h-5" />
                <span className="hidden sm:inline">Settings</span>
              </Link>
            ) : (
              <Link
                to="/account"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-2xl font-medium hover:bg-lsc-cream dark:hover:bg-lsc-brown/90"
              >
                <GraduationCap aria-hidden="true" className="w-5 h-5" />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
            )}
            <Link
              to="/learn/catalog"
              className="inline-flex items-center gap-2 bg-lsc-orange hover:bg-lsc-orange text-white px-6 py-2.5 rounded-2xl font-medium"
            >
              <Sparkles aria-hidden="true" className="w-5 h-5" />
              Browse Courses
            </Link>
          </div>
        </div>

        {/* Search Bar */}
        {enrolledCourses.length > 0 && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-4 mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-lsc-dark/50 dark:text-lsc-cream/50" />
              <input
                type="text"
                placeholder="Search your courses..."
                aria-label="Search your enrolled courses"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/50 dark:placeholder:text-lsc-cream/50"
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
                <h2 className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-3 flex items-center gap-2">
                  <History aria-hidden="true" className="w-5 h-5 text-lsc-dark/60 dark:text-lsc-cream/60" />
                  Recently Viewed
                </h2>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {recentlyViewed.map(course => (
                    <Link
                      key={course.id}
                      to={`/learn/course/${course.id}`}
                      className="flex-shrink-0 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg px-4 py-3 hover:border-lsc-orange dark:hover:border-lsc-orange transition-colors"
                    >
                      <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream whitespace-nowrap">{course.title}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* In Progress */}
            {inProgress.length > 0 && (
              <div>
                <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">
                  Continue Learning
                </h2>
                <div className="space-y-4">
                  {inProgress.map(({ course, progress_percentage, completed_lessons, total_lessons }) => (
                    <Link 
                      key={course.id} 
                      to={`/learn/course/${course.id}`}
                      className="block bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 overflow-hidden hover:shadow-md transition-shadow"
                    >
                      <div className="p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <h3 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-1">{course.title}</h3>
                            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 line-clamp-2">{course.description}</p>
                          </div>
                          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-lsc-cream dark:bg-lsc-dark/30 flex items-center justify-center">
                            <span className="text-lg font-bold text-lsc-orange dark:text-lsc-orange-light">{Math.round(progress_percentage)}%</span>
                          </div>
                        </div>
                        <div className="mt-4">
                          <div className="flex justify-between text-xs text-lsc-dark/60 dark:text-lsc-cream/80 mb-1">
                            <span>{completed_lessons} of {total_lessons} lessons</span>
                            {course.estimated_minutes && <span>~{course.estimated_minutes} min total</span>}
                          </div>
                          <div className="h-2 bg-lsc-cream dark:bg-lsc-brown rounded-full overflow-hidden">
                            <div className="h-full bg-lsc-orange rounded-full transition-all" style={{ width: `${progress_percentage}%` }} />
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
                <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                  <CheckCircle aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                  Completed
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {completed.map(({ course }) => (
                    <Link 
                      key={course.id} 
                      to={`/learn/course/${course.id}`}
                      className="flex items-center gap-4 p-4 bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 transition-colors"
                    >
                      <Award aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-lsc-dark dark:text-lsc-border truncate">{course.title}</h3>
                        <p className="text-xs text-lsc-orange dark:text-lsc-orange-light">View certificate</p>
                      </div>
                      <ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Recommended for You */}
            {recommendations.length > 0 && !searchTerm && (
              <div>
                <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
                  <Compass aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                  Recommended for You
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {recommendations.map(course => (
                    <Link
                      key={course.id}
                      to={`/learn/course/${course.id}`}
                      className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden hover:shadow-md hover:border-lsc-orange dark:hover:border-lsc-orange transition-all group"
                    >
                      <div className="h-20 bg-gradient-to-br from-lsc-orange/20 to-lsc-brown/20 dark:from-lsc-orange/10 dark:to-lsc-brown/10 flex items-center justify-center">
                        <BookOpen aria-hidden="true" className="w-8 h-8 text-lsc-orange/60" />
                      </div>
                      <div className="p-4">
                        <h3 className="font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange line-clamp-1">{course.title}</h3>
                        <p className="text-xs text-lsc-orange dark:text-lsc-orange-light mt-1 flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          {course.reason}
                        </p>
                        <div className="flex items-center gap-3 mt-2 text-xs text-lsc-dark/60 dark:text-lsc-cream/60">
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
                  <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-2">
                    <GraduationCap aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                    Learning Paths
                  </h2>
                  <Link to="/learning-paths" className="text-sm text-lsc-orange hover:underline flex items-center gap-1">
                    View all <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  {learningPaths.slice(0, 2).map(path => (
                    <Link
                      key={path.id}
                      to={`/learning-paths/${path.id}`}
                      className="flex items-center gap-4 p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 hover:shadow-md hover:border-lsc-orange dark:hover:border-lsc-orange transition-all"
                    >
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-lsc-orange/20 to-lsc-brown/30 flex items-center justify-center flex-shrink-0">
                        <GraduationCap aria-hidden="true" className="w-6 h-6 text-lsc-orange" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-lsc-dark dark:text-lsc-cream truncate">{path.title}</h3>
                        <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/60">
                          {path.total_courses} courses
                          {path.is_enrolled && path.progress !== undefined && ` • ${path.progress}% complete`}
                        </p>
                      </div>
                      <ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/40" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {enrolledCourses.length === 0 && (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-lg p-12 text-center">
                <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-dark/70 dark:text-lsc-cream/70 mb-4" />
                {isAuthenticated ? (
                  <>
                    <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Ready to start learning?</h2>
                    <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">Explore our courses and find something that interests you.</p>
                    <Link to="/learn/catalog" className="inline-flex items-center gap-2 bg-lsc-orange hover:bg-lsc-orange text-white px-6 py-3 rounded-2xl font-medium">
                      Explore Courses
                      <ChevronRight aria-hidden="true" className="w-5 h-5" />
                    </Link>
                  </>
                ) : (
                  <>
                    <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Register to Take Classes</h2>
                    <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">
                      Browse our courses freely. Create a free account to enroll in classes and track your progress.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                      <Link to="/account" className="inline-flex items-center gap-2 bg-lsc-orange hover:bg-lsc-orange text-white px-6 py-3 rounded-2xl font-medium">
                        Create Free Account
                        <ChevronRight aria-hidden="true" className="w-5 h-5" />
                      </Link>
                      <Link to="/learn/catalog" className="inline-flex items-center gap-2 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream px-6 py-3 rounded-2xl font-medium">
                        Browse Courses
                      </Link>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Search No Results */}
            {searchTerm && filteredEnrolled.length === 0 && enrolledCourses.length > 0 && (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-8 text-center">
                <Search aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-dark/40 dark:text-lsc-cream/40 mb-3" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No courses match "{searchTerm}"</p>
                <button onClick={() => setSearchTerm('')} className="text-sm text-lsc-orange hover:underline mt-2">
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
              <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
                <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-3">Start Learning Today</h3>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mb-4">
                  Create a free account to enroll in courses, track your progress, and earn certificates.
                </p>
                <Link
                  to="/account"
                  className="block w-full text-center bg-lsc-orange hover:bg-lsc-orange text-white px-4 py-2.5 rounded-2xl font-medium"
                >
                  Sign Up Free
                </Link>
              </div>
            )}

            {/* Quick Links */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">Quick Links</h3>
              <div className="space-y-2">
                <Link to="/learn/catalog" className="flex items-center gap-3 p-3 rounded-2xl text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors">
                  <BookOpen aria-hidden="true" className="w-5 h-5" />
                  Course Catalog
                </Link>
                <Link to="/learning-paths" className="flex items-center gap-3 p-3 rounded-2xl text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors">
                  <GraduationCap aria-hidden="true" className="w-5 h-5" />
                  Learning Paths
                </Link>
                <Link to="/learn/labs" className="flex items-center gap-3 p-3 rounded-2xl text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors">
                  <Sparkles aria-hidden="true" className="w-5 h-5" />
                  AI Literacy Labs
                </Link>
                {isAuthenticated && (
                  <>
                    <Link to="/learn/achievements" className="flex items-center gap-3 p-3 rounded-2xl text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors">
                      <Award aria-hidden="true" className="w-5 h-5" />
                      My Achievements
                    </Link>
                    <Link to="/learn/analytics" className="flex items-center gap-3 p-3 rounded-2xl text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors">
                      <BarChart3 aria-hidden="true" className="w-5 h-5" />
                      Analytics
                    </Link>
                    <Link to="/learn/settings" className="flex items-center gap-3 p-3 rounded-2xl text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors">
                      <Settings aria-hidden="true" className="w-5 h-5" />
                      Learning Settings
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
