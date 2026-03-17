import React from "react";
import { Link } from "react-router-dom";
import { Check, Lock, BookOpen } from "lucide-react";

interface CourseInPathCardProps {
  course_id: number;
  course_title: string | null;
  course_thumbnail: string | null;
  is_required: boolean;
  is_completed: boolean;
  can_access: boolean;
  sort_order: number;
}

export const CourseInPathCard: React.FC<CourseInPathCardProps> = ({
  course_id,
  course_title,
  course_thumbnail,
  is_required,
  is_completed,
  can_access,
  sort_order,
}) => {
  const cardClasses = `
    flex items-center gap-4 p-4 rounded-lg border-2 transition-all
    ${is_completed ? "bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700" : "bg-brand-white dark:bg-earth-800 border-brand-border dark:border-earth-700"}
    ${can_access && !is_completed ? "hover:border-brand-accent dark:hover:border-brand-accent cursor-pointer" : ""}
    ${!can_access ? "opacity-60" : ""}
  `;

  const content = (
    <>
      <div className="flex-shrink-0">
        <div className="w-16 h-16 rounded-lg bg-brand-cream dark:bg-brand-surface flex items-center justify-center overflow-hidden">
          {course_thumbnail ? (
            <img src={course_thumbnail} alt={course_title || ""} className="w-full h-full object-cover" />
          ) : (
            <BookOpen className="w-8 h-8 text-brand-accent" />
          )}
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium text-brand-dark/70 dark:text-brand-cream/80">#{sort_order + 1}</span>
          {!is_required && (
            <span className="text-xs bg-brand-cream dark:bg-brand-surface text-brand-dark dark:text-brand-cream px-2 py-0.5 rounded">Optional</span>
          )}
        </div>
        <h4 className="text-lg font-semibold text-brand-dark dark:text-brand-cream truncate">
          {course_title || `Course #${course_id}`}
        </h4>
      </div>

      <div className="flex-shrink-0">
        {is_completed ? (
          <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
            <Check className="w-6 h-6 text-white" />
          </div>
        ) : !can_access ? (
          <div className="w-10 h-10 rounded-full bg-brand-cream dark:bg-brand-surface flex items-center justify-center">
            <Lock className="w-6 h-6 text-brand-dark/70 dark:text-brand-cream/70" />
          </div>
        ) : null}
      </div>
    </>
  );

  if (can_access && !is_completed) {
    return (
      <Link to={`/learning/courses/${course_id}`} className={cardClasses}>
        {content}
      </Link>
    );
  }

  return <div className={cardClasses}>{content}</div>;
};
