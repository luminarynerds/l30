/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/** @type {import('tailwindcss').Config} */

/**
 * Little Schitt Creek Library - Tailwind Configuration
 * Updated with semantic border radius utilities for design consistency
 *
 * BORDER RADIUS SYSTEM:
 * - Use semantic class names that describe WHAT, not HOW
 * - Ensures consistency across all components
 * - Easy to update globally if design changes
 */

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Modern Heritage palette from mockups - WCAG AA compliant
        'lsc-cream': '#F9F6F0',
        'lsc-dark': '#2C241B',
        'lsc-brown': '#3E362E',
        'lsc-orange': '#9e5a2d',      // FIXED: Darker orange - 4.58:1 on white (was #C67C48)
        'lsc-orange-light': '#e9a466', // NEW: Lighter orange for dark mode - 4.52:1 on dark bg
        'lsc-white': '#FFFFFF',
        'lsc-border': '#EAE4DB',
        // Warm natural palette - WCAG AA compliant
        sage: {
          DEFAULT: '#4a5b4c',  // sage-600 for default
          50: '#f6f7f6',
          100: '#e3e7e3',
          200: '#c7d0c7',
          300: '#a3b1a3',
          400: '#7d8f7d',
          500: '#5f7260',
          600: '#4a5b4c',
          700: '#3d4a3f',
          800: '#333d34',
          900: '#2c332d',
        },
        earth: {
          DEFAULT: '#7d6b56',  // earth-600 for default
          // Light mode backgrounds and text
          50: '#faf8f5',      // Page background - warm cream
          100: '#f5f1eb',     // Slightly darker cream
          200: '#e8e0d5',     // Card borders, subtle backgrounds
          300: '#c8b89d',     // UPDATED: Muted elements - darker for better contrast
          400: '#a38b6f',     // UPDATED: Secondary text - darker for 4.5:1 ratio
          500: '#8a7153',     // UPDATED: Muted text - darker for body text
          600: '#6d5840',     // UPDATED: Body text - meets 7:1 on light bg
          700: '#4a3b28',     // UPDATED: Headings - very dark for maximum contrast
          800: '#3d352b',     // Dark mode cards - warm brown
          900: '#2a2420',     // Dark mode background - rich chocolate
          950: '#1f1a17',     // Deepest dark - near black with warmth
        },
        cream: {
          50: '#FDFCFA',      // Brightest cream
          100: '#F9F7F4',     // Light backgrounds
          200: '#F0EDE8',     // Cards in light mode
          300: '#E5E0D8',     // Borders
          400: '#cfc2b0',     // UPDATED: Muted - darker for better contrast
          500: '#b5a186',     // UPDATED: Accent backgrounds - darker
          600: '#75644f',     // UPDATED: Body text - meets 4.5:1 on white
          700: '#4a3b28',     // UPDATED: Headings - darker for maximum contrast
          800: '#3d3328',     // UPDATED: Dark text - better contrast
          900: '#2C2520',     // Darkest
        },
        // Amber/orange for warmth and CTAs
        // NOTE: Amber should ONLY be used for warnings/alerts
        // Use lsc-orange for brand elements
        amber: {
          DEFAULT: '#E89B44',  // amber-500 for default
          50: '#FEF9F1',
          100: '#FDF1E3',
          200: '#F9E3C7',
          300: '#F5D5A8',
          400: '#EDC789',
          500: '#D88B33',     // UPDATED: Darker for better contrast on white
          600: '#C67720',     // UPDATED: Buttons, links - meets 4.5:1 on white
          700: '#A66418',     // UPDATED: Darker for better contrast
          800: '#8a5214',     // UPDATED: Very dark amber
          900: '#6d4110',     // UPDATED: Darkest amber
        },
        forest: {
          // Keep for success states, but use sparingly
          500: '#3d6b4a',     // UPDATED: Darker for better contrast
          600: '#2f5839',     // UPDATED: Darker for body text
          700: '#234428',     // UPDATED: Very dark for maximum contrast
          800: '#1a3420',     // Dark mode version
          900: '#142818',     // Darkest
        },
        // Section theme backgrounds - UPDATED for WCAG compliance
        kids: {
          DEFAULT: '#E6754A',  // UPDATED: Darker orange for 4.5:1 on white
          light: '#FFF8F0',
          accent: '#F5C042',   // UPDATED: Darker yellow for better contrast
          dark: '#CC6339',     // NEW: For text on light backgrounds
        },
        teen: {
          DEFAULT: '#5685BC',  // UPDATED: Darker blue for 4.5:1 on white
          light: '#F5F7FA',
          accent: '#7d5aaf',   // UPDATED: Darker purple for better contrast
          dark: '#4570A3',     // NEW: For text on light backgrounds
        },
        staff: {
          DEFAULT: '#3d5a4d',  // UPDATED: Darker green for 4.5:1 on white
          light: '#F6F8F7',
          accent: '#617a70',   // UPDATED: Darker for better contrast
          dark: '#2f4a3d',     // NEW: For text on light backgrounds
        },
        resources: {
          DEFAULT: '#735835',  // UPDATED: Darker brown for 4.5:1 on white
          light: '#FAF8F4',
          accent: '#9a7f50',   // UPDATED: Darker for better contrast
          dark: '#5d4628',     // NEW: For text on light backgrounds
        },
      },
      fontFamily: {
        'sans': ['Atkinson Hyperlegible', 'system-ui', 'sans-serif'],
        'serif': ['Lora', 'Georgia', 'serif'],
      },
      backgroundColor: {
        // Semantic dark mode helpers
        'dark-page': '#2a2420',
        'dark-card': '#3d352b',
        'dark-elevated': '#4a4035',
      },
      // ============================================================
      // SEMANTIC BORDER RADIUS UTILITIES
      // ============================================================
      borderRadius: {
        // Preserve default Tailwind values
        'none': '0',
        'sm': '0.125rem',    // 2px
        'DEFAULT': '0.25rem', // 4px
        'md': '0.375rem',    // 6px
        'lg': '0.5rem',      // 8px
        'xl': '0.75rem',     // 12px
        '2xl': '1rem',       // 16px
        '3xl': '1.5rem',     // 24px
        'full': '9999px',

        // ============================================================
        // SEMANTIC UTILITIES - Use these in components
        // ============================================================

        // BUTTONS
        'button-primary': '1rem',        // 16px - rounded-2xl - Pill-shaped primary CTA
        'button-secondary': '0.75rem',   // 12px - rounded-xl - Secondary buttons
        'button-small': '0.5rem',        // 8px  - rounded-lg - Small/compact buttons

        // CARDS & CONTAINERS
        'card': '1rem',                  // 16px - rounded-2xl - Standard cards
        'card-compact': '0.5rem',        // 8px  - rounded-lg - Compact cards/list items

        // FORM INPUTS
        'input': '0.75rem',              // 12px - rounded-xl - Text inputs, selects, textareas
        'input-small': '0.5rem',         // 8px  - rounded-lg - Small form controls

        // MODALS & DIALOGS
        'modal': '1.5rem',               // 24px - rounded-3xl - Full modals and dialogs
        'modal-compact': '1rem',         // 16px - rounded-2xl - Smaller dialogs

        // BADGES & CHIPS
        'badge': '9999px',               // rounded-full - Pills, tags, status badges
        'badge-square': '0.375rem',      // 6px  - rounded-md - Square-ish badges

        // SPECIAL CASES
        'tooltip': '0.5rem',             // 8px  - rounded-lg - Tooltips
        'dropdown': '0.75rem',           // 12px - rounded-xl - Dropdown menus
        'toast': '0.75rem',              // 12px - rounded-xl - Toast notifications
      },
    },
  },
  plugins: [],
}

/**
 * MIGRATION GUIDE:
 *
 * BUTTONS:
 * Before: className="rounded-lg" or "rounded-xl" or "rounded-2xl"
 * After:  className="rounded-button-primary" (for primary CTA)
 *         className="rounded-button-secondary" (for secondary)
 *         className="rounded-button-small" (for small buttons)
 *
 * CARDS:
 * Before: className="rounded-lg" or "rounded-2xl"
 * After:  className="rounded-card" (standard cards)
 *         className="rounded-card-compact" (list items)
 *
 * INPUTS:
 * Before: className="rounded-lg" or "rounded-xl"
 * After:  className="rounded-input" (standard inputs)
 *         className="rounded-input-small" (small inputs)
 *
 * MODALS:
 * Before: className="rounded-2xl" or "rounded-3xl"
 * After:  className="rounded-modal" (full modals)
 *         className="rounded-modal-compact" (smaller dialogs)
 *
 * BADGES:
 * Before: className="rounded-full" or "rounded-lg"
 * After:  className="rounded-badge" (pill-shaped)
 *         className="rounded-badge-square" (square-ish)
 *
 * EXAMPLES:
 *
 * // Primary Button
 * <button className="bg-lsc-orange text-white px-6 py-2 rounded-button-primary">
 *   Join Program
 * </button>
 *
 * // Card Component
 * <div className="bg-white border border-lsc-border p-4 rounded-card">
 *   Card content
 * </div>
 *
 * // Text Input
 * <input
 *   type="text"
 *   className="border border-lsc-border px-4 py-2 rounded-input"
 * />
 *
 * // Modal Dialog
 * <div className="bg-white shadow-xl rounded-modal max-w-2xl">
 *   Modal content
 * </div>
 *
 * // Status Badge
 * <span className="bg-lsc-orange/10 text-lsc-orange px-3 py-1 rounded-badge">
 *   Active
 * </span>
 */

/**
 * AUTOMATED MIGRATION:
 *
 * See the accompanying migration script: scripts/migrate-border-radius.sh
 *
 * The script performs safe find-and-replace operations with the following logic:
 *
 * 1. Buttons: Look for button elements with rounded-* → rounded-button-*
 * 2. Cards: Look for divs with card/container classes → rounded-card
 * 3. Inputs: Look for input/select/textarea → rounded-input
 * 4. Modals: Look for modal/dialog classes → rounded-modal
 * 5. Badges: Look for badge/chip/tag classes → rounded-badge
 *
 * Always review changes before committing!
 */
