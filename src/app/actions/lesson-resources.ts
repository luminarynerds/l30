"use server";

import { db } from "@/db";
import { lessonResources, lessons, modules } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type LessonResourceType =
  | "pdf"
  | "document"
  | "spreadsheet"
  | "presentation"
  | "image"
  | "code"
  | "link"
  | "download"
  | "focus-tool"
  | "checklist"
  | "script"
  | "reflection";

export type LessonResource = {
  id: string;
  lessonId: string;
  title: string;
  description: string | null;
  type: LessonResourceType;
  url: string;
  fileSize: number | null;
  order: number | null;
  isRequired: boolean | null;
  createdAt: Date | null;
};

export async function getResourcesForLesson(lessonId: string): Promise<LessonResource[]> {
  const resources = await db
    .select()
    .from(lessonResources)
    .where(eq(lessonResources.lessonId, lessonId))
    .orderBy(asc(lessonResources.order));

  return resources as LessonResource[];
}

export async function addResource(
  lessonId: string,
  data: {
    title: string;
    description?: string;
    type: LessonResourceType;
    url: string;
    fileSize?: number;
    isRequired?: boolean;
  }
): Promise<LessonResource> {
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

  await revalidateLessonPaths(lessonId);
  return newResource as LessonResource;
}

export async function updateResource(
  resourceId: string,
  data: {
    title?: string;
    description?: string | null;
    type?: LessonResourceType;
    url?: string;
    fileSize?: number | null;
    isRequired?: boolean;
  }
): Promise<LessonResource | null> {
  const [updated] = await db
    .update(lessonResources)
    .set(data)
    .where(eq(lessonResources.id, resourceId))
    .returning();

  if (updated) {
    await revalidateLessonPaths(updated.lessonId);
    return updated as LessonResource;
  }
  return null;
}

export async function deleteResource(resourceId: string): Promise<LessonResource | null> {
  const [deleted] = await db
    .delete(lessonResources)
    .where(eq(lessonResources.id, resourceId))
    .returning();

  if (deleted) {
    await revalidateLessonPaths(deleted.lessonId);
    return deleted as LessonResource;
  }
  return null;
}

export async function reorderResources(lessonId: string, resourceIds: string[]): Promise<void> {
  for (let i = 0; i < resourceIds.length; i++) {
    await db
      .update(lessonResources)
      .set({ order: i })
      .where(eq(lessonResources.id, resourceIds[i]));
  }

  await revalidateLessonPaths(lessonId);
}

async function revalidateLessonPaths(lessonId: string) {
  const lesson = await db.query.lessons.findFirst({
    where: eq(lessons.id, lessonId),
    with: { module: true },
  });

  if (lesson?.module) {
    revalidatePath(`/admin/courses/${lesson.module.courseId}/modules/${lesson.moduleId}/lessons/${lessonId}`);
    const course = await db.query.courses.findFirst({
      where: eq(modules.courseId, lesson.module.courseId),
    });
    if (course) {
      revalidatePath(`/courses/${course.slug}/lessons/${lessonId}`);
    }
  }
}
