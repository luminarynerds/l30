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
    ${is_completed ? "bg-green-50 border-green-300" : "bg-white border-gray-200"}
    ${can_access && !is_completed ? "hover:border-indigo-400 cursor-pointer" : ""}
    ${!can_access ? "opacity-60" : ""}
  `;

  const content = (
    <>
      <div className="flex-shrink-0">
        <div className="w-16 h-16 rounded-lg bg-gray-200 flex items-center justify-center overflow-hidden">
          {course_thumbnail ? (
            <img src={course_thumbnail} alt={course_title || ""} className="w-full h-full object-cover" />
          ) : (
            <BookOpen className="w-8 h-8 text-gray-600" />
          )}
        </div>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium text-gray-500">#{sort_order + 1}</span>
          {!is_required && (
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">Optional</span>
          )}
        </div>
        <h4 className="text-lg font-semibold text-gray-900 truncate">
          {course_title || `Course #${course_id}`}
        </h4>
      </div>

      <div className="flex-shrink-0">
        {is_completed ? (
          <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
            <Check className="w-6 h-6 text-white" />
          </div>
        ) : !can_access ? (
          <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
            <Lock className="w-6 h-6 text-gray-600" />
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
