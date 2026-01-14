import React from "react";
import { Link } from "react-router-dom";
import { Clock, BookOpen, TrendingUp } from "lucide-react";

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
    beginner: "bg-green-100 text-green-800",
    intermediate: "bg-yellow-100 text-yellow-800",
    advanced: "bg-red-100 text-red-800",
  };

  const defaultColor = "bg-gray-100 text-gray-800";
  const colorClass = difficultyColors[difficulty as keyof typeof difficultyColors] || defaultColor;

  return (
    <Link
      to={`/learning-paths/${id}`}
      className="block bg-white rounded-lg shadow-md hover:shadow-xl transition-shadow duration-200 overflow-hidden"
    >
      <div className="relative h-48 bg-gradient-to-br from-indigo-500 to-purple-600">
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

      <div className="p-6">
        <h3 className="text-xl font-bold mb-2 text-gray-900">{title}</h3>
        <p className="text-gray-600 mb-4 line-clamp-2">{description || "No description available"}</p>

        <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
          {estimated_hours !== null && (
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span>{estimated_hours}h</span>
            </div>
          )}
          {total_courses > 0 && (
            <div className="flex items-center gap-1">
              <BookOpen className="w-4 h-4" />
              <span>{total_courses} courses</span>
            </div>
          )}
        </div>

        {is_enrolled && progress !== undefined && (
          <div>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-gray-600">Progress</span>
              <span className="font-semibold text-indigo-600">{progress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </Link>
  );
};
