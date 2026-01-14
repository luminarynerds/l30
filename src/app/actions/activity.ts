"use server";

import { db } from "@/db";
import { learningActivity } from "@/db/schema";
import { createClient } from "@/lib/supabase/server";
import { and, eq, gte, sql, desc } from "drizzle-orm";

const DEFAULT_DAILY_GOAL = 30;
const WEEKDAY_MULTIPLIER = 5;

function getToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function getWeekAgo(): Date {
  const today = getToday();
  return new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000);
}

export async function recordActivity(minutes: number, lessonsCompleted: number = 0) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Must be logged in");
  }

  const today = getToday();

  const [activity] = await db
    .insert(learningActivity)
    .values({
      userId: user.id,
      date: today,
      minutesLearned: minutes,
      lessonsCompleted,
    })
    .onConflictDoUpdate({
      target: [learningActivity.userId, learningActivity.date],
      set: {
        minutesLearned: sql`${learningActivity.minutesLearned} + ${minutes}`,
        lessonsCompleted: sql`${learningActivity.lessonsCompleted} + ${lessonsCompleted}`,
        updatedAt: new Date(),
      },
    })
    .returning();

  return activity;
}

export async function getTodayActivity() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const today = getToday();

  const [activity] = await db
    .select()
    .from(learningActivity)
    .where(and(eq(learningActivity.userId, user.id), eq(learningActivity.date, today)))
    .limit(1);

  return activity ?? { minutesLearned: 0, lessonsCompleted: 0 };
}

export async function getWeekActivity() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const weekAgo = getWeekAgo();

  const activities = await db
    .select()
    .from(learningActivity)
    .where(and(eq(learningActivity.userId, user.id), gte(learningActivity.date, weekAgo)))
    .orderBy(desc(learningActivity.date));

  return activities;
}

export async function getStreak(): Promise<number> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return 0;
  }

  const activities = await db
    .select({ date: learningActivity.date })
    .from(learningActivity)
    .where(eq(learningActivity.userId, user.id))
    .orderBy(desc(learningActivity.date));

  if (activities.length === 0) {
    return 0;
  }

  const today = getToday();
  let streak = 0;
  let expectedDate = today;

  for (const activity of activities) {
    const activityDate = new Date(activity.date);
    activityDate.setHours(0, 0, 0, 0);

    const diff = Math.round((expectedDate.getTime() - activityDate.getTime()) / (24 * 60 * 60 * 1000));

    if (diff === 0) {
      streak++;
      expectedDate = new Date(expectedDate.getTime() - 24 * 60 * 60 * 1000);
    } else if (diff === 1 && streak === 0) {
      expectedDate = activityDate;
      streak++;
      expectedDate = new Date(expectedDate.getTime() - 24 * 60 * 60 * 1000);
    } else {
      break;
    }
  }

  return streak;
}

export type LearningGoals = {
  dailyProgress: number;
  dailyGoal: number;
  weeklyProgress: number;
  weeklyGoal: number;
  streakDays: number;
  currentStreak: number;
  lessonsToday: number;
  lessonsThisWeek: number;
};

export async function recordVideoProgress(lessonId: string, minutesWatched: number) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Must be logged in");
  }

  if (minutesWatched <= 0) {
    return null;
  }

  return recordActivity(minutesWatched, 0);
}

export async function getLearningGoals(): Promise<LearningGoals> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return {
      dailyProgress: 0,
      dailyGoal: DEFAULT_DAILY_GOAL,
      weeklyProgress: 0,
      weeklyGoal: DEFAULT_DAILY_GOAL * WEEKDAY_MULTIPLIER,
      streakDays: 0,
      currentStreak: 0,
      lessonsToday: 0,
      lessonsThisWeek: 0,
    };
  }

  const [todayActivity, weekActivities, streakDays] = await Promise.all([
    getTodayActivity(),
    getWeekActivity(),
    getStreak(),
  ]);

  const dailyProgress = todayActivity?.minutesLearned ?? 0;
  const lessonsToday = todayActivity?.lessonsCompleted ?? 0;

  const weeklyProgress = weekActivities.reduce((sum, a) => sum + (a.minutesLearned ?? 0), 0);
  const lessonsThisWeek = weekActivities.reduce((sum, a) => sum + (a.lessonsCompleted ?? 0), 0);

  return {
    dailyProgress,
    dailyGoal: DEFAULT_DAILY_GOAL,
    weeklyProgress,
    weeklyGoal: DEFAULT_DAILY_GOAL * WEEKDAY_MULTIPLIER,
    streakDays,
    currentStreak: streakDays,
    lessonsToday,
    lessonsThisWeek,
  };
}
