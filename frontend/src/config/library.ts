/**
 * Library / Tenant Configuration
 *
 * All tenant-specific values are loaded from environment variables.
 * Forkers: set these in your .env file (VITE_ prefix required for Vite).
 */
export const libraryConfig = {
  name: import.meta.env.VITE_LIBRARY_NAME || '',
  fullName: import.meta.env.VITE_LIBRARY_FULL_NAME || '',
  shortName: import.meta.env.VITE_LIBRARY_SHORT_NAME || '',
  email: import.meta.env.VITE_LIBRARY_EMAIL || '',
  phone: import.meta.env.VITE_LIBRARY_PHONE || '',
  domain: import.meta.env.VITE_LIBRARY_DOMAIN || '',
  city: import.meta.env.VITE_LIBRARY_CITY || '',
  cardPrefix: import.meta.env.VITE_LIBRARY_CARD_PREFIX || '',
  appTitle: import.meta.env.VITE_APP_TITLE || 'L30 Library',
  appUrl: import.meta.env.VITE_APP_URL || '',
} as const
