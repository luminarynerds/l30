/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from "react-router-dom";
import { Compass, TrendingUp, Clock } from "lucide-react";
import { CourseThumbnail } from "@/components/training";
import type { RecommendedCourse } from "@/types/learning";

interface RecommendedCoursesProps {
  courses: RecommendedCourse[];
}

export function RecommendedCourses({ courses }: RecommendedCoursesProps) {
  return (
    <div>
      <h2 className="text-xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
        <Compass aria-hidden="true" className="w-5 h-5 text-lsc-orange" />
        Recommended for You
      </h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {courses.map(course => (
          <Link key={course.id} to={`/learn/course/${course.id}`} className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden hover:shadow-md hover:border-lsc-orange dark:hover:border-lsc-orange transition-all group">
            <CourseThumbnail title={course.title} size="sm" className="w-full rounded-t-xl" />
            <div className="p-4">
              <h3 className="font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange line-clamp-1" title={course.title}>{course.title}</h3>
              <p className="text-xs text-lsc-orange dark:text-lsc-orange-light mt-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />{course.reason}
              </p>
              <div className="flex items-center gap-3 mt-2 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                {course.difficulty && <span className="capitalize">{course.difficulty}</span>}
                {course.estimated_minutes && (<span className="flex items-center gap-1"><Clock className="w-3 h-3" />{course.estimated_minutes} min</span>)}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
