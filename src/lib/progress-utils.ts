import { db } from "@/db";
import { lessons, modules, lessonProgress } from "@/db/schema";
import { eq, and, sql, inArray } from "drizzle-orm";

export async function calculateCourseProgressPercentage(
  userId: string,
  courseId: string
): Promise<number> {
  const courseLessons = await db
    .select({ id: lessons.id })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(eq(modules.courseId, courseId));

  if (courseLessons.length === 0) return 0;

  const lessonIds = courseLessons.map((l) => l.id);

  const [completedResult] = await db
    .select({ count: sql<number>`count(*)` })
    .from(lessonProgress)
    .where(
      and(
        eq(lessonProgress.userId, userId),
        eq(lessonProgress.completed, true),
        inArray(lessonProgress.lessonId, lessonIds)
      )
    );

  return Math.round((Number(completedResult?.count ?? 0) / courseLessons.length) * 100);
}
