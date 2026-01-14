import { z } from "zod";

// Common validation schemas used across server actions
export const uuidSchema = z.string().uuid("Invalid ID format");
export const slugSchema = z.string().min(1).max(255).regex(/^[a-z0-9-]+$/, "Invalid slug format");
export const progressSchema = z.number().min(0).max(100);

// Validate and throw descriptive error
export function validateUuid(value: string, fieldName = "ID"): string {
  try {
    return uuidSchema.parse(value);
  } catch {
    throw new Error(`Invalid ${fieldName}: must be a valid UUID`);
  }
}

export function validateSlug(value: string): string {
  try {
    return slugSchema.parse(value);
  } catch {
    throw new Error("Invalid slug: must contain only lowercase letters, numbers, and hyphens");
  }
}

export function validateProgress(value: number): number {
  try {
    return progressSchema.parse(value);
  } catch {
    throw new Error("Progress must be between 0 and 100");
  }
}
