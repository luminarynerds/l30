"use server";

import { db } from "@/db";
import { lessonProgress, lessons, modules, enrollments } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { requireUser, getOptionalUser } from "@/lib/auth";
import { uuidSchema } from "@/lib/validation";
import { calculateCourseProgressPercentage } from "@/lib/progress-utils";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { recalculateEnrollmentProgress } from "./enrollments";
import { recordActivity } from "./activity";
import { checkAndUnlockAchievements } from "./achievements";

async function verifyEnrollmentForLesson(userId: string, lessonId: string): Promise<boolean> {
  const [lesson] = await db
    .select({ moduleId: lessons.moduleId })
    .from(lessons)
    .where(eq(lessons.id, lessonId))
    .limit(1);

  if (!lesson) return false;

  const [module] = await db
    .select({ courseId: modules.courseId })
    .from(modules)
    .where(eq(modules.id, lesson.moduleId))
    .limit(1);

  if (!module) return false;

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, module.courseId)))
    .limit(1);

  return !!enrollment;
}

export async function markLessonComplete(lessonId: string) {
  const validatedLessonId = uuidSchema.parse(lessonId);
  const user = await requireUser();
  const userId = user.id;

  const isEnrolled = await verifyEnrollmentForLesson(userId, validatedLessonId);
  if (!isEnrolled) {
    throw new Error("Must be enrolled in this course");
  }

  const existing = await db
    .select()
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, validatedLessonId)))
    .limit(1);

  if (existing.length > 0 && existing[0].completed) {
    return existing[0];
  }

  let progress;
  if (existing.length > 0) {
    [progress] = await db
      .update(lessonProgress)
      .set({
        completed: true,
        completedAt: new Date(),
      })
      .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, validatedLessonId)))
      .returning();
  } else {
    [progress] = await db
      .insert(lessonProgress)
      .values({
        userId,
        lessonId: validatedLessonId,
        completed: true,
        completedAt: new Date(),
      })
      .returning();
  }

  const [lesson] = await db
    .select({ moduleId: lessons.moduleId, durationMinutes: lessons.durationMinutes })
    .from(lessons)
    .where(eq(lessons.id, validatedLessonId))
    .limit(1);

  if (lesson) {
    const [module] = await db
      .select({ courseId: modules.courseId })
      .from(modules)
      .where(eq(modules.id, lesson.moduleId))
      .limit(1);

    if (module) {
      await recalculateEnrollmentProgress(module.courseId);
    }
  }

  const lessonDuration = lesson?.durationMinutes ?? 5;
  await recordActivity(lessonDuration, 1);
  await checkAndUnlockAchievements();

  revalidatePath("/courses");
  revalidatePath(`/courses/[slug]`, "page");
  return progress;
}

export async function markLessonIncomplete(lessonId: string) {
  const validatedLessonId = uuidSchema.parse(lessonId);
  const user = await requireUser();
  const userId = user.id;

  const isEnrolled = await verifyEnrollmentForLesson(userId, validatedLessonId);
  if (!isEnrolled) {
    throw new Error("Must be enrolled in this course");
  }

  const [progress] = await db
    .update(lessonProgress)
    .set({
      completed: false,
      completedAt: null,
    })
    .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, validatedLessonId)))
    .returning();

  const [lesson] = await db
    .select({ moduleId: lessons.moduleId })
    .from(lessons)
    .where(eq(lessons.id, validatedLessonId))
    .limit(1);

  if (lesson) {
    const [module] = await db
      .select({ courseId: modules.courseId })
      .from(modules)
      .where(eq(modules.id, lesson.moduleId))
      .limit(1);

    if (module) {
      await recalculateEnrollmentProgress(module.courseId);
    }
  }

  revalidatePath("/courses");
  revalidatePath(`/courses/[slug]`, "page");
  return progress;
}

export async function getLessonProgress(courseId: string) {
  const validatedCourseId = uuidSchema.parse(courseId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return [];

  const courseLessons = await db
    .select({ id: lessons.id })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(eq(modules.courseId, validatedCourseId));

  if (courseLessons.length === 0) return [];

  const lessonIds = courseLessons.map((l) => l.id);

  const progress = await db
    .select({
      lessonId: lessonProgress.lessonId,
      completed: lessonProgress.completed,
      completedAt: lessonProgress.completedAt,
    })
    .from(lessonProgress)
    .where(
      and(
        eq(lessonProgress.userId, user.id),
        inArray(lessonProgress.lessonId, lessonIds)
      )
    );

  return progress;
}

export async function calculateCourseProgress(courseId: string): Promise<number> {
  const validatedCourseId = uuidSchema.parse(courseId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return 0;

  return calculateCourseProgressPercentage(user.id, validatedCourseId);
}

export async function getCompletedLessonIds(courseId: string): Promise<string[]> {
  const validatedCourseId = uuidSchema.parse(courseId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return [];

  const courseLessons = await db
    .select({ id: lessons.id })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(eq(modules.courseId, validatedCourseId));

  if (courseLessons.length === 0) return [];

  const lessonIds = courseLessons.map((l) => l.id);

  const completed = await db
    .select({ lessonId: lessonProgress.lessonId })
    .from(lessonProgress)
    .where(
      and(
        eq(lessonProgress.userId, user.id),
        eq(lessonProgress.completed, true),
        inArray(lessonProgress.lessonId, lessonIds)
      )
    );

  return completed.map((c) => c.lessonId);
}
