import React from "react";
import { Link } from "react-router-dom";
import { Clock, BookOpen } from "lucide-react";

interface LearningPathCardProps {
  id: number;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  difficulty: string | null;
  estimated_hours: number | null;
  total_courses?: number;
  progress?: number;
  is_enrolled?: boolean;
}

export const LearningPathCard: React.FC<LearningPathCardProps> = ({
  id,
  title,
  description,
  thumbnail_url,
  difficulty,
  estimated_hours,
  total_courses = 0,
  progress = 0,
  is_enrolled = false,
}) => {
  const difficultyColors = {
    beginner: "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400",
    intermediate: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300",
    advanced: "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300",
  };

  const defaultColor = "bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream";
  const colorClass = difficultyColors[difficulty as keyof typeof difficultyColors] || defaultColor;

  return (
    <Link
      to={`/learning-paths/${id}`}
      className="block bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-md hover:shadow-xl transition-shadow duration-200 overflow-hidden border border-lsc-border dark:border-earth-700"
    >
      <div className="relative h-48 bg-gradient-to-br from-lsc-orange/30 to-lsc-brown/30 dark:from-lsc-orange/20 dark:to-lsc-brown/40">
        {thumbnail_url ? (
          <img src={thumbnail_url} alt={title} className="w-full h-full object-cover" />
        ) : (
          <div className="flex items-center justify-center h-full">
            <BookOpen className="w-16 h-16 text-white opacity-50" />
          </div>
        )}
        {is_enrolled && (
          <div className="absolute top-2 right-2 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
            Enrolled
          </div>
        )}
        {difficulty && (
          <div className={`absolute bottom-2 left-2 ${colorClass} px-3 py-1 rounded-full text-sm font-semibold capitalize`}>
            {difficulty}
          </div>
        )}
      </div>

      <div className="p-5">
        <h3 className="text-xl font-bold mb-2 text-lsc-dark dark:text-lsc-cream line-clamp-2">{title}</h3>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-4 line-clamp-2">{description || "No description available"}</p>

        <div className="flex items-center gap-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/70 mb-4">
          {estimated_hours !== null && estimated_hours > 0 && (
            <div className="flex items-center gap-1" title="Estimated total time">
              <Clock className="w-4 h-4" />
              <span>{estimated_hours < 1 ? `${Math.round(estimated_hours * 60)}m` : `${estimated_hours}h`}</span>
            </div>
          )}
          {total_courses > 0 && (
            <div className="flex items-center gap-1">
              <BookOpen className="w-4 h-4" />
              <span>{total_courses} {total_courses === 1 ? 'course' : 'courses'}</span>
            </div>
          )}
        </div>

        {is_enrolled && progress !== undefined && (
          <div>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/80">Progress</span>
              <span className="font-semibold text-lsc-orange dark:text-lsc-orange-light">{progress}%</span>
            </div>
            <div className="w-full bg-lsc-cream dark:bg-lsc-brown rounded-full h-2">
              <div
                className="bg-lsc-orange h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </Link>
  );
};
