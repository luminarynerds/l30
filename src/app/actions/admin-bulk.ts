"use server";

import { z } from "zod";
import { db } from "@/db";
import { courses, users, enrollments } from "@/db/schema";
import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { AuthorizationError } from "@/lib/auth";

const bulkCourseIdsSchema = z.object({
  courseIds: z.array(z.string().uuid()).min(1, "At least one course ID required"),
});

async function requireAdmin() {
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

  if (!dbUser || dbUser.role !== "admin") {
    throw new AuthorizationError("Admin role required");
  }

  return user;
}

export async function bulkPublishCourses(courseIds: string[]) {
  await requireAdmin();
  const validated = bulkCourseIdsSchema.parse({ courseIds });

  const updated = await db
    .update(courses)
    .set({ isPublished: true, updatedAt: new Date() })
    .where(inArray(courses.id, validated.courseIds))
    .returning({ id: courses.id, slug: courses.slug });

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  for (const course of updated) {
    revalidatePath(`/courses/${course.slug}`);
  }

  return { count: updated.length };
}

export async function bulkUnpublishCourses(courseIds: string[]) {
  await requireAdmin();
  const validated = bulkCourseIdsSchema.parse({ courseIds });

  const updated = await db
    .update(courses)
    .set({ isPublished: false, updatedAt: new Date() })
    .where(inArray(courses.id, validated.courseIds))
    .returning({ id: courses.id, slug: courses.slug });

  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  for (const course of updated) {
    revalidatePath(`/courses/${course.slug}`);
  }

  return { count: updated.length };
}

export async function bulkDeleteCourses(courseIds: string[]) {
  await requireAdmin();
  const validated = bulkCourseIdsSchema.parse({ courseIds });

  const deleted = await db
    .delete(courses)
    .where(inArray(courses.id, validated.courseIds))
    .returning({ id: courses.id });

  revalidatePath("/admin/courses");
  revalidatePath("/courses");

  return { count: deleted.length };
}

function escapeCSV(value: string | null | undefined): string {
  if (value == null) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportUsersCSV(): Promise<string> {
  await requireAdmin();

  const allUsers = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(users.createdAt);

  const headers = ["id", "email", "name", "role", "created_at"];
  const rows = allUsers.map((user) => [
    escapeCSV(user.id),
    escapeCSV(user.email),
    escapeCSV(user.name),
    escapeCSV(user.role),
    escapeCSV(user.createdAt?.toISOString()),
  ]);

  const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
  return csv;
}

export async function exportEnrollmentsCSV(): Promise<string> {
  await requireAdmin();

  const allEnrollments = await db
    .select({
      id: enrollments.id,
      userId: enrollments.userId,
      courseId: enrollments.courseId,
      status: enrollments.status,
      progress: enrollments.progress,
      enrolledAt: enrollments.enrolledAt,
      completedAt: enrollments.completedAt,
      isRequired: enrollments.isRequired,
      dueDate: enrollments.dueDate,
      userName: users.name,
      userEmail: users.email,
      courseTitle: courses.title,
    })
    .from(enrollments)
    .leftJoin(users, eq(enrollments.userId, users.id))
    .leftJoin(courses, eq(enrollments.courseId, courses.id))
    .orderBy(enrollments.enrolledAt);

  const headers = [
    "id",
    "user_id",
    "user_name",
    "user_email",
    "course_id",
    "course_title",
    "status",
    "progress",
    "enrolled_at",
    "completed_at",
    "is_required",
    "due_date",
  ];

  const rows = allEnrollments.map((e) => [
    escapeCSV(e.id),
    escapeCSV(e.userId),
    escapeCSV(e.userName),
    escapeCSV(e.userEmail),
    escapeCSV(e.courseId),
    escapeCSV(e.courseTitle),
    escapeCSV(e.status),
    escapeCSV(String(e.progress ?? 0)),
    escapeCSV(e.enrolledAt?.toISOString()),
    escapeCSV(e.completedAt?.toISOString()),
    escapeCSV(e.isRequired ? "true" : "false"),
    escapeCSV(e.dueDate?.toISOString()),
  ]);

  const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
  return csv;
}
