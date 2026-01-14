"use server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type UserProfile = {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: string | null;
  createdAt: Date | null;
};

export async function getCurrentUser(): Promise<UserProfile | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const [dbUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!dbUser) {
    return null;
  }

  return dbUser;
}

export async function updateUserProfile(data: {
  name?: string;
  avatarUrl?: string;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  const updateData: Partial<{ name: string; avatarUrl: string }> = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.avatarUrl !== undefined) updateData.avatarUrl = data.avatarUrl;

  if (Object.keys(updateData).length === 0) {
    return { success: false, error: "No data to update" };
  }

  await db
    .update(users)
    .set(updateData)
    .where(eq(users.id, user.id));

  if (data.name) {
    await supabase.auth.updateUser({
      data: { name: data.name },
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/profile");

  return { success: true };
}
