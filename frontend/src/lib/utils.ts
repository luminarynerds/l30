/**
 * Utility functions for components
 * This file provides commonly used utilities in shadcn/ui-style components
 */

import { clsx } from '@/utils/helpers'

/**
 * Merge class names conditionally
 * Alias for clsx to match shadcn/ui conventions
 */
export function cn(...inputs: (string | boolean | undefined | null)[]): string {
  return clsx(...inputs)
}
