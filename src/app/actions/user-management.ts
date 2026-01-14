"use server";

import { db } from "@/db";
import { users, enrollments, courses, lessonProgress, lessons, modules } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { AuthorizationError } from "@/lib/auth";
import { DEV_USER_ID } from "@/lib/constants";
import { uuidSchema } from "@/lib/validation";
import { eq, desc, sql, and, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // In development, allow DEV_USER_ID to act as an admin shortcut
  const effectiveUserId =
    user?.id ??
    (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID
      ? DEV_USER_ID
      : null);

  if (!effectiveUserId) {
    throw new AuthorizationError("Not authenticated");
  }

  const [dbUser] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, effectiveUserId))
    .limit(1);

  if (!dbUser || dbUser.role !== "admin") {
    throw new AuthorizationError("Admin role required");
  }

  // When using DEV_USER_ID, return a minimal user object
  return user ?? { id: effectiveUserId } as { id: string };
}

const roleSchema = z.enum(["learner", "instructor", "admin"]);

const createAdminSupabaseClient = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Supabase admin client is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  return createSupabaseAdminClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

const createUserSchema = z.object({
  email: z.string().email("Valid email is required"),
  name: z.string().min(1, "Name is required").max(200),
  role: roleSchema.default("learner"),
});

export async function createUser(input: z.infer<typeof createUserSchema>) {
  await requireAdmin();

  const data = createUserSchema.parse(input);
  const adminClient = createAdminSupabaseClient();

  // Create user in Supabase Auth; trigger will sync into public.users
  const { data: created, error } = await adminClient.auth.admin.createUser({
    email: data.email,
    email_confirm: false,
    user_metadata: { name: data.name },
  });

  if (error || !created?.user) {
    console.error("Failed to create Supabase user:", error);
    throw new Error(error?.message || "Failed to create user");
  }

  // Ensure role is set as requested (trigger defaults to learner)
  const userId = created.user.id;
  await db
    .update(users)
    .set({ role: data.role })
    .where(eq(users.id, userId));

  revalidatePath("/admin/users");
  return { id: userId, email: data.email, name: data.name, role: data.role };
}

export async function getAllUsers() {
  await requireAdmin();

  const allUsers = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      avatarUrl: users.avatarUrl,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  // Get enrollment counts for each user
  const enrollmentCounts = await db
    .select({
      userId: enrollments.userId,
      total: sql<number>`count(*)::int`,
      completed: sql<number>`count(*) filter (where ${enrollments.status} = 'completed')::int`,
    })
    .from(enrollments)
    .groupBy(enrollments.userId);

  const countsMap = new Map(enrollmentCounts.map((e) => [e.userId, e]));

  return allUsers.map((user) => ({
    ...user,
    enrollmentCount: countsMap.get(user.id)?.total ?? 0,
    completedCourses: countsMap.get(user.id)?.completed ?? 0,
  }));
}

export async function getUserDetails(userId: string) {
  await requireAdmin();
  const validatedUserId = uuidSchema.parse(userId);

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, validatedUserId))
    .limit(1);

  if (!user) {
    throw new Error("User not found");
  }

  // Get user's enrollments with course details
  const userEnrollments = await db
    .select({
      id: enrollments.id,
      status: enrollments.status,
      progress: enrollments.progress,
      enrolledAt: enrollments.enrolledAt,
      completedAt: enrollments.completedAt,
      isRequired: enrollments.isRequired,
      dueDate: enrollments.dueDate,
      course: {
        id: courses.id,
        title: courses.title,
        slug: courses.slug,
      },
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(eq(enrollments.userId, validatedUserId))
    .orderBy(desc(enrollments.enrolledAt));

  return {
    ...user,
    enrollments: userEnrollments,
  };
}

export async function updateUserRole(userId: string, role: string) {
  const admin = await requireAdmin();
  const validatedUserId = uuidSchema.parse(userId);
  const validatedRole = roleSchema.parse(role);

  // Prevent admin from changing their own role
  if (admin.id === validatedUserId) {
    throw new Error("Cannot change your own role");
  }

  const [updated] = await db
    .update(users)
    .set({ role: validatedRole })
    .where(eq(users.id, validatedUserId))
    .returning();

  revalidatePath("/admin/users");
  return updated;
}

export async function assignCourseToUser(
  userId: string,
  courseId: string,
  options?: {
    dueDate?: Date;
    isRequired?: boolean;
  }
) {
  const admin = await requireAdmin();
  const validatedUserId = uuidSchema.parse(userId);
  const validatedCourseId = uuidSchema.parse(courseId);

  // Check if enrollment already exists
  const [existing] = await db
    .select()
    .from(enrollments)
    .where(
      and(
        eq(enrollments.userId, validatedUserId),
        eq(enrollments.courseId, validatedCourseId)
      )
    )
    .limit(1);

  if (existing) {
    // Update existing enrollment with assignment info
    const [updated] = await db
      .update(enrollments)
      .set({
        isRequired: options?.isRequired ?? true,
        dueDate: options?.dueDate ?? null,
        assignedBy: admin.id,
      })
      .where(eq(enrollments.id, existing.id))
      .returning();

    revalidatePath("/admin/users");
    return updated;
  }

  // Create new enrollment
  const [enrollment] = await db
    .insert(enrollments)
    .values({
      userId: validatedUserId,
      courseId: validatedCourseId,
      status: "active",
      progress: 0,
      isRequired: options?.isRequired ?? true,
      dueDate: options?.dueDate ?? null,
      assignedBy: admin.id,
    })
    .returning();

  revalidatePath("/admin/users");
  return enrollment;
}

export async function bulkAssignCourse(
  userIds: string[],
  courseId: string,
  options?: {
    dueDate?: Date;
    isRequired?: boolean;
  }
) {
  const admin = await requireAdmin();
  const validatedCourseId = uuidSchema.parse(courseId);
  const validatedUserIds = userIds.map((id) => uuidSchema.parse(id));

  // Get existing enrollments
  const existingEnrollments = await db
    .select({ userId: enrollments.userId })
    .from(enrollments)
    .where(
      and(
        inArray(enrollments.userId, validatedUserIds),
        eq(enrollments.courseId, validatedCourseId)
      )
    );

  const existingUserIds = new Set(existingEnrollments.map((e) => e.userId));
  const newUserIds = validatedUserIds.filter((id) => !existingUserIds.has(id));

  // Create new enrollments
  if (newUserIds.length > 0) {
    await db.insert(enrollments).values(
      newUserIds.map((userId) => ({
        userId,
        courseId: validatedCourseId,
        status: "active" as const,
        progress: 0,
        isRequired: options?.isRequired ?? true,
        dueDate: options?.dueDate ?? null,
        assignedBy: admin.id,
      }))
    );
  }

  // Update existing enrollments
  if (existingUserIds.size > 0) {
    await db
      .update(enrollments)
      .set({
        isRequired: options?.isRequired ?? true,
        dueDate: options?.dueDate ?? null,
        assignedBy: admin.id,
      })
      .where(
        and(
          inArray(enrollments.userId, Array.from(existingUserIds)),
          eq(enrollments.courseId, validatedCourseId)
        )
      );
  }

  revalidatePath("/admin/users");
  return {
    assigned: newUserIds.length,
    updated: existingUserIds.size,
  };
}

export async function removeUserEnrollment(enrollmentId: string) {
  await requireAdmin();
  const validatedEnrollmentId = uuidSchema.parse(enrollmentId);

  await db.delete(enrollments).where(eq(enrollments.id, validatedEnrollmentId));

  revalidatePath("/admin/users");
}

export async function getAssignableCourses() {
  await requireAdmin();

  return db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      isPublished: courses.isPublished,
    })
    .from(courses)
    .where(eq(courses.isPublished, true))
    .orderBy(courses.title);
}

export async function bulkUpdateRole(userIds: string[], role: string) {
  const admin = await requireAdmin();
  const validatedRole = roleSchema.parse(role);
  const validatedUserIds = userIds.map((id) => uuidSchema.parse(id));

  if (validatedUserIds.includes(admin.id)) {
    throw new Error("Cannot change your own role");
  }

  await db
    .update(users)
    .set({ role: validatedRole })
    .where(inArray(users.id, validatedUserIds));

  revalidatePath("/admin/users");
  return { updated: validatedUserIds.length };
}
