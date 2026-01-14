"use server";

import { db } from "@/db";
import { favorites } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function toggleFavorite(courseId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Must be logged in to favorite courses");
  }

  const existing = await db
    .select()
    .from(favorites)
    .where(and(eq(favorites.userId, user.id), eq(favorites.courseId, courseId)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .delete(favorites)
      .where(and(eq(favorites.userId, user.id), eq(favorites.courseId, courseId)));
  } else {
    await db.insert(favorites).values({
      userId: user.id,
      courseId,
    });
  }

  revalidatePath("/courses");
  return { isFavorited: existing.length === 0 };
}

export async function isFavorited(courseId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return false;

  const existing = await db
    .select()
    .from(favorites)
    .where(and(eq(favorites.userId, user.id), eq(favorites.courseId, courseId)))
    .limit(1);

  return existing.length > 0;
}

export async function getUserFavorites(): Promise<string[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return [];

  const userFavorites = await db
    .select({ courseId: favorites.courseId })
    .from(favorites)
    .where(eq(favorites.userId, user.id));

  return userFavorites.map((f) => f.courseId);
}
