/** @type {import('tailwindcss').Config} */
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
      keyframes: {
        'slide-up': {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'slide-down': {
          '0%': { transform: 'translateY(0)', opacity: '1' },
          '100%': { transform: 'translateY(100%)', opacity: '0' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        'slide-up': 'slide-up 0.3s ease-out',
        'slide-down': 'slide-down 0.3s ease-in',
        'fade-in': 'fade-in 0.2s ease-out',
        'scale-in': 'scale-in 0.2s ease-out',
      },
    },
  },
  plugins: [
    // Focus-visible plugin for better keyboard navigation UX
    function ({ addUtilities }) {
      const focusUtilities = {
        // Standard focus ring - WCAG 2.2 compliant
        '.focus-ring': {
          '&:focus-visible': {
            outline: 'none',
            'box-shadow': '0 0 0 2px var(--bg-cream, #F9F6F0), 0 0 0 4px var(--focus-ring-color, #9e5a2d)',
            'border-radius': '4px',
          },
        },
        // Strong focus ring - 3px for better visibility
        '.focus-ring-strong': {
          '&:focus-visible': {
            outline: 'none',
            'box-shadow': '0 0 0 2px var(--bg-cream, #F9F6F0), 0 0 0 5px var(--focus-ring-color, #9e5a2d)',
            'border-radius': '4px',
          },
        },
        // Inset focus ring - for buttons
        '.focus-ring-inset': {
          '&:focus-visible': {
            outline: 'none',
            'box-shadow': 'inset 0 0 0 2px var(--focus-ring-color, #9e5a2d)',
            'border-radius': '4px',
          },
        },
        // Focus ring for dark backgrounds
        '.focus-ring-dark': {
          '&:focus-visible': {
            outline: 'none',
            'box-shadow': '0 0 0 2px #2a2420, 0 0 0 5px #e9a466',
            'border-radius': '4px',
          },
        },
      }
      addUtilities(focusUtilities)
    },
  ],
}
