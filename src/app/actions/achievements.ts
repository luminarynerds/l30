"use server";

import { db } from "@/db";
import { achievements, userAchievements, lessonProgress, enrollments, learningActivity } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { and, eq, sql, desc } from "drizzle-orm";
import { getStreak } from "./activity";
import { createNotification } from "./notifications";

type AchievementCriteria = {
  type: "lessons_completed" | "courses_completed" | "streak_days" | "first_lesson";
  count?: number;
};

export async function getAchievements() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const allAchievements = await db
    .select()
    .from(achievements)
    .orderBy(achievements.order);

  if (!user) {
    return allAchievements.map((a) => ({
      ...a,
      unlocked: false,
      unlockedAt: null,
      progress: 0,
    }));
  }

  const userUnlocks = await db
    .select({
      achievementId: userAchievements.achievementId,
      unlockedAt: userAchievements.unlockedAt,
    })
    .from(userAchievements)
    .where(eq(userAchievements.userId, user.id));

  const unlocksMap = new Map(
    userUnlocks.map((u) => [u.achievementId, u.unlockedAt])
  );

  const [{ lessonsCompleted }] = await db
    .select({ lessonsCompleted: sql<number>`count(*)` })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, user.id), eq(lessonProgress.completed, true)));

  const [{ coursesCompleted }] = await db
    .select({ coursesCompleted: sql<number>`count(*)` })
    .from(enrollments)
    .where(and(eq(enrollments.userId, user.id), eq(enrollments.status, "completed")));

  const streakDays = await getStreak();

  return allAchievements.map((a) => {
    const unlocked = unlocksMap.has(a.id);
    const criteria = a.criteria as AchievementCriteria;
    let progress = 0;

    if (!unlocked && criteria.count) {
      switch (criteria.type) {
        case "lessons_completed":
          progress = Math.min(100, Math.round((Number(lessonsCompleted) / criteria.count) * 100));
          break;
        case "courses_completed":
          progress = Math.min(100, Math.round((Number(coursesCompleted) / criteria.count) * 100));
          break;
        case "streak_days":
          progress = Math.min(100, Math.round((streakDays / criteria.count) * 100));
          break;
        case "first_lesson":
          progress = Number(lessonsCompleted) > 0 ? 100 : 0;
          break;
      }
    }

    return {
      ...a,
      unlocked,
      unlockedAt: unlocksMap.get(a.id) || null,
      progress: unlocked ? 100 : progress,
    };
  });
}

export async function checkAndUnlockAchievements(): Promise<string[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const allAchievements = await db.select().from(achievements);

  const existingUnlocks = await db
    .select({ achievementId: userAchievements.achievementId })
    .from(userAchievements)
    .where(eq(userAchievements.userId, user.id));

  const unlockedIds = new Set(existingUnlocks.map((u) => u.achievementId));

  const [{ lessonsCompleted }] = await db
    .select({ lessonsCompleted: sql<number>`count(*)` })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, user.id), eq(lessonProgress.completed, true)));

  const [{ coursesCompleted }] = await db
    .select({ coursesCompleted: sql<number>`count(*)` })
    .from(enrollments)
    .where(and(eq(enrollments.userId, user.id), eq(enrollments.status, "completed")));

  const hasAnyLesson = Number(lessonsCompleted) > 0;

  const streakDays = await calculateStreakDays(user.id);

  const newlyUnlocked: string[] = [];

  for (const achievement of allAchievements) {
    if (unlockedIds.has(achievement.id)) continue;

    const criteria = achievement.criteria as AchievementCriteria;
    let shouldUnlock = false;

    switch (criteria.type) {
      case "lessons_completed":
        shouldUnlock = Number(lessonsCompleted) >= (criteria.count || 1);
        break;
      case "courses_completed":
        shouldUnlock = Number(coursesCompleted) >= (criteria.count || 1);
        break;
      case "streak_days":
        shouldUnlock = streakDays >= (criteria.count || 1);
        break;
      case "first_lesson":
        shouldUnlock = hasAnyLesson;
        break;
    }

    if (shouldUnlock) {
      await db.insert(userAchievements).values({
        userId: user.id,
        achievementId: achievement.id,
      });
      newlyUnlocked.push(achievement.id);

      await createNotification(
        user.id,
        "achievement_unlocked",
        "Achievement Unlocked!",
        `You've earned the "${achievement.title}" badge!`,
        { achievementId: achievement.id, achievementSlug: achievement.slug }
      );
    }
  }

  return newlyUnlocked;
}

export async function getAchievementStats() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    const [{ total }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(achievements);

    return {
      totalUnlocked: 0,
      totalAchievements: Number(total),
      recentUnlocks: [],
      totalMinutes: 0,
      coursesCompleted: 0,
    };
  }

  const [{ total }] = await db
    .select({ total: sql<number>`count(*)` })
    .from(achievements);

  const [{ unlocked }] = await db
    .select({ unlocked: sql<number>`count(*)` })
    .from(userAchievements)
    .where(eq(userAchievements.userId, user.id));

  const [{ totalMinutes }] = await db
    .select({ totalMinutes: sql<number>`coalesce(sum(${learningActivity.minutesLearned}), 0)` })
    .from(learningActivity)
    .where(eq(learningActivity.userId, user.id));

  const [{ coursesCompleted }] = await db
    .select({ coursesCompleted: sql<number>`count(*)` })
    .from(enrollments)
    .where(and(eq(enrollments.userId, user.id), eq(enrollments.status, "completed")));

  const recentUnlocks = await db
    .select({
      id: achievements.id,
      slug: achievements.slug,
      title: achievements.title,
      icon: achievements.icon,
      color: achievements.color,
      unlockedAt: userAchievements.unlockedAt,
    })
    .from(userAchievements)
    .innerJoin(achievements, eq(userAchievements.achievementId, achievements.id))
    .where(eq(userAchievements.userId, user.id))
    .orderBy(desc(userAchievements.unlockedAt))
    .limit(5);

  return {
    totalUnlocked: Number(unlocked),
    totalAchievements: Number(total),
    recentUnlocks,
    totalMinutes: Number(totalMinutes),
    coursesCompleted: Number(coursesCompleted),
  };
}

async function calculateStreakDays(userId: string): Promise<number> {
  const completions = await db
    .select({ completedAt: lessonProgress.completedAt })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.completed, true)))
    .orderBy(desc(lessonProgress.completedAt));

  if (completions.length === 0) return 0;

  const uniqueDays = new Set<string>();
  for (const c of completions) {
    if (c.completedAt) {
      uniqueDays.add(c.completedAt.toISOString().split("T")[0]);
    }
  }

  const sortedDays = Array.from(uniqueDays).sort().reverse();
  if (sortedDays.length === 0) return 0;

  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  if (sortedDays[0] !== today && sortedDays[0] !== yesterday) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    const curr = new Date(sortedDays[i - 1]);
    const prev = new Date(sortedDays[i]);
    const diffDays = (curr.getTime() - prev.getTime()) / 86400000;

    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}
