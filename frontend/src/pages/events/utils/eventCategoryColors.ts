/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
type CategoryColorConfig = {
  bg: string
  text: string
  border: string
  headerBg: string
  headerBgDark: string
}

const categoryColors: Record<string, CategoryColorConfig> = {
  'Business': {
    bg: 'bg-earth-100 dark:bg-earth-800/30',
    text: 'text-lsc-rose dark:text-lsc-rose-light',
    border: 'border-earth-300 dark:border-earth-600',
    headerBg: 'from-blue-600 to-blue-700',
    headerBgDark: 'dark:from-blue-800 dark:to-blue-900',
  },
  'Makerspace': {
    bg: 'bg-category-100 dark:bg-category-900/30',
    text: 'text-category-700 dark:text-category-300',
    border: 'border-category-300 dark:border-category-700',
    headerBg: 'from-category-600 to-category-700',
    headerBgDark: 'dark:from-category-800 dark:to-category-900',
  },
  'Workshop': {
    bg: 'bg-status-success-100 dark:bg-status-success-900/30',
    text: 'text-status-success-700 dark:text-status-success-300',
    border: 'border-status-success-300 dark:border-status-success-700',
    headerBg: 'from-green-600 to-green-700',
    headerBgDark: 'dark:from-green-800 dark:to-green-900',
  },
  'Storytime': {
    bg: 'bg-pink-100 dark:bg-pink-900/30',
    text: 'text-pink-700 dark:text-pink-300',
    border: 'border-pink-300 dark:border-pink-700',
    headerBg: 'from-pink-500 to-pink-600',
    headerBgDark: 'dark:from-pink-700 dark:to-pink-800',
  },
  'Story Time': {
    bg: 'bg-pink-100 dark:bg-pink-900/30',
    text: 'text-pink-700 dark:text-pink-300',
    border: 'border-pink-300 dark:border-pink-700',
    headerBg: 'from-pink-500 to-pink-600',
    headerBgDark: 'dark:from-pink-700 dark:to-pink-800',
  },
  'Book Club': {
    bg: 'bg-status-warning-100 dark:bg-status-warning-900/30',
    text: 'text-status-warning-700 dark:text-status-warning-300',
    border: 'border-status-warning-300 dark:border-status-warning-700',
    headerBg: 'from-status-warning-500 to-status-warning-600',
    headerBgDark: 'dark:from-status-warning-700 dark:to-status-warning-800',
  },
  'Tech Class': {
    bg: 'bg-cyan-100 dark:bg-cyan-900/30',
    text: 'text-cyan-700 dark:text-cyan-300',
    border: 'border-cyan-300 dark:border-cyan-700',
    headerBg: 'from-cyan-600 to-cyan-700',
    headerBgDark: 'dark:from-cyan-800 dark:to-cyan-900',
  },
  'Community': {
    bg: 'bg-teal-100 dark:bg-teal-900/30',
    text: 'text-teal-700 dark:text-teal-300',
    border: 'border-teal-300 dark:border-teal-700',
    headerBg: 'from-teal-600 to-teal-700',
    headerBgDark: 'dark:from-teal-800 dark:to-teal-900',
  },
  'Reading': {
    bg: 'bg-indigo-100 dark:bg-indigo-900/30',
    text: 'text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-300 dark:border-indigo-700',
    headerBg: 'from-indigo-600 to-indigo-700',
    headerBgDark: 'dark:from-indigo-800 dark:to-indigo-900',
  },
  'STEM programs': {
    bg: 'bg-cyan-100 dark:bg-cyan-900/30',
    text: 'text-cyan-700 dark:text-cyan-300',
    border: 'border-cyan-300 dark:border-cyan-700',
    headerBg: 'from-teal-600 to-cyan-700',
    headerBgDark: 'dark:from-teal-800 dark:to-cyan-900',
  },
  'Author visits': {
    bg: 'bg-fuchsia-100 dark:bg-fuchsia-900/30',
    text: 'text-fuchsia-700 dark:text-fuchsia-300',
    border: 'border-fuchsia-300 dark:border-fuchsia-700',
    headerBg: 'from-fuchsia-500 to-fuchsia-600',
    headerBgDark: 'dark:from-fuchsia-700 dark:to-fuchsia-800',
  },
  'Movie screenings': {
    bg: 'bg-violet-100 dark:bg-violet-900/30',
    text: 'text-violet-700 dark:text-violet-300',
    border: 'border-violet-300 dark:border-violet-700',
    headerBg: 'from-violet-600 to-category-700',
    headerBgDark: 'dark:from-violet-800 dark:to-category-900',
  },
  "Children's programs": {
    bg: 'bg-rose-100 dark:bg-rose-900/30',
    text: 'text-rose-700 dark:text-rose-300',
    border: 'border-rose-300 dark:border-rose-700',
    headerBg: 'from-pink-500 to-rose-600',
    headerBgDark: 'dark:from-pink-700 dark:to-rose-800',
  },
  'Community meetings': {
    bg: 'bg-teal-100 dark:bg-teal-900/30',
    text: 'text-teal-700 dark:text-teal-300',
    border: 'border-teal-300 dark:border-teal-700',
    headerBg: 'from-teal-600 to-teal-700',
    headerBgDark: 'dark:from-teal-800 dark:to-teal-900',
  },
  'Crafts and maker events': {
    bg: 'bg-status-warning-100 dark:bg-status-warning-900/30',
    text: 'text-status-warning-700 dark:text-status-warning-300',
    border: 'border-status-warning-300 dark:border-status-warning-700',
    headerBg: 'from-status-warning-500 to-orange-600',
    headerBgDark: 'dark:from-status-warning-700 dark:to-orange-800',
  },
  'All-ages events': {
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-300 dark:border-emerald-700',
    headerBg: 'from-emerald-600 to-green-700',
    headerBgDark: 'dark:from-emerald-800 dark:to-green-900',
  },
  'Book clubs': {
    bg: 'bg-status-warning-100 dark:bg-status-warning-900/30',
    text: 'text-status-warning-700 dark:text-status-warning-300',
    border: 'border-status-warning-300 dark:border-status-warning-700',
    headerBg: 'from-status-warning-500 to-status-warning-600',
    headerBgDark: 'dark:from-status-warning-700 dark:to-status-warning-800',
  },
  'Teen programs': {
    bg: 'bg-violet-100 dark:bg-violet-900/30',
    text: 'text-violet-700 dark:text-violet-300',
    border: 'border-violet-300 dark:border-violet-700',
    headerBg: 'from-violet-600 to-violet-700',
    headerBgDark: 'dark:from-violet-800 dark:to-violet-900',
  },
  'Social': {
    bg: 'bg-sky-100 dark:bg-sky-900/30',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-300 dark:border-sky-700',
    headerBg: 'from-sky-600 to-sky-700',
    headerBgDark: 'dark:from-sky-800 dark:to-sky-900',
  },
  'Sports': {
    bg: 'bg-lime-100 dark:bg-lime-900/30',
    text: 'text-lime-700 dark:text-lime-300',
    border: 'border-lime-300 dark:border-lime-700',
    headerBg: 'from-lime-600 to-lime-700',
    headerBgDark: 'dark:from-lime-800 dark:to-lime-900',
  },
}

// Map raw/snake_case category values to display-name keys
const categoryAliases: Record<string, string> = {
  'book_club': 'Book clubs', 'book club': 'Book clubs',
  'children': "Children's programs", 'childrens_programs': "Children's programs",
  'social': 'Social', 'workshop': 'Workshop',
  'community_meetings': 'Community meetings',
  'crafts_and_maker_events': 'Crafts and maker events',
  'movie_screenings': 'Movie screenings', 'stem_programs': 'STEM programs',
  'author_visits': 'Author visits', 'teen_programs': 'Teen programs',
  'all_ages_events': 'All-ages events', 'tech_class': 'Tech Class',
  'story_time': 'Story Time', 'storytime': 'Storytime',
  'makerspace': 'Makerspace', 'reading': 'Reading',
  'business': 'Business', 'community': 'Community',
  'sports cards': 'Sports', 'wnba': 'Sports',
}

const defaultCategoryColor: CategoryColorConfig = {
  bg: 'bg-lsc-cream dark:bg-earth-700/50',
  text: 'text-lsc-rose dark:text-lsc-cream',
  border: 'border-lsc-border dark:border-earth-600',
  headerBg: 'from-lsc-rose to-lsc-rose',
  headerBgDark: 'dark:from-lsc-rose dark:to-lsc-rose',
}

function resolveCategory(category: string): CategoryColorConfig {
  if (categoryColors[category]) return categoryColors[category]
  const alias = categoryAliases[category.toLowerCase()]
  if (alias && categoryColors[alias]) return categoryColors[alias]
  return defaultCategoryColor
}

export function getCategoryColorClasses(category: string | null): string {
  if (!category) return `${defaultCategoryColor.bg} ${defaultCategoryColor.text}`
  const colors = resolveCategory(category)
  return `${colors.bg} ${colors.text}`
}

export function getCategoryDisplayName(category: string | null): string {
  if (!category) return ''
  const alias = categoryAliases[category.toLowerCase()]
  if (alias) return alias
  if (categoryColors[category]) return category
  // Fallback: format raw value nicely
  return category.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export function getCategoryBorderClasses(category: string | null): string {
  if (!category) return defaultCategoryColor.border
  const colors = resolveCategory(category)
  return colors.border
}

export function getCategoryHeaderGradient(category: string | null): string {
  if (!category) return `${defaultCategoryColor.headerBg} ${defaultCategoryColor.headerBgDark}`
  const colors = resolveCategory(category)
  return `${colors.headerBg} ${colors.headerBgDark}`
}
