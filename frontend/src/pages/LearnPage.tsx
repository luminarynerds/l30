import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, GraduationCap, CheckCircle, ChevronRight, Award, Sparkles, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/PreferencesContext';
import api from '../services/api';
import { UserStatsCard, GentleProgress } from '../components/training';

interface EnrolledCourse {
  course: { id: number; title: string; description: string; estimated_minutes: number | null; };
  enrollment: { id: number; enrolled_at: string; completed_at: string | null; };
  progress_percentage: number;
  completed_lessons: number;
  total_lessons: number;
}

export default function LearnPage() {
  const { user, isAuthenticated } = useAuth();
  const { preferences } = usePreferences();
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      api.get('/api/v1/learning/my-courses').then(setEnrolledCourses).catch(() => {}).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-12 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-lg p-12">
            <GraduationCap aria-hidden="true" className="w-20 h-20 mx-auto text-lsc-orange dark:text-lsc-orange mb-6" />
            <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4">Library Learning Center</h1>
            <p className="text-lg text-lsc-dark/70 dark:text-lsc-cream/80 mb-8 max-w-2xl mx-auto">
              Access free courses designed with your learning style in mind. Our neurodivergent-friendly platform offers flexible pacing and multiple content formats.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/account" className="inline-flex items-center gap-2 bg-lsc-orange hover:bg-lsc-orange text-white px-8 py-3 rounded-2xl font-medium">Sign In to Start Learning</Link>
              <Link to="/learn/catalog" className="inline-flex items-center gap-2 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream px-8 py-3 rounded-2xl font-medium">Browse Courses</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-12 px-4">
        <div className="max-w-6xl mx-auto animate-pulse">
          <div className="h-8 bg-lsc-cream dark:bg-lsc-brown rounded w-48 mb-6" />
        </div>
      </div>
    );
  }

  const inProgress = enrolledCourses.filter(c => !c.enrollment.completed_at);
  const completed = enrolledCourses.filter(c => c.enrollment.completed_at);
  const totalLessons = enrolledCourses.reduce((sum, c) => sum + c.total_lessons, 0);
  const completedLessons = enrolledCourses.reduce((sum, c) => sum + c.completed_lessons, 0);

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
              Welcome back, {user?.first_name}
            </h1>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mt-1">Continue your learning journey</p>
          </div>
          <div className="flex gap-3">
            <Link 
              to="/learn/settings" 
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-2xl font-medium hover:bg-lsc-cream dark:hover:bg-lsc-brown/90"
            >
              <Settings aria-hidden="true" className="w-5 h-5" />
              <span className="hidden sm:inline">Settings</span>
            </Link>
            <Link 
              to="/learn/catalog" 
              className="inline-flex items-center gap-2 bg-lsc-orange hover:bg-lsc-orange text-white px-6 py-2.5 rounded-2xl font-medium"
            >
              <Sparkles aria-hidden="true" className="w-5 h-5" />
              Browse Courses
            </Link>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Gentle Progress */}
            {enrolledCourses.length > 0 && (
              <GentleProgress completed={completedLessons} total={totalLessons} showPercentage />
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
                            <span className="text-lg font-bold text-lsc-orange dark:text-lsc-orange">{Math.round(progress_percentage)}%</span>
                          </div>
                        </div>
                        <div className="mt-4">
                          <div className="flex justify-between text-xs text-lsc-dark/60 dark:text-lsc-cream/80 mb-1">
                            <span>{completed_lessons} of {total_lessons} lessons</span>
                            {course.estimated_minutes && <span>~{course.estimated_minutes} min total</span>}
                          </div>
                          <div className="h-2 bg-lsc-cream dark:bg-lsc-brown rounded-full overflow-hidden">
                            <div className="h-full bg-lsc-cream0 rounded-full transition-all" style={{ width: `${progress_percentage}%` }} />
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
                  <CheckCircle aria-hidden="true" className="w-5 h-5 text-lsc-cream0" />
                  Completed
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {completed.map(({ course }) => (
                    <Link 
                      key={course.id} 
                      to={`/learn/course/${course.id}`}
                      className="flex items-center gap-4 p-4 bg-lsc-cream dark:bg-lsc-brown/20 rounded-xl hover:bg-lsc-cream dark:hover:bg-lsc-brown/30 transition-colors"
                    >
                      <Award aria-hidden="true" className="w-8 h-8 text-lsc-orange dark:text-lsc-orange" />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-lsc-dark dark:text-lsc-border truncate">{course.title}</h3>
                        <p className="text-xs text-lsc-orange dark:text-lsc-orange">View certificate</p>
                      </div>
                      <ChevronRight aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {enrolledCourses.length === 0 && (
              <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-lg p-12 text-center">
                <BookOpen aria-hidden="true" className="w-16 h-16 mx-auto text-lsc-dark/70 dark:text-lsc-dark/70 mb-4" />
                <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">Ready to start learning?</h2>
                <p className="text-lsc-dark/60 dark:text-lsc-cream/80 mb-6">Explore our courses and find something that interests you.</p>
                <Link to="/learn/catalog" className="inline-flex items-center gap-2 bg-lsc-orange hover:bg-lsc-orange text-white px-6 py-3 rounded-2xl font-medium">
                  Explore Courses
                  <ChevronRight aria-hidden="true" className="w-5 h-5" />
                </Link>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <UserStatsCard hideGamification={preferences.hide_gamification} />
            
            {/* Quick Links */}
            <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-lsc-border dark:border-earth-700">
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">Quick Links</h3>
              <div className="space-y-2">
                <Link to="/learn/catalog" className="flex items-center gap-3 p-3 rounded-2xl text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors">
                  <BookOpen aria-hidden="true" className="w-5 h-5" />
                  Course Catalog
                </Link>
                <Link to="/learn/achievements" className="flex items-center gap-3 p-3 rounded-2xl text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors">
                  <Award aria-hidden="true" className="w-5 h-5" />
                  My Achievements
                </Link>
                <Link to="/learn/settings" className="flex items-center gap-3 p-3 rounded-2xl text-lsc-dark/70 dark:text-lsc-cream/80 hover:bg-lsc-cream dark:hover:bg-lsc-brown transition-colors">
                  <Settings aria-hidden="true" className="w-5 h-5" />
                  Learning Settings
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
