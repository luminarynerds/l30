"use server";

import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requireUser, getOptionalUser } from "@/lib/auth";
import { uuidSchema } from "@/lib/validation";
import { and, eq, desc, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type NotificationType =
  | "course_completed"
  | "certificate_earned"
  | "achievement_unlocked"
  | "reminder"
  | "system";

export type Notification = {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean | null;
  metadata: Record<string, unknown> | null;
  createdAt: Date | null;
};

export async function getNotifications(limit: number = 20): Promise<Notification[]> {
  const user = await getOptionalUser();
  if (!user) return [];

  const results = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);

  return results.map((n) => ({
    ...n,
    type: n.type as NotificationType,
    metadata: n.metadata as Record<string, unknown> | null,
  }));
}

export async function getUnreadCount(): Promise<number> {
  const user = await getOptionalUser();
  if (!user) return 0;

  const [result] = await db
    .select({ count: sql<number>`count(*)` })
    .from(notifications)
    .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)));

  return Number(result?.count ?? 0);
}

export async function markAsRead(notificationId: string): Promise<void> {
  const validatedId = uuidSchema.parse(notificationId);
  const user = await requireUser();

  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.id, validatedId), eq(notifications.userId, user.id)));

  revalidatePath("/");
}

export async function markAllAsRead(): Promise<void> {
  const user = await requireUser();

  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)));

  revalidatePath("/");
}

export async function createNotification(
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  await db.insert(notifications).values({
    userId,
    type,
    title,
    message,
    metadata: metadata ?? null,
    isRead: false,
  });
}

export async function deleteNotification(notificationId: string): Promise<void> {
  const validatedId = uuidSchema.parse(notificationId);
  const user = await requireUser();

  await db
    .delete(notifications)
    .where(and(eq(notifications.id, validatedId), eq(notifications.userId, user.id)));

  revalidatePath("/");
}
