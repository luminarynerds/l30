/**
 * FAQ Data - Barrel Export
 *
 * Imports all FAQ category files and exports the combined array
 * for backwards compatibility, plus re-exports types.
 */

// Re-export types
export type { FAQItem, FAQCategory } from './types'

// Import individual categories
import { libraryCardsCategory } from './library-cards'
import { borrowingCategory } from './borrowing'
import { digitalCategory } from './digital'
import { programsCategory } from './programs'
import { facilitiesCategory } from './facilities'
import { accessibilityCategory } from './accessibility'
import { welcomeCategory } from './welcome'
import { readingProgramsCategory } from './reading-programs'
import { aiToolsCategory } from './ai-tools'
import { accountFeaturesCategory } from './account-features'
import { learningCategory } from './learning'
import { indieCatalogCategory } from './indie-catalog'
import { systemStatusCategory } from './system-status'
import { youthResourcesCategory } from './youth-resources'
import { intellectualFreedomCategory } from './intellectual-freedom'
import { cannabisEducationCategory } from './cannabis-education'
import { ebookProtectionCategory } from './ebook-protection'

// Re-export individual categories for granular imports
export {
  libraryCardsCategory,
  borrowingCategory,
  digitalCategory,
  programsCategory,
  facilitiesCategory,
  accessibilityCategory,
  welcomeCategory,
  readingProgramsCategory,
  aiToolsCategory,
  accountFeaturesCategory,
  learningCategory,
  indieCatalogCategory,
  systemStatusCategory,
  youthResourcesCategory,
  intellectualFreedomCategory,
  cannabisEducationCategory,
  ebookProtectionCategory,
}

// Combined array for backwards compatibility (preserves original order)
import type { FAQCategory } from './types'

export const faqCategories: FAQCategory[] = [
  libraryCardsCategory,
  borrowingCategory,
  digitalCategory,
  programsCategory,
  facilitiesCategory,
  accessibilityCategory,
  welcomeCategory,
  readingProgramsCategory,
  aiToolsCategory,
  accountFeaturesCategory,
  learningCategory,
  indieCatalogCategory,
  systemStatusCategory,
  youthResourcesCategory,
  intellectualFreedomCategory,
  cannabisEducationCategory,
  ebookProtectionCategory,
]
