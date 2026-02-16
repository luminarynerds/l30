import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { learningApi } from '@/api/learning-api';
import { ArrowRight, CheckCircle, Clock } from 'lucide-react';

interface ProgressData {
  course_id: number;
  course_title: string;
  progress_percentage: number;
  completed_lessons: number;
  total_lessons: number;
  in_progress_lessons: number;
  next_lesson_id?: number;
  next_lesson_title?: string;
}

interface ProgressDashboardProps {
  courseId: number;
  onLessonSelect?: (lessonId: number) => void;
}

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({ courseId, onLessonSelect }) => {
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadProgress();
  }, [courseId]);

  const loadProgress = async () => {
    setLoading(true);
    try {
      const data = await learningApi.getCourseProgress(courseId);
      setProgress(data);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Failed to load progress data',
        variant: 'destructive',
      });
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
              <span className="text-sm font-normal text-green-600 flex items-center gap-1">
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
              <p className="text-2xl font-bold text-green-600">{progress.completed_lessons}</p>
              <p className="text-xs text-gray-600">Completed</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">{progress.in_progress_lessons}</p>
              <p className="text-xs text-gray-600">In Progress</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-400">{remainingLessons}</p>
              <p className="text-xs text-gray-600">Remaining</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {progress.next_lesson_id && !allCompleted && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-base">Next Lesson</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="font-semibold">{progress.next_lesson_title}</p>
              <p className="text-sm text-gray-600 mt-1">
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
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="text-green-900">Course Complete!</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-green-800 mb-4">
              You have successfully completed all lessons. You can now download your certificate.
            </p>
            <Button className="w-full bg-green-600 hover:bg-green-700">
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
              <span className="text-gray-600">Total Lessons</span>
              <span className="font-semibold">{progress.total_lessons}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Completion Rate</span>
              <span className="font-semibold">{progress.progress_percentage.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Status</span>
              <span className={`font-semibold ${allCompleted ? 'text-green-600' : 'text-blue-600'}`}>
                {allCompleted ? 'Completed' : 'In Progress'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
