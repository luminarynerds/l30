/**
 * In-memory token store for access tokens.
 *
 * This module provides a centralized way to store and retrieve access tokens
 * in memory only (not localStorage) for XSS protection.
 *
 * The AuthContext is responsible for setting/clearing the token.
 * API helpers can read the token without needing React context access.
 */

let accessToken: string | null = null

/**
 * Set the current access token (called by AuthContext)
 */
export function setAccessToken(token: string | null): void {
  accessToken = token
}

/**
 * Get the current access token (used by API helpers)
 */
export function getAccessToken(): string | null {
  return accessToken
}

/**
 * Clear the access token (called on logout)
 */
export function clearAccessToken(): void {
  accessToken = null
}
