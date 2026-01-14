"use server";

import { db } from "@/db";
import { quizAttempts, lessons, modules, enrollments } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { uuidSchema } from "@/lib/validation";
import { and, eq, desc, count } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { markLessonComplete } from "./progress";

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
}

interface QuizConfig {
  passingScore?: number;
  questions: QuizQuestion[];
}

interface QuizAnswers {
  [questionId: string]: number;
}

export async function submitQuiz(
  lessonId: string,
  answers: QuizAnswers
): Promise<{
  success: boolean;
  score: number;
  passed: boolean;
  correctAnswers: number;
  totalQuestions: number;
  attemptId: string;
  results: Array<{
    questionId: string;
    correct: boolean;
    selectedAnswer: number;
    correctAnswer: number;
    explanation?: string;
  }>;
}> {
  const validatedLessonId = uuidSchema.parse(lessonId);
  const user = await requireUser();

  const [lesson] = await db
    .select({
      id: lessons.id,
      content: lessons.content,
      quizConfig: lessons.quizConfig,
      moduleId: lessons.moduleId,
    })
    .from(lessons)
    .where(eq(lessons.id, validatedLessonId))
    .limit(1);

  if (!lesson) {
    throw new Error("Lesson not found");
  }

  // Parse quiz config from content or quizConfig field
  let quizConfig: QuizConfig;
  try {
    if (lesson.quizConfig) {
      quizConfig = lesson.quizConfig as QuizConfig;
    } else if (lesson.content) {
      quizConfig = JSON.parse(lesson.content) as QuizConfig;
    } else {
      throw new Error("No quiz configuration found");
    }
  } catch {
    throw new Error("Invalid quiz configuration");
  }

  const questions = quizConfig.questions || [];
  const passingScore = quizConfig.passingScore ?? 70;

  if (questions.length === 0) {
    throw new Error("Quiz has no questions");
  }

  // Calculate results
  const results = questions.map((q) => {
    const selectedAnswer = answers[q.id] ?? -1;
    const correct = selectedAnswer === q.correctAnswer;
    return {
      questionId: q.id,
      correct,
      selectedAnswer,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
    };
  });

  const correctCount = results.filter((r) => r.correct).length;
  const score = Math.round((correctCount / questions.length) * 100);
  const passed = score >= passingScore;

  // Get attempt number
  const [attemptCountResult] = await db
    .select({ count: count() })
    .from(quizAttempts)
    .where(
      and(
        eq(quizAttempts.userId, user.id),
        eq(quizAttempts.lessonId, validatedLessonId)
      )
    );

  const attemptNumber = (attemptCountResult?.count ?? 0) + 1;

  // Save the attempt
  const [attempt] = await db
    .insert(quizAttempts)
    .values({
      userId: user.id,
      lessonId: validatedLessonId,
      score,
      passed,
      answers,
      totalQuestions: questions.length,
      correctAnswers: correctCount,
      attemptNumber,
    })
    .returning();

  // If passed, mark lesson as complete
  if (passed) {
    await markLessonComplete(validatedLessonId);
  }

  revalidatePath("/courses");

  return {
    success: true,
    score,
    passed,
    correctAnswers: correctCount,
    totalQuestions: questions.length,
    attemptId: attempt.id,
    results,
  };
}

export async function getQuizAttempts(lessonId: string) {
  const validatedLessonId = uuidSchema.parse(lessonId);
  const user = await requireUser();

  const attempts = await db
    .select()
    .from(quizAttempts)
    .where(
      and(
        eq(quizAttempts.userId, user.id),
        eq(quizAttempts.lessonId, validatedLessonId)
      )
    )
    .orderBy(desc(quizAttempts.completedAt));

  return attempts;
}

export async function getBestQuizAttempt(lessonId: string) {
  const validatedLessonId = uuidSchema.parse(lessonId);
  const user = await requireUser();

  const [best] = await db
    .select()
    .from(quizAttempts)
    .where(
      and(
        eq(quizAttempts.userId, user.id),
        eq(quizAttempts.lessonId, validatedLessonId)
      )
    )
    .orderBy(desc(quizAttempts.score))
    .limit(1);

  return best || null;
}
