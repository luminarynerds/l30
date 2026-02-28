type CategoryColorConfig = {
  bg: string
  bgDark: string
  text: string
  textDark: string
  border: string
  borderDark: string
}

const categoryColors: Record<string, CategoryColorConfig> = {
  'Business': {
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    bgDark: 'dark:bg-blue-900/30',
    text: 'text-blue-700 dark:text-blue-300',
    textDark: 'dark:text-blue-300',
    border: 'border-blue-300 dark:border-blue-700',
    borderDark: 'dark:border-blue-700',
  },
  'Makerspace': {
    bg: 'bg-purple-100 dark:bg-purple-900/30',
    bgDark: 'dark:bg-purple-900/30',
    text: 'text-purple-700 dark:text-purple-300',
    textDark: 'dark:text-purple-300',
    border: 'border-purple-300 dark:border-purple-700',
    borderDark: 'dark:border-purple-700',
  },
  'Workshop': {
    bg: 'bg-green-100 dark:bg-green-900/30',
    bgDark: 'dark:bg-green-900/30',
    text: 'text-green-700 dark:text-green-300',
    textDark: 'dark:text-green-300',
    border: 'border-green-300 dark:border-green-700',
    borderDark: 'dark:border-green-700',
  },
  'Storytime': {
    bg: 'bg-pink-100 dark:bg-pink-900/30',
    bgDark: 'dark:bg-pink-900/30',
    text: 'text-pink-700 dark:text-pink-300',
    textDark: 'dark:text-pink-300',
    border: 'border-pink-300 dark:border-pink-700',
    borderDark: 'dark:border-pink-700',
  },
  'Story Time': {
    bg: 'bg-pink-100 dark:bg-pink-900/30',
    bgDark: 'dark:bg-pink-900/30',
    text: 'text-pink-700 dark:text-pink-300',
    textDark: 'dark:text-pink-300',
    border: 'border-pink-300 dark:border-pink-700',
    borderDark: 'dark:border-pink-700',
  },
  'Book Club': {
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    bgDark: 'dark:bg-amber-900/30',
    text: 'text-amber-700 dark:text-amber-300',
    textDark: 'dark:text-amber-300',
    border: 'border-amber-300 dark:border-amber-700',
    borderDark: 'dark:border-amber-700',
  },
  'Tech Class': {
    bg: 'bg-cyan-100 dark:bg-cyan-900/30',
    bgDark: 'dark:bg-cyan-900/30',
    text: 'text-cyan-700 dark:text-cyan-300',
    textDark: 'dark:text-cyan-300',
    border: 'border-cyan-300 dark:border-cyan-700',
    borderDark: 'dark:border-cyan-700',
  },
  'Community': {
    bg: 'bg-teal-100 dark:bg-teal-900/30',
    bgDark: 'dark:bg-teal-900/30',
    text: 'text-teal-700 dark:text-teal-300',
    textDark: 'dark:text-teal-300',
    border: 'border-teal-300 dark:border-teal-700',
    borderDark: 'dark:border-teal-700',
  },
  'Reading': {
    bg: 'bg-indigo-100 dark:bg-indigo-900/30',
    bgDark: 'dark:bg-indigo-900/30',
    text: 'text-indigo-700 dark:text-indigo-300',
    textDark: 'dark:text-indigo-300',
    border: 'border-indigo-300 dark:border-indigo-700',
    borderDark: 'dark:border-indigo-700',
  },
}

const defaultCategoryColor: CategoryColorConfig = {
  bg: 'bg-lsc-cream',
  bgDark: 'dark:bg-lsc-dark',
  text: 'text-lsc-orange',
  textDark: 'dark:text-lsc-border',
  border: 'border-lsc-border',
  borderDark: 'dark:border-lsc-brown',
}

export function getCategoryColorClasses(category: string | null): string {
  if (!category) return `${defaultCategoryColor.bg} ${defaultCategoryColor.bgDark} ${defaultCategoryColor.text} ${defaultCategoryColor.textDark}`
  const colors = categoryColors[category] || defaultCategoryColor
  return `${colors.bg} ${colors.bgDark} ${colors.text} ${colors.textDark}`
}

export function getCategoryBorderClasses(category: string | null): string {
  if (!category) return `${defaultCategoryColor.border} ${defaultCategoryColor.borderDark}`
  const colors = categoryColors[category] || defaultCategoryColor
  return `${colors.border} ${colors.borderDark}`
}
