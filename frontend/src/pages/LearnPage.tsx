/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react-refresh/only-export-components */
import * as Sentry from "@/lib/sentry-lazy"
import { useState, useEffect, useMemo } from 'react';
import { Coffee, Lightbulb, RefreshCw, Clock, Star, Shuffle, Target, Zap, TrendingUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/PreferencesContext';
import api from '../api/api';
import { logger } from '@/utils/logger';
import { GentleProgress } from '../components/training';
import { API_BASE } from '@/api/types'
import { useTranslation } from '@/i18n'
import type { EnrolledCourse, RecentlyViewedCourse, RecommendedCourse, LearningPath, LastLesson } from '../types/learning';
import { getRecentlyViewed, getLastLesson } from '../services/learning-storage';
import { usePageTitle } from '@/hooks/usePageTitle'
import { useBranding } from '@/contexts/BrandingContext'
import {
  LearnHeader,
  QuickResumeBanner,
  QuickPicks,
  CourseSearchBar,
  RecentlyViewed,
  InProgressCourses,
  CompletedCourses,
  RecommendedCourses,
  LearningPathsSection,
  CourseCollections,
  EmptyState,
  LearnSidebar,
} from './learn/components';

export { addToRecentlyViewed, setLastLesson } from '../services/learning-storage';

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
  const branding = useBranding()
  usePageTitle('Learning Center', `Free courses, workshops, and learning paths at ${branding.library_short_name}. From digital literacy to professional development.`)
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
  const [_error, setError] = useState<string | null>(null);
  const dailyTip = useMemo(() => getDailyTip(), []);

  useEffect(() => {
    // Load recently viewed and last lesson (localStorage now, API when available)
    getRecentlyViewed(isAuthenticated).then(setRecentlyViewed);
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
      setAllCourses(courses as RecommendedCourse[]);
      setLearningPaths(paths as LearningPath[]);
      if (enrolled) {
        setEnrolledCourses(enrolled as EnrolledCourse[]);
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
    <main className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <LearnHeader isAuthenticated={isAuthenticated} firstName={user?.first_name} />

        {lastLesson && !searchTerm && (
          <QuickResumeBanner lastLesson={lastLesson} />
        )}

        {!searchTerm && (
          <QuickPicks quickPicks={quickPicks} />
        )}

        {enrolledCourses.length > 0 && (
          <CourseSearchBar searchTerm={searchTerm} onSearchChange={setSearchTerm} />
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {enrolledCourses.length > 0 && (
              <GentleProgress completed={completedLessons} total={totalLessons} showPercentage />
            )}

            {recentlyViewed.length > 0 && !searchTerm && (
              <RecentlyViewed courses={recentlyViewed} />
            )}

            {inProgress.length > 0 && (
              <InProgressCourses courses={inProgress} />
            )}

            {completed.length > 0 && (
              <CompletedCourses courses={completed} />
            )}

            {recommendations.length > 0 && !searchTerm && (
              <RecommendedCourses courses={recommendations} />
            )}

            {learningPaths.length > 0 && !searchTerm && (
              <LearningPathsSection paths={learningPaths} />
            )}

            {courseCollections.length > 0 && !searchTerm && (
              <CourseCollections collections={courseCollections} />
            )}

            {enrolledCourses.length === 0 && (
              <EmptyState
                isAuthenticated={isAuthenticated}
                searchTerm={searchTerm}
                hasEnrolledCourses={false}
                onClearSearch={() => setSearchTerm('')}
              />
            )}

            {searchTerm && filteredEnrolled.length === 0 && enrolledCourses.length > 0 && (
              <EmptyState
                isAuthenticated={isAuthenticated}
                searchTerm={searchTerm}
                hasEnrolledCourses={true}
                onClearSearch={() => setSearchTerm('')}
              />
            )}
          </div>

          <LearnSidebar
            isAuthenticated={isAuthenticated}
            hideGamification={preferences.hide_gamification}
            hasEnrolledCourses={enrolledCourses.length > 0}
            motivationalMessage={motivationalMessage}
            dailyTip={dailyTip}
          />
        </div>
      </div>
    </main>
  );
}
