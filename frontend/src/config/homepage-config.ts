/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Homepage Configuration
 *
 * Centralized configuration for homepage layout, styling, and content.
 * All homepage sections, card styles, and typography are defined here
 * to keep the component code clean and data-driven (no hardcoding).
 */

// ============================================================================
// SECTION CONFIGURATION
// ============================================================================

export const HOMEPAGE_SECTIONS = {
  personalization: {
    enabled: true, // Show for authenticated users only
    titleKey: 'home.personalization.title',
    subtitleKey: 'home.personalization.subtitle',
    layout: 'grid-cols-3 md:grid-cols-2 sm:grid-cols-1',
    cardType: 'browse' as const,
    conditionalRender: 'authenticated-onboarded',
  },
  quickLinks: {
    titleKey: 'home.quickLinks.title',
    subtitleKey: 'home.quickLinks.subtitle',
    limit: 9, // Show top 9 items
    layout: 'grid-cols-3 md:grid-cols-2 sm:grid-cols-1',
    cardType: 'browse' as const,
  },
  discovery: {
    titleKey: 'home.discovery.title',
    subtitleKey: 'home.discovery.subtitle',
    layout: 'grid-cols-2 md:grid-cols-1',
    cardType: 'hero' as const,
    maxItems: 2, // Show up to 2 hero items
  },
  resourceCenters: {
    titleKey: 'home.resourceCenters.title',
    subtitleKey: 'home.resourceCenters.subtitle',
    layout: 'grid-cols-2 md:grid-cols-1',
    cardType: 'specialty' as const,
    backgroundColor: 'bg-lsc-cream/30 dark:bg-lsc-brown/10',
  },
  utility: {
    titleKey: 'home.utility.title',
    layout: 'grid-cols-2 md:grid-cols-1',
    cardType: 'minimal' as const,
  },
} as const

// ============================================================================
// CARD STYLE VARIANTS
// ============================================================================

export const CARD_STYLES = {
  browse: {
    padding: 'p-5',
    shadow: 'shadow-sm hover:shadow-md',
    border: 'border border-transparent hover:border-lsc-orange dark:hover:border-lsc-orange',
    iconContainer: 'w-10 h-10 rounded-lg bg-lsc-orange/10 dark:bg-lsc-orange/20 flex items-center justify-center flex-shrink-0',
    iconColor: 'text-lsc-orange dark:text-lsc-orange-light',
    transition: 'motion-safe:transition-all duration-200',
  },
  specialty: {
    padding: 'p-4',
    shadow: 'shadow-sm',
    border: 'border-0',
    iconContainer: 'w-8 h-8 rounded-lg bg-lsc-orange/20 dark:bg-lsc-orange/10 flex items-center justify-center flex-shrink-0',
    iconColor: 'text-lsc-orange dark:text-lsc-orange-light',
    transition: 'motion-safe:transition-colors duration-200',
  },
  hero: {
    padding: 'p-6',
    shadow: 'shadow-md hover:shadow-lg',
    border: 'border-2 border-lsc-orange dark:border-lsc-orange',
    iconContainer: 'w-12 h-12 rounded-lg bg-lsc-orange/10 dark:bg-lsc-orange/10 flex items-center justify-center flex-shrink-0',
    iconColor: 'text-lsc-orange dark:text-lsc-orange-light',
    transition: 'motion-safe:transition-all duration-300',
  },
  minimal: {
    padding: 'p-4',
    shadow: 'shadow-sm',
    border: 'border-0',
    iconContainer: 'w-6 h-6 rounded-lg bg-transparent flex items-center justify-center flex-shrink-0',
    iconColor: 'text-lsc-orange dark:text-lsc-orange-light',
    transition: 'motion-safe:transition-colors duration-200',
  },
} as const

// ============================================================================
// TYPOGRAPHY SYSTEM
// ============================================================================

export const TYPOGRAPHY = {
  sectionHeading: 'font-serif font-bold text-xl text-lsc-dark dark:text-lsc-cream',
  sectionSubtitle: 'text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-6',
  cardTitle: 'font-serif font-semibold text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange motion-safe:transition-colors',
  cardBody: 'text-sm text-lsc-dark/70 dark:text-lsc-cream/80 line-clamp-2',
  cardLabel: 'text-xs text-lsc-dark/70 dark:text-lsc-cream/70 uppercase tracking-wide',
} as const

// ============================================================================
// SPACING SYSTEM
// ============================================================================

export const SPACING = {
  sectionGap: 'gap-y-12', // Space between major sections
  gridGap: 'gap-4', // Space within grid items
  sectionPadding: 'py-8', // Padding for sections with background
} as const

// ============================================================================
// CONDITIONAL RENDERING RULES
// ============================================================================

export type ConditionalRenderRule = 'always' | 'authenticated' | 'authenticated-onboarded' | 'guest'

export const shouldRenderSection = (
  rule: ConditionalRenderRule,
  isAuthenticated: boolean,
  isOnboarded: boolean
): boolean => {
  switch (rule) {
    case 'always':
      return true
    case 'authenticated':
      return isAuthenticated
    case 'authenticated-onboarded':
      return isAuthenticated && isOnboarded
    case 'guest':
      return !isAuthenticated
    default:
      return true
  }
}
