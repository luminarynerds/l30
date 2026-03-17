/**
 * Staff Training Dashboard - Consolidated training hub
 * Includes compliance training overview and skills training management
 */
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { StaffLayout } from '../components/staff/StaffLayout';
import { learningApi, type CourseProgress, type CourseListItem } from '../components/training/api';
import { SkillsList } from '../components/training/SkillsList';
import { SkillCreate } from '../components/training/SkillCreate';
import { SkillEdit } from '../components/training/SkillEdit';
import { SkillAssessment } from '../components/training/SkillAssessment';
import { SkillUserProgress } from '../components/training/SkillUserProgress';
import type { Skill } from '../components/training/types';
import {
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Calendar,
  Search,
  X,
  TrendingUp,
  BookOpen,
  ChevronUp,
  ChevronDown,
  Filter,
  BarChart3, Plus, GraduationCap, Award, CheckCircle, XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { useTranslation } from '@/i18n'

type StatusFilter = 'all' | 'completed' | 'in_progress' | 'not_started';
type SortField = 'title' | 'progress' | 'enrolled_at' | 'status';
type SortDirection = 'asc' | 'desc';
type TrainingTab = 'courses' | 'skills';
type SkillView = 'list' | 'create' | 'edit' | 'assessment' | 'progress';

interface Alert {
  id: string;
  type: 'overdue' | 'due_soon';
  courseTitle: string;
  courseId: number;
  message: string;
  dueDate?: Date;
}

interface MonthlyCompletion {
  month: string;
  year: number;
  count: number;
  label: string;
}

function getSimulatedDueDate(enrolledAt: string): Date {
  const { t } = useTranslation()
  try {
    const enrolled = new Date(enrolledAt);
    return new Date(enrolled.getTime() + 30 * 24 * 60 * 60 * 1000);
  } catch (_err) {
    return new Date();
  }
}

function getTrainingStatus(progress: CourseProgress): 'completed' | 'in_progress' | 'not_started' | 'overdue' {
  try {
    if (!progress?.enrollment) return 'not_started';
    if (progress.enrollment.completed_at) return 'completed';
    if (progress.progress_percentage > 0) {
      const dueDate = getSimulatedDueDate(progress.enrollment.enrolled_at);
      if (new Date() > dueDate) return 'overdue';
      return 'in_progress';
    }
    return 'not_started';
  } catch (_err) {
    return 'not_started';
  }
}

function getDaysUntilDue(enrolledAt: string): number {
  try {
    const dueDate = getSimulatedDueDate(enrolledAt);
    const now = new Date();
    return Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  } catch (_err) {
    return 0;
  }
}

export default function StaffTrainingDashboard(): React.ReactElement {
  const { t } = useTranslation()
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Tab management
  const activeTab = (searchParams.get('tab') as TrainingTab) || 'courses';
  const setActiveTab = (tab: TrainingTab) => {
    setSearchParams({ tab });
  };

  // Course training state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortField, setSortField] = useState<SortField>('enrolled_at');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set());

  // Skills training state
  const [skillView, setSkillView] = useState<SkillView>('list');
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [skillListKey, setSkillListKey] = useState(0);

  // Skills toast handler
  const showSkillToast = (message: string, type: 'success' | 'error') => {
    if (type === 'success') {
      toast.success(message, {
        icon: <CheckCircle aria-hidden="true" className="w-5 h-5 text-brand-accent" />,
      });
    } else {
      toast.error(message, {
        icon: <XCircle aria-hidden="true" className="w-5 h-5 text-red-600" />,
      });
    }
  };

  // Skills handlers
  const handleAddSkillClick = () => {
    setSelectedSkill(null);
    setSkillView('create');
  };
  const handleEditSkillClick = (skill: Skill) => {
    setSelectedSkill(skill);
    setSkillView('edit');
  };
  const handleViewSkillClick = (skill: Skill) => {
    setSelectedSkill(skill);
    setSkillView('progress');
  };
  const handleAssessmentSkillClick = (skill: Skill) => {
    setSelectedSkill(skill);
    setSkillView('assessment');
  };
  const handleSkillCreateSuccess = () => {
    setSkillListKey((prev) => prev + 1);
    setSkillView('list');
  };
  const handleSkillEditSuccess = () => {
    setSkillListKey((prev) => prev + 1);
    setSkillView('list');
  };
  const handleCloseSkillModal = () => {
    setSkillView('list');
    setSelectedSkill(null);
  };

  const { data: courses = [], isLoading: coursesLoading } = useQuery({
    queryKey: ['my-courses'],
    queryFn: learningApi.getMyCourses,
    enabled: isAuthenticated,
    retry: 1,
  });

  // Compute stats from courses data
  const stats = React.useMemo(() => {
    if (!courses.length) {
      return { total_xp: 0, courses_completed: 0, lessons_completed: 0 };
    }

    const coursesCompleted = courses.filter(c => c.enrollment.completed_at).length;
    const lessonsCompleted = courses.reduce((acc, c) => acc + (c.completed_lessons || 0), 0);

    return {
      total_xp: coursesCompleted * 100, // Simplified: 100 XP per completed course
      courses_completed: coursesCompleted,
      lessons_completed: lessonsCompleted
    };
  }, [courses]);

  const statsLoading = false;

  const queryClient = useQueryClient();

  const { data: allCourses = [], isLoading: allCoursesLoading } = useQuery({
    queryKey: ["all-courses"],
    queryFn: learningApi.getAllCourses,
    enabled: isAuthenticated,
    retry: 1,
  });

  const enrollMutation = useMutation({
    mutationFn: (courseId: number) => (learningApi as unknown).enrollInCourse(courseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-courses"] });
      queryClient.invalidateQueries({ queryKey: ["all-courses"] });
      toast.success("Enrolled successfully!");
    },
    onError: (err: unknown) => toast.error(err.message || "Failed to enroll"),
  });

  const availableCourses = useMemo(() => {
    try {
      if (!allCourses?.length || !courses?.length) return [];
      const enrolledIds = new Set(courses.map((c: CourseProgress) => c.course?.id).filter(Boolean));
      return allCourses.filter((c: CourseListItem) => !enrolledIds.has(c.id));
    } catch (_err) {
      return [];
    }
  }, [allCourses, courses]);
  useEffect(() => {
    if (!authLoading && (!user || user.role === 'PATRON')) {
      toast.error('Staff access required');
      navigate('/account');
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  const kpis = useMemo(() => {
    if (!courses?.length) {
      return { completionRate: 0, overdueCount: 0, dueSoonCount: 0, nextDeadline: null as Date | null };
    }
    const completed = courses.filter(c => c.enrollment.completed_at).length;
    const total = courses.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const now = new Date();
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    let overdueCount = 0;
    let dueSoonCount = 0;
    let nextDeadline: Date | null = null;
    courses.forEach(course => {
      if (course.enrollment.completed_at) return;
      const dueDate = getSimulatedDueDate(course.enrollment.enrolled_at);
      if (dueDate < now) {
        overdueCount++;
      } else if (dueDate <= sevenDaysFromNow) {
        dueSoonCount++;
      }
      if (!course.enrollment.completed_at && dueDate > now) {
        if (!nextDeadline || dueDate < nextDeadline) {
          nextDeadline = dueDate;
        }
      }
    });
    return { completionRate, overdueCount, dueSoonCount, nextDeadline };
  }, [courses]);

  const alerts = useMemo((): Alert[] => {
    if (!courses?.length) return [];
    const now = new Date();
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const alertsList: Alert[] = [];
    courses.forEach(course => {
      if (course.enrollment.completed_at) return;
      const dueDate = getSimulatedDueDate(course.enrollment.enrolled_at);
      if (dueDate < now) {
        alertsList.push({
          id: `overdue-${course.course.id}`,
          type: 'overdue',
          courseTitle: course.course.title,
          courseId: course.course.id,
          message: `Training is ${Math.abs(getDaysUntilDue(course.enrollment.enrolled_at))} days overdue`,
          dueDate,
        });
      } else if (dueDate <= sevenDaysFromNow) {
        const daysLeft = getDaysUntilDue(course.enrollment.enrolled_at);
        alertsList.push({
          id: `due-soon-${course.course.id}`,
          type: 'due_soon',
          courseTitle: course.course.title,
          courseId: course.course.id,
          message: `Due in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}`,
          dueDate,
        });
      }
    });
    return alertsList.filter(a => !dismissedAlerts.has(a.id));
  }, [courses, dismissedAlerts]);

  const completionTimeline = useMemo((): MonthlyCompletion[] => {
    if (!courses?.length) return [];
    const completedCourses = courses.filter(c => c.enrollment.completed_at);
    const monthlyData: Record<string, MonthlyCompletion> = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyData[key] = {
        month: date.toLocaleString('default', { month: 'short' }),
        year: date.getFullYear(),
        count: 0,
        label: date.toLocaleString('default', { month: 'short', year: '2-digit' }),
      };
    }
    completedCourses.forEach(course => {
      if (!course.enrollment.completed_at) return;
      const completedDate = new Date(course.enrollment.completed_at);
      const key = `${completedDate.getFullYear()}-${String(completedDate.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyData[key]) {
        monthlyData[key].count++;
      }
    });
    return Object.values(monthlyData);
  }, [courses]);

  const filteredCourses = useMemo(() => {
    if (!courses?.length) return [];
    let filtered = [...courses];
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(c =>
        c.course.title.toLowerCase().includes(query) ||
        c.course.description?.toLowerCase().includes(query)
      );
    }
    if (statusFilter !== 'all') {
      filtered = filtered.filter(c => {
        const status = getTrainingStatus(c);
        if (statusFilter === 'completed') return status === 'completed';
        if (statusFilter === 'in_progress') return status === 'in_progress' || status === 'overdue';
        if (statusFilter === 'not_started') return status === 'not_started';
        return true;
      });
    }
    filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'title':
          comparison = a.course.title.localeCompare(b.course.title);
          break;
        case 'progress':
          comparison = a.progress_percentage - b.progress_percentage;
          break;
        case 'enrolled_at':
          comparison = new Date(a.enrollment.enrolled_at).getTime() - new Date(b.enrollment.enrolled_at).getTime();
          break;
        case 'status':
          const statusOrder = { completed: 0, in_progress: 1, overdue: 2, not_started: 3 };
          comparison = statusOrder[getTrainingStatus(a)] - statusOrder[getTrainingStatus(b)];
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
    return filtered;
  }, [courses, searchQuery, statusFilter, sortField, sortDirection]);

  const handleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  }, [sortField]);

  const dismissAlert = useCallback((alertId: string) => {
    setDismissedAlerts(prev => new Set([...prev, alertId]));
  }, []);

  const getStatusBadge = (course: CourseProgress) => {
    const status = getTrainingStatus(course);
    const styles = {
      completed: 'bg-brand-cream dark:bg-brand-surface/30 text-brand-accent dark:text-brand-cream/70',
      in_progress: 'bg-brand-cream dark:bg-brand-dark/30 text-brand-accent dark:text-brand-accent-light',
      not_started: 'bg-brand-cream dark:bg-brand-surface/50 text-brand-dark/70 dark:text-brand-cream/80',
      overdue: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
    };
    const labels = { completed: 'Completed', in_progress: 'In Progress', not_started: 'Not Started', overdue: 'Overdue' };
    return (
      <span className={clsx('px-2 py-1 rounded-full text-xs font-medium', styles[status])}>
        {labels[status]}
      </span>
    );
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc'
      ? <ChevronUp aria-hidden="true" className="w-4 h-4 inline ml-1" />
      : <ChevronDown aria-hidden="true" className="w-4 h-4 inline ml-1" />;
  };

  const isLoading = authLoading || coursesLoading || statsLoading;

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" />
      </div>
    );
  }

  if (!user || user.role === 'PATRON') {
    return <></>;
  }

  const maxCount = Math.max(...completionTimeline.map(m => m.count), 1);

  return (
    <StaffLayout title="Training Center">
          <div>
            <h1 className="text-2xl font-serif font-bold text-brand-dark dark:text-brand-cream">Training Center</h1>
            <p className="text-brand-dark/70 dark:text-brand-cream/80">{t('staffTrainingDashboard.manageYourTrainingAndSkill')}</p>
          </div>

          {/* Tab Navigation */}
          <div className="flex gap-1 border-b border-brand-border dark:border-earth-700">
            <button
              onClick={() => setActiveTab('courses')}
              className={clsx(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
                activeTab === 'courses'
                  ? 'text-brand-accent border-brand-accent'
                  : 'text-brand-dark/70 dark:text-brand-cream/80 border-transparent hover:text-brand-dark dark:hover:text-brand-cream'
              )}
            >
              <BookOpen aria-hidden="true" className="w-4 h-4" />
              Course Training
            </button>
            <button
              onClick={() => setActiveTab('skills')}
              className={clsx(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
                activeTab === 'skills'
                  ? 'text-brand-accent border-brand-accent'
                  : 'text-brand-dark/70 dark:text-brand-cream/80 border-transparent hover:text-brand-dark dark:hover:text-brand-cream'
              )}
            >
              <Award aria-hidden="true" className="w-4 h-4" />
              Skills Training
            </button>
          </div>

          {/* Skills Training Tab */}
          {activeTab === 'skills' && (
            <>
              {skillView === 'list' && (
                <SkillsList
                  key={skillListKey}
                  onAddClick={handleAddSkillClick}
                  onEditClick={handleEditSkillClick}
                  onViewClick={handleViewSkillClick}
                  onAssessmentClick={handleAssessmentSkillClick}
                />
              )}
              <SkillCreate
                isOpen={skillView === 'create'}
                onClose={handleCloseSkillModal}
                onSuccess={handleSkillCreateSuccess}
                onShowToast={showSkillToast}
              />
              <SkillEdit
                isOpen={skillView === 'edit'}
                skill={selectedSkill}
                onClose={handleCloseSkillModal}
                onSuccess={handleSkillEditSuccess}
                onShowToast={showSkillToast}
              />
              <SkillAssessment
                isOpen={skillView === 'assessment'}
                skillId={selectedSkill?.id || null}
                skillName={selectedSkill?.name || null}
                onClose={handleCloseSkillModal}
                onSuccess={() => {
                  setSkillListKey((prev) => prev + 1);
                  setSkillView('list');
                }}
                onShowToast={showSkillToast}
              />
              <SkillUserProgress
                isOpen={skillView === 'progress'}
                skillId={selectedSkill?.id || null}
                skillName={selectedSkill?.name || null}
                onClose={handleCloseSkillModal}
                onShowToast={showSkillToast}
              />
            </>
          )}

          {/* Course Training Tab */}
          {activeTab === 'courses' && (
          <>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 shadow-sm border border-brand-border dark:border-earth-700">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Overall Completion</p>
                  <p className="text-3xl font-bold text-brand-accent dark:text-brand-accent-light mt-1">{isLoading ? '-' : `${kpis.completionRate}%`}</p>
                </div>
                <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface/30 rounded-xl flex items-center justify-center">
                  <TrendingUp aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
                </div>
              </div>
              <div className="mt-3 h-2 bg-brand-cream dark:bg-brand-surface rounded-full overflow-hidden">
                <div className="h-full bg-brand-accent dark:bg-sage-400 rounded-full transition-all duration-500" style={{ width: `${kpis.completionRate}%` }} />
              </div>
            </div>

            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 shadow-sm border border-brand-border dark:border-earth-700">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Overdue</p>
                  <p className={clsx('text-3xl font-bold mt-1', kpis.overdueCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-brand-dark dark:text-brand-cream')}>{isLoading ? '-' : kpis.overdueCount}</p>
                </div>
                <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', kpis.overdueCount > 0 ? 'bg-red-100 dark:bg-red-900/30' : 'bg-brand-cream dark:bg-brand-surface')}>
                  <AlertTriangle className={clsx('w-5 h-5', kpis.overdueCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-brand-dark/70 dark:text-brand-cream/80')} />
                </div>
              </div>
            </div>

            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 shadow-sm border border-brand-border dark:border-earth-700">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Due Soon (7 days)</p>
                  <p className={clsx('text-3xl font-bold mt-1', kpis.dueSoonCount > 0 ? 'text-brand-accent dark:text-brand-accent-light' : 'text-brand-dark dark:text-brand-cream')}>{isLoading ? '-' : kpis.dueSoonCount}</p>
                </div>
                <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', kpis.dueSoonCount > 0 ? 'bg-brand-cream dark:bg-brand-dark/30' : 'bg-brand-cream dark:bg-brand-surface')}>
                  <Clock className={clsx('w-5 h-5', kpis.dueSoonCount > 0 ? 'text-brand-accent dark:text-brand-accent-light' : 'text-brand-dark/70 dark:text-brand-cream/80')} />
                </div>
              </div>
            </div>

            <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-5 shadow-sm border border-brand-border dark:border-earth-700">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Next Deadline</p>
                  <p className="text-lg font-semibold text-brand-dark dark:text-brand-cream mt-1">{isLoading ? '-' : kpis.nextDeadline ? kpis.nextDeadline.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'None'}</p>
                </div>
                <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface rounded-xl flex items-center justify-center">
                  <Calendar aria-hidden="true" className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/70" />
                </div>
              </div>
            </div>
          </div>

          {alerts.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2">
                <AlertTriangle aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
                Action Required
              </h2>
              <div className="space-y-2">
                {alerts.map(alert => (
                  <div key={alert.id} className={clsx('flex items-center justify-between p-4 rounded-xl border', alert.type === 'overdue' ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800' : 'bg-brand-cream dark:bg-brand-dark/20 border-earth-200 dark:border-earth-800')}>
                    <div className="flex items-center gap-3">
                      {alert.type === 'overdue' ? <AlertTriangle aria-hidden="true" className="w-5 h-5 text-red-600 dark:text-red-400" /> : <Clock aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />}
                      <div>
                        <p className={clsx('font-medium', alert.type === 'overdue' ? 'text-red-800 dark:text-red-200' : 'text-brand-dark dark:text-brand-accent-light/50')}>{alert.courseTitle}</p>
                        <p className={clsx('text-sm', alert.type === 'overdue' ? 'text-red-600 dark:text-red-300' : 'text-brand-accent dark:text-brand-accent-light')}>{alert.message}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => navigate(`/learn/course/${alert.courseId}`)} className={clsx('px-3 py-1.5 text-sm font-medium rounded-xl transition-colors', alert.type === 'overdue' ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-brand-accent hover:bg-brand-accent/90 text-white')}>Resume</button>
                      <button onClick={() => dismissAlert(alert.id)} className="p-1.5 text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark/70 dark:text-brand-cream/70 dark:hover:text-brand-border rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface" aria-label="Dismiss alert"><X aria-hidden="true" className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-brand-white dark:bg-earth-800 rounded-xl shadow-sm border border-brand-border dark:border-earth-700 overflow-hidden">
            <div className="p-4 border-b border-brand-border dark:border-earth-700">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/70 dark:text-brand-cream/70" />
                  <input type="text" placeholder="Search trainings..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} aria-label="Search trainings" className="w-full pl-10 pr-4 py-2 bg-brand-cream dark:bg-brand-surface border border-brand-border dark:border-earth-700 rounded-xl text-brand-dark dark:text-brand-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none focus:ring-2 focus:ring-brand-accent" />
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="status-filter" className="sr-only">Filter by status</label>
                  <Filter aria-hidden="true" className="w-4 h-4 text-brand-dark/70 dark:text-brand-cream/70" />
                  <select id="status-filter" aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)} className="px-3 py-2 bg-brand-cream dark:bg-brand-surface border border-brand-border dark:border-earth-700 rounded-xl text-brand-dark dark:text-brand-cream focus:outline-none focus:ring-2 focus:ring-brand-accent">
                    <option value="all">All Status</option>
                    <option value="completed">Completed</option>
                    <option value="in_progress">In Progress</option>
                    <option value="not_started">Not Started</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-brand-cream dark:bg-brand-surface/50">
                    <th className="px-4 py-3 text-left text-sm font-medium text-brand-dark/70 dark:text-brand-cream/80 cursor-pointer hover:text-brand-dark dark:hover:text-brand-cream" tabIndex={0} role="button" onClick={() => handleSort('title')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSort('title') } }} scope="col" aria-sort={sortField === 'title' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}>Training <SortIcon field="title" /></th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-brand-dark/70 dark:text-brand-cream/80 cursor-pointer hover:text-brand-dark dark:hover:text-brand-cream" tabIndex={0} role="button" onClick={() => handleSort('status')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSort('status') } }} scope="col" aria-sort={sortField === 'status' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}>Status <SortIcon field="status" /></th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-brand-dark/70 dark:text-brand-cream/80 cursor-pointer hover:text-brand-dark dark:hover:text-brand-cream" tabIndex={0} role="button" onClick={() => handleSort('progress')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSort('progress') } }} scope="col" aria-sort={sortField === 'progress' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}>Progress <SortIcon field="progress" /></th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-brand-dark/70 dark:text-brand-cream/80 cursor-pointer hover:text-brand-dark dark:hover:text-brand-cream" tabIndex={0} role="button" onClick={() => handleSort('enrolled_at')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSort('enrolled_at') } }} scope="col" aria-sort={sortField === 'enrolled_at' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}>Enrolled <SortIcon field="enrolled_at" /></th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-brand-dark/70 dark:text-brand-cream/80" scope="col">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border dark:divide-earth-700">
                  {isLoading ? (
                    <tr><td colSpan={5} className="px-4 py-12 text-center"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light mx-auto" /></td></tr>
                  ) : filteredCourses.length === 0 ? (
                    <tr><td colSpan={5} className="px-4 py-12 text-center text-brand-dark/70 dark:text-brand-cream/70"><BookOpen aria-hidden="true" className="w-8 h-8 mx-auto mb-2 opacity-50" /><p>No trainings found</p></td></tr>
                  ) : (
                    filteredCourses.map((course) => {
                      const dueDate = getSimulatedDueDate(course.enrollment.enrolled_at);
                      const isCompleted = !!course.enrollment.completed_at;
                      return (
                        <tr key={course.course.id} className="hover:bg-brand-cream dark:hover:bg-brand-surface/50 cursor-pointer transition-colors" onClick={() => navigate(`/learn/course/${course.course.id}`)} onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/learn/course/${course.course.id}`) }} tabIndex={0} role="link" aria-label={`Open training: ${course.course.title}`}>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              {course.course.thumbnail_url ? (
                                <img src={course.course.thumbnail_url} alt={`Thumbnail for ${course.course.title}`} className="w-10 h-10 rounded-xl object-cover" />
                              ) : (
                                <div className="w-10 h-10 bg-brand-cream dark:bg-brand-surface/30 rounded-xl flex items-center justify-center"><BookOpen aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" /></div>
                              )}
                              <div>
                                <p className="font-medium text-brand-dark dark:text-brand-cream">{course.course.title}</p>
                                {course.course.estimated_minutes && <p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">~{course.course.estimated_minutes} min</p>}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">{getStatusBadge(course)}</td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex-1 h-2 bg-brand-cream dark:bg-brand-surface rounded-full overflow-hidden max-w-[100px]">
                                <div className={clsx('h-full rounded-full transition-all', isCompleted ? 'bg-brand-accent dark:bg-sage-400' : 'bg-brand-accent dark:bg-brand-accent-light')} style={{ width: `${course.progress_percentage}%` }} />
                              </div>
                              <span className="text-sm text-brand-dark/70 dark:text-brand-cream/80 w-10">{course.progress_percentage}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-sm text-brand-dark/70 dark:text-brand-cream/80">{new Date(course.enrollment.enrolled_at).toLocaleDateString()}</td>
                          <td className="px-4 py-4 text-sm">
                            {isCompleted ? (
                              <span className="flex items-center gap-1 text-brand-accent dark:text-brand-accent-light"><CheckCircle2 className="w-4 h-4" />Done</span>
                            ) : (
                              <span className={clsx(dueDate < new Date() ? 'text-red-600 dark:text-red-400' : 'text-brand-dark/70 dark:text-brand-cream/80')}>{dueDate.toLocaleDateString()}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700">
            <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              Completion Timeline
            </h2>
            {isLoading ? (
              <div className="h-32 flex items-center justify-center"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent dark:text-brand-accent-light" /></div>
            ) : (
              <div className="flex items-end justify-between gap-2 h-32">
                {completionTimeline.map((month, index) => (
                  <div key={index} className="flex-1 flex flex-col items-center">
                    <div className="w-full max-w-[40px] bg-brand-accent dark:bg-sage-400 rounded-t transition-all hover:bg-brand-accent dark:hover:bg-sage-300" style={{ height: month.count > 0 ? `${(month.count / maxCount) * 80 + 20}%` : '4px', minHeight: month.count > 0 ? '20px' : '4px' }} title={`${month.count} completed`} />
                    <p className="text-xs text-brand-dark/70 dark:text-brand-cream/80 mt-2 text-center">{month.label}</p>
                    {month.count > 0 && <p className="text-xs font-medium text-brand-accent dark:text-brand-accent-light">{month.count}</p>}
                  </div>
                ))}
              </div>
            )}
            {!isLoading && stats && (
              <div className="mt-6 pt-4 border-t border-brand-border dark:border-earth-700 grid grid-cols-3 gap-4 text-center">
                <div><p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">{stats.total_xp}</p><p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Total XP</p></div>
                <div><p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">{stats.courses_completed}</p><p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Courses Completed</p></div>
                <div><p className="text-2xl font-bold text-brand-dark dark:text-brand-cream">{stats.lessons_completed}</p><p className="text-sm text-brand-dark/70 dark:text-brand-cream/70">Lessons Completed</p></div>
              </div>
            )}
          </div>

          {/* Available Courses */}
          <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700">
            <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream flex items-center gap-2 mb-4">
              <GraduationCap aria-hidden="true" className="w-5 h-5 text-brand-accent dark:text-brand-accent-light" />
              Available Courses
            </h2>
            {allCoursesLoading ? (
              <div className="h-32 flex items-center justify-center"><Loader2 className="w-6 h-6 motion-safe:animate-spin text-brand-accent" /></div>
            ) : availableCourses.length === 0 ? (
              <p className="text-brand-dark/70 dark:text-brand-cream/80 text-center py-8">{t('staffTrainingDashboard.youAreEnrolledInAll')}</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableCourses.map((course: CourseListItem) => (
                  <div key={course.id} className="border border-brand-border dark:border-earth-700 rounded-xl p-4 hover:border-earth-400 dark:hover:border-brand-accent transition-colors">
                    <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-2">{course.title}</h3>
                    <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 line-clamp-2 mb-3">{course.description || "No description"}</p>
                    <div className="flex items-center justify-between text-xs text-brand-dark/70 dark:text-brand-cream/70 mb-3">
                      <span>{course.lesson_count} lessons</span>
                      <span>{course.estimated_minutes || 0} min</span>
                    </div>
                    <button
                      onClick={() => enrollMutation.mutate(course.id)}
                      disabled={enrollMutation.isPending}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-brand-accent text-white rounded-xl font-medium text-sm transition-colors"
                    >
                      <Plus aria-hidden="true" className="w-4 h-4" />
                      Enroll Now
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          </>
          )}
    </StaffLayout>
  );
}
