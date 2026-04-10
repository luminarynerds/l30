/**
 * Shared constants for the Staff Indie Review components
 */
import type { ContentRating } from '@/api/indie-api'

export const CONTENT_RATING_LABELS: Record<ContentRating, string> = {
  g: 'General',
  pg: 'Parental Guidance',
  pg13: 'PG-13',
  t: 'Teen (13+)',
  m: 'Mature (18+)',
  r: 'Restricted (17+)',
  nc17: 'Adults Only (18+)',
  e: 'Everyone',
  e10: 'Everyone 10+',
  general: 'General',
  teen: 'Teen (13+)',
  mature: 'Mature (18+)',
  ao: 'Adults Only',
  explicit: 'Explicit',
  clean: 'Clean',
  unrated: 'Unrated',
  not_rated: 'Not Rated',
}

export const AI_ISSUE_COLORS: Record<string, string> = {
  plagiarism: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  low_quality: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  public_domain: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-lsc-orange-light/80',
  content_violation: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  spam: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
}

export const KNOWN_GENRES = [
  'Literary Fiction',
  'Cozy Fantasy',
  'Romance',
  'Thriller',
  'Science Fiction',
  'Speculative Fiction',
  'Middle Grade',
  'Horror',
  'Mystery',
  'Historical Fiction',
  'Fantasy',
  'Biography',
  'Poetry',
  'Children',
]
