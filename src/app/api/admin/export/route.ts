import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users, enrollments, courses } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";

const exportTypeSchema = z.enum(["users", "enrollments"]);

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const [dbUser] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!dbUser || dbUser.role !== "admin") {
    return null;
  }

  return user;
}

function escapeCSV(value: string | null | undefined): string {
  if (value == null) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function generateUsersCSV(): Promise<string> {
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

  return [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
}

async function generateEnrollmentsCSV(): Promise<string> {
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

  return [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
}

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const typeParam = searchParams.get("type");

  const parseResult = exportTypeSchema.safeParse(typeParam);
  if (!parseResult.success) {
    return NextResponse.json(
      { error: "Invalid export type. Must be 'users' or 'enrollments'" },
      { status: 400 }
    );
  }

  const exportType = parseResult.data;
  const timestamp = new Date().toISOString().split("T")[0];

  try {
    let csv: string;
    let filename: string;

    if (exportType === "users") {
      csv = await generateUsersCSV();
      filename = `users-export-${timestamp}.csv`;
    } else {
      csv = await generateEnrollmentsCSV();
      filename = `enrollments-export-${timestamp}.csv`;
    }

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Export error:", error);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
