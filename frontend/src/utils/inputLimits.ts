/**
 * Centralized input length limits for form validation
 * These limits match backend Pydantic validation schemas
 */
export const INPUT_LIMITS = {
  // User fields
  FIRST_NAME_MAX: 100,
  LAST_NAME_MAX: 100,
  EMAIL_MAX: 254, // RFC 5321 standard
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
  PHONE_MAX: 20,
  ADDRESS_MAX: 500,

  // Catalog fields
  TITLE_MAX: 500,
  AUTHOR_MAX: 200,
  ISBN_MAX: 20,
  PUBLISHER_MAX: 255,
  DESCRIPTION_MAX: 10000,
  SUBJECTS_MAX: 1000,
  BARCODE_MAX: 50,
  LOCATION_MAX: 500,
  COVER_URL_MAX: 2048,

  // Search and filters
  SEARCH_QUERY_MAX: 1000,
  FILTER_LOCATION_MAX: 50,

  // General
  COMMENT_MAX: 5000,
  NOTE_MAX: 5000,
  REASON_MAX: 5000,
} as const;

export const YEAR_LIMITS = {
  MIN: 1000,
  MAX: new Date().getFullYear() + 5,
} as const;
