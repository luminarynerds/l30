"use server";

import { db } from "@/db";
import { userPreferences } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type Theme = "light" | "dark" | "system";
export type FontSize = "small" | "medium" | "large";
export type FocusMode = "default" | "quick_scan" | "deep_dive";
export type BackgroundSound = "off" | "brown_noise" | "library" | "rain";

export type UserPreferences = {
  id: string;
  userId: string;
  theme: Theme;
  fontSize: FontSize;
  reducedMotion: boolean;
  highContrast: boolean;
  hideStreak: boolean;
  focusMode: FocusMode;
  dyslexiaFont: boolean;
  backgroundSound: BackgroundSound;
  sessionTimerMinutes: number;
  dailyGoalMinutes?: number;
  streakReminders?: boolean;
  lowEnergyMode?: boolean;
  emailNotifications?: Record<string, boolean>;
  pushNotifications?: Record<string, boolean>;
  language?: string;
  timezone?: string;
  createdAt: Date | null;
  updatedAt: Date | null;
};

const DEFAULT_PREFERENCES = {
  theme: "system" as const,
  fontSize: "medium" as const,
  reducedMotion: false,
  highContrast: false,
  hideStreak: false,
  focusMode: "default" as const,
  dyslexiaFont: false,
  backgroundSound: "off" as const,
  sessionTimerMinutes: 25,
};

export async function getUserPreferences(): Promise<UserPreferences | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const [existing] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, user.id))
    .limit(1);

  if (existing) {
    return {
      id: existing.id,
      userId: existing.userId,
      theme: existing.theme ?? "system",
      fontSize: existing.fontSize ?? "medium",
      reducedMotion: existing.reducedMotion ?? false,
      highContrast: existing.highContrast ?? false,
      hideStreak: existing.hideStreak ?? false,
      focusMode: existing.focusMode ?? "default",
      dyslexiaFont: existing.dyslexiaFont ?? false,
      backgroundSound: existing.backgroundSound ?? "off",
      sessionTimerMinutes: existing.sessionTimerMinutes ?? 25,
      createdAt: existing.createdAt,
      updatedAt: existing.updatedAt,
    };
  }

  const [created] = await db
    .insert(userPreferences)
    .values({
      userId: user.id,
      ...DEFAULT_PREFERENCES,
    })
    .returning();

  return {
    id: created.id,
    userId: created.userId,
      theme: created.theme ?? "system",
      fontSize: created.fontSize ?? "medium",
      reducedMotion: created.reducedMotion ?? false,
      highContrast: created.highContrast ?? false,
      hideStreak: created.hideStreak ?? false,
      focusMode: created.focusMode ?? "default",
      dyslexiaFont: created.dyslexiaFont ?? false,
      backgroundSound: created.backgroundSound ?? "off",
      sessionTimerMinutes: created.sessionTimerMinutes ?? 25,
      createdAt: created.createdAt,
      updatedAt: created.updatedAt,
    };
}

export async function updateTheme(
  theme: Theme
): Promise<{ success: boolean; preferences?: UserPreferences; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  const [updated] = await db
    .insert(userPreferences)
    .values({
      userId: user.id,
      theme,
    })
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: {
        theme,
        updatedAt: new Date(),
      },
    })
    .returning();

  revalidatePath("/dashboard");
  revalidatePath("/settings");

  return {
    success: true,
    preferences: {
      id: updated.id,
      userId: updated.userId,
      theme: updated.theme ?? "system",
      fontSize: updated.fontSize ?? "medium",
      reducedMotion: updated.reducedMotion ?? false,
      highContrast: updated.highContrast ?? false,
      hideStreak: updated.hideStreak ?? false,
      focusMode: updated.focusMode ?? "default",
      dyslexiaFont: updated.dyslexiaFont ?? false,
      backgroundSound: updated.backgroundSound ?? "off",
      sessionTimerMinutes: updated.sessionTimerMinutes ?? 25,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    },
  };
}

export async function updateFontSize(
  size: FontSize
): Promise<{ success: boolean; preferences?: UserPreferences; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  const [updated] = await db
    .insert(userPreferences)
    .values({
      userId: user.id,
      fontSize: size,
    })
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: {
        fontSize: size,
        updatedAt: new Date(),
      },
    })
    .returning();

  revalidatePath("/dashboard");
  revalidatePath("/settings");

  return {
    success: true,
    preferences: {
      id: updated.id,
      userId: updated.userId,
      theme: updated.theme ?? "system",
      fontSize: updated.fontSize ?? "medium",
      reducedMotion: updated.reducedMotion ?? false,
      highContrast: updated.highContrast ?? false,
      hideStreak: updated.hideStreak ?? false,
      focusMode: updated.focusMode ?? "default",
      dyslexiaFont: updated.dyslexiaFont ?? false,
      backgroundSound: updated.backgroundSound ?? "off",
      sessionTimerMinutes: updated.sessionTimerMinutes ?? 25,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    },
  };
}

export async function updateAccessibilitySettings(settings: {
  reducedMotion?: boolean;
  highContrast?: boolean;
  hideStreak?: boolean;
  focusMode?: FocusMode;
  dyslexiaFont?: boolean;
  backgroundSound?: BackgroundSound;
  sessionTimerMinutes?: number;
}): Promise<{ success: boolean; preferences?: UserPreferences; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  const updateSet: Record<string, unknown> = { updatedAt: new Date() };
  if (settings.reducedMotion !== undefined) {
    updateSet.reducedMotion = settings.reducedMotion;
  }
  if (settings.highContrast !== undefined) {
    updateSet.highContrast = settings.highContrast;
  }
  if (settings.hideStreak !== undefined) {
    updateSet.hideStreak = settings.hideStreak;
  }
  if (settings.focusMode !== undefined) {
    updateSet.focusMode = settings.focusMode;
  }
  if (settings.dyslexiaFont !== undefined) {
    updateSet.dyslexiaFont = settings.dyslexiaFont;
  }
  if (settings.backgroundSound !== undefined) {
    updateSet.backgroundSound = settings.backgroundSound;
  }
  if (settings.sessionTimerMinutes !== undefined) {
    updateSet.sessionTimerMinutes = settings.sessionTimerMinutes;
  }

  const [updated] = await db
    .insert(userPreferences)
    .values({
      userId: user.id,
      ...settings,
    })
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: updateSet,
    })
    .returning();

  revalidatePath("/dashboard");
  revalidatePath("/settings");

  return {
    success: true,
    preferences: {
      id: updated.id,
      userId: updated.userId,
      theme: updated.theme ?? "system",
      fontSize: updated.fontSize ?? "medium",
      reducedMotion: updated.reducedMotion ?? false,
      highContrast: updated.highContrast ?? false,
      hideStreak: updated.hideStreak ?? false,
      focusMode: updated.focusMode ?? "default",
      dyslexiaFont: updated.dyslexiaFont ?? false,
      backgroundSound: updated.backgroundSound ?? "off",
      sessionTimerMinutes: updated.sessionTimerMinutes ?? 25,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    },
  };
}

export async function updateLearningPreferences(settings: {
  dailyGoalMinutes?: number;
  streakReminders?: boolean;
  lowEnergyMode?: boolean;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  const updateSet: Record<string, unknown> = { updatedAt: new Date() };
  const insertValues: Record<string, unknown> = { userId: user.id };

  if (settings.dailyGoalMinutes !== undefined) {
    updateSet.dailyGoalMinutes = settings.dailyGoalMinutes;
    insertValues.dailyGoalMinutes = settings.dailyGoalMinutes;
  }
  if (settings.streakReminders !== undefined) {
    updateSet.streakReminders = settings.streakReminders;
    insertValues.streakReminders = settings.streakReminders;
  }
  if (settings.lowEnergyMode !== undefined) {
    updateSet.lowEnergyMode = settings.lowEnergyMode;
    insertValues.lowEnergyMode = settings.lowEnergyMode;
  }

  await db
    .insert(userPreferences)
    .values(insertValues)
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: updateSet,
    })
    .returning();

  revalidatePath("/dashboard");
  revalidatePath("/settings");

  return { success: true };
}

export async function updateNotificationPreferences(settings: {
  email?: Record<string, boolean>;
  push?: Record<string, boolean>;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  const updateSet: Record<string, unknown> = { updatedAt: new Date() };
  const insertValues: Record<string, unknown> = { userId: user.id };

  if (settings.email !== undefined) {
    updateSet.emailNotifications = settings.email;
    insertValues.emailNotifications = settings.email;
  }
  if (settings.push !== undefined) {
    updateSet.pushNotifications = settings.push;
    insertValues.pushNotifications = settings.push;
  }

  await db
    .insert(userPreferences)
    .values(insertValues)
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: updateSet,
    })
    .returning();

  revalidatePath("/dashboard");
  revalidatePath("/settings");

  return { success: true };
}

export async function updateLanguagePreferences(settings: {
  language?: string;
  timezone?: string;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Not authenticated" };
  }

  const updateSet: Record<string, unknown> = { updatedAt: new Date() };
  const insertValues: Record<string, unknown> = { userId: user.id };

  if (settings.language !== undefined) {
    updateSet.language = settings.language;
    insertValues.language = settings.language;
  }
  if (settings.timezone !== undefined) {
    updateSet.timezone = settings.timezone;
    insertValues.timezone = settings.timezone;
  }

  await db
    .insert(userPreferences)
    .values(insertValues)
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: updateSet,
    })
    .returning();

  revalidatePath("/dashboard");
  revalidatePath("/settings");

  return { success: true };
}
