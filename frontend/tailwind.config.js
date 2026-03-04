/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Clean Heritage palette - WCAG AA compliant, reduced visual noise
        'lsc-cream': '#FAFAF8',        // Cleaner off-white (less yellow than before)
        'lsc-dark': '#2D2D2A',         // Warm charcoal (less brown, more neutral)
        'lsc-brown': '#3A3835',        // Warm charcoal header
        'lsc-orange': '#7C6545',       // Muted warm accent - 5.3:1 on white
        'lsc-orange-light': '#BFA67D', // Softer gold for dark mode - 7:1 on dark bg
        'lsc-white': '#FFFFFF',
        'lsc-border': '#EDECEB',       // Barely-there border (less yellow)
        // Warm neutral palette - desaturated for less visual noise
        sage: {
          DEFAULT: '#5C6B5E',
          50: '#F7F8F7',
          100: '#E9ECE9',
          200: '#D2D8D3',
          300: '#B0BBB1',
          400: '#8B988C',
          500: '#6B7B6D',
          600: '#5C6B5E',
          700: '#4A564B',
          800: '#3D473E',
          900: '#333B34',
        },
        earth: {
          DEFAULT: '#6B6763',
          // Light mode: warm grays instead of heavy browns
          50: '#FAFAF9',      // Page background - clean off-white
          100: '#F5F4F3',     // Subtle section fills
          200: '#ECEAE8',     // Card borders, dividers
          300: '#D5D3D0',     // Muted elements
          400: '#A19D98',     // Decorative icons only (2.6:1) - NOT for text
          500: '#7B7874',     // Icons, UI elements (4.2:1) - NOT for body text
          600: '#5D5B57',     // Body text, captions (6.8:1) - min for readable text
          700: '#3D3B38',     // Headings (11.4:1) - strong emphasis
          800: '#2F2E2C',     // Dark mode cards
          900: '#232221',     // Dark mode background
          950: '#1A1919',     // Deepest dark
        },
        cream: {
          50: '#FDFCFB',
          100: '#F8F7F6',
          200: '#F0EFED',
          300: '#E2E0DD',
          400: '#C5C2BD',
          500: '#A09C96',
          600: '#6B6762',
          700: '#3D3B38',
          800: '#302F2D',
          900: '#232221',
        },
        // Amber - softened to warm gold, less aggressive
        amber: {
          DEFAULT: '#C9A86E',
          50: '#FEFBF6',
          100: '#FDF6EC',
          200: '#F9EDDA',
          300: '#F3E1C4',
          400: '#E5CFA5',
          500: '#C9A86E',     // Softer golden default
          600: '#A88B50',     // Buttons, links - muted warmth
          700: '#8B7240',
          800: '#6E5A32',
          900: '#574726',
        },
        forest: {
          500: '#4A7A57',     // Slightly softened
          600: '#3B6345',
          700: '#2D4E33',
          800: '#213B26',
          900: '#182D1D',
        },
        // Education/school partnership colors
        education: {
          primary: '#4A7A57',    // Muted forest green - 4.6:1 on white
          secondary: '#6889B0',  // Muted steel blue - complements earth tones
        },
        // Section themes - subtle tinting, less visual competition
        kids: {
          DEFAULT: '#C97B5A',  // Softer, muted warm
          light: '#FBF8F6',    // Barely tinted
          accent: '#D4A84E',
          dark: '#A86040',
        },
        teen: {
          DEFAULT: '#6889B0',  // Slightly muted blue
          light: '#F7F8FA',    // Barely tinted
          accent: '#8B6EA8',
          dark: '#5270A0',
        },
        staff: {
          DEFAULT: '#4A6B5A',
          light: '#F7F9F8',    // Barely tinted
          accent: '#6E8A80',
          dark: '#3A5A48',
        },
        resources: {
          DEFAULT: '#7B6545',
          light: '#FAF9F7',    // Barely tinted
          accent: '#A08A60',
          dark: '#634F30',
        },
      },
      fontFamily: {
        'sans': ['Atkinson Hyperlegible', 'system-ui', 'sans-serif'],
        // Keep serif mapped to a readable fallback stack for legacy components,
        // while preserving the ND-first typography baseline.
        'serif': ['Atkinson Hyperlegible', 'Georgia', 'serif'],
      },
      backgroundColor: {
        // Semantic dark mode helpers - cooler, less brown
        'dark-page': '#232221',
        'dark-card': '#2F2E2C',
        'dark-elevated': '#3A3937',
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '20px',
      },
      boxShadow: {
        'soft-sm': '0 1px 3px 0 rgba(45, 45, 42, 0.04), 0 1px 2px -1px rgba(45, 45, 42, 0.03)',
        'soft-md': '0 4px 6px -1px rgba(45, 45, 42, 0.06), 0 2px 4px -2px rgba(45, 45, 42, 0.04)',
        'soft-lg': '0 10px 15px -3px rgba(45, 45, 42, 0.06), 0 4px 6px -4px rgba(45, 45, 42, 0.03)',
        'soft-xl': '0 20px 25px -5px rgba(45, 45, 42, 0.07), 0 8px 10px -6px rgba(45, 45, 42, 0.04)',
      },
      keyframes: {
        'slide-up': {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'slide-up-half': {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'slide-down': {
          '0%': { transform: 'translateY(0)', opacity: '1' },
          '100%': { transform: 'translateY(100%)', opacity: '0' },
        },
        'backdrop-fade': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'menu-enter': {
          '0%': { transform: 'translateY(-4px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'hero-fade-up': {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'slide-up': 'slide-up 0.3s ease-out',
        'slide-up-half': 'slide-up-half 0.3s cubic-bezier(0, 0, 0.2, 1)',
        'slide-down': 'slide-down 0.3s ease-in',
        'backdrop-fade': 'backdrop-fade 0.2s ease-out',
        'menu-enter': 'menu-enter 0.15s ease-out',
        'fade-in': 'fade-in 0.2s ease-out',
        'scale-in': 'scale-in 0.2s ease-out',
        'hero-fade-up-0': 'hero-fade-up 0.8s ease-out 0s',
        'hero-fade-up-1': 'hero-fade-up 0.8s ease-out 0.3s both',
        'hero-fade-up-2': 'hero-fade-up 0.6s ease-out 0.6s both',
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
            'box-shadow': '0 0 0 2px var(--bg-cream, #FAFAF8), 0 0 0 4px var(--focus-ring-color, #7C6545)',
            'border-radius': '4px',
          },
        },
        // Strong focus ring - 3px for better visibility
        '.focus-ring-strong': {
          '&:focus-visible': {
            outline: 'none',
            'box-shadow': '0 0 0 2px var(--bg-cream, #FAFAF8), 0 0 0 5px var(--focus-ring-color, #7C6545)',
            'border-radius': '4px',
          },
        },
        // Inset focus ring - for buttons
        '.focus-ring-inset': {
          '&:focus-visible': {
            outline: 'none',
            'box-shadow': 'inset 0 0 0 2px var(--focus-ring-color, #7C6545)',
            'border-radius': '4px',
          },
        },
        // Focus ring for dark backgrounds
        '.focus-ring-dark': {
          '&:focus-visible': {
            outline: 'none',
            'box-shadow': '0 0 0 2px #232221, 0 0 0 5px #BFA67D',
            'border-radius': '4px',
          },
        },
      }
      addUtilities(focusUtilities)
    },
  ],
}
