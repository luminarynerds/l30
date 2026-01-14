"use server";

import { z } from "zod";
import { db } from "@/db";
import { courses, modules, lessons, lessonResources } from "@/db/schema";
import { eq, asc, sql, count } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { unstable_cache } from "next/cache";

const uuidSchema = z.string().uuid();
const slugSchema = z.string().min(1).max(255).regex(/^[a-z0-9-]+$/);

export type LessonType = "video" | "article" | "audio" | "tutorial" | "quiz" | "interactive" | "external";
export type LessonResourceType = "pdf" | "document" | "spreadsheet" | "presentation" | "image" | "code" | "link" | "download";

export type CourseWithModulesAndLessons = Awaited<ReturnType<typeof getCourseBySlug>>;
export type Module = NonNullable<CourseWithModulesAndLessons>["modules"][number];
export type Lesson = Module["lessons"][number];

export async function createCourse(formData: FormData) {
  const title = formData.get("title") as string;
  const category = formData.get("category") as string;
  const difficulty = formData.get("difficulty") as "beginner" | "intermediate" | "advanced";
  const description = formData.get("description") as string;

  // Generate slug from title
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const [newCourse] = await db
    .insert(courses)
    .values({
      title,
      slug,
      description: description || "",
      category,
      difficulty,
      isPublished: false,
    })
    .returning();

  revalidatePath("/admin/courses");
  redirect(`/admin/courses`);
}

export async function getCourses() {
  return db.select().from(courses).orderBy(courses.createdAt);
}

const getCachedPublishedCourses = unstable_cache(
  async () => {
    const result = await db
      .select({
        id: courses.id,
        slug: courses.slug,
        title: courses.title,
        description: courses.description,
        difficulty: courses.difficulty,
        durationMinutes: courses.durationMinutes,
        category: courses.category,
        thumbnailUrl: courses.thumbnailUrl,
        tags: courses.tags,
        moduleCount: sql<number>`(SELECT COUNT(*) FROM modules WHERE modules.course_id = courses.id)`.as('module_count'),
        lessonCount: sql<number>`(SELECT COUNT(*) FROM lessons JOIN modules ON lessons.module_id = modules.id WHERE modules.course_id = courses.id)`.as('lesson_count'),
      })
      .from(courses)
      .where(eq(courses.isPublished, true))
      .orderBy(courses.createdAt);

    return result.map(course => ({
      ...course,
      moduleCount: Number(course.moduleCount),
      lessonCount: Number(course.lessonCount),
    }));
  },
  ["published-courses"],
  { revalidate: 60, tags: ["courses"] }
);

export async function getPublishedCourses() {
  return getCachedPublishedCourses();
}

const getCachedCourseBySlug = unstable_cache(
  async (slug: string) => {
    const course = await db.query.courses.findFirst({
      where: eq(courses.slug, slug),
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
    return course ?? null;
  },
  ["course-by-slug"],
  { revalidate: 60, tags: ["courses"] }
);

export async function getCourseBySlug(slug: string) {
  const validatedSlug = slugSchema.parse(slug);
  return getCachedCourseBySlug(validatedSlug);
}

export async function getLessonById(lessonId: string) {
  const validatedLessonId = uuidSchema.parse(lessonId);
  const lesson = await db.query.lessons.findFirst({
    where: eq(lessons.id, validatedLessonId),
    with: {
      module: {
        with: {
          course: true,
          lessons: {
            orderBy: [asc(lessons.order)],
          },
        },
      },
    },
  });

  return lesson ?? null;
}

export async function getLessonNavigation(lessonId: string, courseSlug: string) {
  const course = await getCourseBySlug(courseSlug);
  if (!course) return null;

  const allLessons = course.modules.flatMap((m) => m.lessons);
  const currentIndex = allLessons.findIndex((l) => l.id === lessonId);

  if (currentIndex === -1) return null;

  return {
    currentLesson: allLessons[currentIndex],
    previousLesson: currentIndex > 0 ? allLessons[currentIndex - 1] : null,
    nextLesson: currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null,
    totalLessons: allLessons.length,
    currentIndex: currentIndex + 1,
  };
}

export async function getCourseById(id: string) {
  const course = await db.query.courses.findFirst({
    where: eq(courses.id, id),
  });
  return course ?? null;
}

export async function updateCourse(id: string, formData: FormData) {
  const title = formData.get("title") as string;
  const slug = formData.get("slug") as string;
  const category = formData.get("category") as string;
  const difficulty = formData.get("difficulty") as "beginner" | "intermediate" | "advanced";
  const description = formData.get("description") as string;
  const thumbnailUrl = formData.get("thumbnailUrl") as string;
  const tagsRaw = formData.get("tags") as string;
  const isPublished = formData.get("isPublished") === "true";

  const tags = tagsRaw
    ? tagsRaw.split(",").map((t) => t.trim()).filter(Boolean)
    : [];

  await db
    .update(courses)
    .set({
      title,
      slug,
      description: description || "",
      category,
      difficulty,
      thumbnailUrl: thumbnailUrl || null,
      tags,
      isPublished,
      updatedAt: new Date(),
    })
    .where(eq(courses.id, id));

  revalidatePath("/admin/courses");
  revalidatePath(`/admin/courses/${id}`);
  redirect(`/admin/courses`);
}

export async function deleteCourse(id: string) {
  await db.delete(courses).where(eq(courses.id, id));
  revalidatePath("/admin/courses");
  redirect("/admin/courses");
}

export async function getCourseWithModules(courseId: string) {
  const course = await db.query.courses.findFirst({
    where: eq(courses.id, courseId),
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
  return course ?? null;
}

export async function createModule(courseId: string, title: string, description?: string) {
  const existingModules = await db
    .select({ order: modules.order })
    .from(modules)
    .where(eq(modules.courseId, courseId))
    .orderBy(asc(modules.order));

  const nextOrder = existingModules.length > 0
    ? (existingModules[existingModules.length - 1].order ?? 0) + 1
    : 0;

  const [newModule] = await db
    .insert(modules)
    .values({
      courseId,
      title,
      description: description || null,
      order: nextOrder,
    })
    .returning();

  revalidatePath(`/admin/courses/${courseId}/modules`);
  return newModule;
}

export async function updateModule(moduleId: string, title: string, description?: string) {
  const [updated] = await db
    .update(modules)
    .set({
      title,
      description: description || null,
    })
    .where(eq(modules.id, moduleId))
    .returning();

  if (updated) {
    revalidatePath(`/admin/courses/${updated.courseId}/modules`);
  }
  return updated;
}

export async function deleteModule(moduleId: string) {
  const [deleted] = await db
    .delete(modules)
    .where(eq(modules.id, moduleId))
    .returning();

  if (deleted) {
    revalidatePath(`/admin/courses/${deleted.courseId}/modules`);
  }
  return deleted;
}

export async function reorderModules(courseId: string, moduleId: string, direction: "up" | "down") {
  const courseModules = await db
    .select()
    .from(modules)
    .where(eq(modules.courseId, courseId))
    .orderBy(asc(modules.order));

  const currentIndex = courseModules.findIndex((m) => m.id === moduleId);
  if (currentIndex === -1) return;

  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= courseModules.length) return;

  const currentModule = courseModules[currentIndex];
  const targetModule = courseModules[targetIndex];

  await db
    .update(modules)
    .set({ order: targetModule.order })
    .where(eq(modules.id, currentModule.id));

  await db
    .update(modules)
    .set({ order: currentModule.order })
    .where(eq(modules.id, targetModule.id));

  revalidatePath(`/admin/courses/${courseId}/modules`);
}

export async function getModuleWithLessons(moduleId: string) {
  const result = await db.query.modules.findFirst({
    where: eq(modules.id, moduleId),
    with: {
      course: true,
      lessons: {
        orderBy: [asc(lessons.order)],
      },
    },
  });
  return result ?? null;
}

export async function createLesson(
  moduleId: string,
  title: string,
  type: LessonType,
  options?: {
    content?: string;
    videoUrl?: string;
    audioUrl?: string;
    externalUrl?: string;
    durationMinutes?: number;
    estimatedReadTime?: number;
    isFreePreview?: boolean;
  }
) {
  const existingLessons = await db
    .select({ order: lessons.order })
    .from(lessons)
    .where(eq(lessons.moduleId, moduleId))
    .orderBy(asc(lessons.order));

  const nextOrder = existingLessons.length > 0
    ? (existingLessons[existingLessons.length - 1].order ?? 0) + 1
    : 0;

  const [newLesson] = await db
    .insert(lessons)
    .values({
      moduleId,
      title,
      type,
      order: nextOrder,
      durationMinutes: options?.durationMinutes ?? 0,
      content: options?.content ?? null,
      videoUrl: options?.videoUrl ?? null,
      audioUrl: options?.audioUrl ?? null,
      externalUrl: options?.externalUrl ?? null,
      estimatedReadTime: options?.estimatedReadTime ?? null,
      isFreePreview: options?.isFreePreview ?? false,
    })
    .returning();

  const parentModule = await db.query.modules.findFirst({
    where: eq(modules.id, moduleId),
  });

  if (parentModule) {
    revalidatePath(`/admin/courses/${parentModule.courseId}/modules/${moduleId}/lessons`);
  }
  return newLesson;
}

export async function updateLesson(
  lessonId: string,
  data: {
    title?: string;
    type?: LessonType;
    content?: string | null;
    videoUrl?: string | null;
    audioUrl?: string | null;
    externalUrl?: string | null;
    thumbnailUrl?: string | null;
    transcript?: string | null;
    tutorialSteps?: unknown;
    interactiveConfig?: unknown;
    quizConfig?: unknown;
    durationMinutes?: number;
    estimatedReadTime?: number | null;
    isFreePreview?: boolean;
    summary?: string | null;
    audioNarrationUrl?: string | null;
    visualAidUrl?: string | null;
    sensoryNotes?: string | null;
    preferredBreakInterval?: number | null;
  }
) {
  const [updated] = await db
    .update(lessons)
    .set(data)
    .where(eq(lessons.id, lessonId))
    .returning();

  if (updated) {
    const parentModule = await db.query.modules.findFirst({
      where: eq(modules.id, updated.moduleId),
    });
    if (parentModule) {
      revalidatePath(`/admin/courses/${parentModule.courseId}/modules/${updated.moduleId}/lessons`);
      revalidatePath(`/admin/courses/${parentModule.courseId}/modules/${updated.moduleId}/lessons/${lessonId}`);
    }
  }
  return updated;
}

export async function deleteLesson(lessonId: string) {
  const lesson = await db.query.lessons.findFirst({
    where: eq(lessons.id, lessonId),
    with: { module: true },
  });

  const [deleted] = await db
    .delete(lessons)
    .where(eq(lessons.id, lessonId))
    .returning();

  if (lesson?.module) {
    revalidatePath(`/admin/courses/${lesson.module.courseId}/modules/${lesson.moduleId}/lessons`);
  }
  return deleted;
}

export async function reorderLessons(moduleId: string, lessonId: string, direction: "up" | "down") {
  const moduleLessons = await db
    .select()
    .from(lessons)
    .where(eq(lessons.moduleId, moduleId))
    .orderBy(asc(lessons.order));

  const currentIndex = moduleLessons.findIndex((l) => l.id === lessonId);
  if (currentIndex === -1) return;

  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= moduleLessons.length) return;

  const currentLesson = moduleLessons[currentIndex];
  const targetLesson = moduleLessons[targetIndex];

  await db
    .update(lessons)
    .set({ order: targetLesson.order })
    .where(eq(lessons.id, currentLesson.id));

  await db
    .update(lessons)
    .set({ order: currentLesson.order })
    .where(eq(lessons.id, targetLesson.id));

  const parentModule = await db.query.modules.findFirst({
    where: eq(modules.id, moduleId),
  });

  if (parentModule) {
    revalidatePath(`/admin/courses/${parentModule.courseId}/modules/${moduleId}/lessons`);
  }
}

// Lesson Resources Management

export async function getLessonResources(lessonId: string) {
  return db
    .select()
    .from(lessonResources)
    .where(eq(lessonResources.lessonId, lessonId))
    .orderBy(asc(lessonResources.order));
}

export async function createLessonResource(
  lessonId: string,
  data: {
    title: string;
    description?: string;
    type: LessonResourceType;
    url: string;
    fileSize?: number;
    isRequired?: boolean;
  }
) {
  const existing = await db
    .select({ order: lessonResources.order })
    .from(lessonResources)
    .where(eq(lessonResources.lessonId, lessonId))
    .orderBy(asc(lessonResources.order));

  const nextOrder = existing.length > 0
    ? (existing[existing.length - 1].order ?? 0) + 1
    : 0;

  const [newResource] = await db
    .insert(lessonResources)
    .values({
      lessonId,
      title: data.title,
      description: data.description ?? null,
      type: data.type,
      url: data.url,
      fileSize: data.fileSize ?? null,
      order: nextOrder,
      isRequired: data.isRequired ?? false,
    })
    .returning();

  return newResource;
}

export async function updateLessonResource(
  resourceId: string,
  data: {
    title?: string;
    description?: string | null;
    type?: LessonResourceType;
    url?: string;
    fileSize?: number | null;
    isRequired?: boolean;
  }
) {
  const [updated] = await db
    .update(lessonResources)
    .set(data)
    .where(eq(lessonResources.id, resourceId))
    .returning();
  return updated;
}

export async function deleteLessonResource(resourceId: string) {
  const [deleted] = await db
    .delete(lessonResources)
    .where(eq(lessonResources.id, resourceId))
    .returning();
  return deleted;
}

export async function getLessonWithResources(lessonId: string) {
  const lesson = await db.query.lessons.findFirst({
    where: eq(lessons.id, lessonId),
    with: {
      resources: {
        orderBy: [asc(lessonResources.order)],
      },
      module: {
        with: {
          course: true,
        },
      },
    },
  });
  return lesson ?? null;
}

// Admin: Get all courses with full structure
export async function getCoursesWithStructure() {
  const result = await db.query.courses.findMany({
    orderBy: [asc(courses.createdAt)],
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
  return result;
}

export type CourseWithStructure = Awaited<ReturnType<typeof getCoursesWithStructure>>[number];

// Admin: Get dashboard stats - optimized with single aggregation query
export async function getAdminDashboardStats() {
  const [courseStats] = await db
    .select({
      totalCourses: sql<number>`count(*)`,
      publishedCourses: sql<number>`sum(case when ${courses.isPublished} then 1 else 0 end)`,
      draftCourses: sql<number>`sum(case when not ${courses.isPublished} then 1 else 0 end)`,
    })
    .from(courses);

  const [moduleStats] = await db.select({ count: sql<number>`count(*)` }).from(modules);
  const [lessonStats] = await db.select({ count: sql<number>`count(*)` }).from(lessons);

  const lessonTypeCounts = await db
    .select({
      type: lessons.type,
      count: sql<number>`count(*)`,
    })
    .from(lessons)
    .groupBy(lessons.type);

  const lessonsByType = lessonTypeCounts.reduce((acc, row) => {
    acc[row.type || "article"] = Number(row.count);
    return acc;
  }, {} as Record<string, number>);

  const [needsAttention] = await db
    .select({ count: sql<number>`count(*)` })
    .from(courses)
    .where(
      sql`NOT EXISTS (SELECT 1 FROM modules WHERE modules.course_id = ${courses.id})`
    );

  return {
    totalCourses: Number(courseStats?.totalCourses ?? 0),
    publishedCourses: Number(courseStats?.publishedCourses ?? 0),
    draftCourses: Number(courseStats?.draftCourses ?? 0),
    totalModules: Number(moduleStats?.count ?? 0),
    totalLessons: Number(lessonStats?.count ?? 0),
    lessonsByType,
    coursesNeedingAttention: Number(needsAttention?.count ?? 0),
  };
}
