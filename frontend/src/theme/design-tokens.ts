/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * LSC Design Token Scale
 *
 * Strict token definitions for the Clean Heritage design system.
 * All pages and components MUST use tokens from this scale.
 *
 * Enforced by: eslint-plugin-lsc-design-tokens
 *
 * ─── COLOR SCALE ───────────────────────────────────────────────
 *
 * Use the warm neutral "earth" palette instead of Tailwind's default gray.
 * The earth scale provides desaturated warm neutrals for a clean,
 * light aesthetic that reduces visual clutter while staying ND-friendly.
 *
 *   earth-50   Page backgrounds (#FAFAF9 - clean off-white)
 *   earth-100  Section backgrounds, alternating rows
 *   earth-200  Borders, dividers, card outlines
 *   earth-300  Muted UI elements, disabled borders
 *   earth-400  Decorative icons only (2.6:1) - NOT for readable text
 *   earth-500  Icons, UI elements (4.2:1) - NOT for body text
 *   earth-600  Body text, captions (6.8:1) - minimum shade for readable text
 *   earth-700  Headings, emphasis text (11.4:1)
 *   earth-800  Dark-mode card backgrounds
 *   earth-900  Dark-mode page backgrounds
 *   earth-950  Deepest dark surfaces
 *
 * Prefixes: bg-, text-, border-, divide-, ring-, placeholder-
 * Dark mode: dark:bg-earth-800, dark:text-earth-300, dark:border-earth-500, etc.
 * Dark text: use dark:text-earth-300 for body/muted text (~10:1 on dark bg)
 *
 * BANNED: gray-* (all shades). Use earth-* instead.
 *
 * ─── BORDER RADIUS SCALE ──────────────────────────────────────
 *
 * Three tiers plus a special-purpose full:
 *
 *   rounded-sm   Badges, chips, inline tags
 *   rounded-lg   DEFAULT - cards, inputs, panels, buttons
 *   rounded-xl   Modals, hero cards, large feature panels
 *   rounded-full Avatars, circular icons, pill buttons
 *
 * BANNED: rounded-lg, rounded-xl, rounded-3xl, bare "rounded"
 *
 * ─── SHADOW SCALE ─────────────────────────────────────────────
 *
 *   shadow-sm    DEFAULT - cards, panels, static containers
 *   shadow-md    Hover states, dropdowns, popovers
 *   shadow-lg    Modals, overlays, floating elements
 *   shadow-none  Explicitly remove shadow (flat elements)
 *
 * BANNED: shadow-lg, shadow-lg (use shadow-lg instead)
 *         bare "shadow" without size (use shadow-sm)
 *
 * ─── USAGE EXAMPLES ───────────────────────────────────────────
 *
 *   Card:    bg-white border border-earth-200 rounded-lg shadow-sm
 *   Modal:   bg-white rounded-xl shadow-lg
 *   Badge:   bg-earth-100 text-earth-700 dark:text-earth-200 rounded-sm
 *   Avatar:  rounded-full
 *   Input:   border-earth-300 rounded-lg
 *   Heading: text-earth-700 dark:text-earth-100
 *   Body:    text-earth-600 dark:text-earth-300
 */

// ── Allowed tokens (used by ESLint rule for enforcement) ──────

export const ALLOWED_COLOR_FAMILIES = [
  'earth',
  'sage',
  'cream',
  'amber',
  'forest',
  'lsc-cream',
  'lsc-dark',
  'lsc-brown',
  'lsc-orange',
  'lsc-orange-light',
  'lsc-white',
  'lsc-border',
  'kids',
  'teen',
  'staff',
  'resources',
  // Standard Tailwind semantic colors (non-gray neutrals)
  'white',
  'black',
  'transparent',
  'current',
  'inherit',
  // Status colors
  'red',
  'green',
  'blue',
  'yellow',
  'orange',
  'purple',
  'pink',
  'indigo',
  'teal',
  'cyan',
  'emerald',
  'rose',
  'violet',
  'fuchsia',
  'lime',
  'sky',
] as const;

export const BANNED_COLOR_FAMILIES = [
  'gray',
  'slate',
  'zinc',
  'neutral',
  'stone',
] as const;

export const ALLOWED_RADII = [
  'rounded-sm',
  'rounded-lg',
  'rounded-xl',
  'rounded-full',
  'rounded-none',
] as const;

export const BANNED_RADII = [
  'rounded-lg',
  'rounded-xl',
  'rounded-3xl',
] as const;

export const ALLOWED_SHADOWS = [
  'shadow-sm',
  'shadow-md',
  'shadow-lg',
  'shadow-none',
] as const;

export const BANNED_SHADOWS = [
  'shadow-lg',
  'shadow-lg',
] as const;

// ── Migration map (old → new) ─────────────────────────────────

export const TOKEN_MIGRATIONS = {
  colors: {
    // gray-* → earth-* (1:1 shade mapping)
    'gray-50': 'earth-50',
    'gray-100': 'earth-100',
    'gray-200': 'earth-200',
    'gray-300': 'earth-300',
    'gray-400': 'earth-400',
    'gray-500': 'earth-500',
    'gray-600': 'earth-600',
    'gray-700': 'earth-700',
    'gray-800': 'earth-800',
    'gray-900': 'earth-900',
  },
  radii: {
    'rounded-lg': 'rounded-lg',
    'rounded-xl': 'rounded-xl',
  },
  shadows: {
    'shadow-lg': 'shadow-lg',
  },
} as const;
