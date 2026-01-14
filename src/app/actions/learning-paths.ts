"use server";

import { z } from "zod";
import { db } from "@/db";
import { learningPaths, learningPathCourses, learningPathEnrollments, courses } from "@/db/schema";
import { eq, and, asc, desc } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath, unstable_cache } from "next/cache";

const uuidSchema = z.string().uuid();
const slugSchema = z.string().min(1).max(255).regex(/^[a-z0-9-]+$/);

const getCachedLearningPaths = unstable_cache(
  async (featured?: boolean, published?: boolean) => {
    const conditions = [];

    if (published !== false) {
      conditions.push(eq(learningPaths.isPublished, true));
    }
    if (featured) {
      conditions.push(eq(learningPaths.isFeatured, true));
    }

    const paths = await db.query.learningPaths.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      with: {
        courses: {
          with: {
            course: true,
          },
          orderBy: [asc(learningPathCourses.order)],
        },
      },
      orderBy: [desc(learningPaths.createdAt)],
    });

    return paths;
  },
  ["learning-paths"],
  { revalidate: 60, tags: ["learning-paths"] }
);

export async function getLearningPaths(options?: { featured?: boolean; published?: boolean }) {
  return getCachedLearningPaths(options?.featured, options?.published);
}

const getCachedLearningPath = unstable_cache(
  async (slug: string) => {
    const path = await db.query.learningPaths.findFirst({
      where: eq(learningPaths.slug, slug),
      with: {
        courses: {
          with: {
            course: {
              with: {
                modules: {
                  with: {
                    lessons: true,
                  },
                },
              },
            },
          },
          orderBy: [asc(learningPathCourses.order)],
        },
        createdBy: true,
      },
    });
    return path;
  },
  ["learning-path-by-slug"],
  { revalidate: 60, tags: ["learning-paths"] }
);

export async function getLearningPath(slug: string) {
  const validatedSlug = slugSchema.parse(slug);
  return getCachedLearningPath(validatedSlug);
}

export async function enrollInLearningPath(learningPathId: string) {
  const validatedLearningPathId = uuidSchema.parse(learningPathId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Must be logged in to enroll");
  }

  // Check if already enrolled
  const existing = await db.query.learningPathEnrollments.findFirst({
    where: and(
      eq(learningPathEnrollments.userId, user.id),
      eq(learningPathEnrollments.learningPathId, validatedLearningPathId)
    ),
  });

  if (existing) {
    return existing;
  }

  // Create learning path enrollment
  const [enrollment] = await db.insert(learningPathEnrollments).values({
    userId: user.id,
    learningPathId: validatedLearningPathId,
  }).returning();

  // Auto-enroll in all courses in this path
  const pathCourses = await db.query.learningPathCourses.findMany({
    where: eq(learningPathCourses.learningPathId, validatedLearningPathId),
    orderBy: [asc(learningPathCourses.order)],
  });

  const { enrollments } = await import("@/db/schema");
  for (const pc of pathCourses) {
    // Check if already enrolled in this course
    const existingCourseEnrollment = await db.query.enrollments.findFirst({
      where: and(
        eq(enrollments.userId, user.id),
        eq(enrollments.courseId, pc.courseId)
      ),
    });

    if (!existingCourseEnrollment) {
      await db.insert(enrollments).values({
        userId: user.id,
        courseId: pc.courseId,
        status: "active",
        progress: 0,
      });
    }
  }

  revalidatePath("/learning-paths");
  revalidatePath("/dashboard");
  revalidatePath("/courses");

  return enrollment;
}

export async function getUserLearningPathEnrollments() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const enrollments = await db.query.learningPathEnrollments.findMany({
    where: eq(learningPathEnrollments.userId, user.id),
    with: {
      learningPath: {
        with: {
          courses: {
            with: {
              course: true,
            },
            orderBy: [asc(learningPathCourses.order)],
          },
        },
      },
    },
    orderBy: [desc(learningPathEnrollments.enrolledAt)],
  });

  return enrollments;
}

export async function getLearningPathProgress(learningPathId: string) {
  const validatedLearningPathId = uuidSchema.parse(learningPathId);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const enrollment = await db.query.learningPathEnrollments.findFirst({
    where: and(
      eq(learningPathEnrollments.userId, user.id),
      eq(learningPathEnrollments.learningPathId, validatedLearningPathId)
    ),
  });

  return enrollment;
}

// Admin functions
export async function createLearningPath(data: {
  title: string;
  slug: string;
  description: string;
  category?: string;
  difficulty?: "beginner" | "intermediate" | "advanced";
  thumbnailUrl?: string;
  estimatedHours?: number;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Must be logged in");
  }

  const [path] = await db.insert(learningPaths).values({
    ...data,
    createdById: user.id,
  }).returning();

  revalidatePath("/admin/learning-paths");

  return path;
}

export async function updateLearningPath(id: string, data: Partial<{
  title: string;
  slug: string;
  description: string;
  category: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  thumbnailUrl: string;
  estimatedHours: number;
  isPublished: boolean;
  isFeatured: boolean;
}>) {
  const [path] = await db.update(learningPaths)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(learningPaths.id, id))
    .returning();

  revalidatePath("/admin/learning-paths");
  revalidatePath("/learning-paths");

  return path;
}

export async function addCourseToPath(learningPathId: string, courseId: string, order: number) {
  const [link] = await db.insert(learningPathCourses).values({
    learningPathId,
    courseId,
    order,
  }).returning();

  revalidatePath("/admin/learning-paths");

  return link;
}

export async function removeCourseFromPath(learningPathId: string, courseId: string) {
  await db.delete(learningPathCourses)
    .where(and(
      eq(learningPathCourses.learningPathId, learningPathId),
      eq(learningPathCourses.courseId, courseId)
    ));

  revalidatePath("/admin/learning-paths");
}

export async function reorderPathCourses(learningPathId: string, courseIds: string[]) {
  // Update order for each course
  for (let i = 0; i < courseIds.length; i++) {
    await db.update(learningPathCourses)
      .set({ order: i })
      .where(and(
        eq(learningPathCourses.learningPathId, learningPathId),
        eq(learningPathCourses.courseId, courseIds[i])
      ));
  }

  revalidatePath("/admin/learning-paths");
}

// Recalculate learning path progress based on completed courses - optimized to avoid N+1
export async function recalculateLearningPathProgress(userId: string, courseId: string) {
  const { enrollments } = await import("@/db/schema");
  const { sql, inArray } = await import("drizzle-orm");

  // Find all learning paths that contain this course AND user is enrolled in
  const pathsWithEnrollment = await db
    .select({
      pathId: learningPathCourses.learningPathId,
      enrollmentId: learningPathEnrollments.id,
    })
    .from(learningPathCourses)
    .innerJoin(
      learningPathEnrollments,
      and(
        eq(learningPathEnrollments.learningPathId, learningPathCourses.learningPathId),
        eq(learningPathEnrollments.userId, userId)
      )
    )
    .where(eq(learningPathCourses.courseId, courseId));

  if (pathsWithEnrollment.length === 0) return;

  const pathIds = pathsWithEnrollment.map(p => p.pathId);

  // Get all required courses for these paths in one query
  const requiredCourses = await db
    .select({
      learningPathId: learningPathCourses.learningPathId,
      courseId: learningPathCourses.courseId,
    })
    .from(learningPathCourses)
    .where(
      and(
        inArray(learningPathCourses.learningPathId, pathIds),
        eq(learningPathCourses.isRequired, true)
      )
    );

  // Get all user's completed course enrollments for these courses in one query
  const requiredCourseIds = [...new Set(requiredCourses.map(c => c.courseId))];
  const completedEnrollments = await db
    .select({ courseId: enrollments.courseId })
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, userId),
        inArray(enrollments.courseId, requiredCourseIds),
        eq(enrollments.status, "completed")
      )
    );

  const completedCourseIds = new Set(completedEnrollments.map(e => e.courseId));

  // Calculate progress for each path
  for (const { pathId, enrollmentId } of pathsWithEnrollment) {
    const pathRequiredCourses = requiredCourses.filter(c => c.learningPathId === pathId);
    if (pathRequiredCourses.length === 0) continue;

    const completedCount = pathRequiredCourses.filter(c => completedCourseIds.has(c.courseId)).length;
    const progress = Math.round((completedCount / pathRequiredCourses.length) * 100);
    const isComplete = progress >= 100;

    await db.update(learningPathEnrollments)
      .set({
        progress,
        status: isComplete ? "completed" : "active",
        completedAt: isComplete ? new Date() : null,
      })
      .where(eq(learningPathEnrollments.id, enrollmentId));
  }

  revalidatePath("/learning-paths");
  revalidatePath("/dashboard");
}
