"use server";

import { db } from "@/db";
import { courses, modules, lessons, users } from "@/db/schema";
import { eq, asc, sql, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { AuthorizationError } from "@/lib/auth";
import { validateUuid } from "@/lib/validation";

async function requireAdminOrInstructor() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new AuthorizationError("Not authenticated");
  }

  const [dbUser] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!dbUser || (dbUser.role !== "admin" && dbUser.role !== "instructor")) {
    throw new AuthorizationError("Admin or instructor role required");
  }

  return user;
}

// ============== Course Actions ==============

export async function updateCourse(
  courseId: string,
  data: {
    title?: string;
    description?: string;
    category?: string;
    difficulty?: "beginner" | "intermediate" | "advanced";
    thumbnailUrl?: string;
    tags?: string[];
  }
) {
  await requireAdminOrInstructor();
  const validatedCourseId = validateUuid(courseId, "course ID");

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (data.title !== undefined) {
    updateData.title = data.title;
    updateData.slug = data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }
  if (data.description !== undefined) updateData.description = data.description;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.difficulty !== undefined) updateData.difficulty = data.difficulty;
  if (data.thumbnailUrl !== undefined) updateData.thumbnailUrl = data.thumbnailUrl;
  if (data.tags !== undefined) updateData.tags = data.tags;

  const [updated] = await db
    .update(courses)
    .set(updateData)
    .where(eq(courses.id, validatedCourseId))
    .returning();

  revalidatePath("/admin/courses");
  revalidatePath(`/admin/courses/${updated.slug}`);
  revalidatePath(`/courses/${updated.slug}`);

  return updated;
}

export async function deleteCourse(courseId: string) {
  await requireAdminOrInstructor();
  const validatedCourseId = validateUuid(courseId, "course ID");

  await db.delete(courses).where(eq(courses.id, validatedCourseId));

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
}

export async function publishCourse(courseId: string) {
  await requireAdminOrInstructor();
  const validatedCourseId = validateUuid(courseId, "course ID");

  const [updated] = await db
    .update(courses)
    .set({ isPublished: true, updatedAt: new Date() })
    .where(eq(courses.id, validatedCourseId))
    .returning();

  revalidatePath("/admin/courses");
  revalidatePath(`/admin/courses/${updated.slug}`);
  revalidatePath(`/courses/${updated.slug}`);
  revalidatePath("/courses");

  return updated;
}

export async function unpublishCourse(courseId: string) {
  await requireAdminOrInstructor();
  const validatedCourseId = validateUuid(courseId, "course ID");

  const [updated] = await db
    .update(courses)
    .set({ isPublished: false, updatedAt: new Date() })
    .where(eq(courses.id, validatedCourseId))
    .returning();

  revalidatePath("/admin/courses");
  revalidatePath(`/admin/courses/${updated.slug}`);
  revalidatePath(`/courses/${updated.slug}`);
  revalidatePath("/courses");

  return updated;
}

export async function duplicateCourse(courseId: string) {
  const user = await requireAdminOrInstructor();
  const validatedCourseId = validateUuid(courseId, "course ID");

  const original = await db.query.courses.findFirst({
    where: eq(courses.id, validatedCourseId),
    with: {
      modules: {
        orderBy: [asc(modules.order)],
        with: {
          lessons: {
            orderBy: [asc(lessons.order)],
          },
        },
      },
    },
  });

  if (!original) {
    throw new Error("Course not found");
  }

  const newTitle = `${original.title} (Copy)`;
  const newSlug = `${original.slug}-copy-${Date.now()}`;

  const [newCourse] = await db
    .insert(courses)
    .values({
      title: newTitle,
      slug: newSlug,
      description: original.description,
      thumbnailUrl: original.thumbnailUrl,
      category: original.category,
      difficulty: original.difficulty,
      durationMinutes: original.durationMinutes,
      isPublished: false,
      isFeatured: false,
      tags: original.tags,
      createdById: user.id,
    })
    .returning();

  for (const mod of original.modules) {
    const [newModule] = await db
      .insert(modules)
      .values({
        courseId: newCourse.id,
        title: mod.title,
        description: mod.description,
        order: mod.order,
      })
      .returning();

    for (const lesson of mod.lessons) {
      await db.insert(lessons).values({
        moduleId: newModule.id,
        title: lesson.title,
        type: lesson.type,
        content: lesson.content,
        videoUrl: lesson.videoUrl,
        durationMinutes: lesson.durationMinutes,
        order: lesson.order,
      });
    }
  }

  revalidatePath("/admin/courses");

  return newCourse;
}

// ============== Module Actions ==============

export async function createModule(
  courseId: string,
  data: { title: string; description?: string; order?: number }
) {
  await requireAdminOrInstructor();
  const validatedCourseId = validateUuid(courseId, "course ID");

  let order = data.order;
  if (order === undefined) {
    const [result] = await db
      .select({ maxOrder: max(modules.order) })
      .from(modules)
      .where(eq(modules.courseId, validatedCourseId));
    order = (result?.maxOrder ?? -1) + 1;
  }

  const [newModule] = await db
    .insert(modules)
    .values({
      courseId: validatedCourseId,
      title: data.title,
      description: data.description ?? null,
      order,
    })
    .returning();

  const course = await db.query.courses.findFirst({
    where: eq(courses.id, validatedCourseId),
  });

  revalidatePath("/admin/courses");
  if (course) {
    revalidatePath(`/admin/courses/${course.slug}`);
    revalidatePath(`/courses/${course.slug}`);
  }

  return newModule;
}

export async function updateModule(
  moduleId: string,
  data: { title?: string; description?: string }
) {
  await requireAdminOrInstructor();
  const validatedModuleId = validateUuid(moduleId, "module ID");

  const updateData: Record<string, unknown> = {};
  if (data.title !== undefined) updateData.title = data.title;
  if (data.description !== undefined) updateData.description = data.description;

  const [updated] = await db
    .update(modules)
    .set(updateData)
    .where(eq(modules.id, validatedModuleId))
    .returning();

  const course = await db.query.courses.findFirst({
    where: eq(courses.id, updated.courseId),
  });

  revalidatePath("/admin/courses");
  if (course) {
    revalidatePath(`/admin/courses/${course.slug}`);
    revalidatePath(`/courses/${course.slug}`);
  }

  return updated;
}

export async function deleteModule(moduleId: string) {
  await requireAdminOrInstructor();
  const validatedModuleId = validateUuid(moduleId, "module ID");

  const mod = await db.query.modules.findFirst({
    where: eq(modules.id, validatedModuleId),
    with: { course: true },
  });

  await db.delete(modules).where(eq(modules.id, validatedModuleId));

  revalidatePath("/admin/courses");
  if (mod?.course) {
    revalidatePath(`/admin/courses/${mod.course.slug}`);
    revalidatePath(`/courses/${mod.course.slug}`);
  }
}

export async function reorderModules(courseId: string, moduleIds: string[]) {
  await requireAdminOrInstructor();
  const validatedCourseId = validateUuid(courseId, "course ID");
  const validatedModuleIds = moduleIds.map((id) => validateUuid(id, "module ID"));

  await Promise.all(
    validatedModuleIds.map((id, index) =>
      db.update(modules).set({ order: index }).where(eq(modules.id, id))
    )
  );

  const course = await db.query.courses.findFirst({
    where: eq(courses.id, validatedCourseId),
  });

  revalidatePath("/admin/courses");
  if (course) {
    revalidatePath(`/admin/courses/${course.slug}`);
    revalidatePath(`/courses/${course.slug}`);
  }
}

// ============== Lesson Actions ==============

export async function createLesson(
  moduleId: string,
  data: {
    title: string;
    type: "video" | "article" | "quiz";
    content?: string;
    videoUrl?: string;
    durationMinutes?: number;
  }
) {
  await requireAdminOrInstructor();
  const validatedModuleId = validateUuid(moduleId, "module ID");

  const [result] = await db
    .select({ maxOrder: max(lessons.order) })
    .from(lessons)
    .where(eq(lessons.moduleId, validatedModuleId));
  const order = (result?.maxOrder ?? -1) + 1;

  const [newLesson] = await db
    .insert(lessons)
    .values({
      moduleId: validatedModuleId,
      title: data.title,
      type: data.type,
      content: data.content ?? null,
      videoUrl: data.videoUrl ?? null,
      durationMinutes: data.durationMinutes ?? 0,
      order,
    })
    .returning();

  const mod = await db.query.modules.findFirst({
    where: eq(modules.id, validatedModuleId),
    with: { course: true },
  });

  revalidatePath("/admin/courses");
  if (mod?.course) {
    revalidatePath(`/admin/courses/${mod.course.slug}`);
    revalidatePath(`/courses/${mod.course.slug}`);
  }

  return newLesson;
}

export async function updateLesson(
  lessonId: string,
  data: {
    title?: string;
    type?: "video" | "article" | "quiz";
    content?: string;
    videoUrl?: string;
    durationMinutes?: number;
  }
) {
  await requireAdminOrInstructor();
  const validatedLessonId = validateUuid(lessonId, "lesson ID");

  const updateData: Record<string, unknown> = {};
  if (data.title !== undefined) updateData.title = data.title;
  if (data.type !== undefined) updateData.type = data.type;
  if (data.content !== undefined) updateData.content = data.content;
  if (data.videoUrl !== undefined) updateData.videoUrl = data.videoUrl;
  if (data.durationMinutes !== undefined) updateData.durationMinutes = data.durationMinutes;

  const [updated] = await db
    .update(lessons)
    .set(updateData)
    .where(eq(lessons.id, validatedLessonId))
    .returning();

  const mod = await db.query.modules.findFirst({
    where: eq(modules.id, updated.moduleId),
    with: { course: true },
  });

  revalidatePath("/admin/courses");
  if (mod?.course) {
    revalidatePath(`/admin/courses/${mod.course.slug}`);
    revalidatePath(`/courses/${mod.course.slug}`);
  }

  return updated;
}

export async function deleteLesson(lessonId: string) {
  await requireAdminOrInstructor();
  const validatedLessonId = validateUuid(lessonId, "lesson ID");

  const lesson = await db.query.lessons.findFirst({
    where: eq(lessons.id, validatedLessonId),
    with: {
      module: {
        with: { course: true },
      },
    },
  });

  await db.delete(lessons).where(eq(lessons.id, validatedLessonId));

  revalidatePath("/admin/courses");
  if (lesson?.module?.course) {
    revalidatePath(`/admin/courses/${lesson.module.course.slug}`);
    revalidatePath(`/courses/${lesson.module.course.slug}`);
  }
}

export async function reorderLessons(moduleId: string, lessonIds: string[]) {
  await requireAdminOrInstructor();
  const validatedModuleId = validateUuid(moduleId, "module ID");
  const validatedLessonIds = lessonIds.map((id) => validateUuid(id, "lesson ID"));

  await Promise.all(
    validatedLessonIds.map((id, index) =>
      db.update(lessons).set({ order: index }).where(eq(lessons.id, id))
    )
  );

  const mod = await db.query.modules.findFirst({
    where: eq(modules.id, validatedModuleId),
    with: { course: true },
  });

  revalidatePath("/admin/courses");
  if (mod?.course) {
    revalidatePath(`/admin/courses/${mod.course.slug}`);
    revalidatePath(`/courses/${mod.course.slug}`);
  }
}

// ============== Fetch Actions ==============

export async function getAdminCourse(courseId: string) {
  await requireAdminOrInstructor();
  const validatedCourseId = validateUuid(courseId, "course ID");

  return db.query.courses.findFirst({
    where: eq(courses.id, validatedCourseId),
    with: {
      modules: {
        orderBy: [asc(modules.order)],
        with: {
          lessons: {
            orderBy: [asc(lessons.order)],
          },
        },
      },
    },
  });
}

export async function getAdminModules(courseId: string) {
  await requireAdminOrInstructor();
  const validatedCourseId = validateUuid(courseId, "course ID");

  return db.query.modules.findMany({
    where: eq(modules.courseId, validatedCourseId),
    orderBy: [asc(modules.order)],
    with: {
      lessons: {
        orderBy: [asc(lessons.order)],
      },
    },
  });
}
