/**
 * Focus Style Utilities
 *
 * Standardized focus styles for consistent keyboard navigation
 * and WCAG 2.2 compliance throughout the application.
 *
 * WCAG 2.2 Requirements:
 * - SC 2.4.11: Focus Appearance (Minimum) - 2px thickness, 3:1 contrast
 * - SC 2.4.12: Focus Not Obscured (Minimum)
 * - SC 2.4.13: Focus Appearance (Enhanced) - AAA level
 */

/**
 * Focus ring variants - Tailwind class strings
 * Use these classes for consistent focus styles
 */
export const focusRing = {
  /** Default focus ring - 2px gap + 3px ring (orange) */
  default: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-accent dark:focus-visible:ring-brand-accent-light',

  /** Inset focus ring - for buttons and interactive elements */
  inset: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-accent dark:focus-visible:ring-brand-accent-light',

  /** Strong focus ring - 3px thickness for better visibility */
  strong: 'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-brand-accent dark:focus-visible:ring-brand-accent-light',

  /** Subtle focus ring - for elements with existing borders */
  subtle: 'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-offset-1 focus-visible:ring-brand-accent dark:focus-visible:ring-brand-accent-light',

  /** Focus ring with white offset - for dark backgrounds */
  darkBg: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-earth-900 focus-visible:ring-brand-accent-light',

  /** Focus ring with transparent offset - for overlays */
  transparent: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:ring-brand-accent dark:focus-visible:ring-brand-accent-light',

  /** No offset focus ring - for compact elements */
  noOffset: 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent dark:focus-visible:ring-brand-accent-light',
}

/**
 * Focus styles for specific component types
 */
export const focusStyles = {
  /** Button focus styles */
  button: `${focusRing.default} focus-visible:z-10`,

  /** Link focus styles */
  link: `${focusRing.default} focus-visible:rounded-sm`,

  /** Input/textarea focus styles */
  input: 'focus:outline-none focus:ring-2 focus:ring-brand-accent dark:focus:ring-brand-accent-light focus:border-transparent',

  /** Checkbox/radio focus styles */
  checkbox: `${focusRing.default} focus-visible:rounded-sm`,

  /** Card/container focus styles */
  card: `${focusRing.default} focus-visible:z-10`,

  /** Navigation item focus styles */
  navItem: `${focusRing.inset} focus-visible:z-10`,

  /** Dropdown item focus styles */
  dropdownItem: 'focus-visible:outline-none focus-visible:bg-brand-accent/10 dark:focus-visible:bg-brand-accent/20',

  /** Icon button focus styles */
  iconButton: `${focusRing.default} focus-visible:rounded-full`,

  /** Modal/dialog focus styles */
  modal: `${focusRing.strong}`,
}

/**
 * Get focus ring classes with custom offset and thickness
 */
export function getFocusRingClasses(options: {
  offset?: number
  thickness?: number
  color?: string
}): string {
  const { offset = 2, thickness = 2, color = 'brand-accent' } = options

  const classes = [
    'focus-visible:outline-none',
    `focus-visible:ring-${thickness}`,
  ]

  if (offset > 0) {
    classes.push(`focus-visible:ring-offset-${offset}`)
  }

  classes.push(`focus-visible:ring-${color}`)

  return classes.join(' ')
}

/**
 * Focus management utilities
 */
export const focusUtils = {
  /**
   * Move focus to an element by ID
   */
  focusElement: (id: string): boolean => {
    const element = document.getElementById(id)
    if (element) {
      element.focus()
      return true
    }
    return false
  },

  /**
   * Move focus to first focusable element in container
   */
  focusFirstIn: (container: HTMLElement): boolean => {
    const focusable = container.querySelector<HTMLElement>(
      'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    if (focusable) {
      focusable.focus()
      return true
    }
    return false
  },

  /**
   * Check if element is currently focused
   */
  isFocused: (element: HTMLElement): boolean => {
    return document.activeElement === element
  },

  /**
   * Get all focusable elements in container
   */
  getFocusableElements: (container: HTMLElement): HTMLElement[] => {
    return Array.from(
      container.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => {
      const style = window.getComputedStyle(el)
      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        !el.hasAttribute('aria-hidden')
      )
    })
  },
}

/**
 * Focus indicator visibility classes
 * Use data-focus-visible-added to show/hide focus indicators
 */
export const focusVisibleClasses = {
  /** Only show focus on keyboard navigation, not mouse clicks */
  keyboardOnly: 'focus:outline-none focus-visible:outline-2 focus-visible:outline-brand-accent',

  /** Always show focus indicator */
  always: 'focus:outline-2 focus:outline-brand-accent',

  /** Never show focus indicator (use carefully!) */
  never: 'focus:outline-none',
}

/**
 * WCAG 2.2 SC 2.4.12: Focus Not Obscured utilities
 * Ensure focused elements are not hidden by sticky headers/footers
 */
export const scrollMargin = {
  /** Standard scroll margin for sticky header */
  default: 'scroll-mt-24 scroll-mb-24',

  /** Large scroll margin for pages with multiple sticky elements */
  large: 'scroll-mt-32 scroll-mb-32',

  /** Small scroll margin */
  small: 'scroll-mt-16 scroll-mb-16',
}

/**
 * Generate focus ring CSS custom properties for theming
 */
export function generateFocusRingVars(color: string = '#9e5a2d') {
  return {
    '--focus-ring-color': color,
    '--focus-ring-width': '3px',
    '--focus-ring-offset': '2px',
  } as React.CSSProperties
}

/**
 * Skip link styles - visible only on focus
 */
export const skipLinkStyles = 'sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[60] focus:px-4 focus:py-2 focus:bg-brand-accent focus:text-white focus:rounded-xl focus:shadow-lg'
