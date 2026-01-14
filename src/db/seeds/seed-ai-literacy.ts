/**
 * Seed script for AI Literacy course and demo data
 * Run with: npm run db:seed
 */

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { readFileSync } from "fs";
import { resolve } from "path";
import {
  courses,
  modules,
  lessons,
  users,
  enrollments,
  certificates,
  learningPaths,
  learningPathCourses,
  learningPathEnrollments,
  quizAttempts,
  learningActivity,
  lessonProgress,
  lessonResources,
  lessonVariants,
} from "../schema";
import { aiLiteracyCourse, aiLiteracyModules, aiLiteracyLessons } from "./ai-literacy-course";
import {
  demoUsers,
  demoLearningPath,
  demoCertificates,
  demoEnrollments,
  demoLearningPathEnrollments,
  demoQuizAttempts,
  demoLearningActivity,
  demoLessonProgress,
} from "./demo-data";

function loadEnv() {
  try {
    const envPath = resolve(process.cwd(), ".env.local");
    const envFile = readFileSync(envPath, "utf-8");
    for (const line of envFile.split("\n")) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith("#")) {
        const [key, ...valueParts] = trimmed.split("=");
        const value = valueParts.join("=");
        if (key && value && !process.env[key]) {
          process.env[key] = value;
        }
      }
    }
  } catch {
    // .env.local not found, rely on existing env vars
  }
}

loadEnv();

function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

async function seed() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("❌ DATABASE_URL not set. Create .env.local with DATABASE_URL=your_connection_string");
    process.exit(1);
  }

  const client = postgres(connectionString, { prepare: false });
  const db = drizzle(client);

  console.log("🌱 Seeding database...\n");

  try {
    // 1. Insert demo users
    console.log("👥 Creating demo users...");
    for (const user of demoUsers) {
      await db
        .insert(users)
        .values(user)
        .onConflictDoNothing({ target: users.id });
      console.log(`  ✓ User: ${user.name} (${user.role})`);
    }

    // 2. Insert course
    console.log("\n📚 Creating AI Literacy course...");
    const [course] = await db
      .insert(courses)
      .values({
        ...aiLiteracyCourse,
        createdById: demoUsers[3].id, // David (instructor)
      })
      .onConflictDoUpdate({
        target: courses.slug,
        set: { updatedAt: new Date() },
      })
      .returning({ id: courses.id });

    console.log(`  ✓ Course: ${aiLiteracyCourse.title}`);

    // Track module and lesson IDs for later reference
    const moduleMap: Record<string, string> = {};
    const lessonMap: Record<string, string> = {};
    const quizLessons: { id: string; title: string }[] = [];

    // 3. Insert modules and lessons
    console.log("\n📁 Creating modules and lessons...");
    for (const moduleData of aiLiteracyModules) {
      const [module] = await db
        .insert(modules)
        .values({
          courseId: course.id,
          ...moduleData,
        })
        .returning({ id: modules.id });

      moduleMap[moduleData.title] = module.id;
      console.log(`  📁 Module: ${moduleData.title}`);

      const moduleLessons = aiLiteracyLessons[moduleData.title as keyof typeof aiLiteracyLessons];

      if (moduleLessons) {
        for (const lessonData of moduleLessons) {
          const [lesson] = await db.insert(lessons).values({
            moduleId: module.id,
            title: lessonData.title,
            type: lessonData.type,
            order: lessonData.order,
            durationMinutes: lessonData.durationMinutes,
            summary: "summary" in lessonData ? lessonData.summary : undefined,
            sensoryNotes: "sensoryNotes" in lessonData ? lessonData.sensoryNotes : undefined,
            preferredBreakInterval: "preferredBreakInterval" in lessonData ? lessonData.preferredBreakInterval : undefined,
            audioNarrationUrl: "audioNarrationUrl" in lessonData ? lessonData.audioNarrationUrl : undefined,
            visualAidUrl: "visualAidUrl" in lessonData ? lessonData.visualAidUrl : undefined,
            content: "content" in lessonData ? lessonData.content : undefined,
            estimatedReadTime: "estimatedReadTime" in lessonData ? lessonData.estimatedReadTime : undefined,
            quizConfig: "quizConfig" in lessonData ? lessonData.quizConfig : undefined,
            tutorialSteps: "tutorialSteps" in lessonData ? lessonData.tutorialSteps : undefined,
            interactiveConfig: "interactiveConfig" in lessonData ? lessonData.interactiveConfig : undefined,
          }).returning({ id: lessons.id });

          lessonMap[lessonData.title] = lesson.id;

          if ("resources" in lessonData && lessonData.resources) {
            for (const [resourceIndex, resource] of lessonData.resources.entries()) {
              const resourceMeta = resource as { order?: number; isRequired?: boolean };
              await db.insert(lessonResources).values({
                lessonId: lesson.id,
                title: resource.title,
                description: resource.description,
                type: resource.type as (typeof lessonResources.$inferInsert)["type"],
                url: resource.url,
                order: resourceMeta.order ?? resourceIndex,
                isRequired: resourceMeta.isRequired ?? false,
              } satisfies typeof lessonResources.$inferInsert);
            }
          }

          if ("variants" in lessonData && lessonData.variants) {
            for (const [variantIndex, variant] of lessonData.variants.entries()) {
              const variantMeta = variant as {
                description?: string | null;
                content?: string | null;
                payload?: Record<string, unknown> | null;
                order?: number;
              };
              await db.insert(lessonVariants).values({
                lessonId: lesson.id,
                type: variant.type as (typeof lessonVariants.$inferInsert)["type"],
                title: variant.title,
                description: variantMeta.description ?? null,
                content: variantMeta.content ?? null,
                payload: variantMeta.payload ?? null,
                order: variantMeta.order ?? variantIndex,
              } satisfies typeof lessonVariants.$inferInsert);
            }
          }

          if (lessonData.type === "quiz") {
            quizLessons.push({ id: lesson.id, title: lessonData.title });
          }
          console.log(`    📄 Lesson: ${lessonData.title} (${lessonData.type})`);
        }
      }
    }

    // 4. Insert learning path
    console.log("\n🛤️  Creating learning path...");
    const [learningPath] = await db
      .insert(learningPaths)
      .values({
        ...demoLearningPath,
        createdById: demoUsers[4].id, // Eva (admin)
      })
      .onConflictDoUpdate({
        target: learningPaths.slug,
        set: { updatedAt: new Date() },
      })
      .returning({ id: learningPaths.id });

    console.log(`  ✓ Learning Path: ${demoLearningPath.title}`);

    // 5. Link course to learning path
    await db
      .insert(learningPathCourses)
      .values({
        learningPathId: learningPath.id,
        courseId: course.id,
        order: 0,
        isRequired: true,
      })
      .onConflictDoNothing();
    console.log(`  ✓ Linked course to learning path`);

    // 6. Insert course enrollments
    console.log("\n📝 Creating course enrollments...");
    for (const enrollment of demoEnrollments) {
      await db.insert(enrollments).values({
        userId: enrollment.userId,
        courseId: course.id,
        status: enrollment.status,
        progress: enrollment.progress,
        enrolledAt: daysAgo(enrollment.enrolledDaysAgo),
        completedAt: enrollment.completedDaysAgo ? daysAgo(enrollment.completedDaysAgo) : null,
      }).onConflictDoNothing();

      const user = demoUsers.find(u => u.id === enrollment.userId);
      console.log(`  ✓ ${user?.name}: ${enrollment.status} (${enrollment.progress}%)`);
    }

    // 7. Insert learning path enrollments
    console.log("\n🎯 Creating learning path enrollments...");
    for (const enrollment of demoLearningPathEnrollments) {
      await db.insert(learningPathEnrollments).values({
        userId: enrollment.userId,
        learningPathId: learningPath.id,
        status: enrollment.status,
        progress: enrollment.progress,
        enrolledAt: daysAgo(enrollment.enrolledDaysAgo),
        completedAt: enrollment.completedDaysAgo ? daysAgo(enrollment.completedDaysAgo) : null,
      }).onConflictDoNothing();

      const user = demoUsers.find(u => u.id === enrollment.userId);
      console.log(`  ✓ ${user?.name}: ${enrollment.status} (${enrollment.progress}%)`);
    }

    // 8. Insert certificates for completed users
    console.log("\n🎓 Creating certificates...");
    for (const cert of demoCertificates) {
      await db.insert(certificates).values({
        userId: cert.userId,
        courseId: course.id,
        verificationCode: cert.verificationCode,
        issuedAt: daysAgo(cert.issuedDaysAgo),
      }).onConflictDoNothing();

      const user = demoUsers.find(u => u.id === cert.userId);
      console.log(`  ✓ ${user?.name}: ${cert.verificationCode}`);
    }

    // 9. Insert quiz attempts
    console.log("\n📊 Creating quiz attempts...");
    for (const attempt of demoQuizAttempts) {
      const quiz = quizLessons.find(q => q.title === attempt.quizTitle);
      if (!quiz) {
        console.log(`  ⚠️  Quiz not found: ${attempt.quizTitle}`);
        continue;
      }

      await db.insert(quizAttempts).values({
        userId: attempt.userId,
        lessonId: quiz.id,
        score: attempt.score,
        passed: attempt.passed,
        totalQuestions: attempt.totalQuestions,
        correctAnswers: attempt.correctAnswers,
        attemptNumber: attempt.attemptNumber,
        answers: attempt.answers,
        completedAt: daysAgo(attempt.completedDaysAgo),
      });

      const user = demoUsers.find(u => u.id === attempt.userId);
      console.log(`  ✓ ${user?.name}: ${attempt.quizTitle} - ${attempt.score}% (${attempt.passed ? "PASS" : "FAIL"})`);
    }

    // 10. Insert learning activity
    console.log("\n📈 Creating learning activity...");
    for (const activity of demoLearningActivity) {
      const activityDate = new Date();
      activityDate.setDate(activityDate.getDate() - activity.daysAgo);
      activityDate.setHours(0, 0, 0, 0);

      await db.insert(learningActivity).values({
        userId: activity.userId,
        date: activityDate,
        minutesLearned: activity.minutesLearned,
        lessonsCompleted: activity.lessonsCompleted,
      }).onConflictDoNothing();
    }
    console.log(`  ✓ Created ${demoLearningActivity.length} activity records`);

    // 11. Insert lesson progress
    console.log("\n✅ Creating lesson progress...");
    const allLessonIds = Object.values(lessonMap);
    const moduleOrder = aiLiteracyModules.map(m => m.title);

    for (const [userId, progressConfig] of Object.entries(demoLessonProgress)) {
      let completedLessonIds: string[] = [];

      if (progressConfig === "all") {
        completedLessonIds = allLessonIds;
      } else if (Array.isArray(progressConfig)) {
        // Get lessons from specified modules
        for (const moduleIndex of progressConfig) {
          const moduleName = moduleOrder[moduleIndex];
          const moduleLessons = aiLiteracyLessons[moduleName as keyof typeof aiLiteracyLessons];
          if (moduleLessons) {
            for (const lesson of moduleLessons) {
              const lessonId = lessonMap[lesson.title];
              if (lessonId) {
                completedLessonIds.push(lessonId);
              }
            }
          }
        }
      }

      for (const lessonId of completedLessonIds) {
        await db.insert(lessonProgress).values({
          userId,
          lessonId,
          completed: true,
          completedAt: daysAgo(Math.floor(Math.random() * 30)),
        }).onConflictDoNothing();
      }

      const user = demoUsers.find(u => u.id === userId);
      console.log(`  ✓ ${user?.name}: ${completedLessonIds.length} lessons completed`);
    }

    // Summary
    console.log("\n" + "=".repeat(50));
    console.log("✨ Seeding complete!\n");
    console.log("📊 Summary:");
    console.log(`  • Users: ${demoUsers.length}`);
    console.log(`  • Course: ${aiLiteracyCourse.title}`);
    console.log(`  • Modules: ${aiLiteracyModules.length}`);
    console.log(`  • Lessons: ${Object.values(aiLiteracyLessons).flat().length}`);
    console.log(`  • Quizzes: ${quizLessons.length}`);
    console.log(`  • Learning Path: ${demoLearningPath.title}`);
    console.log(`  • Enrollments: ${demoEnrollments.length}`);
    console.log(`  • Learning Path Enrollments: ${demoLearningPathEnrollments.length}`);
    console.log(`  • Certificates: ${demoCertificates.length}`);
    console.log(`  • Quiz Attempts: ${demoQuizAttempts.length}`);
    console.log(`  • Activity Records: ${demoLearningActivity.length}`);
    console.log("=".repeat(50) + "\n");

  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }

  await client.end();
  process.exit(0);
}

seed();
