/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';
import { learningAPI } from '@/api/learning-api';

interface CourseProgressResponse {
  completed_lessons: number;
  total_lessons: number;
  percentage: number;
  course_title?: string;
  progress_percentage: number;
  in_progress_lessons?: number;
  next_lesson_id?: number;
  next_lesson_title?: string;
}
import { ArrowRight, CheckCircle } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface ProgressDashboardProps {
  courseId: number;
  onLessonSelect?: (lessonId: number) => void;
}

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({ courseId, onLessonSelect }) => {
  const { t } = useTranslation()
  const [progress, setProgress] = useState<CourseProgressResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProgress();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const loadProgress = async () => {
    setLoading(true);
    try {
      const data = await learningAPI.getUserProgress(courseId);
      setProgress(data);
    } catch (_error: unknown) {
      toast.error(t('components.learning.progressDashboard.failedToLoadProgressData'));
    } finally {
      setLoading(false);
    }
  };

  if (loading || !progress) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p>Loading progress...</p>
        </CardContent>
      </Card>
    );
  }

  const remainingLessons = progress.total_lessons - progress.completed_lessons;
  const allCompleted = remainingLessons === 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{progress.course_title}</span>
            {allCompleted && (
              <span className="text-sm font-normal text-status-success-600 flex items-center gap-1">
                <CheckCircle className="w-4 h-4" />
                Complete
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <p className="text-sm font-medium">Overall Progress</p>
              <p className="text-sm font-bold">{progress.progress_percentage.toFixed(1)}%</p>
            </div>
            <Progress value={progress.progress_percentage} className="h-3" />
          </div>

          <div className="grid grid-cols-3 gap-4 mt-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-status-success-600">{progress.completed_lessons}</p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Completed</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-lsc-rose dark:text-lsc-rose-light">{progress.in_progress_lessons}</p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">In Progress</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-lsc-dark/70 dark:text-lsc-cream/70">{remainingLessons}</p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Remaining</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {progress.next_lesson_id && !allCompleted && (
        <Card className="border-lsc-border dark:border-earth-700 bg-earth-50 dark:bg-earth-800/20">
          <CardHeader>
            <CardTitle className="text-base">Next Lesson</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-semibold">{progress.next_lesson_title}</p>
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                {progress.total_lessons - progress.completed_lessons} lesson(s) remaining
              </p>
            </div>
            <Button
              onClick={() => onLessonSelect?.(progress.next_lesson_id!)}
              className="w-full"
            >
              <span>Continue Learning</span>
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      )}

      {allCompleted && (
        <Card className="border-status-success-200 dark:border-status-success-800 bg-status-success-50 dark:bg-status-success-900/20">
          <CardHeader>
            <CardTitle className="text-status-success-900 dark:text-status-success-300">Course Complete!</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-status-success-800 dark:text-status-success-300 mb-4">
              You have successfully completed all lessons. You can now download your certificate.
            </p>
            <Button className="w-full bg-status-success-600 hover:bg-status-success-700">
              Download Certificate
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Progress Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Total Lessons</span>
              <span className="font-semibold">{progress.total_lessons}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Completion Rate</span>
              <span className="font-semibold">{progress.progress_percentage.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Status</span>
              <span className={`font-semibold ${allCompleted ? 'text-status-success-600' : 'text-lsc-rose dark:text-lsc-rose-light'}`}>
                {allCompleted ? 'Completed' : 'In Progress'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
