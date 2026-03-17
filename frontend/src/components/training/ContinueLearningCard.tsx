/**
 * Continue Learning Card
 * Shows enrolled courses with progress
 */
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, ChevronRight, Clock, CheckCircle } from 'lucide-react';
import { learningApi } from './api';
import { useTranslation } from '@/i18n'

export function ContinueLearningCard() {
  const { t } = useTranslation()
  const { data: courses, isLoading, error } = useQuery({
    queryKey: ['my-courses'],
    queryFn: learningApi.getMyCourses,
  });

  if (isLoading) {
    return (
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700">
        <div className="motion-safe:animate-pulse space-y-4">
          <div className="h-6 bg-brand-cream dark:bg-brand-surface rounded w-48" />
          <div className="h-24 bg-brand-cream dark:bg-brand-surface rounded" />
        </div>
      </div>
    );
  }

  if (error || !courses?.length) {
    return (
      <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700">
        <div className="text-center py-8">
          <BookOpen aria-hidden="true" className="w-12 h-12 mx-auto text-brand-dark/70 dark:text-brand-cream/80 mb-3" />
          <h3 className="font-medium text-brand-dark dark:text-brand-cream mb-2">No courses yet</h3>
          <p className="text-sm text-brand-dark/70 dark:text-brand-cream/80 mb-4">{t('components.training.continueLearningCard.startLearningSomethingNew')}</p>
          <Link
            to="/learn/catalog"
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent"
          >
            Browse Courses <ChevronRight aria-hidden="true" className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const inProgress = courses.filter(c => !c.enrollment.completed_at);
  const completed = courses.filter(c => c.enrollment.completed_at);

  return (
    <div className="bg-brand-white dark:bg-earth-800 rounded-xl p-6 shadow-sm border border-brand-border dark:border-earth-700">
      <h2 className="text-xl font-serif font-bold text-brand-dark dark:text-brand-cream mb-4">
        Continue Learning
      </h2>

      {inProgress.length > 0 && (
        <div className="space-y-3 mb-6">
          {inProgress.slice(0, 3).map((cp) => (
            <Link
              key={cp.course.id}
              to={`/learn/course/${cp.course.id}`}
              className="block p-4 bg-brand-cream dark:bg-brand-surface/50 rounded-xl hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-brand-dark dark:text-brand-cream truncate">
                    {cp.course.title}
                  </h3>
                  <div className="flex items-center gap-3 mt-1 text-sm text-brand-dark/70 dark:text-brand-cream/80">
                    <span>{cp.completed_lessons}/{cp.total_lessons} lessons</span>
                    {cp.course.estimated_minutes && (
                      <span className="flex items-center gap-1">
                        <Clock aria-hidden="true" className="w-3 h-3" />
                        {cp.course.estimated_minutes} min
                      </span>
                    )}
                  </div>
                  <div className="mt-2 h-2 bg-brand-cream dark:bg-brand-surface rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-accent rounded-full transition-all"
                      style={{ width: `${cp.progress_percentage}%` }}
                    />
                  </div>
                </div>
                <ChevronRight aria-hidden="true" className="w-5 h-5 text-brand-dark/70 dark:text-brand-cream/80 flex-shrink-0" />
              </div>
            </Link>
          ))}
        </div>
      )}

      {completed.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-brand-dark/70 dark:text-brand-cream/80 mb-2 flex items-center gap-2">
            <CheckCircle aria-hidden="true" className="w-4 h-4 text-brand-accent" />
            Completed ({completed.length})
          </h3>
          <div className="space-y-2">
            {completed.slice(0, 2).map((cp) => (
              <Link
                key={cp.course.id}
                to={`/learn/course/${cp.course.id}`}
                className="block p-3 bg-brand-cream dark:bg-brand-surface/20 rounded-xl text-brand-accent dark:text-brand-cream/70 hover:bg-brand-cream dark:hover:bg-brand-surface/30"
              >
                {cp.course.title}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
