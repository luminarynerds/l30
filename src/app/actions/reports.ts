"use server";

import { db } from "@/db";
import { users, courses, enrollments, lessonProgress, learningActivity, lessons, modules, quizAttempts } from "@/db/schema";
import { eq, sql, desc, gte, and, count, lte } from "drizzle-orm";
import type { DateRange } from "@/lib/export-utils";

export async function getOverviewStats() {
  const [
    totalUsers,
    totalCourses,
    totalEnrollments,
    completedEnrollments,
  ] = await Promise.all([
    db.select({ count: count() }).from(users),
    db.select({ count: count() }).from(courses).where(eq(courses.isPublished, true)),
    db.select({ count: count() }).from(enrollments),
    db.select({ count: count() }).from(enrollments).where(eq(enrollments.status, "completed")),
  ]);

  const completionRate = totalEnrollments[0].count > 0
    ? Math.round((completedEnrollments[0].count / totalEnrollments[0].count) * 100)
    : 0;

  return {
    totalUsers: totalUsers[0].count,
    totalCourses: totalCourses[0].count,
    totalEnrollments: totalEnrollments[0].count,
    completedEnrollments: completedEnrollments[0].count,
    completionRate,
  };
}

export async function getCourseStats() {
  const courseStats = await db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      enrollmentCount: sql<number>`count(${enrollments.id})::int`,
      completedCount: sql<number>`count(case when ${enrollments.status} = 'completed' then 1 end)::int`,
      avgProgress: sql<number>`round(avg(${enrollments.progress}))::int`,
    })
    .from(courses)
    .leftJoin(enrollments, eq(courses.id, enrollments.courseId))
    .where(eq(courses.isPublished, true))
    .groupBy(courses.id)
    .orderBy(desc(sql`count(${enrollments.id})`))
    .limit(10);

  return courseStats.map(course => ({
    ...course,
    completionRate: course.enrollmentCount > 0
      ? Math.round((course.completedCount / course.enrollmentCount) * 100)
      : 0,
  }));
}

export async function getRecentActivity(days: number = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const activity = await db
    .select({
      date: learningActivity.date,
      totalMinutes: sql<number>`sum(${learningActivity.minutesLearned})::int`,
      totalLessons: sql<number>`sum(${learningActivity.lessonsCompleted})::int`,
      activeUsers: sql<number>`count(distinct ${learningActivity.userId})::int`,
    })
    .from(learningActivity)
    .where(gte(learningActivity.date, startDate))
    .groupBy(learningActivity.date)
    .orderBy(learningActivity.date);

  return activity;
}

export async function getEnrollmentsByStatus() {
  const stats = await db
    .select({
      status: enrollments.status,
      count: count(),
    })
    .from(enrollments)
    .groupBy(enrollments.status);

  return stats;
}

export async function getUpcomingDueDates(limit: number = 10) {
  const now = new Date();
  const upcoming = await db
    .select({
      id: enrollments.id,
      userId: enrollments.userId,
      courseId: enrollments.courseId,
      dueDate: enrollments.dueDate,
      progress: enrollments.progress,
      userName: users.name,
      userEmail: users.email,
      courseTitle: courses.title,
    })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.userId, users.id))
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(and(
      gte(enrollments.dueDate, now),
      eq(enrollments.status, "active")
    ))
    .orderBy(enrollments.dueDate)
    .limit(limit);

  return upcoming;
}

export async function getTopLearners(limit: number = 10) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const learners = await db
    .select({
      userId: learningActivity.userId,
      userName: users.name,
      userEmail: users.email,
      totalMinutes: sql<number>`sum(${learningActivity.minutesLearned})::int`,
      totalLessons: sql<number>`sum(${learningActivity.lessonsCompleted})::int`,
      activeDays: sql<number>`count(distinct ${learningActivity.date})::int`,
    })
    .from(learningActivity)
    .innerJoin(users, eq(learningActivity.userId, users.id))
    .where(gte(learningActivity.date, thirtyDaysAgo))
    .groupBy(learningActivity.userId, users.name, users.email)
    .orderBy(desc(sql`sum(${learningActivity.minutesLearned})`))
    .limit(limit);

  return learners;
}

export async function getLessonCompletionStats() {
  const stats = await db
    .select({
      lessonId: lessons.id,
      lessonTitle: lessons.title,
      moduleTitle: modules.title,
      courseTitle: courses.title,
      completionCount: sql<number>`count(${lessonProgress.id})::int`,
    })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .innerJoin(courses, eq(modules.courseId, courses.id))
    .leftJoin(
      lessonProgress,
      and(
        eq(lessonProgress.lessonId, lessons.id),
        eq(lessonProgress.completed, true)
      )
    )
    .groupBy(lessons.id, lessons.title, modules.title, courses.title)
    .orderBy(desc(sql`count(${lessonProgress.id})`))
    .limit(20);

  return stats;
}

function buildDateCondition(dateRange: DateRange | undefined, dateField: ReturnType<typeof sql.raw>) {
  if (!dateRange) return undefined;
  const conditions = [];
  if (dateRange.startDate) {
    conditions.push(gte(dateField, dateRange.startDate));
  }
  if (dateRange.endDate) {
    conditions.push(lte(dateField, dateRange.endDate));
  }
  return conditions.length > 0 ? and(...conditions) : undefined;
}

export async function getEnrollmentReport(dateRange?: DateRange) {
  const dateCondition = dateRange?.startDate || dateRange?.endDate
    ? buildDateCondition(dateRange, enrollments.enrolledAt as unknown as ReturnType<typeof sql.raw>)
    : undefined;

  const data = await db
    .select({
      id: enrollments.id,
      userName: users.name,
      userEmail: users.email,
      courseTitle: courses.title,
      courseCategory: courses.category,
      status: enrollments.status,
      progress: enrollments.progress,
      enrolledAt: enrollments.enrolledAt,
      completedAt: enrollments.completedAt,
      dueDate: enrollments.dueDate,
      isRequired: enrollments.isRequired,
    })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.userId, users.id))
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(dateCondition)
    .orderBy(desc(enrollments.enrolledAt));

  const summary = {
    total: data.length,
    active: data.filter((d) => d.status === "active").length,
    completed: data.filter((d) => d.status === "completed").length,
    dropped: data.filter((d) => d.status === "dropped").length,
    required: data.filter((d) => d.isRequired).length,
  };

  return { data, summary };
}

export async function getCompletionReport(dateRange?: DateRange) {
  const dateCondition = dateRange?.startDate || dateRange?.endDate
    ? buildDateCondition(dateRange, enrollments.completedAt as unknown as ReturnType<typeof sql.raw>)
    : undefined;

  const baseCondition = eq(enrollments.status, "completed");
  const fullCondition = dateCondition ? and(baseCondition, dateCondition) : baseCondition;

  const data = await db
    .select({
      id: enrollments.id,
      userName: users.name,
      userEmail: users.email,
      courseTitle: courses.title,
      courseCategory: courses.category,
      courseDifficulty: courses.difficulty,
      enrolledAt: enrollments.enrolledAt,
      completedAt: enrollments.completedAt,
      daysToComplete: sql<number>`extract(day from (${enrollments.completedAt} - ${enrollments.enrolledAt}))::int`,
    })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.userId, users.id))
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(fullCondition)
    .orderBy(desc(enrollments.completedAt));

  const avgDays = data.length > 0
    ? Math.round(data.reduce((sum, d) => sum + (d.daysToComplete || 0), 0) / data.length)
    : 0;

  const summary = {
    total: data.length,
    averageDaysToComplete: avgDays,
    byCategory: data.reduce((acc, d) => {
      acc[d.courseCategory] = (acc[d.courseCategory] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
  };

  return { data, summary };
}

export async function getProgressReport(dateRange?: DateRange) {
  const dateCondition = dateRange?.startDate || dateRange?.endDate
    ? buildDateCondition(dateRange, enrollments.enrolledAt as unknown as ReturnType<typeof sql.raw>)
    : undefined;

  const activeCondition = eq(enrollments.status, "active");
  const fullCondition = dateCondition ? and(activeCondition, dateCondition) : activeCondition;

  const data = await db
    .select({
      id: enrollments.id,
      userName: users.name,
      userEmail: users.email,
      courseTitle: courses.title,
      courseCategory: courses.category,
      progress: enrollments.progress,
      enrolledAt: enrollments.enrolledAt,
      dueDate: enrollments.dueDate,
      isRequired: enrollments.isRequired,
      daysSinceEnrolled: sql<number>`extract(day from (now() - ${enrollments.enrolledAt}))::int`,
    })
    .from(enrollments)
    .innerJoin(users, eq(enrollments.userId, users.id))
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(fullCondition)
    .orderBy(desc(enrollments.progress));

  const progressBuckets = {
    notStarted: data.filter((d) => (d.progress ?? 0) === 0).length,
    inProgress: data.filter((d) => (d.progress ?? 0) > 0 && (d.progress ?? 0) < 50).length,
    halfwayDone: data.filter((d) => (d.progress ?? 0) >= 50 && (d.progress ?? 0) < 100).length,
    almostComplete: data.filter((d) => (d.progress ?? 0) >= 75 && (d.progress ?? 0) < 100).length,
  };

  const avgProgress = data.length > 0
    ? Math.round(data.reduce((sum, d) => sum + (d.progress ?? 0), 0) / data.length)
    : 0;

  const summary = {
    total: data.length,
    averageProgress: avgProgress,
    ...progressBuckets,
  };

  return { data, summary };
}

export async function getQuizReport(dateRange?: DateRange) {
  const dateCondition = dateRange?.startDate || dateRange?.endDate
    ? buildDateCondition(dateRange, quizAttempts.completedAt as unknown as ReturnType<typeof sql.raw>)
    : undefined;

  const data = await db
    .select({
      id: quizAttempts.id,
      userName: users.name,
      userEmail: users.email,
      lessonTitle: lessons.title,
      courseTitle: courses.title,
      score: quizAttempts.score,
      passed: quizAttempts.passed,
      totalQuestions: quizAttempts.totalQuestions,
      correctAnswers: quizAttempts.correctAnswers,
      attemptNumber: quizAttempts.attemptNumber,
      completedAt: quizAttempts.completedAt,
    })
    .from(quizAttempts)
    .innerJoin(users, eq(quizAttempts.userId, users.id))
    .innerJoin(lessons, eq(quizAttempts.lessonId, lessons.id))
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .innerJoin(courses, eq(modules.courseId, courses.id))
    .where(dateCondition)
    .orderBy(desc(quizAttempts.completedAt));

  const avgScore = data.length > 0
    ? Math.round(data.reduce((sum, d) => sum + d.score, 0) / data.length)
    : 0;

  const summary = {
    totalAttempts: data.length,
    averageScore: avgScore,
    passRate: data.length > 0
      ? Math.round((data.filter((d) => d.passed).length / data.length) * 100)
      : 0,
    firstAttemptPasses: data.filter((d) => d.passed && d.attemptNumber === 1).length,
  };

  return { data, summary };
}

export async function getUserActivityReport(dateRange?: DateRange) {
  const dateCondition = dateRange?.startDate || dateRange?.endDate
    ? buildDateCondition(dateRange, learningActivity.date as unknown as ReturnType<typeof sql.raw>)
    : undefined;

  const data = await db
    .select({
      date: learningActivity.date,
      userName: users.name,
      userEmail: users.email,
      minutesLearned: learningActivity.minutesLearned,
      lessonsCompleted: learningActivity.lessonsCompleted,
    })
    .from(learningActivity)
    .innerJoin(users, eq(learningActivity.userId, users.id))
    .where(dateCondition)
    .orderBy(desc(learningActivity.date));

  const totalMinutes = data.reduce((sum, d) => sum + (d.minutesLearned || 0), 0);
  const totalLessons = data.reduce((sum, d) => sum + (d.lessonsCompleted || 0), 0);
  const uniqueUsers = new Set(data.map((d) => d.userEmail)).size;
  const uniqueDays = new Set(data.map((d) => d.date?.toISOString().split("T")[0])).size;

  const summary = {
    totalRecords: data.length,
    totalMinutes,
    totalLessons,
    uniqueUsers,
    uniqueDays,
    avgMinutesPerDay: uniqueDays > 0 ? Math.round(totalMinutes / uniqueDays) : 0,
  };

  return { data, summary };
}
