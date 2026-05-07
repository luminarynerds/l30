/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * FAQ Data - Barrel Export
 *
 * Imports all FAQ category files and exports the combined array
 * for backwards compatibility, plus re-exports types.
 */

// Re-export types
import type { FAQCategory } from './types'
export type { FAQItem, FAQCategory } from './types'
import type { Branding } from '@/contexts/BrandingContext'

// Import individual categories
import { libraryCardsCategory } from './library-cards'
import { borrowingCategory } from './borrowing'
import { digitalCategory } from './digital'
import { programsCategory } from './programs'
import { getFacilitiesCategory } from './facilities'
import { accessibilityCategory } from './accessibility'
import { welcomeCategory } from './welcome'
import { readingProgramsCategory } from './reading-programs'
import { aiToolsCategory } from './ai-tools'
import { accountFeaturesCategory } from './account-features'
import { learningCategory } from './learning'
import { getIndieCatalogCategory } from './indie-catalog'
import { getSystemStatusCategory } from './system-status'
import { youthResourcesCategory } from './youth-resources'
import { intellectualFreedomCategory } from './intellectual-freedom'
import { ebookProtectionCategory } from './ebook-protection'

// Re-export individual categories for granular imports
export {
  libraryCardsCategory,
  borrowingCategory,
  digitalCategory,
  programsCategory,
  getFacilitiesCategory,
  accessibilityCategory,
  welcomeCategory,
  readingProgramsCategory,
  aiToolsCategory,
  accountFeaturesCategory,
  learningCategory,
  getIndieCatalogCategory,
  getSystemStatusCategory,
  youthResourcesCategory,
  intellectualFreedomCategory,
  ebookProtectionCategory,
}

// Combined function for backwards compatibility (preserves original order)

export function getFAQCategories(branding: Branding): FAQCategory[] {
  return [
    libraryCardsCategory,
    borrowingCategory,
    digitalCategory,
    programsCategory,
    getFacilitiesCategory(branding),
    accessibilityCategory,
    welcomeCategory,
    readingProgramsCategory,
    aiToolsCategory,
    accountFeaturesCategory,
    learningCategory,
    getIndieCatalogCategory(branding),
    getSystemStatusCategory(branding),
    youthResourcesCategory,
    intellectualFreedomCategory,
    ebookProtectionCategory,
  ]
}
