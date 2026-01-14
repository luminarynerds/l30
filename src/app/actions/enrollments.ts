"use server";

import { db } from "@/db";
import { enrollments, courses, modules } from "@/db/schema";
import { requireUser, getOptionalUser } from "@/lib/auth";
import { uuidSchema, slugSchema, progressSchema } from "@/lib/validation";
import { calculateCourseProgressPercentage } from "@/lib/progress-utils";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { checkAndUnlockAchievements } from "./achievements";
import { recalculateLearningPathProgress } from "./learning-paths";
import { autoIssueCertificate } from "./certificates";
import { createNotification } from "./notifications";

export async function enrollInCourse(courseId: string) {
  const validatedCourseId = uuidSchema.parse(courseId);
  const user = await requireUser();
  const userId = user.id;

  const existing = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, validatedCourseId)))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  const [enrollment] = await db
    .insert(enrollments)
    .values({
      userId,
      courseId: validatedCourseId,
      status: "active",
      progress: 0,
    })
    .returning();

  revalidatePath("/courses");
  revalidatePath(`/courses/[slug]`, "page");
  return enrollment;
}

export async function getEnrollment(courseId: string) {
  const validatedCourseId = uuidSchema.parse(courseId);
  const user = await getOptionalUser();
  if (!user) return null;
  const userId = user.id;

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, validatedCourseId)))
    .limit(1);

  return enrollment || null;
}

export async function getEnrollmentBySlug(slug: string) {
  const validatedSlug = slugSchema.parse(slug);
  const user = await getOptionalUser();
  if (!user) return null;
  const userId = user.id;

  const [course] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.slug, validatedSlug))
    .limit(1);

  if (!course) return null;

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, course.id)))
    .limit(1);

  return enrollment || null;
}

export async function getUserEnrollments() {
  const user = await getOptionalUser();
  if (!user) return [];
  const userId = user.id;

  const userEnrollments = await db
    .select({
      id: enrollments.id,
      status: enrollments.status,
      progress: enrollments.progress,
      enrolledAt: enrollments.enrolledAt,
      completedAt: enrollments.completedAt,
      course: {
        id: courses.id,
        title: courses.title,
        slug: courses.slug,
        description: courses.description,
        category: courses.category,
        difficulty: courses.difficulty,
        durationMinutes: courses.durationMinutes,
        thumbnailUrl: courses.thumbnailUrl,
      },
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(eq(enrollments.userId, userId))
    .orderBy(enrollments.enrolledAt);

  return userEnrollments;
}

export async function updateProgress(enrollmentId: string, progress: number) {
  const validatedEnrollmentId = uuidSchema.parse(enrollmentId);
  const validatedProgress = progressSchema.parse(progress);
  const user = await requireUser();
  const userId = user.id;

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.id, validatedEnrollmentId), eq(enrollments.userId, userId)))
    .limit(1);

  if (!enrollment) {
    throw new Error("Enrollment not found");
  }

  const updateData: { progress: number; status?: "active" | "completed"; completedAt?: Date } = {
    progress: validatedProgress,
  };

  if (validatedProgress >= 100) {
    updateData.status = "completed";
    updateData.completedAt = new Date();
  }

  const [updated] = await db
    .update(enrollments)
    .set(updateData)
    .where(eq(enrollments.id, validatedEnrollmentId))
    .returning();

  if (validatedProgress >= 100) {
    await checkAndUnlockAchievements();
    // Update learning path progress when course is completed
    await recalculateLearningPathProgress(userId, enrollment.courseId);
    // Auto-issue certificate on course completion
    await autoIssueCertificate(userId, enrollment.courseId);

    // Send notifications
    const [course] = await db
      .select({ title: courses.title, slug: courses.slug })
      .from(courses)
      .where(eq(courses.id, enrollment.courseId))
      .limit(1);

    if (course) {
      await createNotification(
        userId,
        "course_completed",
        "Course Completed!",
        `Congratulations! You've completed "${course.title}".`,
        { courseId: enrollment.courseId, courseSlug: course.slug }
      );

      await createNotification(
        userId,
        "certificate_earned",
        "Certificate Earned!",
        `Your certificate for "${course.title}" is ready to download.`,
        { courseId: enrollment.courseId, courseSlug: course.slug }
      );
    }
  }

  revalidatePath("/courses");
  revalidatePath(`/courses/[slug]`, "page");
  return updated;
}

export async function getCurrentCourse() {
  const user = await getOptionalUser();
  if (!user) return null;
  const userId = user.id;

  // Get the most recent active enrollment with course details
  const [enrollment] = await db
    .select({
      id: enrollments.id,
      progress: enrollments.progress,
      course: {
        id: courses.id,
        title: courses.title,
        slug: courses.slug,
        durationMinutes: courses.durationMinutes,
      },
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(and(eq(enrollments.userId, userId), eq(enrollments.status, "active")))
    .orderBy(sql`${enrollments.enrolledAt} DESC`)
    .limit(1);

  if (!enrollment) return null;

  // Get module count for this course
  const moduleCount = await db
    .select({ count: sql<number>`count(*)` })
    .from(modules)
    .where(eq(modules.courseId, enrollment.course.id));

  // Calculate current module based on progress
  const totalModules = Number(moduleCount[0].count) || 1;
  const progress = enrollment.progress ?? 0;
  const currentModule = Math.max(1, Math.ceil((progress / 100) * totalModules));
  const minutesLeft = Math.round((enrollment.course.durationMinutes || 30) * (1 - progress / 100));

  return {
    title: enrollment.course.title,
    slug: enrollment.course.slug,
    currentModule,
    totalModules,
    minutesLeft: Math.max(5, minutesLeft),
  };
}

export async function recalculateEnrollmentProgress(courseId: string) {
  const validatedCourseId = uuidSchema.parse(courseId);
  const user = await getOptionalUser();
  if (!user) return;
  const userId = user.id;

  const [enrollment] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, validatedCourseId)))
    .limit(1);

  if (!enrollment) return;

  const progress = await calculateCourseProgressPercentage(userId, validatedCourseId);
  await updateProgress(enrollment.id, progress);
}
