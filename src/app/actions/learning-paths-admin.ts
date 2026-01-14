"use server";

import { db } from "@/db";
import { learningPaths, learningPathCourses, courses, users } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { AuthorizationError } from "@/lib/auth";
import { uuidSchema } from "@/lib/validation";
import { eq, desc, sql, asc, and, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

function getQueryApi() {
  return (db as typeof db & { query?: typeof db.query }).query;
}

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new AuthorizationError("Not authenticated");
  }

  const queryApi = getQueryApi();
  const dbUser = queryApi?.users?.findFirst
    ? await queryApi.users.findFirst({
        where: eq(users.id, user.id),
        columns: { role: true },
      })
    : (await db
        .select({ role: users.role })
        .from(users)
        .where(eq(users.id, user.id)))[0];

  if (!dbUser || dbUser.role !== "admin") {
    throw new AuthorizationError("Admin role required");
  }

  return user;
}

const learningPathSchema = z.object({
  title: z.string().min(1).max(255),
  slug: z.string().min(1).max(255).regex(/^[a-z0-9-]+$/),
  description: z.string().min(1),
  thumbnailUrl: z.string().url().optional().or(z.literal("")),
  category: z.string().optional(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  estimatedHours: z.number().int().min(0).optional(),
});

export async function getAllLearningPaths() {
  await requireAdmin();

  const paths = await db
    .select({
      id: learningPaths.id,
      title: learningPaths.title,
      slug: learningPaths.slug,
      description: learningPaths.description,
      thumbnailUrl: learningPaths.thumbnailUrl,
      category: learningPaths.category,
      difficulty: learningPaths.difficulty,
      estimatedHours: learningPaths.estimatedHours,
      isPublished: learningPaths.isPublished,
      isFeatured: learningPaths.isFeatured,
      createdAt: learningPaths.createdAt,
      courseCount: sql<number>`(SELECT COUNT(*) FROM learning_path_courses WHERE learning_path_courses.learning_path_id = learning_paths.id)::int`,
    })
    .from(learningPaths)
    .orderBy(desc(learningPaths.createdAt));

  return paths;
}

export async function getLearningPathDetails(pathId: string) {
  await requireAdmin();
  const validatedId = uuidSchema.parse(pathId);
  const queryApi = getQueryApi();

  const path = queryApi?.learningPaths?.findFirst
    ? await queryApi.learningPaths.findFirst({
        where: eq(learningPaths.id, validatedId),
      })
    : (
        await db
          .select()
          .from(learningPaths)
          .where(eq(learningPaths.id, validatedId))
      )[0];

  if (!path) {
    throw new Error("Learning path not found");
  }

  const pathCourses = await db
    .select({
      id: learningPathCourses.id,
      courseId: learningPathCourses.courseId,
      order: learningPathCourses.order,
      isRequired: learningPathCourses.isRequired,
      course: {
        id: courses.id,
        title: courses.title,
        slug: courses.slug,
        category: courses.category,
        difficulty: courses.difficulty,
        isPublished: courses.isPublished,
      },
    })
    .from(learningPathCourses)
    .innerJoin(courses, eq(learningPathCourses.courseId, courses.id))
    .where(eq(learningPathCourses.learningPathId, validatedId))
    .orderBy(asc(learningPathCourses.order));

  return {
    ...path,
    courses: pathCourses,
  };
}

export async function createLearningPath(formData: FormData) {
  const admin = await requireAdmin();

  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const category = formData.get("category") as string;
  const difficulty = formData.get("difficulty") as "beginner" | "intermediate" | "advanced";
  const estimatedHours = parseInt(formData.get("estimatedHours") as string) || 0;
  const thumbnailUrl = formData.get("thumbnailUrl") as string;

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const validated = learningPathSchema.parse({
    title,
    slug,
    description,
    thumbnailUrl: thumbnailUrl || undefined,
    category: category || undefined,
    difficulty: difficulty || undefined,
    estimatedHours,
  });

  const [newPath] = await db
    .insert(learningPaths)
    .values({
      title: validated.title,
      slug: validated.slug,
      description: validated.description,
      thumbnailUrl: validated.thumbnailUrl || null,
      category: validated.category || null,
      difficulty: validated.difficulty || "beginner",
      estimatedHours: validated.estimatedHours || 0,
      isPublished: false,
      isFeatured: false,
      createdById: admin.id,
    })
    .returning();

  revalidatePath("/admin/learning-paths");
  redirect(`/admin/learning-paths/${newPath.id}`);
}

export async function updateLearningPath(pathId: string, formData: FormData) {
  await requireAdmin();
  const validatedId = uuidSchema.parse(pathId);

  const title = formData.get("title") as string;
  const slug = formData.get("slug") as string;
  const description = formData.get("description") as string;
  const category = formData.get("category") as string;
  const difficulty = formData.get("difficulty") as "beginner" | "intermediate" | "advanced";
  const estimatedHours = parseInt(formData.get("estimatedHours") as string) || 0;
  const thumbnailUrl = formData.get("thumbnailUrl") as string;
  const isPublished = formData.get("isPublished") === "true";
  const isFeatured = formData.get("isFeatured") === "true";

  const validated = learningPathSchema.parse({
    title,
    slug,
    description,
    thumbnailUrl: thumbnailUrl || undefined,
    category: category || undefined,
    difficulty: difficulty || undefined,
    estimatedHours,
  });

  await db
    .update(learningPaths)
    .set({
      title: validated.title,
      slug: validated.slug,
      description: validated.description,
      thumbnailUrl: validated.thumbnailUrl || null,
      category: validated.category || null,
      difficulty: validated.difficulty || "beginner",
      estimatedHours: validated.estimatedHours || 0,
      isPublished,
      isFeatured,
      updatedAt: new Date(),
    })
    .where(eq(learningPaths.id, validatedId));

  revalidatePath("/admin/learning-paths");
  revalidatePath(`/admin/learning-paths/${pathId}`);
}

export async function deleteLearningPath(pathId: string) {
  await requireAdmin();
  const validatedId = uuidSchema.parse(pathId);

  await db.delete(learningPaths).where(eq(learningPaths.id, validatedId));

  revalidatePath("/admin/learning-paths");
  redirect("/admin/learning-paths");
}

export async function addCourseToPath(pathId: string, courseId: string, order?: number) {
  await requireAdmin();
  const validatedPathId = uuidSchema.parse(pathId);
  const validatedCourseId = uuidSchema.parse(courseId);
  const queryApi = getQueryApi();

  const latestCourse = queryApi?.learningPathCourses?.findFirst
    ? await queryApi.learningPathCourses.findFirst({
        where: eq(learningPathCourses.learningPathId, validatedPathId),
        orderBy: desc(learningPathCourses.order),
        columns: { order: true },
      })
    : (
        await db
          .select({ order: learningPathCourses.order })
          .from(learningPathCourses)
          .where(eq(learningPathCourses.learningPathId, validatedPathId))
          .orderBy(desc(learningPathCourses.order))
      )[0];

  const maxOrder = latestCourse?.order ?? -1;
  const newOrder = order ?? maxOrder + 1;

  await db.insert(learningPathCourses).values({
    learningPathId: validatedPathId,
    courseId: validatedCourseId,
    order: newOrder,
    isRequired: true,
  });

  revalidatePath(`/admin/learning-paths/${pathId}`);
}

export async function removeCourseFromPath(pathId: string, courseId: string) {
  await requireAdmin();
  const validatedPathId = uuidSchema.parse(pathId);
  const validatedCourseId = uuidSchema.parse(courseId);

  await db
    .delete(learningPathCourses)
    .where(
      and(
        eq(learningPathCourses.learningPathId, validatedPathId),
        eq(learningPathCourses.courseId, validatedCourseId)
      )
    );

  revalidatePath(`/admin/learning-paths/${pathId}`);
}

export async function reorderPathCourses(pathId: string, courseIds: string[]) {
  await requireAdmin();
  const validatedPathId = uuidSchema.parse(pathId);

  for (let i = 0; i < courseIds.length; i++) {
    const validatedCourseId = uuidSchema.parse(courseIds[i]);
    await db
      .update(learningPathCourses)
      .set({ order: i })
      .where(
        and(
          eq(learningPathCourses.learningPathId, validatedPathId),
          eq(learningPathCourses.courseId, validatedCourseId)
        )
      );
  }

  revalidatePath(`/admin/learning-paths/${pathId}`);
}

export async function publishLearningPath(pathId: string) {
  await requireAdmin();
  const validatedId = uuidSchema.parse(pathId);

  await db
    .update(learningPaths)
    .set({ isPublished: true, updatedAt: new Date() })
    .where(eq(learningPaths.id, validatedId));

  revalidatePath("/admin/learning-paths");
  revalidatePath(`/admin/learning-paths/${pathId}`);
}

export async function unpublishLearningPath(pathId: string) {
  await requireAdmin();
  const validatedId = uuidSchema.parse(pathId);

  await db
    .update(learningPaths)
    .set({ isPublished: false, updatedAt: new Date() })
    .where(eq(learningPaths.id, validatedId));

  revalidatePath("/admin/learning-paths");
  revalidatePath(`/admin/learning-paths/${pathId}`);
}

export async function togglePathCourseRequired(pathId: string, courseId: string, isRequired: boolean) {
  await requireAdmin();
  const validatedPathId = uuidSchema.parse(pathId);
  const validatedCourseId = uuidSchema.parse(courseId);

  await db
    .update(learningPathCourses)
    .set({ isRequired })
    .where(
      and(
        eq(learningPathCourses.learningPathId, validatedPathId),
        eq(learningPathCourses.courseId, validatedCourseId)
      )
    );

  revalidatePath(`/admin/learning-paths/${pathId}`);
}

export async function getAvailableCoursesForPath(pathId: string) {
  await requireAdmin();
  const validatedPathId = uuidSchema.parse(pathId);

  const existingCourseIds = await db
    .select({ courseId: learningPathCourses.courseId })
    .from(learningPathCourses)
    .where(eq(learningPathCourses.learningPathId, validatedPathId));

  const excludeIds = existingCourseIds.map((c) => c.courseId);

  let query = db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      category: courses.category,
      difficulty: courses.difficulty,
      isPublished: courses.isPublished,
    })
    .from(courses)
    .orderBy(courses.title);

  if (excludeIds.length > 0) {
    const allCourses = await query;
    return allCourses.filter((c) => !excludeIds.includes(c.id));
  }

  return query;
}
