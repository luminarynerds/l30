"use server";

import { db } from "@/db";
import { lessonVariants } from "@/db/schema";
import { asc, eq } from "drizzle-orm";

export type LessonVariant = {
  id: string;
  lessonId: string;
  type: "summary" | "audio" | "visual" | "interactive" | "reflection" | "script";
  title: string;
  description: string | null;
  content: string | null;
  payload: Record<string, unknown> | null;
  order: number | null;
};

export async function getLessonVariants(lessonId: string): Promise<LessonVariant[]> {
  const variants = await db
    .select()
    .from(lessonVariants)
    .where(eq(lessonVariants.lessonId, lessonId))
    .orderBy(asc(lessonVariants.order));

  return variants.map((variant) => ({
    id: variant.id,
    lessonId: variant.lessonId,
    type: variant.type,
    title: variant.title,
    description: variant.description,
    content: variant.content,
    payload: (variant.payload as Record<string, unknown>) ?? null,
    order: variant.order,
  }));
}

type VariantPayload = {
  title: string;
  description?: string | null;
  content?: string | null;
  payload?: Record<string, unknown> | null;
  type: LessonVariant["type"];
  order?: number | null;
};

export async function createLessonVariant(lessonId: string, data: VariantPayload) {
  const [variant] = await db
    .insert(lessonVariants)
    .values({
      lessonId,
      title: data.title,
      description: data.description ?? null,
      content: data.content ?? null,
      payload: data.payload ?? null,
      type: data.type,
      order: data.order ?? null,
    })
    .returning();

  return variant;
}

export async function updateLessonVariant(variantId: string, data: VariantPayload) {
  const [variant] = await db
    .update(lessonVariants)
    .set({
      title: data.title,
      description: data.description ?? null,
      content: data.content ?? null,
      payload: data.payload ?? null,
      type: data.type,
      order: data.order ?? null,
    })
    .where(eq(lessonVariants.id, variantId))
    .returning();

  return variant;
}

export async function deleteLessonVariant(variantId: string) {
  const [variant] = await db
    .delete(lessonVariants)
    .where(eq(lessonVariants.id, variantId))
    .returning();

  return variant;
}

export async function reorderLessonVariants(lessonId: string, variantId: string, direction: "up" | "down") {
  const items = await db
    .select()
    .from(lessonVariants)
    .where(eq(lessonVariants.lessonId, lessonId))
    .orderBy(asc(lessonVariants.order));

  const currentIndex = items.findIndex((item) => item.id === variantId);
  if (currentIndex === -1) return;

  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= items.length) return;

  const current = items[currentIndex];
  const target = items[targetIndex];

  await db
    .update(lessonVariants)
    .set({ order: target.order })
    .where(eq(lessonVariants.id, current.id));

  await db
    .update(lessonVariants)
    .set({ order: current.order })
    .where(eq(lessonVariants.id, target.id));
}
