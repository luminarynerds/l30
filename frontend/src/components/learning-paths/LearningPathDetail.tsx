import React from "react";
import { Link } from "react-router-dom";
import { CourseInPathCard } from "./CourseInPathCard";
import { Clock, BookOpen, CheckCircle, ChevronRight } from "lucide-react";
import { useTranslation } from '@/i18n'

interface Course {
  id: number;
  course_id: number;
  course_title: string | null;
  course_thumbnail: string | null;
  is_required: boolean;
  is_completed: boolean;
  can_access: boolean;
  sort_order: number;
}

interface LearningPathDetailProps {
  title: string;
  description: string | null;
  difficulty: string | null;
  estimated_hours: number | null;
  total_courses: number;
  required_courses: number;
  optional_courses: number;
  courses: Course[];
  is_enrolled: boolean;
  enrollment_progress: number;
  isAuthenticated?: boolean;
  onEnroll?: () => void;
}

export const LearningPathDetail: React.FC<LearningPathDetailProps> = ({
  title,
  description,
  difficulty,
  estimated_hours,
  total_courses,
  required_courses,
  optional_courses: _optional_courses,
  courses,
  is_enrolled,
  enrollment_progress,
  isAuthenticated = true,
  onEnroll,
}) => {
  const { t } = useTranslation()
  const difficultyColors = {
    beginner: "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400",
    intermediate: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300",
    advanced: "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300",
  };

  const colorClass = difficultyColors[difficulty as keyof typeof difficultyColors] || "bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream";

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-brand-white dark:bg-earth-800 rounded-lg shadow-md p-8 mb-6 border border-brand-border dark:border-earth-700">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-brand-dark dark:text-brand-cream mb-2">{title}</h1>
            {difficulty && (
              <span className={`${colorClass} px-3 py-1 rounded-full text-sm font-semibold capitalize`}>
                {difficulty}
              </span>
            )}
          </div>
          {!is_enrolled && isAuthenticated && onEnroll && (
            <button
              onClick={onEnroll}
              className="bg-brand-accent text-white px-6 py-3 rounded-lg font-semibold hover:bg-brand-accent dark:hover:bg-brand-accent transition-colors"
            >
              Enroll Now
            </button>
          )}
          {!is_enrolled && !isAuthenticated && (
            <Link
              to="/account"
              className="inline-flex items-center gap-2 bg-brand-accent text-white px-6 py-3 rounded-lg font-semibold hover:bg-brand-accent dark:hover:bg-brand-accent transition-colors"
            >
              Sign In to Enroll
              <ChevronRight className="w-5 h-5" />
            </Link>
          )}
          {is_enrolled && (
            <div className="text-center">
              <div className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">{enrollment_progress}%</div>
              <div className="text-sm text-brand-dark/70 dark:text-brand-cream/80">Complete</div>
            </div>
          )}
        </div>

        {description && <p className="text-brand-dark/70 dark:text-brand-cream/80 mb-6">{description}</p>}

        <div className="flex items-center gap-6 text-sm text-earth-600 dark:text-earth-300">
          {estimated_hours !== null && (
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              <span>{estimated_hours} hours</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            <span>{total_courses} courses</span>
          </div>
          {required_courses > 0 && (
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              <span>{required_courses} required</span>
            </div>
          )}
        </div>

        {is_enrolled && enrollment_progress > 0 && (
          <div className="mt-6">
            <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-3">
              <div
                className="bg-indigo-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${enrollment_progress}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Courses List */}
      <div className="bg-white dark:bg-earth-800 rounded-lg shadow-md p-8">
        <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-6">{t('components.learningPaths.learningPathDetail.coursesInThisPath')}</h2>
        <div className="space-y-4">
          {courses.length === 0 ? (
            <p className="text-earth-600 dark:text-earth-300 text-center py-8">{t('components.learningPaths.learningPathDetail.noCoursesInThisPath')}</p>
          ) : (
            courses.map((course) => (
              <CourseInPathCard key={course.id} {...course} />
            ))
          )}
        </div>
      </div>
    </div>
  );
};
