"use server";

import { db } from "@/db";
import { organizationFeatures } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type OrganizationFeatures = {
  id: string;
  gamificationEnabled: boolean;
  notificationsEnabled: boolean;
  trainingEnabled: boolean;
  focusModesEnabled: boolean;
  accessibilityEnabled: boolean;
  enabledFocusModes: string[];
  enabledThemes: string[];
  enabledFontSizes: string[];
  enabledNotificationTypes: string[];
  defaultDailyGoalMinutes: number;
  defaultFocusMode: string;
  maxConcurrentCourses: number;
  configuration?: Record<string, unknown>;
  updatedAt: Date | null;
  updatedBy?: string;
};

export async function getOrganizationFeatures(): Promise<OrganizationFeatures | null> {
  const [features] = await db
    .select()
    .from(organizationFeatures)
    .limit(1);

  if (!features) {
    // Create default features if none exist
    const [created] = await db
      .insert(organizationFeatures)
      .values({
        id: crypto.randomUUID(),
        gamificationEnabled: true,
        notificationsEnabled: true,
        trainingEnabled: true,
        focusModesEnabled: true,
        accessibilityEnabled: true,
      })
      .returning();

    return created as OrganizationFeatures;
  }

  return features as OrganizationFeatures;
}

export async function updateFeatureToggle(
  featureName: keyof Omit<OrganizationFeatures, "id" | "updatedAt" | "updatedBy" | "configuration">,
  enabled: boolean
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== "admin") {
    return { success: false, error: "Unauthorized: Admin access required" };
  }

  const [features] = await db
    .select()
    .from(organizationFeatures)
    .limit(1);

  if (!features) {
    return { success: false, error: "Organization features not found" };
  }

  await db
    .update(organizationFeatures)
    .set({
      [featureName]: enabled,
      updatedAt: new Date(),
      updatedBy: user.id,
    })
    .where(eq(organizationFeatures.id, features.id));

  revalidatePath("/admin/features");
  revalidatePath("/dashboard");

  return { success: true };
}

export async function updateFeatureArray(
  featureName: "enabledFocusModes" | "enabledThemes" | "enabledFontSizes" | "enabledNotificationTypes",
  values: string[]
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== "admin") {
    return { success: false, error: "Unauthorized: Admin access required" };
  }

  const [features] = await db
    .select()
    .from(organizationFeatures)
    .limit(1);

  if (!features) {
    return { success: false, error: "Organization features not found" };
  }

  await db
    .update(organizationFeatures)
    .set({
      [featureName]: values,
      updatedAt: new Date(),
      updatedBy: user.id,
    })
    .where(eq(organizationFeatures.id, features.id));

  revalidatePath("/admin/features");
  revalidatePath("/dashboard");

  return { success: true };
}

export async function updateFeatureDefaults(settings: {
  defaultDailyGoalMinutes?: number;
  defaultFocusMode?: string;
  maxConcurrentCourses?: number;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== "admin") {
    return { success: false, error: "Unauthorized: Admin access required" };
  }

  const [features] = await db
    .select()
    .from(organizationFeatures)
    .limit(1);

  if (!features) {
    return { success: false, error: "Organization features not found" };
  }

  const updateSet: Record<string, unknown> = { updatedAt: new Date(), updatedBy: user.id };

  if (settings.defaultDailyGoalMinutes !== undefined) {
    updateSet.defaultDailyGoalMinutes = settings.defaultDailyGoalMinutes;
  }
  if (settings.defaultFocusMode !== undefined) {
    updateSet.defaultFocusMode = settings.defaultFocusMode;
  }
  if (settings.maxConcurrentCourses !== undefined) {
    updateSet.maxConcurrentCourses = settings.maxConcurrentCourses;
  }

  await db
    .update(organizationFeatures)
    .set(updateSet)
    .where(eq(organizationFeatures.id, features.id));

  revalidatePath("/admin/features");
  revalidatePath("/dashboard");

  return { success: true };
}
