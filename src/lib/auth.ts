import { createClient } from "@/lib/supabase/server";
import { DEV_USER_ID } from "@/lib/constants";

export class AuthenticationError extends Error {
  constructor(message = "Authentication required") {
    super(message);
    this.name = "AuthenticationError";
  }
}

export class AuthorizationError extends Error {
  constructor(message = "Insufficient permissions") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * Get the current authenticated user.
 * In development mode with DEV_USER_ID env var set, returns a mock user.
 * In production, throws AuthenticationError if not authenticated.
 */
export async function requireUser(): Promise<{ id: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    return { id: user.id };
  }

  // Only allow DEV_USER_ID fallback in development
  if (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID) {
    return { id: DEV_USER_ID };
  }

  throw new AuthenticationError();
}

/**
 * Get the current user if authenticated, null otherwise.
 * In development mode with DEV_USER_ID env var set, returns a mock user.
 */
export async function getOptionalUser(): Promise<{ id: string } | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    return { id: user.id };
  }

  // Only allow DEV_USER_ID fallback in development
  if (process.env.NODE_ENV === "development" && process.env.DEV_USER_ID) {
    return { id: DEV_USER_ID };
  }

  return null;
}
