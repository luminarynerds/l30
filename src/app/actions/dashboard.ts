"use server";

import { db } from "@/db";
import { enrollments, certificates, courses, modules, lessons, lessonProgress } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { getOptionalUser } from "@/lib/auth";
import { and, eq, notInArray, sql, desc, asc } from "drizzle-orm";

export type DashboardStats = {
  completed: number;
  inProgress: number;
  certifications: number;
};

export async function getDashboardStats(): Promise<DashboardStats> {
  const user = await getOptionalUser();
  if (!user) {
    return { completed: 0, inProgress: 0, certifications: 0 };
  }
  const userId = user.id;

  const [completedResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(enrollments)
    .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "completed")));

  const [inProgressResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(enrollments)
    .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "active")));

  const [certificationsResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(certificates)
    .where(eq(certificates.userId, userId));

  return {
    completed: Number(completedResult?.count ?? 0),
    inProgress: Number(inProgressResult?.count ?? 0),
    certifications: Number(certificationsResult?.count ?? 0),
  };
}

export type RecommendedCourse = {
  id: string;
  slug: string;
  title: string;
  difficulty: "beginner" | "intermediate" | "advanced" | null;
  category: string;
};

export async function getRecommendedCourses(limit = 3): Promise<RecommendedCourse[]> {
  const user = await getOptionalUser();

  const enrolledCourseIds = user
    ? await db
        .select({ courseId: enrollments.courseId })
        .from(enrollments)
        .where(eq(enrollments.userId, user.id))
    : [];

  const enrolledIds = enrolledCourseIds.map((e) => e.courseId);

  const recommended = await db
    .select({
      id: courses.id,
      slug: courses.slug,
      title: courses.title,
      difficulty: courses.difficulty,
      category: courses.category,
    })
    .from(courses)
    .where(
      enrolledIds.length > 0
        ? and(eq(courses.isPublished, true), notInArray(courses.id, enrolledIds))
        : eq(courses.isPublished, true)
    )
    .limit(limit);

  return recommended;
}

// Get detailed current course with module info for "Continue Learning" card
export type CurrentCourseDetail = {
  courseId: string;
  title: string;
  slug: string;
  progress: number;
  currentModuleName: string;
  totalLessons: number;
  completedLessons: number;
  nextLessonId: string | null;
  nextLessonTitle: string | null;
} | null;

export async function getCurrentCourseDetail(): Promise<CurrentCourseDetail> {
  const user = await getOptionalUser();
  if (!user) return null;
  const userId = user.id;

  // Single query: Get enrollment with course, all lessons, and completion status
  const [enrollment] = await db
    .select({
      id: enrollments.id,
      progress: enrollments.progress,
      courseId: enrollments.courseId,
      course: {
        id: courses.id,
        title: courses.title,
        slug: courses.slug,
      },
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "active")))
    .orderBy(desc(enrollments.enrolledAt))
    .limit(1);

  if (!enrollment) return null;

  // Single query: Get all lessons with module info and completion status via LEFT JOIN
  const courseLessonsWithProgress = await db
    .select({
      lessonId: lessons.id,
      lessonTitle: lessons.title,
      lessonOrder: lessons.order,
      moduleId: modules.id,
      moduleName: modules.title,
      moduleOrder: modules.order,
      isCompleted: sql<boolean>`COALESCE(${lessonProgress.completed}, false)`.as("is_completed"),
    })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .leftJoin(
      lessonProgress,
      and(
        eq(lessonProgress.lessonId, lessons.id),
        eq(lessonProgress.userId, userId)
      )
    )
    .where(eq(modules.courseId, enrollment.course.id))
    .orderBy(asc(modules.order), asc(lessons.order));

  if (courseLessonsWithProgress.length === 0) {
    return {
      courseId: enrollment.course.id,
      title: enrollment.course.title,
      slug: enrollment.course.slug,
      progress: enrollment.progress ?? 0,
      currentModuleName: "Getting Started",
      totalLessons: 0,
      completedLessons: 0,
      nextLessonId: null,
      nextLessonTitle: null,
    };
  }

  const completedLessons = courseLessonsWithProgress.filter((l) => l.isCompleted).length;
  const nextLesson = courseLessonsWithProgress.find((l) => !l.isCompleted);

  return {
    courseId: enrollment.course.id,
    title: enrollment.course.title,
    slug: enrollment.course.slug,
    progress: enrollment.progress ?? 0,
    currentModuleName: nextLesson?.moduleName ?? courseLessonsWithProgress[0].moduleName,
    totalLessons: courseLessonsWithProgress.length,
    completedLessons,
    nextLessonId: nextLesson?.lessonId ?? null,
    nextLessonTitle: nextLesson?.lessonTitle ?? null,
  };
}

// Get next milestone (nearest certificate or course completion)
export type NextMilestone = {
  type: "certificate" | "course_completion";
  title: string;
  courseSlug: string;
  lessonsRemaining: number;
} | null;

export async function getNextMilestone(): Promise<NextMilestone> {
  const user = await getOptionalUser();
  if (!user) return null;
  const userId = user.id;

  // Single query: Get the course closest to completion with remaining lesson count
  // Uses subqueries to calculate total and completed lessons in one round trip
  const activeEnrollmentsWithStats = await db
    .select({
      courseId: enrollments.courseId,
      progress: enrollments.progress,
      courseTitle: courses.title,
      courseSlug: courses.slug,
      totalLessons: sql<number>`(
        SELECT COUNT(*)
        FROM lessons l
        INNER JOIN modules m ON l.module_id = m.id
        WHERE m.course_id = ${enrollments.courseId}
      )`.as("total_lessons"),
      completedLessons: sql<number>`(
        SELECT COUNT(*)
        FROM lesson_progress lp
        INNER JOIN lessons l ON lp.lesson_id = l.id
        INNER JOIN modules m ON l.module_id = m.id
        WHERE m.course_id = ${enrollments.courseId}
          AND lp.user_id = ${userId}
          AND lp.completed = true
      )`.as("completed_lessons"),
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "active")))
    .orderBy(desc(enrollments.progress))
    .limit(1);

  if (activeEnrollmentsWithStats.length === 0) return null;

  const closest = activeEnrollmentsWithStats[0];
  const remaining = Number(closest.totalLessons) - Number(closest.completedLessons);

  return {
    type: "certificate",
    title: closest.courseTitle,
    courseSlug: closest.courseSlug,
    lessonsRemaining: remaining,
  };
}

// Get recent completion for celebration
export type RecentCompletion = {
  type: "lesson" | "course";
  title: string;
  courseTitle: string;
  courseSlug: string;
  completedAt: Date;
} | null;

export async function getRecentCompletion(): Promise<RecentCompletion> {
  const user = await getOptionalUser();
  if (!user) return null;
  const userId = user.id;

  // Check for recently completed course first
  const [recentCourse] = await db
    .select({
      title: courses.title,
      slug: courses.slug,
      completedAt: enrollments.completedAt,
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "completed")))
    .orderBy(desc(enrollments.completedAt))
    .limit(1);

  // Check for recently completed lesson
  const [recentLesson] = await db
    .select({
      lessonTitle: lessons.title,
      courseTitle: courses.title,
      courseSlug: courses.slug,
      completedAt: lessonProgress.completedAt,
    })
    .from(lessonProgress)
    .innerJoin(lessons, eq(lessonProgress.lessonId, lessons.id))
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .innerJoin(courses, eq(modules.courseId, courses.id))
    .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.completed, true)))
    .orderBy(desc(lessonProgress.completedAt))
    .limit(1);

  // Return whichever is more recent
  const courseTime = recentCourse?.completedAt?.getTime() ?? 0;
  const lessonTime = recentLesson?.completedAt?.getTime() ?? 0;

  if (courseTime > lessonTime && recentCourse?.completedAt) {
    return {
      type: "course",
      title: recentCourse.title,
      courseTitle: recentCourse.title,
      courseSlug: recentCourse.slug,
      completedAt: recentCourse.completedAt,
    };
  }

  if (recentLesson?.completedAt) {
    return {
      type: "lesson",
      title: recentLesson.lessonTitle,
      courseTitle: recentLesson.courseTitle,
      courseSlug: recentLesson.courseSlug,
      completedAt: recentLesson.completedAt,
    };
  }

  return null;
}

// Get user's display name
export async function getUserDisplayName(): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  return user.user_metadata?.name || user.email?.split("@")[0] || null;
}

// Get assigned/required courses (for compliance training)
export type AssignedCourse = {
  courseId: string;
  title: string;
  slug: string;
  progress: number;
  dueDate: Date | null;
  isOverdue: boolean;
  daysUntilDue: number | null;
};

export async function getAssignedCourses(): Promise<AssignedCourse[]> {
  const user = await getOptionalUser();
  if (!user) return [];
  const userId = user.id;

  const assigned = await db
    .select({
      courseId: enrollments.courseId,
      progress: enrollments.progress,
      dueDate: enrollments.dueDate,
      title: courses.title,
      slug: courses.slug,
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(
      and(
        eq(enrollments.userId, userId),
        eq(enrollments.isRequired, true),
        eq(enrollments.status, "active")
      )
    )
    .orderBy(asc(enrollments.dueDate));

  const now = new Date();

  return assigned.map((a) => {
    const dueDate = a.dueDate;
    const isOverdue = dueDate ? dueDate < now : false;
    const daysUntilDue = dueDate
      ? Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      : null;

    return {
      courseId: a.courseId,
      title: a.title,
      slug: a.slug,
      progress: a.progress ?? 0,
      dueDate,
      isOverdue,
      daysUntilDue,
    };
  });
}

// Get user preferences for dashboard display
export async function getDashboardPreferences(): Promise<{ hideStreak: boolean }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { hideStreak: false };
  }

  const { userPreferences } = await import("@/db/schema");
  const [prefs] = await db
    .select({ hideStreak: userPreferences.hideStreak })
    .from(userPreferences)
    .where(eq(userPreferences.userId, user.id))
    .limit(1);

  return { hideStreak: prefs?.hideStreak ?? false };
}
